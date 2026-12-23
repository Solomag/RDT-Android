// The deck window's content: modified copies carved out as their own rows (PC DeckEntries), and their attributes.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Tracker, Cards } from "../build/core.mjs";

const costCards = JSON.parse(readFileSync(new URL("../src/core/tracker/costcards.json", import.meta.url), "utf8"));

const db = {
  "100": { id: "100", baseId: "100", inInventory: true, label: "Sword Knight", name: "Sword Knight", cost: 4, category: 0, baseManaCost: 4, baseAttack: 3, baseMaxHealth: 3, baseFlags: [] },
  "200": { id: "200", baseId: "200", inInventory: true, label: "Fireball", name: "Fireball", cost: 2, category: 1, baseManaCost: 2, baseAttack: 0, baseMaxHealth: 0, baseFlags: [] },
};

test("modified deck copies get their own rows and attributes", () => {
  const t = new Tracker({ cards: new Cards(db) }, 1000);
  t.loadDeck(new Map([["100", 3], ["200", 2]]), "x");
  // a Sword Knight copy in the deck now costs 0 and is +2/+2 with Guard (its full state arrives while in the deck)
  const card = { CardNetUid: 77, CardId: 100, CreatorCardId: 0, PreviousGameZoneType: 2, IsPremium: false,
    CurrentPosition: { OwningPlayerUid: 1000, GameZoneName: 3 },
    AffectedAttributeName: [22, 24, 25, 29], AffectedAttributeValue: [0, 5, 5, 1] };
  t.processQueue({ Queue: [{ Type: 30025, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], AffectedCardsArray: [card], MatchIntroPlayers: [] }] });
  t.publish();
  assert.deepEqual(t.windowCards("deck"), [
    ["200", 2, "2/2", ""],
    ["100", 1, "", "cost 0, +2/+2, Guard"],
    ["100", 2, "2/2", ""],   // like the PC: the plain row counts what is not carved out
  ]);
  assert.deepEqual(t.modAttributes("100", "cost 0, +2/+2, Guard"), [[22, 0], [24, 5], [25, 5], [29, 1]]);
});

test("own cost is not a modification, another card's cost change is (any language)", () => {
  // real ids, Russian texts: the decision goes by ids and enchantment sources, not by text
  const ALDUIN = -1185235201, ALDUIN_ALT = 1149132623, SHADOWMERE = -1158751833, HERO = 1147296054, TOWER = 999;
  const make = (id, name, text, more = {}) => ({ id: String(id), baseId: String(id), inInventory: true, label: name, name, infoName: name, cost: 20, category: 0,
    baseManaCost: 20, baseAttack: 12, baseMaxHealth: 12, baseFlags: [], text, ...more });
  const cards = { ...db,
    [ALDUIN]: make(ALDUIN, "Алдуин", "Стоит на 2 меньше за каждого дракона в вашей стопке сброса."),
    [ALDUIN_ALT]: make(ALDUIN_ALT, "Алдуин", "Стоит на 2 меньше за каждого дракона в вашей стопке сброса.", { baseId: String(ALDUIN) }),
    [HERO]: make(HERO, "Герой Анвила", "Стоит на 1 меньше за каждое существо, призванное в этом ходу."),
    [SHADOWMERE]: make(SHADOWMERE, "Тенегрив", "Последний вздох: замешайте в колоду и увеличьте стоимость на 3."),
    [TOWER]: make(TOWER, "Башня", "+1/+1") };
  const changer = costCards.others[0];
  const mod = (id, values, sources, override = []) => {
    const t = new Tracker({ cards: new Cards(cards) }, 1000);
    t.loadDeck(new Map([[cards[id].baseId, 1]]), "x");
    const card = { CardNetUid: 77, CardId: id, CreatorCardId: 0, PreviousGameZoneType: 2, IsPremium: false,
      CurrentPosition: { OwningPlayerUid: 1000, GameZoneName: 3 }, AffectedAttributeName: [22, 24, 25], AffectedAttributeValue: values,
      BaseOverrideAttributeName: override, BaseOverrideAttributeValue: override.map(() => 0),
      Enchantments: sources.map(SourceCardId => ({ SourceCardId: Number(SourceCardId), Type: 2 })) };
    t.processQueue({ Queue: [{ Type: 30025, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], AffectedCardsArray: [card], MatchIntroPlayers: [] }] });
    t.publish();
    return t.windowCards("deck").map(r => r[3]).filter(Boolean);
  };
  assert.deepEqual(mod(ALDUIN, [16, 12, 12], [ALDUIN]), []);
  assert.deepEqual(mod(ALDUIN_ALT, [16, 12, 12], [ALDUIN_ALT]), []);
  assert.deepEqual(mod(HERO, [18, 12, 12], [HERO]), []);
  assert.deepEqual(mod(ALDUIN, [16, 14, 14], [ALDUIN, TOWER]), ["+2/+2"]);           // a buff that is not about cost
  assert.deepEqual(mod(ALDUIN, [15, 12, 12], [ALDUIN, changer]), ["cost 15"]);       // both its own and another card's
  assert.deepEqual(mod(ALDUIN, [19, 12, 12], [changer]), ["cost 19"]);
  assert.deepEqual(mod(ALDUIN, [0, 12, 12], [0]), ["cost 0"]);                       // unknown source, not its own
  assert.deepEqual(mod(ALDUIN, [0, 12, 12], [ALDUIN], [22]), ["cost 0"]);            // created with another base cost
  assert.deepEqual(mod(SHADOWMERE, [23, 15, 15], [SHADOWMERE]), ["cost 23, +3/+3"]); // a lasting change it gives itself
});

