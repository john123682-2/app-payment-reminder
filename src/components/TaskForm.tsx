import React, { useState } from "react";
import { Plus, User, FileText, Calendar, ShieldCheck, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface TaskFormProps {
  onAddTask: (name: string, task: string, dueDate: string) => Promise<boolean>;
}

export default function TaskForm({ onAddTask }: TaskFormProps) {
  const [name, setName] = useState("");
  const [task, setTask] = useState("");
  const [dueDate, setDueDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please specify reference name");
      return;
    }
    if (!task.trim()) {
      setError("Please describe ledger task requirements");
      return;
    }
    if (!dueDate) {
      setError("Please configure task due-date deadline");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const isSuccess = await onAddTask(name, task, dueDate);
      if (isSuccess) {
        setName("");
        setTask("");
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        setError("System failed to insert the task registry.");
      }
    } catch (err: any) {
      setError(err?.message || "Internal transmission network block error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-black rounded-none border border-white/10 p-6 md:p-8 max-w-2xl mx-auto relative overflow-hidden">
      
      {/* Decorative vertical background line */}
      <div className="absolute right-0 top-0 bottom-0 w-[1px] bg-white/5 pointer-events-none" />

      <div className="flex items-center gap-3 border-b border-white/10 pb-5 mb-8">
        <div className="p-2 bg-white text-black rounded-none">
          <ShieldCheck className="h-6 w-6" id="add-task-icon" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-widest font-mono" id="add-task-heading">
            [01 / Record Task Registry]
          </h2>
          <p className="text-[10px] text-white/50 uppercase tracking-wider font-mono mt-0.5">
            Synchronous Excel cell replication engine
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="p-3 text-xs text-red-400 bg-red-950/20 border border-red-900/40 rounded-none flex items-center gap-2 font-mono"
            >
              <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
              <span>ERR // {error.toUpperCase()}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="p-4 text-xs text-emerald-400 bg-emerald-950/20 border border-emerald-900/40 rounded-none flex items-center gap-3 font-mono"
            >
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
              <div>
                <p className="font-bold text-white uppercase tracking-wider">REGISTRY_COMMIT_OK</p>
                <p className="text-[10px] text-emerald-400/80 mt-0.5 uppercase tracking-wide">
                  Automated excel cellular mapping complete.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Person Name Input */}
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">
            01. Assignee Name / Owner
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/30">
              <User className="h-4 w-4" />
            </div>
            <input
              type="text"
              id="name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. AURASH ARSHIL"
              className="block w-full pl-10 pr-4 py-3 bg-black border border-white/15 rounded-none text-white text-sm placeholder-white/20 font-mono uppercase tracking-wide focus:outline-none focus:border-emerald-500 transition-all duration-150"
            />
          </div>
        </div>

        {/* Task Description Input */}
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">
            02. Task Description Requirements
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/30">
              <FileText className="h-4 w-4" />
            </div>
            <input
              type="text"
              id="task-input"
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="e.g. SECURE HARDWARE VAULTS AND AUDIT LOGS"
              className="block w-full pl-10 pr-4 py-3 bg-black border border-white/15 rounded-none text-white text-sm placeholder-white/20 font-mono uppercase tracking-wide focus:outline-none focus:border-emerald-500 transition-all duration-150"
            />
          </div>
        </div>

        {/* Due Date Input */}
        <div className="space-y-2">
          <label className="block text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">
            03. Due Date deadline
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/30">
              <Calendar className="h-4 w-4" />
            </div>
            <input
              type="date"
              id="due-date-input"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="block w-full pl-10 pr-4 py-3 bg-black border border-white/15 rounded-none text-white text-sm font-mono focus:outline-none focus:border-emerald-500 transition-all duration-150 color-scheme-dark"
            />
          </div>
        </div>

        {/* Submit button */}
        <button
          type="submit"
          id="btn-add-task-submit"
          disabled={loading}
          className="w-full mt-6 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-black font-black text-xs font-mono uppercase tracking-widest rounded-none transition-all duration-150 cursor-pointer shadow-md flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="h-4 w-4 rounded-full border-2 border-black/30 border-t-black animate-spin" />
          ) : (
            <>
              <Plus className="h-4 w-4 stroke-[3px]" />
              <span>COMMIT_TASK_AND_REPLICATE</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
