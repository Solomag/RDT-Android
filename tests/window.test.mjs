// The deck window's content: modified copies carved out as their own rows (PC DeckEntries), and their attributes.
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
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
  const id = -1158751833;   // Shadowmere: +3/+3 and 3 more cost each time; in the recordings it gets its new state in the discard pile, then enters the deck without attributes
  const cards = { [id]: { id: String(id), baseId: String(id), inInventory: true, label: "Тенегрив", name: "Тенегрив", infoName: "Тенегрив", cost: 3, category: 0,
    baseManaCost: 3, baseAttack: 3, baseMaxHealth: 3, baseFlags: [], text: "Последний вздох: замешайте его, дайте +3/+3 и увеличьте стоимость на 3." } };
  const t = new Tracker({ cards: new Cards(cards) }, 1000);
  t.loadDeck(new Map([[String(id), 1]]), "x");
  const state = (uid, zone, prev, attrs = {}) => ({ CardNetUid: uid, CardId: id, CreatorCardId: 0, PreviousGameZoneType: prev, IsPremium: false, Enchantments: [],
    CurrentPosition: { OwningPlayerUid: 1000, GameZoneName: zone }, AffectedAttributeName: Object.keys(attrs).map(Number), AffectedAttributeValue: Object.values(attrs) });
  const item = (Type, card, more = {}) => ({ Type, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], MatchIntroPlayers: [], AffectedCardsArray: card ? [card] : [], ...more });
  t.processQueue({ Queue: [item(30025, state(50, 1, 4))] });
  t.processQueue({ Queue: [item(30077, state(51, 6, 1, { 22: 3, 24: 3, 25: 3 })), item(10012, null, { ActorCardNetUid: 50, EffectTriggerType: 72 }),
    item(30016, state(51, 6, 1, { 22: 6, 24: 6, 25: 6 })), item(30013, state(51, 3, 4)), item(20000)] });
  t.publish();
  assert.deepEqual(t.windowCards("deck").map(r => r[3]).filter(Boolean), ["cost 6, +3/+3"]);
});

// deck-wide buffs: the messages as in the recordings (Praetorian Commander 20261217-190340, Rimmen Purveyor 20261202-173739)
const wideDb = Object.fromEntries([
  [1, "Praetorian Commander", 0, "Creature - Imperial", 5], [2, "Khamira", 0, "Creature - Khajiit", 4], [3, "Master Swordsmith", 0, "Creature - Redguard", 4],
  [4, "Shrewd Strategist", 0, "Creature - Imperial", 3], [5, "Rimmen Purveyor", 0, "Creature - Dark Elf", 3], [6, "Wolf", 0, "Creature - Wolf Animal", 2],
  [7, "Cat", 0, "Creature - Khajiit MonsterHunterTarget", 1], [8, "Sword", 3, "Item", 2], [9, "Bolt", 1, "Action", 1], [10, "Assembled Titan", 0, "Creature - Factotum", 4],
  [11, "Nereid Sister", 0, "Creature - Nereid", 2], [12, "Dragon Mound", 2, "Support", 8], [13, "Drake", 0, "Creature - Dragon", 6],
].map(([id, infoName, category, type, cost]) => [id, { id: String(id), baseId: String(id), inInventory: true, label: `карта ${id}`, name: `карта ${id}`, infoName, type, category, cost,
  baseManaCost: cost, baseAttack: 2, baseMaxHealth: 2, baseFlags: [], text: "" }]));
function wideMatch(deck, db = wideDb) {
  const lines = [], t = new Tracker({ cards: new Cards(db), log: l => lines.push(l) }, 1000);
  t.loadDeck(new Map(Object.entries(deck)), "x");
  const card = (uid, id, zone, prev, attrs = {}, owner = 1000) => ({ CardNetUid: uid, CardId: id, CreatorCardId: 0, PreviousGameZoneType: prev, IsPremium: false, Enchantments: [],
    CurrentPosition: { OwningPlayerUid: owner, GameZoneName: zone }, AffectedAttributeName: Object.keys(attrs).map(Number), AffectedAttributeValue: Object.values(attrs) });
  const send = (...items) => { t.processQueue({ Queue: items.map(([Type, cards = [], more = {}]) => ({ Type, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], MatchIntroPlayers: [], AffectedCardsArray: cards, ...more })) }); t.publish(); };
  const mods = () => Object.fromEntries(t.windowCards("deck").filter(r => r[3]).map(r => [r[0], `${r[1]}x ${r[3]}`]));
  return { t, lines, card, send, mods };
}