test("a card shuffling itself into the deck gets its new cost in any language", () => {
  const id = -1158751833;   // Shadowmere: +3/+3 and 3 more cost each time; it enters the deck without attributes
  const cards = { [id]: { id: String(id), baseId: String(id), inInventory: true, label: "Тенегрив", name: "Тенегрив", infoName: "Тенегрив", cost: 3, category: 0,
    baseManaCost: 3, baseAttack: 3, baseMaxHealth: 3, baseFlags: [], text: "Последний вздох: замешайте его, дайте +3/+3 и увеличьте стоимость на 3." } };
  const t = new Tracker({ cards: new Cards(cards) }, 1000);
  t.loadDeck(new Map([[String(id), 1]]), "x");
  const state = (uid, zone, prev, cardId) => ({ CardNetUid: uid, CardId: cardId, CreatorCardId: 0, PreviousGameZoneType: prev, IsPremium: false,
    CurrentPosition: { OwningPlayerUid: 1000, GameZoneName: zone }, AffectedAttributeName: [], AffectedAttributeValue: [] });
  const send = (Type, card, more = {}) => t.processQueue({ Queue: [{ Type, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], MatchIntroPlayers: [], AffectedCardsArray: [card], ...more }] });
  send(30025, state(50, 1, 4, id));
  t.processQueue({ Queue: [{ Type: 10001, ActorCardNetUid: 50, AffectedPlayersArray: [], MatchIntroPlayers: [], AffectedCardsArray: [] },
    { Type: 30016, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], MatchIntroPlayers: [], AffectedCardsArray: [state(51, 3, 1, id)] }] });
  t.publish();
  assert.deepEqual(t.windowCards("deck").map(r => r[3]).filter(Boolean), ["cost 6, +3/+3"]);
});

test("banished cards per side, face-down ones left out", () => {
  const t = new Tracker({ cards: new Cards(db) }, 1000);
  t.loadDeck(new Map([["100", 3], ["200", 2]]), "x");
  const banish = (uid, owner, cardId) => ({ CardNetUid: uid, CardId: cardId, CreatorCardId: 0, PreviousGameZoneType: 0, IsPremium: false,
    CurrentPosition: { OwningPlayerUid: owner, GameZoneName: 7 }, AffectedAttributeName: [], AffectedAttributeValue: [] });
  t.processQueue({ Queue: [{ Type: 30030, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], MatchIntroPlayers: [],
    AffectedCardsArray: [banish(50, 1000, 100), banish(51, 1000, 200), banish(52, 1000, 100), banish(60, 2000, 200), banish(61, 2000, 0)] }] });
  assert.deepEqual(t.banishedCards("mine"), [["200", 1], ["100", 2]]);
  assert.deepEqual(t.banishedCards("opp"), [["200", 1]]);
});
