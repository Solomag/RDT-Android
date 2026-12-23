// node tools/gen-costcards.mjs [cards.json]  -> src/core/tracker/costcards.json
// cards.json: the PC tracker's export, made with the game in ENGLISH (npm run goldens:import copies it to tests/golden)
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const bundle = await build({ entryPoints: ["src/core/tracker/costcards.ts"], bundle: true, format: "esm", write: false });
const { setsOwnCost, changesOtherCosts, returnsAtCost } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
const json = JSON.parse(readFileSync(process.argv[2] ?? "tests/golden/cards.json", "utf8"));
const out = { own: [], others: [] }, returns = {}, names = { own: new Set(), others: new Set() };
for (const c of Object.values(json.cards ?? json)) {
  const name = c.infoName ?? "", text = c.text ?? "";
  const kind = setsOwnCost(name, text) ? "own" : changesOtherCosts(name, text) ? "others" : null;
  if (kind) { out[kind].push(String(c.id)); names[kind].add(name || c.id); }
  const back = returnsAtCost(name, text);
  if (back !== 0) { returns[c.id] = back; console.log(`returns to the deck: ${name} ${c.id} cost ${back > 0 ? "+" : ""}${back}`); }
}
if (out.own.length === 0) throw Error("no cards found: is the export in English?");
for (const k of Object.keys(out)) out[k].sort((a, b) => a - b);
writeFileSync("src/core/tracker/costcards.json", JSON.stringify({ ...out, returns }) + "\n");
for (const k of Object.keys(out)) console.log(`${k}: ${out[k].length} ids\n  ${[...names[k]].sort().join(", ")}`);