test("deck-wide buffs: every matching face-down copy, never from the card text", () => {
  const m = wideMatch({ 6: 3, 7: 2, 8: 2, 9: 1 });
  m.send([30025, [m.card(50, 1, 1, 8)]], [10012, [], { ActorCardNetUid: 50, EffectTriggerType: 7 }], [20000]);
  assert.deepEqual(m.mods(), { 6: "3x +1/+1", 7: "2x +1/+1" });
  m.send([30025, [m.card(51, 2, 1, 8)]], [10012, [], { ActorCardNetUid: 51, EffectTriggerType: 8 }], [20000]);
  assert.deepEqual(m.mods(), { 6: "3x +1/+1", 7: "2x +2/+2" });
  m.send([30025, [m.card(52, 3, 1, 8)]]);
  m.send([10005]);
  assert.equal(m.mods()[8], "2x +1/+1");
  m.send([30025, [m.card(60, 1, 1, 8, {}, 2000)]], [10012, [], { ActorCardNetUid: 60, EffectTriggerType: 7 }], [20000]);
  assert.equal(m.mods()[6], "3x +1/+1");   // the opponent's
  m.send([30013, [m.card(70, 6, 4, 2, { 22: 2, 24: 3, 25: 3 })]]);
  assert.equal(m.mods()[6], "2x +1/+1");
  assert.ok(m.lines.some(l => l.startsWith("MODCHECK ok") && l.includes("deck-wide")), m.lines.join("\n"));
});

test("deck-wide buffs reach a token creature: its kind comes from the game card, not the inventory", () => {
  const cards = { ...wideDb, 20: { ...wideDb[6], id: "20", baseId: "20", inInventory: false, category: undefined } };
  const m = wideMatch({ 6: 1 }, cards);
  m.send([30005, [{ ...m.card(61, 20, 3, 16), CreatorCardId: 5 }]], [30025, [m.card(50, 1, 1, 8)]], [10012, [], { ActorCardNetUid: 50, EffectTriggerType: 7 }], [20000]);
  assert.deepEqual(m.mods(), { 6: "1x +1/+1", 20: "1x +1/+1" });
  assert.equal(m.t.deckRows.find(r => r.Id === "20").Category, 0);
});

test("deck-wide buffs by the consumed creature", () => {
  const m = wideMatch({ 6: 3, 7: 2, 9: 1 });
  m.send([30025, [m.card(50, 5, 1, 8)]], [30025, [m.card(51, 4, 1, 8)]]);
  m.send([30085, [m.card(80, 7, 7, 4)], { ActorCardNetUid: 50 }]);
  assert.deepEqual(m.mods(), { 7: "2x cost 0" });
  m.send([30085, [m.card(81, 6, 7, 4)], { ActorCardNetUid: 51 }]);
  assert.deepEqual(m.mods(), { 6: "3x +2/+2", 7: "2x cost 0" });
});

test("Assemble: the picked change is read off a visible Factotum", () => {
  const m = wideMatch({ 6: 1, 10: 3 });
  m.send([30013, [m.card(50, 10, 1, 8)]], [10012, [], { ActorCardNetUid: 50, EffectTriggerType: 13 }], [20000]);
  const left = m.t.windowCards("deck").find(r => r[0] === "10")[1];
  m.send([10012, [], { ActorCardNetUid: 50 }], [30016, [m.card(50, 10, 1, 8, { 22: 4, 24: 4, 25: 3 })]], [20000]);
  assert.deepEqual(m.mods(), { 10: `${left}x +2/+1` });
});

test("the cost table is what the generator makes of the card export", { skip: !existsSync("tests/golden/cards.json") }, () => {
  const table = JSON.parse(readFileSync("src/core/tracker/costcards.json", "utf8")), made = JSON.parse(execFileSync(process.execPath, ["tools/gen-costcards.mjs", "--print"], { encoding: "utf8" }));
  assert.deepEqual(table, made);
});

