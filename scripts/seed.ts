/**
 * Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD.
 * With --demo it also adds dummy content so every screen has something to show.
 * Dummy rows use slugs starting "demo-" and can be removed with --clear-demo.
 */
import bcrypt from "bcryptjs";
import { grant } from "../src/lib/billing";
import { client, col, nextId, tx } from "../src/lib/db";
import { importProblems, type ProblemInput } from "../src/lib/import";
import { demoProblems } from "./demo-data";

async function user(email: string, username: string, name: string, password: string, role = "user") {
  if (await col("users").findOne({ $or: [{ email }, { username }] })) return undefined;
  const id = await nextId("users");
  await col("users").insertOne({ id, email, username, name, password_hash: await bcrypt.hash(password, 12), role, rating: 1500, contests_played: 0, created_at: new Date() });
  return id;
}

async function clearDemo() {
  const ids = async (name: "contests" | "problems" | "users" | "jobs", filter: object) => col(name).distinct("id", filter);
  const contests = await ids("contests", { slug: /^demo-/ });
  const problems = await ids("problems", { slug: /^demo-/ });
  const users = await ids("users", { email: /@demo\.invalid$/ });
  const jobs = await ids("jobs", { company: /\(Demo\)$/ });
  await col("entries").deleteMany({ $or: [{ contest_id: { $in: contests } }, { user_id: { $in: users } }] });
  for (const name of ["submissions", "userProblems", "comments"] as const)
    await col(name).deleteMany({ $or: [{ problem_id: { $in: problems } }, { user_id: { $in: users } }] });
  for (const name of ["payments", "subscriptions"] as const) await col(name).deleteMany({ user_id: { $in: users } });
  await col("applications").deleteMany({ $or: [{ job_id: { $in: jobs } }, { user_id: { $in: users } }] });
  await col("contests").deleteMany({ id: { $in: contests } });
  await col("contests").updateMany({}, { $pull: { problems: { problemId: { $in: problems } } } as any });
  await col("problems").deleteMany({ id: { $in: problems } });
  await col("jobs").deleteMany({ id: { $in: jobs } });
  await col("projects").deleteMany({ slug: /^demo-/ });
  await col("users").deleteMany({ id: { $in: users } });
  console.log("Demo data removed");
}

async function demo() {
  if (await col("problems").findOne({})) {
    console.log("Questions already exist, so no demo data was added.");
    return;
  }
  const problems: ProblemInput[] = demoProblems();
  await importProblems(JSON.stringify(problems));

  const HOUR = 3_600_000;
  const contest = async (slug: string, title: string, fromNow: number, length: number, numbers: number[]) => {
    const found = await col("problems").find({ number: { $in: numbers } }).toArray();
    const starts_at = new Date(Date.now() + fromNow);
    await col("contests").insertOne({
      id: await nextId("contests"), slug, title, description: "Demo contest. Delete it from the admin dashboard.",
      starts_at, ends_at: new Date(+starts_at + length), rated_at: null,
      problems: numbers.map((n, i) => ({ problemId: found.find((p) => p.number === n)!.id, points: (i + 1) * 100 })),
    });
  };
  await contest("demo-weekly-1", "Demo Weekly Contest 1", 48 * HOUR, 1.5 * HOUR, [241, 242, 243]);
  await contest("demo-open-practice", "Demo Live Contest", -HOUR, 72 * HOUR, [244, 245]);

  for (const [slug, title, level, stack] of [
    ["demo-url-shortener", "URL Shortener (Demo)", "Beginner", ["Next.js", "PostgreSQL"]],
    ["demo-chat-app", "Realtime Chat (Demo)", "Intermediate", ["Node.js", "WebSocket"]],
    ["demo-judge", "Mini Code Judge (Demo)", "Advanced", ["Docker", "Queues"]],
  ] as const)
    await col("projects").insertOne({ id: await nextId("projects"), slug, title, summary: "Placeholder summary. Replace it from the admin dashboard.", level,
      stack: [...stack], content: "## Milestones\n\n- Design the data model\n- Build the API\n- Build the screens\n- Deploy", download_url: "", published: true, created_at: new Date() });

  for (const [title, company, location, type, salary] of [
    ["Software Engineer", "Acme Labs (Demo)", "Bengaluru", "Full-time", "₹10–14 LPA"],
    ["Backend Intern", "Globex (Demo)", "Remote", "Internship", "₹25,000/month"],
    ["Frontend Developer", "Initech (Demo)", "Pune", "Contract", ""],
  ])
    await col("jobs").insertOne({ id: await nextId("jobs"), title, company, location, type, salary,
      description: "This is a dummy opening. Post real ones from the admin dashboard.", apply_url: "", active: true, created_at: new Date() });

  const password = process.env.DEMO_PASSWORD || "demo-password-123";
  for (const [username, rating] of [["demo_asha", 1720], ["demo_ravi", 1610], ["demo_meera", 1540]] as const) {
    const id = await user(`${username}@demo.invalid`, username, username.replace("demo_", "Demo "), password);
    if (id) await col("users").updateOne({ id }, { $set: { rating } });
  }
  const pro = await user("pro@demo.invalid", "demo_pro", "Demo Subscriber", password);
  if (pro) await tx(async (s) => { await grant(s, pro, "oa", null); await grant(s, pro, "projects", null); });
  console.log(`Demo data added: ${problems.length} questions. Demo logins: demo_asha@demo.invalid (free), pro@demo.invalid (paid). Password: ${password}`);
}

async function main() {
  if (process.argv.includes("--clear-demo")) return clearDemo();
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: pw } = process.env;
  if (email && pw) {
    if (pw.length < 10) throw new Error("ADMIN_PASSWORD needs at least 10 characters");
    console.log((await user(email.toLowerCase(), "admin", "Admin", pw, "admin")) ? "Admin created" : "Admin not created: email or username already exists");
  } else console.log("Set ADMIN_EMAIL and ADMIN_PASSWORD to create an admin.");
  if (process.argv.includes("--demo")) {
    if (process.env.NODE_ENV === "production") throw new Error("Demo accounts must not be created in production.");
    await demo();
  }
}
main().then(() => client().close()).catch((e) => { console.error(e.message); process.exit(1); });
