import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type z } from "zod";
import mongoose from "mongoose";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string[] | undefined>,
  ) {
    super(message);
  }
}

export function ok<T>(data: T, opts: { status?: number; meta?: Record<string, unknown> } = {}) {
  return NextResponse.json(
    { success: true, data, ...(opts.meta ? { meta: opts.meta } : {}) },
    { status: opts.status ?? 200 },
  );
}

export function fail(
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string[] | undefined>,
) {
  return NextResponse.json({ success: false, error: { code, message, ...(fields ? { fields } : {}) } }, { status });
}

/** Wraps a route handler so thrown errors become consistent JSON responses. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e: unknown) {
      if (e instanceof ApiError) return fail(e.status, e.code, e.message, e.fields);
      if (e instanceof ZodError) {
        return fail(400, "VALIDATION", "Please check the highlighted fields", e.flatten().fieldErrors);
      }
      const err = e as { code?: number; name?: string; message?: string };
      if (err?.code === 11000) return fail(409, "DUPLICATE", "A record with these details already exists");
      if (err?.name === "CastError" || err?.name === "ValidationError") {
        return fail(400, "VALIDATION", err.message ?? "Invalid data");
      }
      console.error(e);
      return fail(500, "SERVER_ERROR", "Something went wrong. Please try again.");
    }
  };
}

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "BAD_JSON", "Request body must be valid JSON");
  }
  return schema.parse(body);
}

export function assertId(id: string, label = "Record") {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, "NOT_FOUND", `${label} not found`);
}

export function notFound(label = "Record"): never {
  throw new ApiError(404, "NOT_FOUND", `${label} not found`);
}

export function forbidden(message = "You do not have access to this resource"): never {
  throw new ApiError(403, "FORBIDDEN", message);
}

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function paging(sp: URLSearchParams, allowed: string[], def = "-createdAt") {
  const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(sp.get("limit") ?? "10", 10) || 10));
  const raw = sp.get("sort") ?? def;
  const desc = raw.startsWith("-");
  const field = raw.replace(/^-/, "");
  const key = allowed.includes(field) ? field : def.replace(/^-/, "");
  return { page, limit, skip: (page - 1) * limit, sort: { [key]: desc ? -1 : 1 } as Record<string, 1 | -1> };
}

/** Tiny in-memory rate limiter (per server instance). Use Redis for multi-instance deployments. */
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    throw new ApiError(429, "RATE_LIMITED", "Too many attempts. Please wait a minute and try again.");
  }
  recent.push(now);
  hits.set(key, recent);
}
