import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";

// D-021 / D-027 : « création » = marketingOptIn === undefined. Ensuite seul
// false -> true est permis ; rien ne repasse jamais à false.
export const set = mutation({
  args: { optIn: v.boolean() },
  handler: async (ctx, { optIn }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new ConvexError({ code: "NON_CONNECTE" });
    const user = await ctx.db.get(userId);
    if (user === null) throw new ConvexError({ code: "NON_CONNECTE" });

    if (user.marketingOptIn === undefined) {
      await ctx.db.patch(userId, {
        marketingOptIn: optIn,
        ...(optIn ? { marketingOptInAt: Date.now() } : {}),
      });
    } else if (optIn && user.marketingOptIn === false) {
      await ctx.db.patch(userId, {
        marketingOptIn: true,
        marketingOptInAt: Date.now(),
      });
    }
    return null;
  },
});
