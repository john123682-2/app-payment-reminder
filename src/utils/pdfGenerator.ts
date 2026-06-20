import { jsPDF } from "jspdf";
import { Task } from "../types";

export const generateTaskPDF = (task: Task, actionName: string = "Status Update"): jsPDF => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // A4 size: 210mm x 297mm
  const margin = 20;
  let y = 25;

  // Header background accent bar (Elegant Corporate Emerald Dark)
  doc.setFillColor(6, 95, 70); // deep emerald tone
  doc.rect(0, 0, 210, 38, "F");

  // Title text left-aligned inside emerald bar
  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(22);
  doc.text("PINNACLE SAFE", margin, y - 5);
  
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(209, 250, 229); // light green
  doc.text("Institutional Grade Safe Systems & Client task ledger", margin, y + 2);

  // Document details right-aligned
  doc.setTextColor(255, 255, 255);
  doc.setFont("Helvetica", "italic");
  doc.setFontSize(9);
  doc.text(`RECEIPT: #${task.id}`, 210 - margin - 35, y - 5);
  doc.text(`Generated: ${new Date().toISOString().split('T')[0]}`, 210 - margin - 35, y + 2);

  y = 48;

  // Action status banner
  doc.setFillColor(243, 244, 246); // light gray
  doc.rect(margin, y, 210 - (margin * 2), 12, "F");
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39); // charcoal
  doc.text(`LEDGER ACTION: ${actionName.toUpperCase()}`, margin + 4, y + 8);

  // Status badge on the right of the status banner
  const isDone = task.status === "Done";
  if (isDone) {
    doc.setFillColor(16, 185, 129); // green status
    doc.setTextColor(255, 255, 255);
  } else {
    doc.setFillColor(245, 158, 11); // orange status
    doc.setTextColor(255, 255, 255);
  }
  doc.rect(155, y + 2.5, 30, 7, "F");
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.text(task.status.toUpperCase(), 155 + (30 - doc.getTextWidth(task.status.toUpperCase())) / 2, y + 7.5);

  y += 24;

  // Task Ledger Detail Grid Title
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(6, 95, 70); // Deep Emerald
  doc.text("Task Ledger Entry Details", margin, y);
  
  // Underline bar
  doc.setDrawColor(209, 250, 229);
  doc.setLineWidth(0.5);
  doc.line(margin, y + 2, 210 - margin, y + 2);

  y += 10;

  // Table grid values
  const labels = [
    { name: "Task ID Reference", val: String(task.id) },
    { name: "Assignee / Person Name", val: String(task.name) },
    { name: "Task Description", val: String(task.task) },
    { name: "Active Category Workflow", val: String(task.category) },
    { name: "Current Status", val: String(task.status) },
    { name: "Target Due Date", val: String(task.dueDate) },
    { name: "System Insertion Date", val: String(task.addedOn) },
  ];

  doc.setFontSize(10);
  labels.forEach((row, index) => {
    // Alternating light backgrounds
    if (index % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(margin, y - 4.5, 210 - (margin * 2), 7.5, "F");
    }

    // Border line at the bottom
    doc.setDrawColor(243, 244, 246);
    doc.setLineWidth(0.3);
    doc.line(margin, y + 3, 210 - margin, y + 3);

    // Label column
    doc.setFont("Helvetica", "bold");
    doc.setTextColor(75, 85, 99);
    doc.text(row.name, margin + 4, y);

    // Value column
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(17, 24, 39);
    // Wrap task desc if too long
    const valText = doc.splitTextToSize(row.val, 100);
    doc.text(valText, margin + 65, y);
    
    // Increment y based on lines height
    y += (valText.length > 1 ? valText.length * 4.5 : 8.5);
  });

  y += 15;

  // Footer notes section
  doc.setFillColor(252, 253, 253);
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.rect(margin, y, 210 - (margin * 2), 22, "FD");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(31, 41, 55);
  doc.text("Pinnacle Safe Audit Verification Statement:", margin + 4, y + 6);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text("This task report represents a verified entry in the Pinnacle Safe Task Ledger system, automatically", margin + 4, y + 11);
  doc.text("synchronized. This report is issued as proof of action and automatically logged for compliance audits.", margin + 4, y + 15);

  // Bottom Footer
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text("Pinnacle Safe Inc. • Live Excel Synchronization Ledger System • Confidential Document", 105 - (doc.getTextWidth("Pinnacle Safe Inc. • Live Excel Synchronization Ledger System • Confidential Document") / 2), 282);

  return doc;
};
