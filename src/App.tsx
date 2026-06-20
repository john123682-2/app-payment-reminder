import React, { useState, useEffect } from "react";
import { Task } from "./types";
import TaskForm from "./components/TaskForm";
import TaskTable from "./components/TaskTable";
import NotificationCenter from "./components/NotificationCenter";
import { 
  ShieldCheck, 
  FileSpreadsheet, 
  Plus, 
  Layers, 
  Clock, 
  Database, 
  RefreshCw,
  MailWarning
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTab, setActiveTab] = useState<"add" | "followup" | "pending" | "records" | "sync">("add");
  const [loading, setLoading] = useState(true);
  const [errorHeader, setErrorHeader] = useState("");
  
  // Recipient state - Defaulting to user email from Python app
  const [defaultRecipient, setDefaultRecipient] = useState("arveharshil@gmail.com");
  
  // Real-time local clock presentation
  const [currentTime, setCurrentTime] = useState("");

  const fetchTasks = async () => {
    setLoading(true);
    setErrorHeader("");
    try {
      const response = await fetch("/api/tasks");
      if (!response.ok) {
        throw new Error("Could not retrieve tasks ledger from central node.");
      }
      const data = await response.json();
      setTasks(data);
    } catch (err: any) {
      console.error(err);
      setErrorHeader("Offline mode or sync delay. Retrying connection...");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();

    // Clock updater
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString("en-US", { hour12: false }));
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);

    return () => clearInterval(timer);
  }, []);

  // Operation 1 - Add brand new task
  const handleAddTask = async (name: string, taskDesc: string, dueDate: string): Promise<boolean> => {
    let nextId = "1";
    if (tasks.length > 0) {
      const ids = tasks.map((t) => Number(t.id)).filter((num) => !isNaN(num));
      if (ids.length > 0) {
        nextId = String(Math.max(...ids) + 1);
      } else {
        nextId = String(tasks.length + 1);
      }
    }

    const newTask: Task = {
      id: nextId,
      name,
      task: taskDesc,
      category: "Add",
      status: "Pending",
      dueDate,
      addedOn: new Date().toISOString().split("T")[0],
    };

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTask),
      });

      if (!response.ok) throw new Error("Task registration insertion rejected.");
      await fetchTasks();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Operation 2 - Modify properties (status, category) & trigger automated email with PDF
  const handleStatusChange = async (
    id: string,
    newStatus: string,
    newCategory: string,
    actionName: string,
    recipient: string,
    pdfBase64: string
  ): Promise<boolean> => {
    const originalTask = tasks.find((t) => String(t.id) === String(id));
    if (!originalTask) return false;

    const updatedTask: Task = {
      ...originalTask,
      status: newStatus,
      category: newCategory,
    };

    try {
      const dbResponse = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedTask),
      });

      if (!dbResponse.ok) throw new Error("Failed to write revised ledger line.");

      await fetchTasks();

      const emailResponse = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient,
          task: updatedTask,
          pdfBase64,
          actionName,
        }),
      });

      return emailResponse.ok;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Operation 3 - Email Receipt directly on-demand
  const handleSendEmailOnly = async (
    task: Task,
    actionName: string,
    recipient: string,
    pdfBase64: string
  ): Promise<boolean> => {
    try {
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient,
          task,
          pdfBase64,
          actionName,
        }),
      });
      return response.ok;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Operation 4 - Bulk Excel sheet import seed
  const handleImportTasks = async (imported: Task[]): Promise<boolean> => {
    try {
      const response = await fetch("/api/tasks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(imported),
      });
      if (!response.ok) throw new Error("Import batch save rejected.");
      await fetchTasks();
      return true;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Operation 5 - Reset entire list of tasks
  const handleClearDatabase = async (): Promise<boolean> => {
    const approve = window.confirm("Are you absolutely sure you want to clear the entire tasks database?");
    if (!approve) return false;
    
    try {
      const response = await fetch("/api/tasks/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([]),
      });
      if (response.ok) {
        setTasks([]);
        return true;
      }
      return false;
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  // Safe padded length generator for Watermark list count e.g. "04"
  const getTasksStringLength = () => {
    if (tasks.length < 10) return `0${tasks.length}`;
    return String(tasks.length);
  };

  return (
    <div className="min-h-screen bg-black text-white antialiased font-sans flex flex-col selection:bg-emerald-500 selection:text-black">
      
      {/* 80px High Contrast Theme Header */}
      <header className="h-20 border-b border-white/10 flex items-center justify-between px-6 md:px-10 shrink-0 bg-black z-50">
        <div className="flex items-center gap-3">
          <div className="p-1 px-2.5 bg-emerald-500 text-black font-extrabold text-xs tracking-widest font-mono uppercase">
            PINNACLE
          </div>
          <div className="text-white text-xs tracking-widest font-mono uppercase font-bold leading-none hidden sm:block">
            SAFE SYSTEM // 024
          </div>
        </div>

        {/* Minimal Nav / Tab links */}
        <nav className="flex items-center gap-6 md:gap-8">
          <button
            onClick={() => setActiveTab("add")}
            className={`text-xxs uppercase tracking-widest font-bold font-mono transition-all duration-150 cursor-pointer ${
              activeTab === "add" ? "text-emerald-400" : "text-white/50 hover:text-white"
            }`}
          >
            01/Add
          </button>
          
          <button
            onClick={() => setActiveTab("followup")}
            className={`text-xxs uppercase tracking-widest font-bold font-mono transition-all duration-150 cursor-pointer ${
              activeTab === "followup" ? "text-emerald-400" : "text-white/50 hover:text-white"
            }`}
          >
            02/Follow-up
          </button>

          <button
            onClick={() => setActiveTab("pending")}
            className={`text-xxs uppercase tracking-widest font-bold font-mono transition-all duration-150 cursor-pointer ${
              activeTab === "pending" ? "text-emerald-400" : "text-white/50 hover:text-white"
            }`}
          >
            03/Pending
          </button>

          <button
            onClick={() => setActiveTab("records")}
            className={`text-xxs uppercase tracking-widest font-bold font-mono transition-all duration-150 cursor-pointer ${
              activeTab === "records" ? "text-emerald-400" : "text-white/50 hover:text-white"
            }`}
          >
            04/Database
          </button>

          <button
            onClick={() => setActiveTab("sync")}
            className={`text-xxs uppercase tracking-widest font-bold font-mono transition-all duration-150 cursor-pointer ${
              activeTab === "sync" ? "text-emerald-400" : "text-white/50 hover:text-white"
            }`}
          >
            05/Sync
          </button>
        </nav>
      </header>

      {/* Global Connection / Sync alert system */}
      <AnimatePresence>
        {errorHeader && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-amber-500 text-black px-6 py-2 flex items-center justify-between text-xs font-mono font-bold tracking-tight"
          >
            <div className="flex items-center gap-2">
              <MailWarning className="h-4 w-4 shrink-0" />
              <span>{errorHeader.toUpperCase()}</span>
            </div>
            <button 
              onClick={fetchTasks} 
              className="underline flex items-center gap-1 hover:text-white"
            >
              <RefreshCw className="h-3 w-3 animate-spin" />
              <span>FORCE_SYNC</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Combined Side Rail + Main Content Canvas */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Structural Left Aside Rail */}
        <aside className="w-full md:w-20 border-b md:border-b-0 md:border-r border-white/10 flex md:flex-col items-center justify-between md:justify-start pt-4 pb-4 md:pt-12 md:pb-12 px-6 md:px-0 bg-black shrink-0">
          <div className="md:writing-mode-vertical md:rotate-180 font-mono text-[10px] uppercase font-black tracking-widest text-white/30 whitespace-nowrap">
            PINNACLE_ACTIVE_LOGS // LATEST
          </div>
          
          <div className="hidden md:flex flex-col items-center gap-4 mt-auto">
            <span className="text-[10px] font-mono font-bold text-emerald-500">SYS_OK</span>
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
          </div>
        </aside>

        {/* Content canvas with watermarks and grid accent lines */}
        <section className="flex-1 p-6 md:p-12 lg:p-16 relative flex flex-col overflow-y-auto">
          
          {/* Accent horizontal line */}
          <div className="absolute left-12 top-20 w-16 h-[1.5px] bg-emerald-500 pointer-events-none" />
          
          {/* Dynamic background watermark numeral display */}
          <div className="absolute right-6 top-12 font-black text-[120px] md:text-[240px] select-none text-white/[0.025] uppercase tracking-tighter leading-none pointer-events-none font-sans">
            {getTasksStringLength()}
          </div>

          {/* Bold Header block */}
          <div className="mb-14 pt-8">
            <div className="flex justify-between items-end font-mono text-xs uppercase tracking-widest text-white/40 mb-3 max-w-4xl">
              <div>Ref. Safe://88-024</div>
              <div>LOC. CLOUD WORKSPACE // UTC</div>
            </div>
            
            <h1 className="text-5xl md:text-8xl font-black tracking-tighter uppercase leading-none select-text">
              Pinnacle
            </h1>
            <h1 className="text-5xl md:text-8xl font-black tracking-tighter uppercase leading-none outline-text select-text mt-1">
              Safe Ledger
            </h1>
          </div>

          {/* Quick Stats banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-white/10 py-5 mb-10 max-w-4xl">
            <div>
              <p className="text-[10px] font-bold text-white/50 font-mono uppercase tracking-wider">Total Ledger Tasks</p>
              <p className="text-lg font-black font-mono text-white mt-1">{tasks.length} SECURED</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-white/50 font-mono uppercase tracking-wider">Pending</p>
              <p className="text-lg font-black font-mono text-amber-500 mt-1">
                {tasks.filter(t => t.status === "Pending").length} QUEUED
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-white/50 font-mono uppercase tracking-wider">Completed / Done</p>
              <p className="text-lg font-black font-mono text-emerald-500 mt-1">
                {tasks.filter(t => t.status === "Done").length} ARCHIVED
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-white/50 font-mono uppercase tracking-wider">Local Time</p>
              <p className="text-sm font-black font-mono text-white mt-1.5 max-w-[120px] truncate">
                {currentTime.split(",")[1] || currentTime}
              </p>
            </div>
          </div>

          {/* Central Workflow Tab Render Canvas */}
          <div className="flex-1 max-w-4xl w-full z-10">
            {loading ? (
              <div className="py-24 text-center flex flex-col items-center justify-center gap-3">
                <div className="h-10 w-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
                <p className="text-xs font-semibold text-white/50 font-mono uppercase tracking-widest mt-2">
                  Querying Hardware Vault Logs...
                </p>
              </div>
            ) : (
              <div className="h-full">
                <AnimatePresence mode="wait">
                  {activeTab === "add" && (
                    <motion.div
                      key="add-view"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <TaskForm onAddTask={handleAddTask} />
                    </motion.div>
                  )}

                  {activeTab === "followup" && (
                    <motion.div
                      key="followup-view"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <TaskTable 
                        tasks={tasks} 
                        viewMode="followup"
                        onStatusChange={handleStatusChange}
                        onSendEmailOnly={handleSendEmailOnly}
                        defaultRecipient={defaultRecipient}
                        onSetDefaultRecipient={setDefaultRecipient}
                      />
                    </motion.div>
                  )}

                  {activeTab === "pending" && (
                    <motion.div
                      key="pending-view"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <TaskTable 
                        tasks={tasks} 
                        viewMode="pending"
                        onStatusChange={handleStatusChange}
                        onSendEmailOnly={handleSendEmailOnly}
                        defaultRecipient={defaultRecipient}
                        onSetDefaultRecipient={setDefaultRecipient}
                      />
                    </motion.div>
                  )}

                  {activeTab === "records" && (
                    <motion.div
                      key="records-view"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <div className="space-y-6">
                        <div className="border border-white/10 bg-zinc-950/40 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                          <div>
                            <h2 className="text-sm font-black font-mono uppercase tracking-wider text-white">
                              Raw Database Table Sync
                            </h2>
                            <p className="text-xxs text-white/50 mt-1 leading-relaxed">
                              Each row has direct correspondence with cells in <code className="bg-white/10 px-1 py-0.5 rounded text-white font-mono">tasks.xlsx</code>.
                            </p>
                          </div>

                          <a
                            href="/api/export-excel"
                            className="px-4 py-2 bg-white text-black font-bold text-xs font-mono uppercase hover:bg-emerald-400 hover:text-black transition duration-150 inline-flex items-center gap-2 self-start sm:self-center"
                          >
                            <FileSpreadsheet className="h-4 w-4" />
                            <span>Export XLSX file</span>
                          </a>
                        </div>

                        <TaskTable 
                          tasks={tasks} 
                          viewMode="all"
                          onStatusChange={handleStatusChange}
                          onSendEmailOnly={handleSendEmailOnly}
                          defaultRecipient={defaultRecipient}
                          onSetDefaultRecipient={setDefaultRecipient}
                        />
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "sync" && (
                    <motion.div
                      key="sync-view"
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <NotificationCenter 
                        tasks={tasks}
                        onImportTasks={handleImportTasks}
                        onClearDatabase={handleClearDatabase}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Modernist Footer split grid columns matching theme spec */}
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-white/10 pt-10 max-w-4xl relative z-10 bg-black/60">
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">01 / INTEGRITY</h3>
              <p className="text-xs text-white/75 leading-relaxed font-sans">
                Real-time on-demand synchronization with genuine Excel binary encoders on the cloud container core.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">02 / COMPLIANCE</h3>
              <p className="text-xs text-white/75 leading-relaxed font-sans">
                Instantly generates high-fidelity corporate receipt documents in PDF, ready for financial audit checks.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-widest font-mono">03 / TRANSLATION</h3>
              <p className="text-xs text-white/75 leading-relaxed font-sans">
                Secured SMTP alerts trigger prompt deliveries on revised statuses, routing straight to administrative emails.
              </p>
            </div>
          </div>

        </section>

      </div>

      {/* Corporate low-profile system footer */}
      <footer className="h-12 border-t border-white/10 bg-black flex items-center justify-center shrink-0">
        <p className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
          PINNACLE_SAFE_SYSTEM // WEB CONSOLE // ALL RIGHTS LOGGED 2026
        </p>
      </footer>

    </div>
  );
}
