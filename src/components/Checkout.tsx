"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const load = () => new Promise<boolean>((resolve) => {
  if ((window as any).Razorpay) return resolve(true);
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = () => resolve(true); s.onerror = () => resolve(false);
  document.body.appendChild(s);
});
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export default function Checkout({ plan, label }: { plan: string; label: string }) {
  const [msg, setMsg] = useState("");
  const router = useRouter();
  async function pay() {
    setMsg("");
    const res = await post("/api/billing/order", { plan });
    const o = await res.json();
    if (res.status === 401) return router.push("/login?next=/pricing");
    if (!res.ok) return setMsg(o.error);
    if (!(await load())) return setMsg("Could not load the payment window.");
    new (window as any).Razorpay({
      key: o.key, order_id: o.orderId, amount: o.amount, currency: "INR", name: "Code Legal", description: o.name,
      prefill: { email: o.email },
      handler: async (r: unknown) => {
        const v = await post("/api/billing/verify", r);
        if (v.ok) { router.push("/account?ok=Plan+activated"); router.refresh(); }
        else setMsg("Payment received but not yet confirmed. It will activate shortly.");
      },
    }).open();
  }
  return (<><button className="btn w-full" onClick={pay}>{label}</button>{msg && <p role="alert" className="mt-2 text-sm text-rose-300">{msg}</p>}</>);
}
