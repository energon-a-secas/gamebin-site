import { expect, test } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { api } from "../convex/_generated/api";

const modules = import.meta.glob("../convex/**/*.ts");
const alice = "a".repeat(64);
const bob = "b".repeat(64);
test("private lists and games require their owner's active session", async () => {
  const t = convexTest(schema, modules);
  for (const [username, token] of [["alice", alice], ["bob", bob]]) {
    await t.mutation(api.auth.register, { username, token, passwordHash: "fixture" });
  }
  const listId = await t.mutation(api.lists.createList, { name: "Private", userId: "alice", isPublic: false, token: alice });
  await expect(t.mutation(api.lists.updateList, { listId, name: "Changed", token: bob })).rejects.toThrow();
  await expect(t.mutation(api.lists.deleteList, { listId, token: bob })).rejects.toThrow();
  await expect(t.query(api.lists.getGamesByList, { listId })).rejects.toThrow();
  expect((await t.query(api.lists.getSharedList, { listId, token: alice })).list.name).toBe("Private");
  await t.mutation(api.auth.logout, { token: alice });
  await expect(t.mutation(api.lists.deleteList, { listId, token: alice })).rejects.toThrow();
});
