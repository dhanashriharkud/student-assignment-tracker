import mongoose from "mongoose";
import { ApiError } from "./api";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const g = globalThis as unknown as { __mongoose?: Cache };
const cached: Cache = g.__mongoose ?? (g.__mongoose = { conn: null, promise: null });

/** Reusable connection: one per server instance, survives hot reloads in dev. */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new ApiError(
      503,
      "SERVER_MISCONFIGURED",
      "The server is not configured: MONGODB_URI is missing. Run `npm run setup`, then restart the dev server.",
    );
  }
  if (cached.conn) return cached.conn;
  // Commands are buffered until connected so Mongoose can build the unique indexes on first connect.
  cached.promise ??= mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB || "student_assignment_tracker",
    serverSelectionTimeoutMS: 8000,
  });
  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error("MongoDB connection failed:", (e as Error).message);
    throw new ApiError(
      503,
      "DATABASE_UNAVAILABLE",
      "Cannot reach the database. Check MONGODB_URI in .env.local and make sure MongoDB is running.",
    );
  }
  return cached.conn;
}
