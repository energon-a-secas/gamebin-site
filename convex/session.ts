import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

async function digest(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) throw new Error("Please sign in again.");
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

export async function startSession(ctx: MutationCtx, user: Id<"users">, token: string) {
  const sessionDigest = await digest(token);
  const existing = await ctx.db.query("users").withIndex("by_session", q => q.eq("sessionDigest", sessionDigest)).first();
  if (existing) throw new Error("Please retry sign-in.");
  await ctx.db.patch(user, { sessionDigest, sessionExpires: Date.now() + 86400000 });
}

export async function actor(ctx: QueryCtx, token?: string) {
  if (!token) throw new Error("Sign in required.");
  const hash = await digest(token);
  const user = await ctx.db.query("users").withIndex("by_session", q => q.eq("sessionDigest", hash)).unique();
  if (!user?.sessionExpires || user.sessionExpires <= Date.now()) throw new Error("Please sign in again.");
  return user;
}
