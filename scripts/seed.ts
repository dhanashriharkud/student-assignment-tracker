/* Demo data: run with `npm run seed` (needs MONGODB_URI in .env.local). WARNING: wipes all four collections. */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Assignment from "../models/Assignment";
import ClassModel from "../models/Class";
import Submission from "../models/Submission";
import User from "../models/User";

const DAY = 864e5;

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB || "student_assignment_tracker", serverSelectionTimeoutMS: 8000 });
  await Promise.all([User.deleteMany({}), ClassModel.deleteMany({}), Assignment.deleteMany({}), Submission.deleteMany({})]);
  // Drop indexes left over from older schema versions and create the current unique ones.
  await Promise.all([User.syncIndexes(), ClassModel.syncIndexes(), Assignment.syncIndexes(), Submission.syncIndexes()]);

  const hash = await bcrypt.hash("Password@123", 12);
  const adminHash = await bcrypt.hash("Admin@123", 12);

  await User.create({ name: "Admin User", email: "admin@school.test", password: adminHash, role: "admin" });
  const teachers = await User.create([
    { name: "Priya Kulkarni", email: "priya@school.test", password: hash, role: "teacher" },
    { name: "Rahul Deshmukh", email: "rahul@school.test", password: hash, role: "teacher" },
    { name: "Anita Joshi", email: "anita@school.test", password: hash, role: "teacher" },
  ]);

  const year = "2026-2027";
  await ClassModel.create([
    { className: "10", section: "A", academicYear: year, classTeacherId: teachers[0]._id },
    { className: "10", section: "B", academicYear: year, classTeacherId: teachers[1]._id },
    { className: "9", section: "A", academicYear: year, classTeacherId: teachers[2]._id },
  ]);

  const names = [
    "Aarav Patil", "Diya Shah", "Ishaan More", "Kavya Pawar", "Rohan Gaikwad", "Sneha Kale", "Vikram Shinde",
    "Meera Bhosale", "Arjun Jadhav", "Neha Chavan", "Om Salunkhe", "Tanvi Kamble", "Yash Mane", "Riya Sawant",
  ];
  const labels = ["10-A", "10-A", "10-A", "10-A", "10-B", "10-B", "10-B", "10-B", "9-A", "9-A", "9-A", "9-A", "10-A", "10-B"];
  const students = await User.create(
    names.map((name, i) => ({
      name,
      email: `${name.split(" ")[0]!.toLowerCase()}@student.test`,
      password: hash,
      role: "student" as const,
      className: labels[i],
      isActive: i !== 13,
    })),
  );

  const now = Date.now();
  const defs = [
    { title: "Algebra: Linear Equations", subject: "Mathematics", cls: "10-A", t: 0, due: -5, marks: 50 },
    { title: "Quadratic Word Problems", subject: "Mathematics", cls: "10-A", t: 0, due: 3, marks: 40 },
    { title: "Newton's Laws Lab Report", subject: "Physics", cls: "10-A", t: 1, due: -2, marks: 30 },
    { title: "Light and Reflection Notes", subject: "Physics", cls: "10-B", t: 1, due: 1, marks: 25 },
    { title: "Essay: My Hometown", subject: "English", cls: "10-B", t: 2, due: 6, marks: 20 },
    { title: "Grammar Worksheet 3", subject: "English", cls: "9-A", t: 2, due: -8, marks: 20 },
    { title: "Cell Structure Diagram", subject: "Biology", cls: "9-A", t: 2, due: 0.5, marks: 25 },
  ];
  const assignments = await Assignment.create(
    defs.map((d) => ({
      title: d.title,
      description: `Complete "${d.title}" and submit a clear, well-reasoned answer. Show your working where relevant.`,
      subject: d.subject,
      className: d.cls,
      teacherId: teachers[d.t]!._id,
      dueDate: new Date(now + d.due * DAY),
      totalMarks: d.marks,
    })),
  );

  const feedback = ["Good work, keep it up.", "Clear reasoning; show more steps.", "Excellent effort!", "Needs more detail in part 2."];
  const subs: Record<string, unknown>[] = [];
  for (const a of assignments) {
    const classmates = students.filter((s) => s.className === a.className && s.isActive);
    classmates.forEach((st, i) => {
      if (i === classmates.length - 1 && a.dueDate.getTime() > now) return; // leave one pending
      const graded = a.dueDate.getTime() < now && i % 3 !== 2;
      subs.push({
        assignmentId: a._id,
        studentId: st._id,
        answer: `Answer by ${st.name} for "${a.title}". This is sample seeded content for demonstration.`,
        submittedAt: new Date(a.dueDate.getTime() - (1 + (i % 3)) * DAY * 0.5),
        status: graded ? "graded" : "submitted",
        ...(graded
          ? {
              marksObtained: Math.max(0, Math.min(a.totalMarks, Math.round(a.totalMarks * (0.55 + ((i * 7) % 40) / 100)))),
              teacherFeedback: feedback[i % feedback.length],
            }
          : {}),
      });
    });
  }
  await Submission.create(subs);

  console.log(`Seeded: 1 admin, ${teachers.length} teachers, ${students.length} students, 3 classes, ${assignments.length} assignments, ${subs.length} submissions.`);
  console.log("Logins -> admin@school.test / Admin@123 | priya@school.test / Password@123 | aarav@student.test / Password@123");
  await mongoose.disconnect();
}

main().catch((e: Error) => {
  console.error(e.name === "MongooseServerSelectionError" ? "Cannot reach MongoDB. Check MONGODB_URI in .env.local and that MongoDB is running (or use a MongoDB Atlas connection string)." : e);
  process.exit(1);
});
