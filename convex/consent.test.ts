import { convexTest } from "convex-test";
import { describe, expect, test } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

async function setup(fields: Record<string, unknown> = {}) {
  const t = convexTest(schema, modules);
  const userId = await t.run((ctx) =>
    ctx.db.insert("users", { email: "a@x.fr", ...fields }),
  );
  const asUser = t.withIdentity({ subject: `${userId}|session1` });
  const read = () => t.run((ctx) => ctx.db.get(userId));
  return { t, asUser, read };
}

describe("consent.set", () => {
  test("création avec false : false, sans date", async () => {
    const { asUser, read } = await setup();
    await asUser.mutation(api.consent.set, { optIn: false });
    const u = await read();
    expect(u?.marketingOptIn).toBe(false);
    expect(u?.marketingOptInAt).toBeUndefined();
  });

  test("AC-019 : création avec true : true + date", async () => {
    const { asUser, read } = await setup();
    await asUser.mutation(api.consent.set, { optIn: true });
    const u = await read();
    expect(u?.marketingOptIn).toBe(true);
    expect(typeof u?.marketingOptInAt).toBe("number");
  });

  test("AC-020 : compte true + appel false : reste true, date inchangée", async () => {
    const { asUser, read } = await setup({
      marketingOptIn: true,
      marketingOptInAt: 123,
    });
    await asUser.mutation(api.consent.set, { optIn: false });
    const u = await read();
    expect(u?.marketingOptIn).toBe(true);
    expect(u?.marketingOptInAt).toBe(123);
  });

  test("AC-020 : compte false + appel true : passe à true + date", async () => {
    const { asUser, read } = await setup({ marketingOptIn: false });
    await asUser.mutation(api.consent.set, { optIn: true });
    const u = await read();
    expect(u?.marketingOptIn).toBe(true);
    expect(typeof u?.marketingOptInAt).toBe("number");
  });

  test("compte false + appel false : inchangé", async () => {
    const { asUser, read } = await setup({ marketingOptIn: false });
    await asUser.mutation(api.consent.set, { optIn: false });
    const u = await read();
    expect(u?.marketingOptIn).toBe(false);
    expect(u?.marketingOptInAt).toBeUndefined();
  });

  test("non connecté : erreur NON_CONNECTE", async () => {
    const { t } = await setup();
    await expect(
      t.mutation(api.consent.set, { optIn: true }),
    ).rejects.toMatchObject({ data: { code: "NON_CONNECTE" } });
  });
});
