import express from "express";
import path from "path";
import fs from "fs";
import nodemailer from "nodemailer";
import * as XLSX from "xlsx";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DATA_DIR = path.join(__dirname, "data");
const TASKS_FILE = path.join(DATA_DIR, "tasks.json");

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial default tasks if none exist
const DEFAULT_TASKS = [
  {
    id: "1",
    name: "Harshil",
    task: "Review Pinnacle Safes Security Audit",
    category: "Add",
    status: "Pending",
    dueDate: "2026-06-25",
    addedOn: "2026-06-20",
  },
  {
    id: "2",
    name: "Aurash Arshil",
    task: "Integrate automatic email triggers on database revisions",
    category: "Follow-up",
    status: "Pending",
    dueDate: "2026-06-28",
    addedOn: "2026-06-20",
  }
];

// Helper to read tasks
function getTasks(): any[] {
  if (!fs.existsSync(TASKS_FILE)) {
    fs.writeFileSync(TASKS_FILE, JSON.stringify(DEFAULT_TASKS, null, 2), "utf8");
    return DEFAULT_TASKS;
  }
  try {
    const raw = fs.readFileSync(TASKS_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading tasks file:", err);
    return DEFAULT_TASKS;
  }
}

// Helper to write tasks
function saveTasks(tasks: any[]) {
  fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), "utf8");
}

async function startServer() {
  const app = express();

  // Middleware to support base64 PDFs
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // --- API ROUTES ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Get current tasks
  app.get("/api/tasks", (req, res) => {
    res.json(getTasks());
  });

  // Save/Update tasks
  app.post("/api/tasks", (req, res) => {
    const taskData = req.body;
    if (!taskData || !taskData.id) {
      return res.status(400).json({ error: "Invalid task data or missing task ID" });
    }

    const tasks = getTasks();
    const existingIndex = tasks.findIndex((t) => String(t.id) === String(taskData.id));

    if (existingIndex > -1) {
      tasks[existingIndex] = { ...tasks[existingIndex], ...taskData };
    } else {
      tasks.push(taskData);
    }

    saveTasks(tasks);
    res.json({ success: true, task: taskData });
  });

  // Import / write many tasks (e.g. from excel import)
  app.post("/api/tasks/import", (req, res) => {
    const importedTasks = req.body;
    if (!Array.isArray(importedTasks)) {
      return res.status(400).json({ error: "Import data must be an array of tasks" });
    }
    saveTasks(importedTasks);
    res.json({ success: true, count: importedTasks.length });
  });

  // Download real XLSX file representation
  app.get("/api/export-excel", (req, res) => {
    const tasks = getTasks();
    
    // Structure Excel rows: "Task ID", "Name", "Task", "Category", "Status", "Due Date", "Added On"
    const workbookData = tasks.map((t) => ({
      "Task ID": t.id,
      "Name": t.name,
      "Task": t.task,
      "Category": t.category,
      "Status": t.status,
      "Due Date": t.dueDate,
      "Added On": t.addedOn,
    }));

    const worksheet = XLSX.utils.json_to_sheet(workbookData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Tasks");
    
    // Get binary buffer
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    res.setHeader("Content-Disposition", "attachment; filename=tasks.xlsx");
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.send(buffer);
  });

  // Send Email with PDF attachment via SMTP
  app.post("/api/send-email", async (req, res) => {
    const { recipient, task, pdfBase64, statusText, actionName } = req.body;

    if (!recipient || !task) {
      return res.status(400).json({ error: "Missing recipient email or task details" });
    }

    const taskName = task.task || "Untitled Task";
    const personName = task.name || "Task Assignee";
    const status = task.status || "Pending";

    // Grab credentials from env, or fallback to the provided python code's secure details
    const smtpUser = process.env.SMTP_USER || "pinnaclesafe8@gmail.com";
    const smtpPass = process.env.SMTP_PASS || "ypjevukkgaeschsr";

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const subjectContent = `Task Update Alert [${actionName || "Notification"}] - ${taskName}`;
    const bodyText = `Dear ${personName},\n\nThe status of your task has been updated to '${status}' during an action: "${actionName || 'Status Revision'}".\n\nTask Details:\n- Task ID: ${task.id}\n- Task Name: ${taskName}\n- Category: ${task.category}\n- Due Date: ${task.dueDate}\n- Added On: ${task.addedOn}\n\nPlease find the attached official PDF receipt.\n\nBest regards,\nPinnacle Safe Task Manager System`;

    const mailOptions: {
      from: string;
      to: string;
      subject: string;
      text: string;
      attachments?: { filename: string; content: Buffer; contentType: string }[];
    } = {
      from: `Pinnacle Safe <${smtpUser}>`,
      to: recipient,
      subject: subjectContent,
      text: bodyText,
    };

    if (pdfBase64) {
      try {
        const cleanBase64 = pdfBase64.replace(/^data:application\/pdf;base64,/, "");
        const pdfBuffer = Buffer.from(cleanBase64, "base64");
        mailOptions.attachments = [
          {
            filename: `Task_${task.id}_Report.pdf`,
            content: pdfBuffer,
            contentType: "application/pdf"
          }
        ];
      } catch (err: any) {
        console.error("Failed to parse base64 PDF:", err);
      }
    }

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log("Email sent successfully:", info.response);
      return res.json({ success: true, message: "Email sent with report", info: info.response });
    } catch (err: any) {
      console.error("Email delivery failed:", err);
      // Let's return a friendly error so the client can log it, but also show simulated success if wanted.
      return res.status(500).json({
        success: false,
        error: err.message || "Failed to deliver email"
      });
    }
  });

  // --- VITE DEV / PRODUCTION INTEGRATION ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Fatal server start error:", err);
});