test("an opponent card replayed from the discard pile is the same copy", () => {
  const m = wideMatch({ 9: 1 }), opp = (uid, zone, prev) => m.card(uid, 6, zone, prev, {}, 2000), play = uid => [10007, [], { ActingPlayerInstanceId: 2000, ActorCardNetUid: uid }];
  const count = () => { m.t.refreshOpponent(); return m.t.windowCards("opp").find(r => r[0] === "6")?.[1]; };
  m.send([10000, [], { MatchIntroPlayers: [{ PlayerInstanceId: 2000 }] }]);
  m.send(play(60), [30013, [opp(60, 1, 8)]]);
  m.send([30077, [opp(61, 6, 1)]], [30013, [opp(60, 17, 1)]]);   // it dies: a new uid in the discard pile, then the old one leaves
  m.send(play(61), [30013, [opp(61, 1, 4)]]);
  assert.equal(count(), 1);
  m.send(play(62), [30013, [opp(62, 1, 8)]]);
  assert.equal(count(), 2);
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

// The server's deck counts in an item: { player: count }
const decks = counts => ({ AffectedPlayersArray: Object.entries(counts).map(([uid, n]) => ({ PlayerUid: Number(uid), ValidDeckCount: true, DeckCardCount: n })) });
const left = (m, id) => m.t.windowCards("deck").find(r => r[0] === id)?.[1] ?? 0;
const check = m => { m.t.publish(); m.t.logCheck(); return m.lines.at(-1); };

test("a deck card shown in the deck did not enter it", () => {
  const m = wideMatch({ 6: 3, 7: 3 });
  m.send([10005], [30013, [m.card(50, 7, 4, 2)], decks({ 1000: 5 })]);
  m.send([30084, [m.card(60, 0, 3, 16)]], [30051, [m.card(60, 6, 3, 16)]], [30013, [m.card(70, 6, 4, 2)], decks({ 1000: 4 })]);   // Merchant's Camel
  assert.equal(left(m, "6"), 2);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
  m.send([30005, [{ ...m.card(61, 9, 3, 16), CreatorCardId: 5 }], decks({ 1000: 5 })]);   // a new card does
  assert.equal(left(m, "9"), 1);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

test("cards taken from the other player's deck, told by whose count goes down", () => {
  const m = wideMatch({ 6: 3, 7: 3 });
  m.send([10005], [30013, [m.card(50, 7, 4, 2)], decks({ 1000: 5, 2000: 40 })]);
  m.send([30013, [m.card(60, 6, 4, 2, {}, 2000)], decks({ 1000: 4 })]);   // Shadowmarking
  assert.equal(left(m, "6"), 2);
  m.send([30013, [m.card(61, 6, 4, 2)], decks({ 2000: 39 })]);            // we take one that our deck list has too
  assert.equal(left(m, "6"), 2);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
  m.send([30013, [m.card(62, 0, 4, 2, {}, 2000)], decks({ 1000: 3 })]);   // The Ultimate Heist: face down
  assert.match(check(m), /1 unknown left/);
  m.send([30013, [m.card(62, 7, 1, 8, {}, 2000)]]);                       // until the opponent plays it
  assert.equal(left(m, "7"), 1);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

const state = (m, count, cards) => ({ FullGameState: { DuringMulligan: false, HistoryQueue: null,
  PlayerStates: [{ Player: { PlayerUid: 1000, ValidDeckCount: true, DeckCardCount: count }, StaticGameZones: [{ Lanes: [{ Cards: cards }] }] }, { Player: { PlayerUid: 2000 } }] } });
function playedMatch(m) {
  m.send([10005], [30013, [m.card(50, 6, 4, 2)], decks({ 1000: 8 })], [30013, [m.card(51, 7, 4, 2)], decks({ 1000: 7 })]);
  m.send([30025, [m.card(52, 1, 1, 8)]], [10012, [], { ActorCardNetUid: 52, EffectTriggerType: 7 }], [20000]);
  m.send([30005, [{ ...m.card(53, 8, 4, 16), CreatorCardId: 5 }]], [30030, [m.card(54, 9, 7, 8)]]);
  m.send([10007, [], { ActingPlayerInstanceId: 2000, ActorCardNetUid: 80 }], [30013, [m.card(80, 6, 1, 8, {}, 2000)]]);
  m.send([10007, [], { ActingPlayerInstanceId: 2000, ActorCardNetUid: 81 }], [30013, [m.card(81, 6, 1, 8, {}, 2000)]]);
}
const table = m => [m.card(50, 6, 4, 2), m.card(51, 7, 4, 2), m.card(52, 1, 1, 8)];
const opp = m => { m.t.refreshOpponent(); return m.t.windowCards("opp").map(r => [r[0], r[1]]); };

test("the saved match is used when other messages come before the state", () => {
  const deck = { 6: 3, 7: 3, 8: 3 }, a = wideMatch(deck);
  playedMatch(a);
  const text = a.t.snapshot(), b = wideMatch(deck);
  b.t.offerSnapshot(text);
  b.send([10001], [30029], [20000]);
  assert.equal(b.t.snapshot(), text);   // not lost before the state comes
  b.send([11, [], state(b, 7, table(b))]);
  assert.deepEqual(b.t.windowCards("deck"), a.t.windowCards("deck"));
  assert.deepEqual(opp(b), [["6", 2]]);
});

test("a card that died while no messages came is not one more card out of the deck", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
  playedMatch(m);
  const [wolf, ...rest] = table(m);
  m.send([11, [], state(m, 6, [{ ...wolf, CardNetUid: 90, CurrentPosition: { OwningPlayerUid: 1000, GameZoneName: 6 } }, ...rest, m.card(55, 7, 4, 2)])]);
  assert.equal(left(m, "6"), 2);
  assert.equal(left(m, "7"), 1);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

// a card of the state with a uid not seen before; previous: the kind of zone it came from (2 the deck, 8 the board, 16 none)
const fresh = (m, uid, id, previous, zone = 1) => ({ ...m.card(uid, id, zone, 0), PreviousGameZoneType: previous });

test("a card drawn while no messages came is counted though another copy was banished before", () => {
  for (const banishedShown of [false, true]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    const [wolf, ...rest] = table(m);
    const banished = { ...m.card(50, 6, 7, 2) };
    m.send([30030, [banished]]);
    m.send([11, [], state(m, 6, [...(banishedShown ? [banished] : []), ...rest, fresh(m, 91, 6, 2)])]);
    assert.equal(left(m, "6"), 1);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a banished card that came back and died while no messages came is not one more card out of the deck", () => {
  const deck = { 6: 3, 7: 3, 8: 3 };
  for (const restarted of [false, true]) {
    let m = wideMatch(deck);
    playedMatch(m);
    const [, ...rest] = table(m);
    m.send([30030, [{ ...m.card(50, 6, 7, 2) }]], [30013, [fresh(m, 70, 6, 16)]]);
    if (restarted) { const text = m.t.snapshot(); m = wideMatch(deck); m.t.offerSnapshot(text); }
    m.send([11, [], state(m, 7, [...rest, fresh(m, 90, 6, 1, 6)])]);
    assert.equal(left(m, "6"), 2);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a created copy in the deck, drawn while no messages came, is taken off its row", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 }), shown = () => m.t.windowCards("deck").filter(r => r[0] === "6").reduce((n, r) => n + r[1], 0);
  playedMatch(m);
  const before = shown();
  m.send([30005, [{ ...m.card(70, 6, 3, 16), CreatorCardId: 5 }], decks({ 1000: 8 })]);
  assert.equal(shown(), before + 1);
  m.send([11, [], state(m, 7, [...table(m), { ...m.card(90, 6, 4, 2), CreatorCardId: 5 }])]);
  assert.equal(shown(), before);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

test("a copy made and drawn while no messages came is not taken off its row", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
  playedMatch(m);
  const before = left(m, "6");
  m.send([11, [], state(m, 7, [...table(m), { ...m.card(90, 6, 4, 2), CreatorCardId: 5 }])]);
  assert.equal(left(m, "6"), before);
});

test("a copy made and drawn while no messages came is not taken for the copy shuffled in before", () => {
  for (const restarted of [false, true]) {
    const deck = { 6: 3, 7: 3, 8: 3 }, drawn = () => m.t.deckRows.find(r => r.Id === "6").Drawn;
    let m = wideMatch(deck);
    playedMatch(m);
    m.send([30005, [{ ...m.card(70, 6, 3, 16), CreatorCardId: 5 }], decks({ 1000: 8 })]);
    const before = drawn();
    if (restarted) { const text = m.t.snapshot(); m = wideMatch(deck); m.t.offerSnapshot(text); }
    m.send([11, [], state(m, 8, [...table(m), { ...m.card(90, 6, 4, 2), CreatorCardId: 5 }])]);
    assert.equal(drawn(), before);
    m.send([30013, [{ ...m.card(70, 6, 4, 2), CreatorCardId: 5 }], decks({ 1000: 7 })]);
    assert.equal(drawn(), before + 1);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a card drawn while no messages came is counted though a created copy was drawn before", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
  playedMatch(m);
  const before = left(m, "6"), created = { ...m.card(70, 6, 3, 16), CreatorCardId: 5 };
  m.send([30005, [created]]);
  m.send([30013, [{ ...m.card(70, 6, 4, 2), CreatorCardId: 5 }]]);
  assert.equal(left(m, "6"), before);
  m.send([11, [], state(m, 7, [...table(m), { ...m.card(70, 6, 4, 2), CreatorCardId: 5 }, fresh(m, 91, 6, 2, 4)])]);
  assert.equal(left(m, "6"), before - 1);
});

const made = (m, uid, id = 6) => ({ ...m.card(uid, id, 4, 2), CreatorCardId: 5 });   // a created card drawn from the deck
const row = (m, id) => { const r = m.t.deckRows.find(r => r.Id === id); return r ? [r.RawRemaining, r.Copies] : undefined; };

test("a copy made and drawn while no messages came is told from the one in the deck after the drawn deck cards are counted", () => {
  for (const order of [0, 1]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    m.send([30005, [{ ...m.card(70, 6, 3, 16), CreatorCardId: 5 }], decks({ 1000: 8 })]);
    const drawn = [made(m, 90), m.card(91, 7, 4, 2)];
    m.send([11, [], state(m, 7, [...table(m), ...(order ? drawn.reverse() : drawn)])]);
    assert.deepEqual(row(m, "6"), [3, 1]);
    assert.equal(left(m, "7"), 1);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a drawn copy put back into the deck is a copy again", () => {
  for (const faceDown of [false, true]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    m.send([30005, [{ ...m.card(70, 6, 3, 16), CreatorCardId: 5 }], decks({ 1000: 8 })]);
    m.send([30013, [made(m, 71)], decks({ 1000: 7 })]);   // a new uid
    assert.deepEqual(row(m, "6"), [2, 0]);
    m.send([30013, [{ ...m.card(71, faceDown ? 0 : 6, 3, 4), CreatorCardId: faceDown ? 0 : 5 }], decks({ 1000: 8 })]);
    assert.deepEqual(row(m, "6"), [3, 1]);
    m.send([11, [], state(m, 7, [...table(m), made(m, 90)])]);
    assert.deepEqual(row(m, "6"), [2, 0]);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a created card drawn while no messages came is the unknown one that entered before", () => {
  for (const [id, before, after] of [["6", 2, 2], ["9", undefined, 0], ["10", 0, 0]]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 2, 10: 1 });
    playedMatch(m);
    m.send([30013, [m.card(56, 10, 4, 2)], decks({ 1000: 6 })]);
    m.send([30084, [m.card(60, 0, 3, 16)], decks({ 1000: 7 })]);
    assert.equal(row(m, id)?.[0], before);
    m.send([11, [], state(m, 6, [...table(m), m.card(56, 10, 4, 2), made(m, 90, Number(id))])]);
    assert.deepEqual(row(m, id), [after, 0], id);
    assert.equal(m.t.unknownEntered, 0);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("one created card not in the deck list takes one unknown card, whatever their number", () => {
  for (const gap of [false, true]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    m.send([30084, [m.card(60, 0, 3, 16)], decks({ 1000: 8 })]);
    m.send([30084, [m.card(61, 0, 3, 16)], decks({ 1000: 9 })]);
    m.send(gap ? [11, [], state(m, 8, [...table(m), made(m, 90, 9)])] : [30013, [made(m, 90, 9)], decks({ 1000: 8 })]);
    assert.deepEqual(row(m, "9"), [0, 0]);
    assert.equal(m.t.unknownEntered, 1);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("the copy known in the deck is taken before one made and drawn while no messages came", () => {
  for (const order of [0, 1]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    m.send([30005, [{ ...m.card(70, 6, 3, 16), CreatorCardId: 5 }], decks({ 1000: 8 })]);
    const drawn = [made(m, 90), made(m, 70)];
    m.send([11, [], state(m, 7, [...table(m), ...(order ? drawn.reverse() : drawn)])]);
    assert.deepEqual(row(m, "6"), [2, 0]);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a card made while no messages came and put into the deck face down is a copy there", () => {
  for (const order of [0, 1]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    m.send([11, [], state(m, 7, [...table(m), made(m, 103)])]);
    m.send([30013, [m.card(103, 0, 3, 4)], decks({ 1000: 8 })]);
    assert.deepEqual(row(m, "6"), [3, 1]);
    m.send([30005, [{ ...m.card(111, 6, 3, 16), CreatorCardId: 5 }], decks({ 1000: 9 })]);
    const drawn = [made(m, 112), made(m, 103)];
    m.send([11, [], state(m, 7, [...table(m), ...(order ? drawn.reverse() : drawn)])]);
    assert.deepEqual(row(m, "6"), [2, 0]);
    assert.match(check(m), /CHECK: OK .*deck diff 0/);
  }
});

test("a card with a known copy in the deck is taken before one that may be the unknown card", () => {
  for (const order of [0, 1]) {
    const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
    playedMatch(m);
    m.send([30005, [{ ...m.card(70, 9, 3, 16), CreatorCardId: 5 }], decks({ 1000: 8 })], [30084, [m.card(60, 0, 3, 16)], decks({ 1000: 9 })]);
    const drawn = [made(m, 106, 7), made(m, 105, 9)];
    m.send([11, [], state(m, 8, [...table(m), ...(order ? drawn.reverse() : drawn)])]);
    assert.deepEqual(row(m, "9"), [0, 0]);
    assert.equal(m.t.unknownEntered, 1);
  }
});

test("a card made while no messages came is not taken off the deck", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
  playedMatch(m);
  m.send([11, [], state(m, 7, [...table(m), fresh(m, 91, 6, 16)])]);   // no creator, no zone it came from
  assert.equal(left(m, "6"), 2);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

test("a card drawn while another one entered the deck is still counted", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
  playedMatch(m);
  m.send([11, [], state(m, 7, [...table(m), fresh(m, 91, 6, 8)])]);   // drawn and played
  assert.equal(left(m, "6"), 1);
});

test("a shared keyword is no change on a card that has it", () => {
  const m = wideMatch({ 11: 3 }, { ...wideDb, 11: { ...wideDb[11], baseFlags: ["Guard"] } });
  m.send([30013, [m.card(50, 11, 1, 8)]], [30013, [m.card(50, 11, 3, 1)]]);
  m.send([30013, [m.card(51, 11, 1, 8, { 29: 1 })]], [30079, [m.card(51, 11, 1, 8, { 29: 1, 47: 1 })]]);
  assert.ok(m.t.windowCards("deck").every(r => !/Guard/.test(r[3] ?? "")), JSON.stringify(m.t.windowCards("deck")));
});

test("a card taken face down and played as another one still counts as gone from our deck", () => {
  const m = wideMatch({ 6: 3, 7: 3 });
  m.send([10005], [30013, [m.card(50, 7, 4, 2)], decks({ 1000: 5, 2000: 40 })]);
  m.send([30013, [m.card(62, 0, 4, 2, {}, 2000)], decks({ 1000: 4 })]);
  m.send([30013, [m.card(62, 9, 1, 8, {}, 2000)]]);
  m.send([30005, [{ ...m.card(70, 9, 3, 16), CreatorCardId: 5 }], decks({ 1000: 5 })]);   // our own new one of the same name
  m.send([30013, [m.card(62, 9, 6, 1, {}, 2000)]]);
  assert.equal(left(m, "9"), 1);
  assert.match(check(m), /1 unknown left.*deck diff 0/);
});

test("our draw in an item with both decks, our count not known before", () => {
  const m = wideMatch({ 6: 3, 7: 3 });
  m.send([10005], [30013, [m.card(70, 0, 4, 2, {}, 2000)], decks({ 2000: 40 })]);
  m.send([30013, [m.card(50, 7, 4, 2)], decks({ 1000: 5, 2000: 39 })]);
  assert.equal(left(m, "7"), 2);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

test("a full state in the middle of the match keeps what was tracked", () => {
  const m = wideMatch({ 6: 3, 7: 3, 8: 3 });
  playedMatch(m);
  m.send([30013, [m.card(82, 0, 4, 2, {}, 2000)], decks({ 2000: 40 })]);
  m.send([11, [], state(m, 6, [...table(m), m.card(55, 7, 4, 2)])]);   // one more card drawn while no messages came
  assert.deepEqual(m.mods(), { 6: "2x +1/+1", 7: "1x +1/+1" });
  assert.deepEqual(m.t.banishedCards("mine"), [["9", 1]]);
  assert.deepEqual(opp(m), [["6", 2]]);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});

test("the tracking survives a new stream of the same match only", () => {
  const deck = { 6: 3, 7: 3, 8: 3 }, a = wideMatch(deck);
  playedMatch(a);
  const text = a.t.snapshot(), b = wideMatch(deck);
  b.t.offerSnapshot(text);
  b.send([11, [], state(b, 7, table(b))]);
  b.send([11, [], state(b, 7, table(b))]);
  assert.deepEqual(b.t.windowCards("deck"), a.t.windowCards("deck"));
  assert.deepEqual(b.t.banishedCards("mine"), [["9", 1]]);
  assert.deepEqual(opp(b), [["6", 2]]);
  assert.equal(b.t.snapshot().length > 0, true);
  for (const [other, cards] of [[deck, m => [m.card(50, 7, 4, 2), m.card(51, 8, 4, 2), m.card(52, 6, 1, 8)]], [{ 6: 3, 7: 3, 9: 3 }, table]]) {   // another match; another deck
    const c = wideMatch(other);
    c.t.offerSnapshot(text);
    c.send([11, [], state(c, 7, cards(c))]);
    assert.deepEqual(c.mods(), {});
    assert.deepEqual(opp(c), []);
  }
  const broken = wideMatch(deck);
  broken.t.offerSnapshot(text.slice(0, 200));
  broken.send([11, [], state(broken, 7, table(broken))]);
  assert.equal(left(broken, "8"), 3);
});

test("keywords shared by Nereid Sisters, the deck turned into random cards", () => {
  const m = wideMatch({ 11: 3, 6: 2 });
  m.send([30013, [m.card(50, 11, 1, 8)]], [30079, [m.card(50, 11, 1, 8, { 29: 1 })]]);
  const n = left(m, "11");
  assert.deepEqual(m.mods(), { 11: `${n}x Guard` });
  m.send([30079, [m.card(50, 11, 1, 8, { 29: 1, 47: 1 })]]);
  assert.deepEqual(m.mods(), { 11: `${n}x Guard, Ward` });
  m.send([30013, [m.card(55, 11, 4, 2, { 29: 1, 47: 1 })]]);
  assert.ok(!m.lines.some(l => /MISMATCH/.test(l)));
  m.send([30013, [m.card(51, 6, 4, 2)], decks({ 1000: n })]);
  m.send([30013, [m.card(52, 12, 5, 8)]], [10012, [], { ActorCardNetUid: 52, EffectTriggerType: 7 }], [20000]);
  assert.deepEqual(m.t.windowCards("deck"), []);
  m.send([30013, [m.card(53, 13, 4, 2)], decks({ 1000: n - 1 })]);
  m.send([30013, [m.card(54, 6, 4, 2)], decks({ 1000: n - 2 })]);
  assert.match(check(m), /CHECK: OK .*deck diff 0/);
});
