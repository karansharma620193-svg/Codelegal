import { currentUser } from "@/lib/auth";
import { fulfil, validSignature } from "@/lib/billing";
import { col } from "@/lib/db";

export async function POST(req: Request) {
  const user = await currentUser();
  const b = await req.json().catch(() => ({}));
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const [order, payment, sig] = [b.razorpay_order_id, b.razorpay_payment_id, b.razorpay_signature];
  if (!user || !secret || ![order, payment, sig].every((v) => typeof v === "string") ||
      !validSignature(`${order}|${payment}`, sig, secret))
    return Response.json({ error: "Payment could not be verified." }, { status: 400 });
  if (!(await col("payments").findOne({ order_id: order, user_id: user.id })))
    return Response.json({ error: "Order not found." }, { status: 404 });
  await fulfil(order, payment);
  return Response.json({ ok: true });
}
