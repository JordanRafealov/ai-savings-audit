import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";

const databaseUrl = process.env.DATABASE_URL?.trim() ?? "";
// Cached on globalThis so every route bundle in one server process shares one
// connection pool and one local in-memory database.
const cache = globalThis as unknown as { __auditPool?: pg.Pool; __auditLocal?: Promise<PGlite> };

export const hasPostgres = databaseUrl !== "";

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (hasPostgres) {
    cache.__auditPool ??= new pg.Pool({ connectionString: databaseUrl, max: 5 });
    return (await cache.__auditPool.query(text, params)).rows as T[];
  }
  cache.__auditLocal ??= startLocal().catch((error: unknown) => {
    cache.__auditLocal = undefined;
    throw error;
  });
  return (await (await cache.__auditLocal).query<T>(text, params)).rows;
}

async function startLocal(): Promise<PGlite> {
  const db = new PGlite();
  const dir = path.join(process.cwd(), "migrations");
  const files = (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    await db.exec(await readFile(path.join(dir, file), "utf8"));
  }
  return db;
}
