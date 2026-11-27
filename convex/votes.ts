import { actor } from "./session";
import { checkList } from "./listAccess";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const vote = mutation({
  args: { token: v.optional(v.string()),
    listId: v.id("lists"),
    gameId: v.id("games"),
    username: v.string(),
    direction: v.number(),
  },
  handler: async (ctx, args) => {
    await checkList(ctx, args.listId, args.token, "vote");
    const user = await actor(ctx, args.token);
    const game = await ctx.db.get(args.gameId);
    if (user.username !== args.username || game?.listId !== args.listId || ![-1, 1].includes(args.direction)) throw new Error("Invalid vote");
    const existing = await ctx.db
      .query("votes")
      .filter(q => q.eq(q.field("listId"), args.listId))
      .filter(q => q.eq(q.field("gameId"), args.gameId))
      .filter(q => q.eq(q.field("username"), args.username))
      .first();

    if (existing) {
      if (existing.direction === args.direction) {
        await ctx.db.delete(existing._id);
        return { removed: true };
      }
      await ctx.db.patch(existing._id, { direction: args.direction });
      return { updated: true };
    }

    await ctx.db.insert("votes", {
      listId: args.listId,
      gameId: args.gameId,
      username: args.username,
      direction: args.direction,
    });
    return { created: true };
  },
});

export const getVotesForList = query({
  args: { token: v.optional(v.string()), listId: v.id("lists") },
  handler: async (ctx, args) => {
    await checkList(ctx, args.listId, args.token, "read");
    const votes = await ctx.db
      .query("votes")
      .filter(q => q.eq(q.field("listId"), args.listId))
      .collect();

    const result: Record<string, Record<string, number>> = {};
    for (const v of votes) {
      if (!result[v.gameId]) result[v.gameId] = {};
      result[v.gameId][v.username] = v.direction;
    }
    return result;
  },
});
