import { Area, Delete, Field } from "@/components/admin";
import { Flash, Table, when } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { col } from "@/lib/db";
import { saveContestAction } from "../actions";

export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const rows = await col("contests").aggregate([
    { $sort: { starts_at: -1 } },
    { $lookup: { from: "entries", localField: "id", foreignField: "contest_id", as: "joined" } },
    { $project: { _id: 0, id: 1, title: 1, starts_at: 1, ends_at: 1, n: { $size: "$joined" } } },
  ]).toArray();
  return <div className="space-y-5"><Flash ok={sp.ok} error={sp.error} />
    <form action={saveContestAction} className="card space-y-3"><h2 className="h2">New contest</h2>
      <Field label="Title" name="title" required /><Area label="Description" name="description" rows={3} />
      <div className="grid gap-3 md:grid-cols-2"><Field label="Starts (IST)" name="starts" type="datetime-local" required /><Field label="Ends (IST)" name="ends" type="datetime-local" required /></div>
      <Field label="Question numbers, in order (e.g. 241, 242). They stay hidden until the contest ends." name="problems" required />
      <button className="btn">Create contest</button></form>
    <Table head={["Title", "Starts", "Ends", "Registered", ""]} empty={!rows.length}>{rows.map((c) => <tr key={c.id}><td>{c.title}</td><td>{when(c.starts_at)}</td><td>{when(c.ends_at)}</td><td>{c.n}</td><td><Delete kind="contests" id={c.id} /></td></tr>)}</Table>
  </div>;
}
