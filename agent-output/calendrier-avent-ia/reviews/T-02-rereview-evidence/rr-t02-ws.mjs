// Re-revue T-02, B1 : vrai client WebSocket Convex (même pile que ConvexReactClient) contre le DEV.
// Usage : node rr-t02-ws.mjs <projet> <email> <n>
// N'affiche jamais l'URL ni le nom du déploiement.
import fs from "node:fs";
const [ROOT, email, nStr] = process.argv.slice(2);
const { ConvexClient } = await import(ROOT + "/node_modules/convex/dist/esm/browser/index.js");
const { ConvexError } = await import(ROOT + "/node_modules/convex/dist/esm/values/index.js");
const url = fs.readFileSync(ROOT + "/.env.local", "utf8").match(/^VITE_CONVEX_URL=(\S+)/m)[1];

// Fonction de détection extraite telle quelle de src/routes/index.tsx (types TS retirés).
const src = fs.readFileSync(ROOT + "/src/routes/index.tsx", "utf8");
const m = src.match(/function isTropDeDemandes\(err: unknown\) \{[\s\S]*?\n\}/);
const js = m[0].replace("(err: unknown)", "(err)").replace(/ as \{ code\?: string \} \| undefined/, "");
const isTropDeDemandes = new Function("ConvexError", js + "\nreturn isTropDeDemandes;")(ConvexError);
console.log("source testée :\n" + m[0] + "\n");

const client = new ConvexClient(url);
const mask = (s) => String(s).replace(/\[Request ID: [^\]]*\]/g, "[Request ID: <id>]").replaceAll(url, "<url>");
let last;
for (let i = 1; i <= Number(nStr); i++) {
  try {
    await client.action("auth:signIn", { provider: "resend-otp", params: { email } });
    console.log(`appel ${i} : OK (inattendu)`);
  } catch (e) {
    last = e;
    console.log(`appel ${i} : name=${e.name} instanceof ConvexError=${e instanceof ConvexError} data=${JSON.stringify(e.data)} -> isTropDeDemandes=${isTropDeDemandes(e)}`);
  }
}
if (last) {
  console.log("\nDernière erreur, message brut (masqué) : " + mask(last.message).split("\n")[0]);
  // Simulation prod : le message est réduit à « Server Error », seul data subsiste.
  const prod = Object.assign(new ConvexError("[CONVEX A(auth:signIn)] [Request ID: x] Server Error"), {});
  prod.data = last.data;
  console.log(`Simulation prod (message="Server Error", data recopiée) : message contient le code = ${prod.message.includes("TROP_DE_DEMANDES")} -> isTropDeDemandes=${isTropDeDemandes(prod)}`);
  last.message = "[CONVEX A(auth:signIn)] [Request ID: x] Server Error";
  console.log(`Erreur réelle, message écrasé par "Server Error" : isTropDeDemandes=${isTropDeDemandes(last)}`);
}
// Contrôles négatifs
console.log(`Error simple dont le message contient TROP_DE_DEMANDES : ${isTropDeDemandes(new Error("TROP_DE_DEMANDES"))}`);
console.log(`ConvexError {code:"EMAIL_INVALIDE"} : ${isTropDeDemandes(new ConvexError({ code: "EMAIL_INVALIDE" }))}`);
console.log(`ConvexError chaîne "TROP_DE_DEMANDES" : ${isTropDeDemandes(new ConvexError("TROP_DE_DEMANDES"))}`);
console.log(`undefined / null : ${isTropDeDemandes(undefined)} / ${isTropDeDemandes(null)}`);
await client.close();
