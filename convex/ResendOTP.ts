import { Email } from "@convex-dev/auth/providers/Email";
import { generateRandomString, type RandomReader } from "@oslojs/crypto/random";
import { ConvexError } from "convex/values";
import { Resend } from "resend";
import { internal } from "./_generated/api";
import type { ActionCtx } from "./_generated/server";

const random: RandomReader = {
  read: (bytes) => {
    crypto.getRandomValues(bytes as Uint8Array<ArrayBuffer>);
  },
};

// Logique d'envoi isolée pour être testable : la limite de débit (D-027) doit
// toujours être consommée AVANT l'envoi, et un email non normalisé est refusé.
export async function verifierPuisEnvoyer(
  ctx: Pick<ActionCtx, "runMutation"> | undefined,
  identifier: string,
  send: (email: string) => Promise<void>,
) {
  const email = identifier.trim().toLowerCase();
  if (email !== identifier) throw new ConvexError({ code: "EMAIL_INVALIDE" });
  if (!ctx) throw new Error("ResendOTP : ctx absent, limite de débit impossible.");
  await ctx.runMutation(internal.otpLimit.check, { email });
  await send(email);
}

export const ResendOTP = Email({
  id: "resend-otp",
  apiKey: process.env.AUTH_RESEND_KEY,
  maxAge: 60 * 15,
  async generateVerificationToken() {
    return generateRandomString(random, "0123456789", 8);
  },
  // Le 2e paramètre (ctx d'action) est passé par @convex-dev/auth@0.0.99 mais
  // absent du type Auth.js : on le déclare optionnel (D-009).
  async sendVerificationRequest({ identifier, provider, token }, ctx?: ActionCtx) {
    const apiKey = process.env.AUTH_RESEND_KEY ?? provider.apiKey;
    const from = process.env.MAIL_FROM;
    if (!apiKey) throw new Error("AUTH_RESEND_KEY manquante dans les variables Convex.");
    if (!from) throw new Error("MAIL_FROM manquante dans les variables Convex.");

    await verifierPuisEnvoyer(ctx, identifier, async (email) => {
      const { error } = await new Resend(apiKey).emails.send({
        from,
        to: [email],
        subject: "Ton code pour le calendrier de l'Avent de l'IA",
        text: [
          "Voici ton code pour ouvrir ton calendrier de l'Avent de l'IA :",
          "",
          `    ${token}`,
          "",
          "Il est valable 15 minutes.",
          "Si tu n'as rien demandé, ignore ce mail.",
        ].join("\n"),
      });
      if (error) throw new Error(`Resend : ${error.message}`);
    });
  },
});
