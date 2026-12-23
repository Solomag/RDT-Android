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

const own = new Set<string>(ids.own), others = new Set<string>(ids.others);
type Text = { Name: string; Text: string } | null;
export const isOwnCostCard = (id: string, info: Text) => own.has(id) || (!!info && setsOwnCost(info.Name, info.Text));
export const isCostChanger = (id: string, info: Text) => others.has(id) || (!!info && changesOtherCosts(info.Name, info.Text));
