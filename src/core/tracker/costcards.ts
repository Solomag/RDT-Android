// Cards that set their own cost ("Costs 2 less for each Dragon in your discard pile") and cards that change other
// cards' cost, by card id, so it works in every game language. The client has no card logic to read this from (Auras
// and TriggeredEffects are empty on the phone), so the ids come from the English card texts: tools/gen-costcards.mjs.
import ids from "./costcards.json";

const plain = (text: string) => text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// English only: used by the generator, and at run time for cards newer than the table
export function setsOwnCost(name: string, text: string): boolean {
  const t = plain(text), own = /(?:^|[.!:]\s*)(?:This card |This creature )?Costs \d+ (?:less|more)\b/;
  return own.test(t) || (name.length > 0 && new RegExp(`(?:^|[.!:]\\s*)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} costs \\d+ (?:less|more)\\b`).test(t));
}

export function changesOtherCosts(name: string, text: string): boolean {
  if (setsOwnCost(name, text)) return false;
  return /\bcosts? (?:\d+ (?:more|less)\b|0\b|a minimum of)|\b(?:reduc|increas)\w* [^.]*\bcosts?\b/i.test(plain(text));
}

const CostChangeText = /costs?\s+(\d+)\s+(more|less)|([+-])(\d+)\s+(?:magicka\s+)?cost|(increase|raise|reduce|decrease|lower)s?\s+(?:its|their|the)?\s*cost\s+by\s+(\d+)/i;
export function costChangeIn(text: string): number {
  const c = CostChangeText.exec(text);
  if (!c) return 0;
  if (c[1] !== undefined) return Number(c[1]) * (c[2].toLowerCase() === "less" ? -1 : 1);
  if (c[4] !== undefined) return Number(c[4]) * (c[3] === "-" ? -1 : 1);
  const verb = c[5].toLowerCase();
  return Number(c[6]) * (verb === "increase" || verb === "raise" ? 1 : -1);
}

// A card that shuffles itself back into the deck at another cost (Shadowmere: 3 more each time)
export function returnsAtCost(name: string, text: string): number {
  return name.length > 0 && plain(text).includes(`Shuffle ${name} into your deck`) ? costChangeIn(plain(text)) : 0;
}

const own = new Set<string>(ids.own), others = new Set<string>(ids.others);
const returns = new Map<string, number>(Object.entries(ids.returns));
export const selfReturnCost = (id: string) => returns.get(id);
type Text = { Name: string; Text: string } | null;
export const isOwnCostCard = (id: string, info: Text) => own.has(id) || (!!info && setsOwnCost(info.Name, info.Text));
export const isCostChanger = (id: string, info: Text) => others.has(id) || (!!info && changesOtherCosts(info.Name, info.Text));
