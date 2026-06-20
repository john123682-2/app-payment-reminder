export interface Task {
  id: string;
  name: string;
  task: string;
  category: string; // "Add" | "Follow-up"
  status: string; // "Pending" | "Done"
  dueDate: string;
  addedOn: string;
}

export interface EmailLog {
  id: string;
  timestamp: string;
  taskName: string;
  recipient: string;
  status: "Success" | "Failed";
  message?: string;
}
