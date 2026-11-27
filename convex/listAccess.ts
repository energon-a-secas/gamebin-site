import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { actor } from "./session";

export async function checkList(ctx: QueryCtx, id: Id<"lists">, token: string | undefined, mode: "read" | "write" | "vote") {
  const list = await ctx.db.get(id);
  if (!list) throw new Error("List unavailable");
  if (mode === "read" && list.isPublic) return list;
  const user = await actor(ctx, token);
  if (list.userId === user.username) return list;
  if (mode !== "write") {
    const allowed = await ctx.db.query("allowedVoters").withIndex("by_list", q => q.eq("listId", id)).first();
    if (allowed?.voters.includes(user.username)) return list;
  }
  throw new Error("List unavailable");
}
