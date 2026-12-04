import { ConvexError, v } from "convex/values";
import { HOUR, MINUTE, RateLimiter } from "@convex-dev/rate-limiter";
import { components } from "./_generated/api";
import { internalMutation } from "./_generated/server";

// D-009 / D-027 : 5 demandes de code / email (seau de jetons) + 300 / heure au global.
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  otpParEmail: { kind: "token bucket", rate: 1, period: 10 * MINUTE, capacity: 5 },
  otpGlobal: { kind: "fixed window", rate: 300, period: HOUR },
});

// Appelée depuis sendVerificationRequest (ResendOTP.ts). Si l'une des deux
// limites refuse, la mutation échoue entière : aucune consommation (D-027).
export const check = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const parEmail = await rateLimiter.limit(ctx, "otpParEmail", { key: email });
    const global = await rateLimiter.limit(ctx, "otpGlobal");
    if (!parEmail.ok || !global.ok) {
      throw new ConvexError({ code: "TROP_DE_DEMANDES" });
    }
    return null;
  },
});
