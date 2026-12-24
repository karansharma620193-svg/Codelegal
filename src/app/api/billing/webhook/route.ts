import { fulfil, validSignature } from "@/lib/billing";
import { col } from "@/lib/db";

// Razorpay dashboard → Webhooks → event "payment.captured"
export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !validSignature(raw, req.headers.get("x-razorpay-signature") ?? "", secret))
    return new Response("bad signature", { status: 400 });
  const event = JSON.parse(raw);
  const p = event.payload?.payment?.entity;
  if (event.event === "payment.captured" && typeof p?.order_id === "string") {
    const row = await col("payments").findOne({ order_id: p.order_id });
    if (row && row.amount === p.amount) await fulfil(p.order_id, p.id);
  }
  return new Response("ok");
}
