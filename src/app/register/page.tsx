import { Flash } from "@/components/ui";
import { register } from "../actions";

export const metadata = { title: "Sign up" };
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <form action={register} className="card mx-auto max-w-sm space-y-3">
      <h1 className="h1">Create your account</h1>
      <Flash error={(await searchParams).error} />
      <input className="input" name="name" placeholder="Full name" aria-label="Full name" required />
      <input className="input" name="username" placeholder="Username" aria-label="Username" required />
      <input className="input" name="email" type="email" placeholder="Email" aria-label="Email" required />
      <input className="input" name="password" type="password" placeholder="Password (8+ characters)" aria-label="Password" minLength={8} required />
      <button className="btn w-full">Sign up</button>
    </form>
  );
}
