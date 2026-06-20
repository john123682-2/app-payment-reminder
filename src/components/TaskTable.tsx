import React, { useState } from "react";
import { Task } from "../types";
import { 
  CheckCircle, 
  RotateCcw, 
  FileDown, 
  Mail, 
  Search, 
  Calendar, 
  User, 
  ArrowRight,
  Shield, 
  Settings,
  X,
  Send,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { generateTaskPDF } from "../utils/pdfGenerator";

interface TaskTableProps {
  tasks: Task[];
  viewMode: "followup" | "pending" | "all";
  onStatusChange: (id: string, newStatus: string, newCategory: string, actionName: string, recipient: string, pdfBase64: string) => Promise<boolean>;
  onSendEmailOnly: (task: Task, actionName: string, recipient: string, pdfBase64: string) => Promise<boolean>;
  defaultRecipient: string;
  onSetDefaultRecipient: (email: string) => void;
}

export default function TaskTable({
  tasks,
  viewMode,
  onStatusChange,
  onSendEmailOnly,
  defaultRecipient,
  onSetDefaultRecipient,
}: TaskTableProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [localRecipient, setLocalRecipient] = useState(defaultRecipient);
  const [showRecipientModal, setShowRecipientModal] = useState(false);
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const [actionLog, setActionLog] = useState<{ id: string; msg: string; type: "success" | "error" | "info" } | null>(null);

  const filteredTasks = tasks.filter((t) => {
    if (viewMode === "followup") {
      if (t.status !== "Pending" && t.category !== "Follow-up") {
        return false;
      }
    } else if (viewMode === "pending") {
      if (t.status !== "Pending") {
        return false;
      }
    }

    if (!searchTerm.trim()) return true;
    const s = searchTerm.toLowerCase();
    return (
      t.name.toLowerCase().includes(s) ||
      t.task.toLowerCase().includes(s) ||
      t.id.includes(s) ||
      t.category.toLowerCase().includes(s) ||
      t.status.toLowerCase().includes(s)
    );
  });

  const selectedTask = tasks.find((t) => t.id === selectedTaskId) || null;

  const triggerPDFAndEmail = async (task: Task, action: "Done" | "Revise" | "SendEmailOnly") => {
    const actName = action === "Done" ? "Task Marked Done" : action === "Revise" ? "Task Revision Triggered" : "On-Demand Receipt Request";
    setActionInProgress(actName);
    setActionLog({ id: task.id, msg: `ENCODING PDF REGISTER FOR TASK #${task.id}...`, type: "info" });

    try {
      const doc = generateTaskPDF(task, actName);
      doc.save(`Task_${task.id}_Report.pdf`);
      const pdfBase64 = doc.output("datauristring");

      let resSuccess = false;
      if (action === "Done") {
        resSuccess = await onStatusChange(task.id, "Done", "Follow-up", actName, localRecipient, pdfBase64);
      } else if (action === "Revise") {
        resSuccess = await onStatusChange(task.id, "Pending", "Add", actName, localRecipient, pdfBase64);
      } else {
        resSuccess = await onSendEmailOnly(task, actName, localRecipient, pdfBase64);
      }

      if (resSuccess) {
        setActionLog({
          id: task.id,
          msg: `SUCCESS: Transmitted verified ledger receipt (.PDF) to SMTP destination: ${localRecipient}.`,
          type: "success"
        });
      } else {
        setActionLog({
          id: task.id,
          msg: `WARNING: Ledger cells modified, but SMTP alert transmission timed out. (Review credentials in .env file).`,
          type: "error"
        });
      }
    } catch (err: any) {
      console.error(err);
      setActionLog({
        id: task.id,
        msg: `TRANSLATION_FAIL: ${err.message || "Failed PDF pipeline compilation"}`,
        type: "error"
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const handleSaveRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    onSetDefaultRecipient(localRecipient);
    setShowRecipientModal(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Search Input Filter & Administration alerts configurations */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between border border-white/10 bg-black p-4 rounded-none">
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/30">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            id="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="FILTER REFERENCE DIRECTORY..."
            className="block w-full pl-10 pr-4 py-2 bg-neutral-950 border border-white/10 rounded-none text-white text-xs font-mono tracking-wider focus:outline-none focus:border-white transition-all uppercase"
          />
        </div>

        {/* Global recipient settings tracker */}
        <div className="flex items-center gap-4 w-full md:w-auto justify-end">
          <div className="text-right hidden sm:block">
            <p className="text-[9px] font-bold text-white/35 uppercase tracking-widest font-mono">ALERT_DESTINATION</p>
            <p className="text-[11px] font-mono text-emerald-400 break-all">{defaultRecipient.toUpperCase()}</p>
          </div>
          <button
            onClick={() => {
              setLocalRecipient(defaultRecipient);
              setShowRecipientModal(true);
            }}
            id="configure-recipient-btn"
            className="px-3 py-2 bg-white text-black hover:bg-emerald-400 duration-150 cursor-pointer text-[10px] font-mono font-bold uppercase tracking-widest rounded-none flex items-center gap-2"
            title="Configure Recipient Settings"
          >
            <Settings className="h-3.5 w-3.5" />
            <span>CONFIG_ALERTS</span>
          </button>
        </div>
      </div>

      {/* Dynamic transaction logger status alert */}
      {actionLog && (
        <motion.div
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`p-4 rounded-none border flex items-start gap-3 text-xs font-mono uppercase tracking-tight ${
            actionLog.type === "success"
              ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
              : actionLog.type === "error"
              ? "bg-amber-950/20 text-amber-400 border-amber-900/40"
              : "bg-zinc-950/40 text-white/90 border-white/10"
          }`}
        >
          {actionLog.type === "success" ? (
            <CheckCircle className="h-4.5 w-4.5 text-emerald-500 shrink-0 mt-0.5" />
          ) : actionLog.type === "error" ? (
            <AlertCircle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
          ) : (
            <div className="h-3.5 w-3.5 border-2 border-white/20 border-t-white animate-spin shrink-0 mt-0.5 rounded-full" />
          )}
          <div className="flex-1 text-[11px]">
            <span className="font-bold text-white">[LOG: TASK #{actionLog.id}]: </span>
            {actionLog.msg}
          </div>
          <button
            onClick={() => setActionLog(null)}
            className="hover:bg-white/10 p-1.5 rounded transition"
          >
            <X className="h-4 w-4 shrink-0 text-white/50 hover:text-white" />
          </button>
        </motion.div>
      )}

      {/* Table grid system */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Table view list panel */}
        <div className="lg:col-span-2 overflow-x-auto rounded-none border border-white/10 bg-black">
          <table className="w-full text-left border-collapse" id="task-data-table">
            <thead>
              <tr className="bg-neutral-950 border-b border-white/10">
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/40 font-mono w-16">ID</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/40 font-mono">Assignee</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/40 font-mono">Task Ledger Entry</th>
                {viewMode === "all" && (
                  <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/40 font-mono">Workflow</th>
                )}
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/40 font-mono w-24">State</th>
                <th className="py-4 px-4 text-[10px] font-bold uppercase tracking-widest text-white/40 font-mono w-28 text-right">DeadLine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs font-mono uppercase tracking-wide">
              <AnimatePresence initial={false}>
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={viewMode === "all" ? 6 : 5} className="py-16 text-center text-white/30 text-xs font-mono">
                      // DIRECTORY_QUERY_EMPTY //
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => {
                    const isSelected = t.id === selectedTaskId;
                    const isPending = t.status === "Pending";
                    return (
                      <tr
                        key={t.id}
                        id={`task-row-${t.id}`}
                        onClick={() => setSelectedTaskId(isSelected ? null : t.id)}
                        className={`hover:bg-zinc-950 cursor-pointer transition-all border-l-2 ${
                          isSelected 
                            ? "bg-zinc-950 border-l-emerald-500" 
                            : isPending 
                            ? "border-l-transparent" 
                            : "border-l-white/20"
                        }`}
                      >
                        <td className="py-4 px-4 font-bold text-white/50 text-xs">#{t.id}</td>
                        <td className="py-4 px-4 font-bold text-white">{t.name}</td>
                        <td className="py-4 px-4 text-white/80 max-w-xs truncate normal-case tracking-normal" title={t.task}>
                          {t.task}
                        </td>
                        {viewMode === "all" && (
                          <td className="py-4 px-4 text-white/55">
                            <span className="inline-block border border-white/10 px-1.5 py-0.5 rounded-none text-[9px] font-bold bg-zinc-900">
                              {t.category}
                            </span>
                          </td>
                        )}
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center text-[10px] font-black tracking-widest ${
                              t.status === "Done"
                                ? "text-emerald-400"
                                : "text-amber-400"
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full mr-2 ${
                              t.status === "Done" ? "bg-emerald-400" : "bg-amber-400"
                            }`} />
                            {t.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right text-white/60 text-xs tracking-wider whitespace-nowrap">
                          {t.dueDate}
                        </td>
                      </tr>
                    );
                  })
                )}
              </AnimatePresence>
            </tbody>
          </table>
          <div className="p-3 bg-neutral-950 border-t border-white/10 text-[9px] text-white/35 text-right font-mono tracking-widest uppercase">
            REGISTRY_FILTER_COUNT: {filteredTasks.length} NODES
          </div>
        </div>

        {/* Dynamic Detail Panel Side Rail */}
        <div className="lg:col-span-1">
          <AnimatePresence mode="wait">
            {selectedTask ? (
              <motion.div
                key={selectedTask.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="bg-black text-white border border-white/10 p-5 shadow-xl space-y-6 rounded-none relative"
              >
                {/* Visual Accent Top Bar */}
                <div className="absolute top-0 left-0 right-0 h-[3px] bg-emerald-500" />

                {/* Header info panel */}
                <div className="flex items-start justify-between border-b border-white/10 pb-4 mt-1">
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-400 font-mono block">
                      QUERY_ROW_SELECTED_NODE
                    </span>
                    <h3 className="text-sm font-black text-white font-mono uppercase tracking-wider mt-1.5 break-words">
                      {selectedTask.name}
                    </h3>
                  </div>
                  <span className={`px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider font-mono border ${
                    selectedTask.status === "Done"
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                      : "border-amber-500/20 bg-amber-500/10 text-amber-400"
                  }`}>
                    {selectedTask.status}
                  </span>
                </div>

                {/* Grid lists descriptions */}
                <div className="space-y-4 font-mono">
                  <div>
                    <span className="block text-[9px] text-white/40 uppercase tracking-widest">RECORDED_TASK_LEDGER:</span>
                    <p className="text-xs text-white leading-relaxed mt-1 normal-case tracking-normal">{selectedTask.task}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pb-1">
                    <div>
                      <span className="block text-[9px] text-white/40 uppercase tracking-widest">WORKFLOW:</span>
                      <span className="text-xs text-white uppercase block mt-0.5">{selectedTask.category}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-white/40 uppercase tracking-widest">DEADLINE:</span>
                      <span className="text-xs text-red-400 block mt-0.5">{selectedTask.dueDate}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-white/5 pt-3">
                    <div>
                      <span className="block text-[9px] text-white/40 uppercase tracking-widest">SYSTEM_STAMP:</span>
                      <span className="text-xxs text-white/80 block mt-0.5">{selectedTask.addedOn}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-white/40 uppercase tracking-widest">ENCODING_ID:</span>
                      <span className="text-xs text-emerald-400 block mt-0.5">#{selectedTask.id}</span>
                    </div>
                  </div>
                </div>

                {/* Action commands triggers */}
                <div className="border-t border-white/10 pt-5 space-y-3 font-mono">
                  <span className="block text-[9px] text-white/35 uppercase tracking-widest">// COMPLIANCE PRIVILEGES</span>
                  
                  {/* Mark Done action state */}
                  {viewMode === "followup" && (
                    <button
                      onClick={() => triggerPDFAndEmail(selectedTask, "Done")}
                      disabled={!!actionInProgress}
                      id="action-btn-mark-done"
                      className="w-full py-2.5 px-3 bg-emerald-500 hover:bg-emerald-400 disabled:bg-neutral-900 disabled:text-white/20 text-black font-black text-xs uppercase tracking-widest rounded-none transition duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <CheckCircle className="h-4 w-4 shrink-0 stroke-[2.5px]" />
                      <span>{actionInProgress === "Task Marked Done" ? "EXECUTING..." : "COMMIT_DONE_SYNC"}</span>
                    </button>
                  )}

                  {/* Revise task state */}
                  {viewMode === "followup" && (
                    <button
                      onClick={() => triggerPDFAndEmail(selectedTask, "Revise")}
                      disabled={!!actionInProgress}
                      id="action-btn-revise"
                      className="w-full py-2.5 px-3 bg-amber-500 hover:bg-amber-400 disabled:bg-neutral-900 disabled:text-white/20 text-black font-black text-xs uppercase tracking-widest rounded-none transition duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0 stroke-[2.5px]" />
                      <span>{actionInProgress === "Task Revision Triggered" ? "REVERSING..." : "FORCE_REVISE_SYNC"}</span>
                    </button>
                  )}

                  {/* Trigger email updates directly on demand */}
                  <button
                    onClick={() => triggerPDFAndEmail(selectedTask, "SendEmailOnly")}
                    disabled={!!actionInProgress}
                    id="action-btn-send-email-only"
                    className="w-full py-2.5 px-3 bg-neutral-900 hover:bg-zinc-800 disabled:bg-neutral-900 disabled:text-white/20 text-white font-bold text-xs uppercase tracking-widest rounded-none border border-white/10 transition duration-150 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    <span>{actionInProgress === "On-Demand Receipt Request" ? "SENDING..." : "EXPORT_RECEIPT_SMTP"}</span>
                  </button>

                  <div className="text-[10px] text-white/40 leading-relaxed text-center uppercase tracking-wide">
                    triggers on-demand local pdf report generation and activates central smtp transport agent.
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="border border-dashed border-white/10 bg-black rounded-none p-8 flex flex-col items-center justify-center text-center text-white/40 min-h-[300px]">
                <Shield className="h-10 w-10 text-white/15 stroke-1 mb-3" />
                <p className="font-bold text-[10px] uppercase tracking-widest text-white/50 font-mono">NO_NODE_SELECTED</p>
                <p className="text-[10px] text-white/30 uppercase tracking-widest mt-1 max-w-[200px] leading-relaxed">
                  Select a directory row coordinate inside the table to override transaction attributes.
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* Recipient custom recipient dialog popups overlay */}
      <AnimatePresence>
        {showRecipientModal && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-black rounded-none border border-white/20 max-w-md w-full p-6 space-y-5 shadow-2xl relative"
            >
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-white" />

              <div className="flex justify-between items-start pb-2 border-b border-white/10">
                <div>
                  <h3 className="font-bold font-mono text-xs uppercase text-white tracking-widest">ALERT CORRECTION PARAMS</h3>
                  <p className="text-[10px] font-mono text-white/40 mt-1 uppercase tracking-wider">Dynamic recipient target overriding</p>
                </div>
                <button
                  onClick={() => setShowRecipientModal(false)}
                  className="hover:bg-white/10 p-1 rounded-none text-white/50 hover:text-white transition"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleSaveRecipient} className="space-y-5 font-mono">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-white/40 uppercase tracking-widest">
                    TARGET_EMAIL_OVERRIDE
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-white/35">
                      <Mail className="h-4 w-4" />
                    </div>
                    <input
                      type="email"
                      required
                      value={localRecipient}
                      onChange={(e) => setLocalRecipient(e.target.value)}
                      placeholder="e.g. arveharshil@gmail.com"
                      className="block w-full pl-9 pr-3 py-2 bg-neutral-950 border border-white/15 rounded-none text-white text-xs uppercase focus:outline-none focus:border-white"
                    />
                  </div>
                  <p className="text-[9px] text-white/45 mt-2 leading-relaxed uppercase tracking-wider">
                    Ledger SMTP actions fallback dynamically to arveharshil@gmail.com. Insert override coordinates above.
                  </p>
                </div>

                <div className="flex gap-3 justify-end border-t border-white/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowRecipientModal(false)}
                    className="px-3.5 py-1.5 bg-neutral-900 border border-white/10 hover:bg-neutral-800 text-white/80 text-[10px] font-mono uppercase tracking-widest transition"
                  >
                    DISMISS
                  </button>
                  <button
                    type="submit"
                    className="px-4.5 py-1.5 bg-white text-black hover:bg-emerald-400 text-[10px] font-bold uppercase tracking-widest transition flex items-center gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5 text-black" />
                    <span>OVERRIDE_CONFIRM</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
