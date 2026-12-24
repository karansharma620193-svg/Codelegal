import Link from "next/link";
import { Flash } from "@/components/ui";
import { login } from "../actions";

export const metadata = { title: "Sign in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const sp = await searchParams;
  return (
    <form action={login} className="card mx-auto max-w-sm space-y-3">
      <h1 className="h1">Sign in</h1>
      <Flash error={sp.error} />
      <input type="hidden" name="next" value={sp.next ?? ""} />
      <input className="input" name="email" type="email" placeholder="Email" aria-label="Email" required />
      <input className="input" name="password" type="password" placeholder="Password" aria-label="Password" required />
      <button className="btn w-full">Sign in</button>
      <p className="text-sm text-muted">New here? <Link className="text-brand" href="/register">Create an account</Link></p>
    </form>
  );
}
