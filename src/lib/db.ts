import { MongoClient, type ClientSession, type Collection, type Document } from "mongodb";

const g = globalThis as unknown as { mongo?: MongoClient };

export function client() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");
  return (g.mongo ??= new MongoClient(uri, { ignoreUndefined: true }));
}
export const database = () => client().db(process.env.MONGODB_DB || "codelegal");

/** Documents carry a short numeric `id` of their own; Mongo's `_id` is never sent to pages. */
export const col = <T extends Document = any>(name: Name) => database().collection<T>(name) as unknown as Collection<any>;
export type Name = "users" | "problems" | "contests" | "entries" | "submissions" | "userProblems" | "comments" | "payments" | "subscriptions" | "projects" | "jobs" | "applications" | "counters";
export const noId = { projection: { _id: 0 } };

export async function nextId(name: Name) {
  const r = await col("counters").findOneAndUpdate({ _id: name as any }, { $inc: { n: 1 } }, { upsert: true, returnDocument: "after" });
  return r!.n as number;
}

/** Needs a replica set (MongoDB Atlas is one). The callback may be retried, so keep it database-only. */
export const tx = <T>(fn: (session: ClientSession) => Promise<T>) =>
  client().withSession((s) => s.withTransaction(() => fn(s))) as Promise<T>;

/** Treat user search text literally, never as a pattern. */
export const like = (s: string) => ({ $regex: s.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" });
export const isDuplicate = (e: unknown) => (e as { code?: number }).code === 11000;
