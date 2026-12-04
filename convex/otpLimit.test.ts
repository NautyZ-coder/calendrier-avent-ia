import { convexTest } from "convex-test";
import { register } from "@convex-dev/rate-limiter/test";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function setup() {
  const t = convexTest(schema, modules);
  register(t);
  return t;
}

const check = (t: ReturnType<typeof setup>, email: string) =>
  t.mutation(internal.otpLimit.check, { email });

const TROP = { data: { code: "TROP_DE_DEMANDES" } };

describe("otpLimit.check", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test("AC-004 : 5 demandes passent, la 6e est refusée", async () => {
    const t = setup();
    for (let i = 0; i < 5; i++) await check(t, "a@x.fr");
    await expect(check(t, "a@x.fr")).rejects.toMatchObject(TROP);
  });

  test("un autre email n'est pas bloqué par le premier", async () => {
    const t = setup();
    for (let i = 0; i < 5; i++) await check(t, "a@x.fr");
    await expect(check(t, "b@x.fr")).resolves.toBeNull();
  });

  test("après 10 min un jeton est rendu : la 6e passe, pas la 7e", async () => {
    const t = setup();
    for (let i = 0; i < 5; i++) await check(t, "a@x.fr");
    await expect(check(t, "a@x.fr")).rejects.toMatchObject(TROP);
    vi.advanceTimersByTime(10 * 60 * 1000 + 1000);
    await expect(check(t, "a@x.fr")).resolves.toBeNull();
    await expect(check(t, "a@x.fr")).rejects.toMatchObject(TROP);
  });

  test("AC-004b : 300 emails distincts passent, le 301e est refusé", async () => {
    const t = setup();
    for (let i = 0; i < 300; i++) await check(t, `u${i}@x.fr`);
    await expect(check(t, "u300@x.fr")).rejects.toMatchObject(TROP);
  });

  test("un refus par email ne consomme pas de jeton global", async () => {
    const t = setup();
    // 5 demandes valides (5 jetons globaux), puis 10 refus pour le même email.
    for (let i = 0; i < 5; i++) await check(t, "a@x.fr");
    for (let i = 0; i < 10; i++) {
      await expect(check(t, "a@x.fr")).rejects.toMatchObject(TROP);
    }
    // Il doit rester exactement 295 jetons globaux.
    for (let i = 0; i < 295; i++) await check(t, `v${i}@x.fr`);
    await expect(check(t, "v295@x.fr")).rejects.toMatchObject(TROP);
  });
});
