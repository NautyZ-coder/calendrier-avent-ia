import { describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import { verifierPuisEnvoyer } from "./ResendOTP";

function fakeCtx(runMutation = vi.fn(async () => null)) {
  return { runMutation } as unknown as Parameters<typeof verifierPuisEnvoyer>[0] & {
    runMutation: typeof runMutation;
  };
}

describe("verifierPuisEnvoyer (branchement ResendOTP vers otpLimit.check)", () => {
  test("check est appelé avec l'email, avant send", async () => {
    const calls: string[] = [];
    const runMutation = vi.fn(async () => {
      calls.push("check");
      return null;
    });
    const send = vi.fn(async () => {
      calls.push("send");
    });
    await verifierPuisEnvoyer(fakeCtx(runMutation), "a@x.fr", send);
    expect(runMutation).toHaveBeenCalledWith(internal.otpLimit.check, { email: "a@x.fr" });
    expect(send).toHaveBeenCalledWith("a@x.fr");
    expect(calls).toEqual(["check", "send"]);
  });

  test("si check lève, send n'est pas appelé", async () => {
    const runMutation = vi.fn(async () => {
      throw new Error("TROP_DE_DEMANDES");
    });
    const send = vi.fn(async () => {});
    await expect(verifierPuisEnvoyer(fakeCtx(runMutation), "a@x.fr", send)).rejects.toThrow();
    expect(send).not.toHaveBeenCalled();
  });

  test("email non normalisé : refusé sans check ni send", async () => {
    const runMutation = vi.fn(async () => null);
    const send = vi.fn(async () => {});
    await expect(
      verifierPuisEnvoyer(fakeCtx(runMutation), " Foo@X.fr", send),
    ).rejects.toMatchObject({ data: { code: "EMAIL_INVALIDE" } });
    expect(runMutation).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
