import { z } from "zod";

const name = z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long");
const email = z.string().trim().toLowerCase().email("Enter a valid email address");
export const passwordRule = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/\d/, "Include at least one number");
const classLabel = z.string().trim().min(1, "Select a class");
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

// ---------- Auth ----------
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});
export type LoginInput = z.infer<typeof loginSchema>;

const registerBase = z.object({
  name,
  email,
  password: passwordRule,
  role: z.enum(["student", "teacher"]),
  className: z.string().trim().optional(),
});
export const registerSchema = registerBase.refine((d) => d.role !== "student" || !!d.className, {
  message: "Select your class",
  path: ["className"],
});
export const registerFormSchema = registerBase
  .extend({ confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] })
  .refine((d) => d.role !== "student" || !!d.className, { message: "Select your class", path: ["className"] });
export type RegisterFormInput = z.infer<typeof registerFormSchema>;

// ---------- Users (admin) ----------
export const userCreateSchema = z
  .object({
    name,
    email,
    password: passwordRule,
    role: z.enum(["student", "teacher"]),
    className: z.string().trim().optional(),
    isActive: z.boolean().default(true),
  })
  .refine((d) => d.role !== "student" || !!d.className, { message: "Select a class", path: ["className"] });

export const userUpdateSchema = z.object({
  name: name.optional(),
  email: email.optional(),
  password: passwordRule.optional(),
  currentPassword: z.string().optional(),
  className: z.string().trim().optional(),
  isActive: z.boolean().optional(),
});

export const userFormSchema = z.object({
  name,
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().optional(),
  className: z.string().optional(),
  isActive: z.boolean(),
});
export type UserFormInput = z.infer<typeof userFormSchema>;

// ---------- Classes ----------
export const classSchema = z.object({
  className: z.string().trim().min(1, "Enter a class (for example 10)").max(20),
  section: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{1,3}$/, "Section: 1 to 3 letters or digits"),
  classTeacherId: objectId.optional().or(z.literal("")).nullable(),
  academicYear: z.string().trim().regex(/^\d{4}-\d{4}$/, "Use the format 2026-2027"),
});
export type ClassInput = z.infer<typeof classSchema>;

// ---------- Assignments ----------
const assignmentFields = {
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120, "Title is too long"),
  description: z.string().trim().min(1, "Add a description").max(5000, "Description is too long"),
  subject: z.string().trim().min(1, "Enter a subject").max(60),
  className: classLabel,
  totalMarks: z.coerce.number({ invalid_type_error: "Enter total marks" }).int("Whole numbers only").min(1).max(1000),
};

export const assignmentCreateSchema = z.object({
  ...assignmentFields,
  dueDate: z.coerce.date({ invalid_type_error: "Choose a deadline" }).refine((d) => d.getTime() > Date.now(), {
    message: "Deadline must be in the future",
  }),
});
export const assignmentUpdateSchema = z.object({
  ...assignmentFields,
  dueDate: z.coerce.date({ invalid_type_error: "Choose a deadline" }),
});

/** Client-side form (deadline stays a string from <input type="datetime-local">). */
export const assignmentFormSchema = z.object({
  ...assignmentFields,
  totalMarks: z.number({ invalid_type_error: "Enter total marks" }).int("Whole numbers only").min(1).max(1000),
  dueDate: z.string().min(1, "Choose a deadline"),
});
export type AssignmentFormInput = z.infer<typeof assignmentFormSchema>;

// ---------- Submissions ----------
export const submissionCreateSchema = z.object({
  assignmentId: objectId,
  answer: z.string().trim().min(1, "Write your answer before submitting").max(10000, "Answer is too long"),
});
export const answerUpdateSchema = z.object({
  answer: z.string().trim().min(1, "Answer cannot be empty").max(10000),
});
export const gradeSchema = z.object({
  marksObtained: z.coerce.number({ invalid_type_error: "Enter marks" }).min(0, "Marks cannot be negative"),
  teacherFeedback: z.string().trim().max(2000, "Feedback is too long").optional().default(""),
});
export const gradeFormSchema = z.object({
  marksObtained: z.number({ invalid_type_error: "Enter marks" }).min(0, "Marks cannot be negative"),
  teacherFeedback: z.string().trim().max(2000, "Feedback is too long"),
});
export type GradeFormInput = z.infer<typeof gradeFormSchema>;
export const answerFormSchema = z.object({
  answer: z.string().trim().min(1, "Write your answer before submitting").max(10000, "Answer is too long"),
});
export type AnswerFormInput = z.infer<typeof answerFormSchema>;
