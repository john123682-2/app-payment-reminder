import React, { useState, useRef } from "react";
import { Download, Upload, AlertCircle, FileSpreadsheet, CheckCircle2, History, Trash2 } from "lucide-react";
import * as XLSX from "xlsx";
import { Task } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface NotificationCenterProps {
  tasks: Task[];
  onImportTasks: (imported: Task[]) => Promise<boolean>;
  onClearDatabase: () => Promise<boolean>;
}

export default function NotificationCenter({
  tasks,
  onImportTasks,
  onClearDatabase
}: NotificationCenterProps) {
  const [dragActive, setDragActive] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseAndImportExcel = (file: File) => {
    setIsLoading(true);
    setImportStatus(null);
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        const rawRows = XLSX.utils.sheet_to_json<any>(worksheet);

        if (rawRows.length === 0) {
          throw new Error("Specified Excel worksheet does not contain active rows.");
        }

        const mappedTasks: Task[] = rawRows.map((row, idx) => {
          const id = String(row["Task ID"] || row["ID"] || row["id"] || (idx + 1));
          const name = String(row["Name"] || row["name"] || row["Person Name"] || "Imported Assignee");
          const task = String(row["Task"] || row["Task Description"] || row["task"] || "Untitled Task description");
          const category = String(row["Category"] || row["category"] || "Add");
          const status = String(row["Status"] || row["status"] || "Pending");
          
          let dueDate = "2026-06-30";
          if (row["Due Date"] || row["dueDate"]) {
            dueDate = String(row["Due Date"] || row["dueDate"]);
          }
          let addedOn = new Date().toISOString().split("T")[0];
          if (row["Added On"] || row["addedOn"]) {
            addedOn = String(row["Added On"] || row["addedOn"]);
          }

          return { id, name, task, category, status, dueDate, addedOn };
        });

        const success = await onImportTasks(mappedTasks);
        if (success) {
          setImportStatus({
            type: "success",
            msg: `PARSED_OK: SUCCESSFULLY SYNCHRONIZED ${mappedTasks.length} NODES INTO DISK STORAGE LEDGER.`
          });
        } else {
          throw new Error("Local backend disk insertion returned validation error.");
        }
      } catch (err: any) {
        console.error(err);
        setImportStatus({
          type: "error",
          msg: `DECODE_FAIL: ${err.message || "Spreadsheet columns structure mismatch. Ensure headers are: Task ID, Name, Task, Category, Status, Due Date, Added On"}`
        });
      } finally {
        setIsLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      parseAndImportExcel(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      parseAndImportExcel(e.target.files[0]);
    }
  };

  const handleTriggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="bg-black rounded-none border border-white/10 p-6 md:p-8 max-w-xl mx-auto space-y-8 font-mono">
      
      {/* Excel Exponentiation Panel */}
      <div className="space-y-6">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-widest flex items-center gap-2">
            <FileSpreadsheet className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
            <span>[02 / Excel Sync Control]</span>
          </h2>
          <p className="text-[10px] text-white/50 uppercase tracking-wider mt-1 block">
            Direct physical cell pipeline manipulation console.
          </p>
        </div>

        {/* Live Export direct trigger style */}
        <div className="border border-white/10 bg-neutral-950 p-4 rounded-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-white uppercase tracking-wide">Backup Ledger Spreadsheet</p>
            <p className="text-[10px] text-white/40 mt-1 uppercase tracking-wider leading-relaxed">
              Compile and pull dynamic database state into <code className="bg-white/10 text-white px-1 py-0.5">tasks.xlsx</code>.
            </p>
          </div>
          
          <a
            href="/api/export-excel"
            id="btn-excel-export-download"
            className="px-4 py-2 bg-white text-black hover:bg-emerald-400 font-extrabold text-xs tracking-wider uppercase transition duration-150 flex items-center justify-center gap-2 cursor-pointer self-start sm:self-center"
          >
            <Download className="h-4 w-4" />
            <span>EXPORT_XLSX</span>
          </a>
        </div>

        {/* Excel Import Drag Area */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={handleTriggerFileSelect}
          className={`border border-dashed p-6 text-center transition-all duration-150 cursor-pointer flex flex-col items-center justify-center space-y-3 ${
            dragActive 
              ? "border-emerald-500 bg-emerald-950/20" 
              : "border-white/15 bg-neutral-950/20 hover:border-white hover:bg-zinc-950"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <Upload className={`h-8 w-8 ${dragActive ? "text-emerald-400 animate-bounce" : "text-white/30"}`} />
          
          <div>
            <p className="text-xs font-bold text-white uppercase tracking-wider">DRAG spreadsheet here</p>
            <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">
              or click to upload raw .xlsx file
            </p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {importStatus && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className={`p-3 text-[10px] uppercase tracking-wide rounded-none border flex items-start gap-2.5 leading-relaxed ${
                importStatus.type === "success"
                  ? "bg-emerald-950/20 text-emerald-400 border-emerald-900/40"
                  : "bg-red-950/20 text-red-400 border-red-900/40"
              }`}
            >
              {importStatus.type === "success" ? (
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
              )}
              <span>{importStatus.msg}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Database Resets panel */}
      <div className="border-t border-white/10 pt-6 space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-widest flex items-center gap-2">
          <History className="h-4 w-4 text-white/40" />
          <span>Storage Overwrite Privileges</span>
        </h3>
        <p className="text-[10px] text-white/40 uppercase tracking-widest leading-relaxed">
          Ledger contains exactly <strong>{tasks.length} live records</strong>. Destructive wipe cleans memory modules.
        </p>
        <button
          onClick={onClearDatabase}
          id="btn-clear-db"
          className="px-4 py-2 bg-red-950/20 text-red-400 hover:bg-red-900 hover:text-white border border-red-900/45 text-[10px] font-bold uppercase tracking-widest duration-150 transition-all flex items-center gap-2 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>TERMINATE_ALL_RECORDS</span>
        </button>
      </div>

    </div>
  );
}
