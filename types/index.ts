export type Role = "admin" | "teacher" | "student";
export type SubmissionStatus = "submitted" | "graded";

export interface Meta {
  page: number;
  limit: number;
  total: number;
}

export interface UserDTO {
  _id: string;
  name: string;
  email: string;
  role: Role;
  className?: string;
  isActive: boolean;
  createdAt: string;
  performance?: StudentPerformance;
}

export interface ClassDTO {
  _id: string;
  className: string;
  section: string;
  label: string;
  academicYear: string;
  classTeacherId?: { _id: string; name: string } | string | null;
  studentCount?: number;
}

export interface SubmissionBrief {
  _id: string;
  assignmentId: string;
  status: SubmissionStatus;
  submittedAt: string;
  marksObtained?: number;
  teacherFeedback?: string;
  answer?: string;
}

export interface AssignmentDTO {
  _id: string;
  title: string;
  description: string;
  subject: string;
  className: string;
  teacherId: { _id: string; name: string } | string;
  dueDate: string;
  totalMarks: number;
  createdAt: string;
  submission?: SubmissionBrief | null;
  counts?: { total: number; graded: number; students: number };
}

export interface SubmissionDTO {
  _id: string;
  assignmentId: AssignmentDTO | string;
  studentId: { _id: string; name: string; email: string; className?: string } | string;
  answer: string;
  submittedAt: string;
  status: SubmissionStatus;
  marksObtained?: number;
  teacherFeedback?: string;
  updatedAt: string;
}

export interface HistoryItem {
  id: string;
  assignmentId: string;
  title: string;
  subject: string;
  marks: number;
  total: number;
  percent: number;
  submittedAt: string;
  feedback?: string;
}

export interface StudentPerformance {
  gradedCount: number;
  avgPercent: number;
  history: HistoryItem[];
  bySubject: { subject: string; avg: number }[];
}

export interface Activity {
  id: string;
  type: "user" | "assignment" | "submission";
  text: string;
  at: string;
}
