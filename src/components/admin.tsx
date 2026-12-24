import { removeAction } from "@/app/admin/actions";

export function Field({ label, name, value, type = "text", required = false }: { label: string; name: string; value?: string | number; type?: string; required?: boolean }) {
  return <label className="block text-sm text-muted">{label}<input className="input mt-1" name={name} type={type} defaultValue={value} required={required} /></label>;
}
export function Area({ label, name, value, rows = 5, required = false }: { label: string; name: string; value?: string; rows?: number; required?: boolean }) {
  return <label className="block text-sm text-muted">{label}<textarea className="input mt-1 font-mono" name={name} rows={rows} defaultValue={value} required={required} /></label>;
}
export function Delete({ kind, id }: { kind: string; id: number }) {
  return <form action={removeAction} className="flex items-center gap-2">
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="id" value={id} />
    <input type="checkbox" name="confirm" aria-label="Confirm delete" /><button className="cursor-pointer text-rose-400">Delete</button></form>;
}
