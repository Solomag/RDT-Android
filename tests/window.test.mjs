// The deck window's content: modified copies carved out as their own rows (PC DeckEntries), and their attributes.
import test from "node:test";
import assert from "node:assert/strict";
import { Tracker, Cards } from "../build/core.mjs";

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

test("a cost set by the card's own text is not a modification", () => {
  const alduin = { id: "300", baseId: "300", inInventory: true, label: "Alduin", name: "Alduin", cost: 20, category: 0, baseManaCost: 20, baseAttack: 12, baseMaxHealth: 12, baseFlags: [],
    text: "Costs 2 less for each Dragon in your discard pile.\n<b><color=#E9E0CD>Summon:</color></b> Destroy all other creatures." };
  // someone else's cost in the text: a different own cost is still a change
  const shrine = { ...alduin, id: "400", baseId: "400", label: "Shrine", name: "Shrine", text: "Your creatures and actions cost 1 less." };
  const rows = (id, values) => {
    const t = new Tracker({ cards: new Cards({ ...db, "300": alduin, "400": shrine }) }, 1000);
    t.loadDeck(new Map([[String(id), 1]]), "x");
    const card = { CardNetUid: 77, CardId: id, CreatorCardId: 0, PreviousGameZoneType: 2, IsPremium: false,
      CurrentPosition: { OwningPlayerUid: 1000, GameZoneName: 3 }, AffectedAttributeName: [22, 24, 25], AffectedAttributeValue: values };
    t.processQueue({ Queue: [{ Type: 30025, ActingPlayerInstanceId: 1000, AffectedPlayersArray: [], AffectedCardsArray: [card], MatchIntroPlayers: [] }] });
    t.publish();
    return t.windowCards("deck").map(r => r[3]).filter(Boolean);
  };
  assert.deepEqual(rows(300, [16, 12, 12]), []);
  assert.deepEqual(rows(300, [16, 14, 14]), ["+2/+2"]);   // real changes stay
  assert.deepEqual(rows(400, [16, 12, 12]), ["cost 16"]);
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
