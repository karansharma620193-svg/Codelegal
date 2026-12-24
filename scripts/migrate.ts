import { client, col, type Name } from "../src/lib/db";

const unique = { unique: true };
const indexes: [Name, Record<string, 1 | -1>, object?][] = [
  ["users", { id: 1 }, unique], ["users", { email: 1 }, unique], ["users", { username: 1 }, unique], ["users", { rating: -1 }],
  ["problems", { id: 1 }, unique], ["problems", { number: 1 }, unique], ["problems", { slug: 1 }, unique],
  ["contests", { id: 1 }, unique], ["contests", { slug: 1 }, unique],
  ["entries", { contest_id: 1, user_id: 1 }, unique], ["entries", { user_id: 1 }],
  ["submissions", { id: 1 }, unique], ["submissions", { user_id: 1, problem_id: 1, id: -1 }], ["submissions", { problem_id: 1 }], ["submissions", { contest_id: 1 }],
  ["userProblems", { user_id: 1, problem_id: 1 }, unique],
  ["comments", { id: 1 }, unique], ["comments", { problem_id: 1 }],
  ["payments", { order_id: 1 }, unique], ["payments", { user_id: 1 }],
  ["subscriptions", { user_id: 1, plan: 1, ends_at: -1 }],
  ["subscriptions", { order_id: 1 }, { unique: true, partialFilterExpression: { order_id: { $type: "string" } } }],
  ["projects", { id: 1 }, unique], ["projects", { slug: 1 }, unique],
  ["jobs", { id: 1 }, unique],
  ["applications", { id: 1 }, unique], ["applications", { job_id: 1, user_id: 1 }, unique],
];

async function main() {
  for (const [name, keys, options] of indexes) await col(name).createIndex(keys, options);
  console.log("Indexes created");
  await client().close();
}
main().catch((e) => { console.error(e.message); process.exit(1); });
