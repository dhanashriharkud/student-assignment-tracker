// Creates .env.local on first run so `npm run dev` and `npm run seed` work out of the box.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("../.env.local", import.meta.url));

if (!existsSync(file)) {
  const lines = [
    "# Created automatically by scripts/setup.mjs. Never commit this file.",
    "# Local MongoDB. For MongoDB Atlas, paste your connection string here instead.",
    "MONGODB_URI=mongodb://127.0.0.1:27017",
    "MONGODB_DB=student_assignment_tracker",
    `JWT_SECRET=${randomBytes(48).toString("base64url")}`,
    "REQUIRE_TEACHER_APPROVAL=false",
    "",
  ];
  writeFileSync(file, lines.join("\n"));
  console.log("\n[setup] Created .env.local with a random JWT_SECRET.");
  console.log("[setup] MONGODB_URI points to a local MongoDB (mongodb://127.0.0.1:27017).");
  console.log("[setup] Using MongoDB Atlas? Paste its connection string into MONGODB_URI in .env.local and restart.\n");
} else {
  const text = readFileSync(file, "utf8");
  const get = (key) => text.match(new RegExp(`^${key}=(.*)$`, "m"))?.[1]?.trim() ?? "";
  const problems = [];
  if (!get("MONGODB_URI")) problems.push("MONGODB_URI is empty");
  if (get("JWT_SECRET").length < 32) problems.push("JWT_SECRET must be at least 32 characters");
  if (problems.length) console.warn(`\n[setup] Please fix .env.local: ${problems.join("; ")}.\n`);
}
