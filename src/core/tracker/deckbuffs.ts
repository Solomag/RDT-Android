// Cards that change every matching card of the deck at once (PC MatchTracker.DeckBuffs.cs). The server does not say what
// happened to a face-down card, so the change comes from this table and the event that sets it off; a draw checks it
// (MODCHECK). Cards are told by the game's internal name: English in every game language (checked with the client in Russian).
import { Cards } from "./cards";

export const TriggerSummon = 7, TriggerPilfer = 8, TriggerAssemble = 13;   // SPTESL.EffectTriggerType
export const TypeConsume = 30085;                    // CcgRpc.HistoryType.ActionConsume; its item names the consuming card
const CategoryCreature = 0, CategoryItem = 3;

export interface DeckBuff {
  card: string;
  on: "summon" | "pilfer" | "turn" | "consume" | "assemble" | "keyword";   // turn: the owner's turn start, once per copy in play
  scope: "creatures" | "items" | "race" | "sameCard" | "sharesRace";
  race?: string;
  attack: number; health: number; cost: number;
  keywords?: string[];
}

export const DeckBuffs: DeckBuff[] = [
  { card: "Praetorian Commander", on: "summon", scope: "creatures", attack: 1, health: 1, cost: 0 },
  { card: "Khamira", on: "pilfer", scope: "race", race: "Khajiit", attack: 1, health: 1, cost: 0 },
  { card: "Master Swordsmith", on: "turn", scope: "items", attack: 1, health: 1, cost: 0 },
  { card: "Shrewd Strategist", on: "consume", scope: "sameCard", attack: 2, health: 2, cost: 0 },
  { card: "Rimmen Purveyor", on: "consume", scope: "sharesRace", attack: 0, health: 0, cost: -1 },
];

// Summoned, they turn every card of the deck into random ones: what is left of the deck list is no longer in the deck
export const DeckTransforms = ["Dragon Mound", "Gates of Madness"];

// "When Nereid Sister gains a Keyword, give all friendly Nereid Sisters in play, hand, and deck that keyword"
export const SharesKeywords = "Nereid Sister";

const words = (label: string) => label.split(",").map(p => p.trim()).filter(p => /^[A-Z]/.test(p));
export const gainedKeywords = (before: string, after: string) => words(after).filter(w => !words(before).includes(w));

// Assemble: the player picks one of the offered changes and the game gives it to every own Factotum, the ones in the deck
// too. The pick is not sent, so the change is read off the first visible Factotum that gets it.
export function assembledBuff(before: string, after: string, baseCost: number): DeckBuff {
  const read = (label: string) => {
    const stats = /(?:^|, )([+-]\d+)\/([+-]\d+)/.exec(label), price = /(?:^|, )cost (\d+)/.exec(label);
    return [stats ? Number(stats[1]) : 0, stats ? Number(stats[2]) : 0, price ? Number(price[1]) : baseCost];
  };
  const a = read(before), b = read(after);
  return { card: "Assemble", on: "assemble", scope: "race", race: "Factotum", attack: b[0] - a[0], health: b[1] - a[1], cost: b[2] - a[2],
    keywords: gainedKeywords(before, after) };
}

// not creature types: card kinds, colors and the game's internal marks (MonsterHunterTarget, AdoringFan ... in camel case)
const NotRaces = ["Creature", "Item", "Support", "Avatar", "Spell", "Shout", "Double", "HasAction", "HasAbility", "Strength", "Intelligence",
  "Willpower", "Agility", "Endurance", "Neutral", "Ongoing", "Uses", "Imbued", "Recruit", "Prisoner", "Defense", "Trap"];
export const isRace = (name: string) => name.length > 0 && !NotRaces.includes(name) && !/[a-z][A-Z]/.test(name);
const AnyRace = "All Creature Types";

export function buffMatches(cards: Cards, buff: DeckBuff, key: string, target: string | null): boolean {
  const kind = cards.category(key);
  if (buff.scope === "items") return kind === CategoryItem;
  if (kind !== CategoryCreature) return false;
  if (buff.scope === "creatures") return true;
  const races = cards.races(key);
  if (buff.scope === "race") return races.includes(buff.race!) || races.includes(AnyRace);
  if (target === null) return false;
  if (buff.scope === "sameCard") return key === target;
  const wanted = cards.races(target);
  if (wanted.includes(AnyRace)) return races.length > 0;
  return races.includes(AnyRace) ? wanted.length > 0 : races.some(r => wanted.includes(r));
}

// "cost 3, +1/+1" against the base card; without a base cost the cost part is relative ("cost -1", log only)
export function deltaLabel(attack: number, health: number, cost: number, baseCost: number, keywords: string[] = []): string {
  const sign = (n: number) => `${n >= 0 ? "+" : ""}${n}`;
  const parts: string[] = [];
  if (cost !== 0) {
    const now = Math.max(0, baseCost + cost);
    if (baseCost < 0) parts.push(`cost ${sign(cost)}`);
    else if (now !== baseCost) parts.push(`cost ${now}`);
  }
  if (attack !== 0 || health !== 0) parts.push(`${sign(attack)}/${sign(health)}`);
  return [...parts, ...keywords].join(", ");
}

// The change added to a label a known card already has ("cost 3, +2/+2, Guard")
export function addDelta(label: string | undefined, buff: DeckBuff, baseCost: number): string {
  let attack = buff.attack, health = buff.health, cost = baseCost;
  const rest: string[] = [];
  for (const raw of (label ?? "").split(",")) {
    const part = raw.trim();
    const stats = /^([+-]\d+)\/([+-]\d+)$/.exec(part), price = /^cost (\d+)$/.exec(part);
    if (stats) { attack += Number(stats[1]); health += Number(stats[2]); }
    else if (price) cost = Number(price[1]);
    else if (part.length > 0) rest.push(part);
  }
  for (const word of buff.keywords ?? []) if (!rest.includes(word)) rest.push(word);
  if (cost >= 0) cost = Math.max(0, cost + buff.cost);
  const head = deltaLabel(attack, health, cost - baseCost, baseCost);
  return [head, ...rest].filter(p => p.length > 0).join(", ");
}
