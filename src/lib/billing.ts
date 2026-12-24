import { createHmac, timingSafeEqual } from "node:crypto";
import type { ClientSession } from "mongodb";
import { col, nextId, tx } from "./db";
import { PLANS, type PlanId } from "./plans";

export function validSignature(payload: string, signature: string, secret: string) {
  const want = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Idempotent: the browser callback and the webhook may both arrive, only one grants time. */
export async function fulfil(orderId: string, paymentId: string) {
  return tx(async (session) => {
    const pay = await col("payments").findOneAndUpdate(
      { order_id: orderId, status: { $ne: "paid" } }, { $set: { status: "paid", payment_id: paymentId } }, { session });
    if (!pay) return false;
    await grant(session, pay.user_id, pay.plan, orderId);
    return true;
  });
}

/** Call inside a transaction. */
export async function grant(session: ClientSession, userId: number, plan: PlanId, orderId: string | null) {
  // writing to the user makes two simultaneous renewals conflict, so one retries after the other
  await col("users").updateOne({ id: userId }, { $inc: { grants: 1 } }, { session });
  const last = await col("subscriptions").findOne({ user_id: userId, plan }, { session, sort: { ends_at: -1 } });
  const starts = new Date(Math.max(Date.now(), last ? +last.ends_at : 0));
  await col("subscriptions").insertOne({
    id: await nextId("subscriptions"), user_id: userId, plan, starts_at: starts,
    ends_at: new Date(+starts + PLANS[plan].days * 86_400_000), order_id: orderId,
  }, { session });
}
