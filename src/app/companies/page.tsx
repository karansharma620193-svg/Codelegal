import companies from "@/lib/companies.json";

export const metadata = { title: "Interview experiences" };
export default function Page() {
  return <div className="space-y-6"><h1 className="h1">Interview experiences</h1>
    <p className="text-muted">Links to community write-ups on desiqna.in.</p>
    {([["Product companies", companies.product], ["Service companies", companies.service]] as const).map(([title, list]) =>
      <div key={title}><h2 className="h2">{title}</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {list.map((c) => <a key={c.name} className="card hover:border-brand" href={c.url} target="_blank" rel="noopener noreferrer">{c.name} ↗</a>)}
      </div></div>)}
  </div>;
}
