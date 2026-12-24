import { col } from "./db";

/** Problems held back for a contest that has not ended. */
export async function reservedProblemIds(): Promise<number[]> {
  return col("contests").distinct("problems.problemId", { ends_at: { $gt: new Date() } });
}
export async function usersById(ids: number[]) {
  const list = await col("users").find({ id: { $in: ids } }, { projection: { _id: 0, password_hash: 0 } }).toArray();
  return new Map(list.map((u) => [u.id as number, u]));
}
