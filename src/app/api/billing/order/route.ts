import { currentUser } from "@/lib/auth";
import { col, nextId } from "@/lib/db";
import { isPlan, PLANS } from "@/lib/plans";
import { allow } from "@/lib/ratelimit";

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const { plan } = await req.json().catch(() => ({}));
  if (typeof plan !== "string" || !isPlan(plan)) return Response.json({ error: "Unknown plan." }, { status: 400 });
  const { RAZORPAY_KEY_ID: id, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!id || !secret) return Response.json({ error: "Online payments are not set up yet." }, { status: 503 });
  if (!allow(`order:${user.id}`, 5, 60_000)) return Response.json({ error: "Please wait a minute." }, { status: 429 });
  // the price always comes from the server, never from the browser
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${id}:${secret}`).toString("base64") },
    body: JSON.stringify({ amount: PLANS[plan].amount, currency: "INR", notes: { userId: String(user.id), plan } }),
  });
  if (!res.ok) return Response.json({ error: "Could not start the payment." }, { status: 502 });
  const order = await res.json();
  await col("payments").insertOne({ id: await nextId("payments"), user_id: user.id, plan, order_id: order.id, amount: PLANS[plan].amount, status: "created", created_at: new Date() });
  return Response.json({ key: id, orderId: order.id, amount: order.amount, name: PLANS[plan].name, email: user.email });
}
