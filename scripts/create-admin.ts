/* Creates an admin without touching any other data.
   Usage: npm run create-admin -- "Full Name" admin@example.com "Password1" */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User";

async function main() {
  const [name, emailRaw, password] = process.argv.slice(2);
  if (!name || !emailRaw || !password) {
    console.log('Usage: npm run create-admin -- "Full Name" admin@example.com "Password1"');
    process.exit(1);
  }
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    console.error("The password needs at least 8 characters with a letter and a number.");
    process.exit(1);
  }
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Run: npm run setup");
  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "student_assignment_tracker",
    serverSelectionTimeoutMS: 8000,
  });
  await User.syncIndexes();
  const email = emailRaw.trim().toLowerCase();
  if (await User.exists({ email })) {
    console.error(`A user with ${email} already exists.`);
    process.exit(1);
  }
  await User.create({ name: name.trim(), email, password: await bcrypt.hash(password, 12), role: "admin" });
  console.log(`Admin created: ${email}`);
  await mongoose.disconnect();
}

main().catch((e: Error) => {
  console.error(e.name === "MongooseServerSelectionError" ? "Cannot reach MongoDB. Check MONGODB_URI in .env.local and that MongoDB is running." : e.message);
  process.exit(1);
});
