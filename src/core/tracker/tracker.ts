// The tracking core, ported from the PC tracker (RebornDeckTracker/Match/MatchTracker.Events.cs, .Deck.cs, .Opponent.cs,
// .Replay.cs snapshot/CHECK, .Picker.cs DeckEntries). Same state, same rules, same log lines where the golden bench
// compares them ("UI deck", "UI opp", "CHECK:"). Input: decoded HistoryQueue objects (proto/decode.ts or the phone adapter).
// The state across a reconnect is kept by snapshot/restore below (the PC's pools.txt, other means).
// Not ported yet (no effect on a replay): clock, stats/upload, opponent profiles and deck library choices.
import { Cards, CardMeta } from "./cards";
import { isCostChanger, isOwnCostCard } from "./costcards";
import { addDelta, assembledBuff, buffMatches, DeckBuff, DeckBuffs, DeckTransforms, deltaLabel, gainedKeywords, SharesKeywords, TriggerAssemble, TriggerPilfer, TriggerSummon, TypeConsume } from "./deckbuffs";

export class OverlayRow {
  Id = ""; Name = ""; Color = ""; Cost = -1; Category = 1; Unique = false; Prophecy = false;
  Start = 0; Total = 0; Drawn = 0; Copies = 0; Gone = 0; Mods = ""; Cap = Number.MAX_SAFE_INTEGER; Sure = 0;
  ArtId = ""; Premium = false;
  Versions = new Map<string, number>(); VersionDrawn = new Map<string, number>();
  get RawRemaining() { return Math.max(0, this.Total - this.Drawn); }
  get Remaining() { return Math.min(this.Cap, Math.max(0, this.Total - this.Drawn)); }
}

export interface TrackerSettings { showLeft: boolean; countLeftOnly: boolean; artVersions: boolean }
export interface BotDecks { byAiId?: Record<string, string>; byScenario?: Record<string, string>; decks?: Record<string, { name?: string; cards?: { id: string; count: number }[] }> }
export interface TrackerEnv {
  cards: Cards;
  settings?: Partial<TrackerSettings>;
  bots?: BotDecks;
  aiDifficulty?: string;   // RetryData.AiDifficulty (not in the recording)
  scenario?: string;       // RetryData.CampaignData.scenarioName
  log?: (line: string) => void;
}

const ZoneCreatureBoard = 1, ZoneBoard = 5, ZoneAvatarBoard = 2, ZoneDeck = 3, ZoneHand = 4, ZoneView = 15, ZoneRemoveFromGame = 7, ZoneDeathrattle = 17;
const ZoneAvatarDeck = 10, ZoneAvatarCemetery = 11, ZoneHeroPowerBoard = 12;
const ZoneTypeDeck = 2, ZoneTypeNone = 16;
const TypeFullCardRefresh = 30025, TypeFullGameState = 11, TypeGameEnd = 10002, TypeTurnStart = 10005, TypePlayCard = 10007;
const TypeDrawForMulligan = 30072, TypeCreateToken = 30005, TypeTransformCard = 30018, TypeChangeCard = 30050, TypeRedrawForMulligan = 30073;
const TypeAddToDiscard = 30077;
const SubtypeColors = ["Strength", "Intelligence", "Willpower", "Agility", "Endurance"];
const FirstColorSubtype = 9;
const UnknownCard = "unknown";
const KeywordAttributes = [28, 29, 30, 31, 46, 47, 48, 70];
const KeywordEnum = ["Charge", "Taunt", "Cover", "Deathtouch", "Breakthrough", "Ward", "Regenerate", "Drain"];
const KeywordShown = ["Charge", "Guard", "Cover", "Lethal", "Breakthrough", "Ward", "Regenerate", "Drain"];
const AttrManaCost = 22, AttrAttack = 24, AttrMaxHealth = 25;
const EnchantmentStandard = 2;

const inc = <K>(m: Map<K, number>, k: K, by = 1) => m.set(k, (m.get(k) ?? 0) + by);
const ordinal = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export class Tracker {
  readonly lines: string[] = [];
  private cards: Cards;
  private settings: TrackerSettings;

  // deck
  deckRows: OverlayRow[] | null = null;
  rowById: Map<string, OverlayRow> | null = null;
  loadedDeckName = "";
  private trackedTotal = 0;
  private myCreatedRows: OverlayRow[] = [];
  private oppRows: OverlayRow[] = [];
  private currentVersion = "";

  // events
  private uidZone = new Map<number, number>();
  private uidKey = new Map<number, string>();
  private drawnUid = new Map<number, string>();
  private unknownLeftUid = new Map<number, boolean>();            // false: seen since, but as a card the deck had none of
  private unknownLeftZone = new Map<number, number>();
  private viewFromDeck = new Map<number, boolean>();
  private unknownEntered = 0;
  serverDeckCount = -1;
  private lastEventsDiff = Number.MIN_SAFE_INTEGER;
  private maxEventsDiff = 0; private eventsDiffChanges = 0;
  private cardIds = new Map<number, number>();
  private opponentSeen = new Map<string, boolean>();
  private plays: [number, number][] = [];
  private nonDeckUid = new Map<number, boolean>();
  private uidOwner = new Map<number, number>();
  private opponentCreated = new Map<string, number>();
  private myCreated = new Map<string, number>();
  private myBanished = new Map<string, number>();
  private oppBanished = new Map<string, number>();
  private banishedUid = new Map<number, boolean>();
  private goneUid = new Map<number, boolean>();
  private firstCardId = new Map<number, number>();
  private copyUid = new Map<number, boolean>();
  private avatarUid = new Map<number, boolean>();
  private changedSeen = new Map<string, boolean>();
  private headerActor = 0;
  private queueStartCount = -1; private ownLeftInQueue = 0; private ownEnteredInQueue = 0;
  private oppFromDeck: [number, number, string][] = [];
  private stolenUid = new Map<number, boolean>();                 // left our deck to the opponent, by the item's deck count
  private queueTrace: string[] = [];
  private diedToDiscard = new Map<string, number>();
  private diedToDeathrattle = new Map<string, number>();
  private traceDumps = 0;
  private deckMods = new Map<number, string>();
  private pastHistoryQueue: any = null;
  private replayingPast = false;
  private opponentUid = 0;
  private opponentName = "";
  private opponentHuman = false;
  private opponentAiId = 0;
  private opponentColors: string[] = [];
  private firstPlayer = 0; private turnStarts = 0;
  private resumed = false;
  private debugCommands = new Map<string, number>();
  private liveEventsSeen = false;
  private incrementalState = false;
  private headerSeq = 0;
  private buffedBy = new Map<number, number>();
  private reconciled = 0; private fakeUnknownUid = 0;
  private fullStateInQueue = false;
  private deckCounts = new Map<number, number>();                // player -> cards in their deck, by the server
  private itemDecks = new Set<number>();                          // the players whose deck the current item takes cards from
  private stateOut = new Map<string, number>();                  // row -> own cards of the deck list a full state shows outside the deck
  private goneBefore = new Map<string, number>();                // row -> its banished and stolen cards before that state
  private cameBack = new Map<string, number>();                  // row -> of its banished cards, back in play under a new uid
  private stateCount = -1;                                        // the deck count of that state, -1: not told
  private deckRefreshedBy = new Set<string>();                    // what changed face-down cards of the own deck, not in the table
  private saved = "";                                             // a snapshot of an earlier stream, maybe of this match
  private ownState = new Map<number, [number, string]>();        // own card uid -> [queue it came in, its attribute label]
  private queueSeq = 0;
  private wideMods = new Map<string, [number, number, number, string[]]>(); // row -> attack, health, cost, keywords of its unseen copies in the deck
  private pendingAssemble = 0; private assembledSeq = -1;         // Assemble picks not seen on a Factotum yet; the header of the last one seen
  private oppBackToHand = new Map<string, number>();
  private oppBackToHandUid = new Map<number, boolean>();
  private earlierUid = new Map<number, number>();                 // a card's uid in the discard pile -> its uid before
  private oppDiscarded: [number, number][] = [];                  // [uid, owner] put into the discard pile in this message, not linked yet
  private graveyardIssue = "";
  gameEnded = false;

  // opponent window
  private oppDeck: Map<string, number> | null = null;
  private oppDeckName = "";

  // snapshots
  private lastSnapshot: Map<string, string>[] = [new Map(), new Map()];

  // the window settings can change during a match (the phone's settings panel)
  setSettings(s: Partial<TrackerSettings>) { this.settings = { ...this.settings, ...s }; }

  setLocal(local: number) { if (local > 0) this.local = local; }

  // a full state in this queue pointed at a past history (the live adapter compares the Il2Cpp objects instead)
  get expectsPastHistory() { return this.pastHistoryQueue != null; }

  constructor(private env: TrackerEnv, private local: number) {
    this.cards = env.cards;
    this.settings = { showLeft: false, countLeftOnly: false, artVersions: false, ...(env.settings ?? {}) };
  }

  log(line: string) { this.lines.push(line); this.env.log?.(line); }
  private label(key: string) { return this.cards.label(key); }
  private keyOf(cardId: number) { return this.cards.keyOf(cardId); }

  // ---- deck rows (MatchTracker.Deck.cs) ----

  // The match deck as base card -> copies (LoadDeckRows with the replay's recorded deck).
  loadDeck(cards: Map<string, number>, name: string) {
    const rows: OverlayRow[] = [], byId = new Map<string, OverlayRow>();
    for (const [id, count] of cards) {
      if (count <= 0) continue;
      const meta = this.cards.meta(id);
      const baseId = meta ? meta.BaseId : id;
      let row = byId.get(baseId);
      if (!row) { row = this.newRow(baseId, meta && meta.Name.length > 0 ? meta.Name : id, meta); byId.set(baseId, row); rows.push(row); }
      row.Total += count; row.Start += count;
    }
    sortRows(rows);
    this.deckRows = rows;
    this.rowById = byId;
    this.loadedDeckName = name;
    this.resetEvents();
    this.publish();
  }

  private newRow(id: string, name: string, meta: CardMeta | null): OverlayRow {
    const row = new OverlayRow();
    row.Id = id; row.Name = name;
    if (meta) { row.Color = meta.Color; row.Cost = meta.Cost; row.Category = meta.Category; row.Unique = meta.Unique; row.Prophecy = meta.Prophecy; }
    else {
      const info = this.cards.info(id);
      if (info) {
        row.Cost = info.Cost;
        row.Color = info.Colors;
        row.Category = this.cards.category(id);
      }
    }
    return row;
  }

  private addRow(id: string, name: string, meta: CardMeta | null): OverlayRow {
    const row = this.newRow(id, name, meta);
    this.rowById!.set(id, row);
    this.deckRows!.push(row);
    sortRows(this.deckRows!);
    return row;
  }

  private versionLeft(row: OverlayRow, delta: number) {
    if (row.Versions.size === 0) return;
    let pick: string | null = null;
    const count = row.Versions.get(this.currentVersion);
    if (count !== undefined) {
      const drawn = row.VersionDrawn.get(this.currentVersion) ?? 0;
      if (delta > 0 ? drawn < count : drawn > 0) pick = this.currentVersion;
    }
    if (pick == null)
      for (const [k, v] of row.Versions) {
        const drawn = row.VersionDrawn.get(k) ?? 0;
        if (delta > 0 ? drawn < v : drawn > 0) { pick = k; break; }
      }
    if (pick == null) return;
    row.VersionDrawn.set(pick, (row.VersionDrawn.get(pick) ?? 0) + delta);
  }

  publish() {
    if (!this.deckRows) return;
    this.publishDeckMods();
    const capped = this.unknownLeftUid.size > 0 && this.serverDeckCount >= 0;
    let sure = 0;
    if (capped) for (const row of this.deckRows) sure += Math.min(row.Sure, row.RawRemaining);
    const cap = capped ? Math.max(0, this.serverDeckCount - sure) : Number.MAX_SAFE_INTEGER;
    let remaining = 0;
    for (const row of this.deckRows) {
      row.Cap = capped ? Math.min(row.Sure, row.RawRemaining) + cap : Number.MAX_SAFE_INTEGER;
      remaining += row.RawRemaining;
    }
    this.trackedTotal = remaining;
    const created: OverlayRow[] = [];
    for (const [key, n] of this.myCreated) {
      const row = this.newRow(key, this.label(key), this.cards.meta(key));
      row.Total = row.Drawn = n; row.Start = -1;
      created.push(row);
    }
    sortRows(created);
    this.myCreatedRows = created;
  }

  // ---- events (MatchTracker.Events.cs) ----

  private resetCardEvents() {
    for (const m of [this.uidZone, this.uidKey, this.drawnUid, this.unknownLeftUid, this.unknownLeftZone, this.viewFromDeck, this.deckMods,
      this.ownState, this.wideMods, this.buffedBy, this.cardIds, this.opponentSeen, this.oppBackToHand,
      this.oppBackToHandUid, this.earlierUid, this.stolenUid, this.nonDeckUid, this.uidOwner, this.opponentCreated, this.myCreated, this.myBanished, this.oppBanished,
      this.banishedUid, this.goneUid, this.cameBack, this.firstCardId, this.copyUid, this.avatarUid, this.changedSeen] as Map<any, any>[]) m.clear();
    this.deckRefreshedBy.clear();
    this.unknownEntered = 0;
    this.pendingAssemble = 0; this.assembledSeq = -1;
    this.reconciled = 0;
    this.lastEventsDiff = Number.MIN_SAFE_INTEGER;
    this.maxEventsDiff = this.eventsDiffChanges = this.traceDumps = 0;
    this.graveyardIssue = "";
    this.plays = [];
    this.headerActor = 0;
  }

  resetEvents() {
    this.resetCardEvents();
    this.lastSnapshot = [new Map(), new Map()];
    this.serverDeckCount = -1;
    this.deckCounts.clear();
    this.opponentUid = 0; this.opponentName = ""; this.opponentHuman = false; this.opponentAiId = 0;
    this.opponentColors = [];
    this.firstPlayer = this.turnStarts = 0;
    this.resumed = false;
    this.liveEventsSeen = false;
    this.oppDeck = null; this.oppDeckName = "";
    this.oppRows = [];
  }

  // isPast: the live adapter's verdict that this queue is the reconnect's past history (same object as the full state's
  // HistoryQueue); a replay decodes it anew, so there the content decides (the PC replay counts that history twice).
  processQueue(queue: any, isPast?: boolean) {
    const local = this.local;
    if (local <= 0) { this.log("Events: local player id unknown"); return; }
    this.queueSeq++;
    this.queueStartCount = this.serverDeckCount;
    this.ownLeftInQueue = this.ownEnteredInQueue = 0;
    this.oppFromDeck = [];
    this.queueTrace = [];
    this.diedToDiscard.clear();
    this.diedToDeathrattle.clear();
    this.replayingPast = isPast ?? (this.pastHistoryQueue != null && sameQueue(queue, this.pastHistoryQueue));
    if (this.replayingPast) {
      this.pastHistoryQueue = null;
      this.log("Events: history before the reconnect, already in the game state (own deck not recounted)");
      try { this.processQueueItems(queue, local); } finally { this.replayingPast = false; this.oppFromDeck = []; }
      return;
    }
    this.processQueueItems(queue, local);
    this.resolveStolenFromDeck(local);
    let drop = this.queueStartCount >= 0 && this.serverDeckCount >= 0 ? this.queueStartCount - this.serverDeckCount - this.ownLeftInQueue + this.ownEnteredInQueue : 0;
    if (this.fullStateInQueue) drop = 0;
    if (drop !== 0 && this.traceDumps < 20) {
      this.traceDumps++;
      this.log(`Events: server deck changed by ${this.serverDeckCount - this.queueStartCount} but we saw ${this.ownLeftInQueue} left / ${this.ownEnteredInQueue} entered; card events: ${this.queueTrace.join("; ")}`);
    }
    if (drop !== 0) this.reconcile(drop);
    if (!this.fullStateInQueue) this.liveEventsSeen = true;
    this.fullStateInQueue = false;
  }

  private reconcile(drop: number) {
    this.reconciled += Math.abs(drop);
    if (drop < 0) {
      this.unknownEntered += -drop;
      this.log(`Events: ${-drop} card(s) entered the deck without an event, counted as unknown`);
      return;
    }
    for (let i = 0; i < drop; i++) {
      const fake = --this.fakeUnknownUid;
      this.unknownLeftUid.set(fake, true);
      this.unknownLeftZone.set(fake, -1);
    }
    this.log(`Events: ${drop} card(s) left the deck without an event, counted as unknown`);
  }

  private processQueueItems(queue: any, local: number) {
    this.oppDiscarded = [];
    for (const item of queue?.Queue ?? []) {
      if (!item) continue;
      const type = item.Type;
      this.itemDecks.clear();
      if (type === TypeFullGameState && this.replayingPast) { this.log("Events: old game state in the reconnect history skipped"); continue; }
      if (type === TypeFullGameState) { this.applyFullGameState(item.FullGameState, local); continue; }
      for (const player of item.MatchIntroPlayers ?? []) if (player) this.onIntroPlayer(player, local);
      const acting = item.ActingPlayerInstanceId;
      if (type === TypeTurnStart && !this.replayingPast) {
        this.turnStarts++;
        if (acting === local) this.deckBuffsAtTurnStart(local);
        if (this.firstPlayer === 0) this.firstPlayer = acting;
      } else if (type === TypePlayCard) this.plays.push([acting, item.ActorCardNetUid]);
      this.readDeckCounts(item, local);
      if (type >= 10000 && type < 20000) { this.headerActor = item.ActorCardNetUid; this.headerSeq++; this.deckBuffOfHeader(item, local); }
      else if (type === 20000) this.headerActor = 0;
      const typeName = String(type);
      for (const card of item.AffectedCardsArray ?? []) if (card) this.onHistoryCard(card, type, typeName, local);
      if (type === TypeConsume) this.deckBuffOfConsume(item, local);
      if (type === TypeGameEnd && !this.replayingPast) this.onGameEnd();
    }
  }

  // An item that moves a card carries the new count of the deck it came from (a turn start sometimes both players')
  private readDeckCounts(item: any, local: number) {
    if (this.replayingPast) return;   // old counts; the state before the history had the current ones
    const fewer: number[] = [];
    let allKnown = true;
    for (const player of item.AffectedPlayersArray ?? []) {
      if (!player || !player.ValidDeckCount) continue;
      const uid = player.PlayerUid, before = this.deckCounts.get(uid);
      this.itemDecks.add(uid);
      if (before === undefined) allKnown = false;
      else if (player.DeckCardCount < before) fewer.push(uid);
      this.deckCounts.set(uid, player.DeckCardCount);
      if (uid === local) this.serverDeckCount = player.DeckCardCount;
    }
    if (allKnown && this.itemDecks.size > 1 && fewer.length > 0) this.itemDecks = new Set(fewer);
  }

  private onIntroPlayer(player: any, local: number) {
    const uid = player.PlayerInstanceId;
    if (uid === 0 || uid === local) return;
    this.opponentUid = uid;
    this.opponentName = player.PlayerName ?? "";
    this.opponentHuman = !!player.IsHuman;
    this.opponentAiId = player.AiOpponentId;
    this.opponentColors = [];
    for (const value of player.DeckColorNames ?? []) {
      const index = value - FirstColorSubtype;
      if (index >= 0 && index < SubtypeColors.length && !this.opponentColors.includes(SubtypeColors[index])) this.opponentColors.push(SubtypeColors[index]);
    }
    this.opponentColors.sort(ordinal);
    this.onOpponentKnown();
    this.log(`Events: opponent '${this.opponentName}' (${this.opponentHuman ? "human" : "AI"}) colors ${this.opponentColors.join("/")}`);
  }

  private onHistoryCard(card: any, type: number, typeName: string, local: number) {
    const uid: number = card.CardNetUid;
    const position = card.CurrentPosition;
    if (uid === 0 || !position) return;
    const owner: number = position.OwningPlayerUid;
    const zone: number = position.GameZoneName;
    const cardId: number = card.CardId;
    if (cardId !== 0) this.cardIds.set(uid, cardId);
    if (owner !== local) this.linkDiscardedCopy(uid, owner, zone, type);
    if (this.queueTrace.length < 40)
      this.queueTrace.push(`${typeName} uid=${uid} owner=${owner === local ? "me" : owner} zone=${zone} prev=${card.PreviousGameZoneType} card=${cardId !== 0 ? this.label(this.keyOf(cardId)) : "?"} creator=${card.CreatorCardId}`);

    if (zone === ZoneAvatarBoard || zone === ZoneAvatarDeck || zone === ZoneAvatarCemetery || zone === ZoneHeroPowerBoard) { this.avatarUid.set(uid, true); return; }
    if (this.avatarUid.has(uid)) return;
    if (cardId !== 0) {
      const avatarInfo = this.cards.info(String(cardId));
      if (avatarInfo && (avatarInfo.Avatar || avatarInfo.Name === "Avatar")) { this.avatarUid.set(uid, true); return; }
    }
    if (zone === ZoneRemoveFromGame && !this.banishedUid.has(uid)) {
      this.banishedUid.set(uid, true);
      const banished = cardId !== 0 ? this.keyOf(cardId) : UnknownCard;
      inc(owner === local ? this.myBanished : this.oppBanished, banished);
      this.log(`Events: banished ${owner === local ? "own " : "opponent "}${this.label(banished)} uid=${uid} (${typeName})`);
    }

    let changed = false;
    if (cardId !== 0) {
      const firstId = this.firstCardId.get(uid);
      if (firstId === undefined) {
        this.firstCardId.set(uid, cardId);
        const actorId = this.cardIds.get(this.headerActor);
        if (this.headerActor !== 0 && this.headerActor !== uid && this.nonDeckUid.has(this.headerActor) && actorId === cardId) this.nonDeckUid.set(uid, true);
      } else if (firstId !== cardId) changed = true;
    }

    const creator: number = card.CreatorCardId;
    if (owner !== local && cardId !== 0 && !this.replayingPast && this.unknownLeftUid.get(uid) === true) {
      if (this.inOurDeck(cardId) > 0 || this.unknownEntered > 0) {
        this.unknownLeftUid.delete(uid);
        this.unknownLeftZone.delete(uid);
        this.stolenFromOurDeck(uid, cardId);
      } else {   // changed since it was taken: which card of ours it was stays unknown
        this.unknownLeftUid.set(uid, false);
        this.nonDeckUid.set(uid, true);
        inc(this.opponentCreated, this.keyOf(cardId));
        this.log(`Events: ${this.label(this.keyOf(cardId))} uid=${uid} (${typeName}) was taken from our deck as another card`);
      }
    }
    const fromTheirs = owner === local && !this.uidZone.has(uid) && (card.PreviousGameZoneType & ZoneTypeDeck) !== 0 && this.itemDecks.size > 0 && !this.itemDecks.has(local);
    if (fromTheirs && cardId !== 0 && !this.nonDeckUid.has(uid)) {
      const taken = this.keyOf(cardId);
      this.nonDeckUid.set(uid, true);
      inc(this.myCreated, taken);
      this.opponentSeen.set(taken, true);
      this.log(`Events: own non-deck card ${this.label(taken)} uid=${uid} (${typeName}, from the opponent's deck)`);
    }
    const previousOwner = this.uidOwner.get(uid);
    const stolen = previousOwner !== undefined && previousOwner !== owner;
    this.uidOwner.set(uid, owner);
    if (creator !== 0 || stolen || changed || type === TypeTransformCard || type === TypeChangeCard || this.nonDeckUid.has(uid)) {
      const first = !this.nonDeckUid.has(uid);
      this.nonDeckUid.set(uid, true);
      const count = cardId !== 0 && (first && (type === TypeCreateToken || stolen || type === TypeTransformCard || type === TypeChangeCard) ||
        changed && !this.changedSeen.has(`${uid}:${cardId}`));
      if (changed) this.changedSeen.set(`${uid}:${cardId}`, true);
      const how = `${typeName}${stolen ? ", stolen" : changed ? ", changed" : ""}`;
      if (owner !== local) {
        if (count) {
          const created = this.keyOf(cardId);
          inc(this.opponentCreated, created);
          this.log(`Events: opponent non-deck card ${this.label(created)} uid=${uid} (${how})`);
        }
        if (stolen && previousOwner === local) {
          const mine = this.uidKey.get(uid);
          if (mine !== undefined) this.markGone(uid, mine, "stolen by the opponent");
        }
        return;
      }
      if (count) {
        const created = this.keyOf(cardId);
        inc(this.myCreated, created);
        this.log(`Events: own non-deck card ${this.label(created)} uid=${uid} (${how})`);
      }
    }

    if (owner !== local) {
      const previousZoneType: number = card.PreviousGameZoneType;
      if (zone === ZoneHand && cardId !== 0 && type !== TypeFullGameState && !this.replayingPast && previousZoneType !== 0 &&
          (previousZoneType & ZoneTypeDeck) === 0 && !this.oppBackToHandUid.has(uid) && !this.earlierUid.has(uid)) {   // a linked copy counts once anyway
        this.oppBackToHandUid.set(uid, true);
        const back = this.keyOf(cardId);
        inc(this.oppBackToHand, back);
        this.log(`Events: opponent card ${this.label(back)} uid=${uid} back to hand (${typeName}, from zone type ${previousZoneType})`);
      }
      const fromDeck = type !== TypeFullGameState && !this.replayingPast && (card.PreviousGameZoneType & ZoneTypeDeck) !== 0;
      if (fromDeck && this.itemDecks.has(local) && !this.itemDecks.has(owner) && !this.stolenUid.has(uid)) {
        this.stolenUid.set(uid, true);
        this.ownLeftInQueue++;
        if (cardId !== 0) this.stolenFromOurDeck(uid, cardId);
        else {
          this.unknownLeftUid.set(uid, true);
          this.unknownLeftZone.set(uid, zone);
          for (const r of this.deckRows!) r.Sure = 0;
          this.log(`Events: unknown card left our deck to the opponent uid=${uid} (${typeName})`);
        }
        return;
      }
      if (cardId !== 0 && fromDeck && !this.itemDecks.has(owner)) {
        this.oppFromDeck.push([uid, cardId, typeName]);
        return;
      }
      if (cardId !== 0) {
        const seen = this.keyOf(cardId);
        if (!this.opponentSeen.has(seen)) {
          this.opponentSeen.set(seen, true);
          this.log(`Events: opponent card ${this.label(seen)} uid=${uid} (${typeName})`);
        }
      }
      return;
    }
    if (this.replayingPast) return;

    let key: string | undefined;
    if (cardId !== 0 && !changed) {
      key = this.keyOf(cardId);
      this.uidKey.set(uid, key);
      if (this.unknownLeftUid.get(uid) === true) {
        if (this.inOurDeck(cardId) > 0 || this.unknownEntered > 0) {
          this.unknownLeftUid.delete(uid);
          this.unknownLeftZone.delete(uid);
          this.markLeft(uid, key, "identified later");
        } else this.unknownLeftUid.set(uid, false);   // changed since
      }
    } else key = this.uidKey.get(uid);

    if (key !== undefined) this.rememberState(card, uid, key, type);

    const lastZone = this.uidZone.get(uid);
    const known = lastZone !== undefined;
    const wasInDeck = known
      ? lastZone === ZoneDeck || (lastZone === ZoneView && this.viewFromDeck.has(uid))
      : this.incrementalState ? zone === ZoneDeck || key !== undefined &&
        (creator === 0 ? this.inOurDeck(cardId) > 0 && this.leftDeckInGap(card, key) : !fromTheirs && this.copyLeftInGap(card, key))
      : !fromTheirs && (card.PreviousGameZoneType & ZoneTypeDeck) !== 0 || type === TypeDrawForMulligan || type === TypeRedrawForMulligan ||
        (type === TypeFullGameState && creator === 0) ||
        // a card of the deck shown or changed there for the first time; a new one is created (30005) or moved in
        (zone === ZoneDeck && creator === 0 && card.PreviousGameZoneType === ZoneTypeNone && type !== TypeCreateToken);
    const inDeck = zone === ZoneDeck || (zone === ZoneView && wasInDeck);
    if (zone === ZoneView && wasInDeck) this.viewFromDeck.set(uid, true); else this.viewFromDeck.delete(uid);
    if (type === TypeFullCardRefresh && (!known || lastZone === zone)) {
      this.uidZone.set(uid, zone);
      if (inDeck && cardId === 0) this.onDeckRefresh();
      if (inDeck && key !== undefined) this.readDeckMods(card, uid, key, typeName, false);
      return;
    }
    this.uidZone.set(uid, zone);
    if (inDeck && key !== undefined) this.readDeckMods(card, uid, key, typeName, !wasInDeck);

    if (zone === ZoneRemoveFromGame && creator === 0 && !this.nonDeckUid.has(uid) && key !== undefined) this.markGone(uid, key, "banished");

    // a banished card returned to play: a new uid, no creator, no zone it came from (Merchant's Camel, Giant Snake)
    if (!known && !wasInDeck && !inDeck && type === 30013 && creator === 0 && key !== undefined && !this.nonDeckUid.has(uid) &&
        card.PreviousGameZoneType === ZoneTypeNone && (this.rowById!.get(key)?.Gone ?? 0) > (this.cameBack.get(key) ?? 0)) inc(this.cameBack, key);

    if (wasInDeck && !inDeck && key !== undefined && (zone === ZoneDeathrattle || type === TypeAddToDiscard) && this.secondDeathFromDeck(key, zone === ZoneDeathrattle)) {
      this.log(`Events: ${this.label(key)} uid=${uid} (${typeName}) is the same card destroyed in the deck, not counted again`);
      return;
    }
    if (wasInDeck && !inDeck) this.ownLeftInQueue++;
    else if (!wasInDeck && inDeck) this.ownEnteredInQueue++;
    const fullRow = key !== undefined ? this.rowById!.get(key) : undefined;
    if (wasInDeck && !inDeck && type === TypeFullGameState && key !== undefined && fullRow && fullRow.Drawn >= fullRow.Total &&
        !(this.incrementalState && this.unknownEntered > 0)) {   // then it is the one that entered unknown
      this.nonDeckUid.set(uid, true);
      inc(this.myCreated, key);
      this.log(`Events: own ${this.label(key)} uid=${uid} counted as a copy (more outside the deck than in the deck list)`);
      return;
    }
    this.currentVersion = `${cardId}|${card.IsPremium ? "1" : "0"}`;
    if (wasInDeck && !inDeck) {
      if (key !== undefined && type !== TypeFullGameState) this.verifyPrediction(card, key, zone === ZoneHand ? "drawn" : "left the deck");
      if (key !== undefined) this.markLeft(uid, key, `${typeName} -> ${position.GameZoneName}`, creator !== 0);
      else {
        this.unknownLeftUid.set(uid, true);
        this.unknownLeftZone.set(uid, zone);
        for (const r of this.deckRows!) r.Sure = 0;
        this.log(`Events: unknown card left the deck uid=${uid} (${typeName} -> ${zone})`);
      }
    } else if (!wasInDeck && inDeck) {
      if (!known && key === undefined && this.turnStarts === 0) return;
      this.enteredDeck(uid, key, typeName, card.CreatorCardId);
    }
  }

  // The label of a message with the card's attributes; undefined without them
  private stateLabel(card: any, key: string): string | undefined {
    const names: number[] = card.AffectedAttributeName ?? [], values: number[] = card.AffectedAttributeValue ?? [];
    return names.length === 0 || names.length !== values.length ? undefined : this.attributeLabel(card, names, values, key);
  }

  private rememberState(card: any, uid: number, key: string, type: number) {
    const label = this.stateLabel(card, key);
    if (label === undefined) return;
    const before = this.ownState.get(uid)?.[1] ?? "";   // nothing sent yet: an unmodified card
    this.ownState.set(uid, [this.queueSeq, label]);
    const buff = type === 30016 || type === 30079 || type === 30048 || type === 30083;   // buff, keyword; one or several cards
    if (buff && this.cards.info(key)?.Name === SharesKeywords) {
      const gained = gainedKeywords(before, label).filter(w => !this.wideMods.get(key)?.[3].includes(w));
      if (gained.length > 0) this.applyDeckBuff({ card: SharesKeywords, on: "keyword", scope: "sameCard", attack: 0, health: 0, cost: 0, keywords: gained }, key);
    }
    if (!buff || this.pendingAssemble === 0 || this.assembledSeq === this.headerSeq || !this.cards.races(key).includes("Factotum")) return;
    this.pendingAssemble--;
    this.assembledSeq = this.headerSeq;
    const picked = assembledBuff(before, label, this.cards.baseAttribute(key, "ManaCost"));
    if (picked.attack || picked.health || picked.cost || picked.keywords!.length > 0) this.applyDeckBuff(picked, null);
  }

  // A card entering the deck face down comes without attributes, but it keeps its uid and the server sends its changed
  // state just before, in the same message (Shadowmere, Journey to Sovngarde: 27 of 27 in the recordings). An older state
  // is not used: what the card had on the board or in the hand is gone in the deck.
  private readDeckMods(card: any, uid: number, key: string, typeName: string, entering: boolean) {
    let label = this.stateLabel(card, key), from = "";
    if (label === undefined) {
      if (!entering) return;
      const last = this.ownState.get(uid);
      label = last && last[0] === this.queueSeq ? last[1] : "";
      from = ` (its state before entering, ${typeName})`;
      const actor = this.cardIds.get(this.headerActor);
      if (label === "" && actor !== undefined) this.log(`Events: deck card ${this.label(key)} uid=${uid} entered via ${this.label(this.keyOf(actor))} (${typeName}) without a changed state`);
    }
    if (this.deckMods.get(uid) === label) return;
    if (label.length === 0) { this.deckMods.delete(uid); return; }
    this.deckMods.set(uid, label);
    this.log(`Events: deck card ${this.label(key)} uid=${uid} modified: ${label}${from}`);
  }

  // ---- deck-wide buffs (deckbuffs.ts) ----

  private ownCardName(uid: number, local: number): string | undefined {
    const id = this.cardIds.get(uid);
    return this.replayingPast || id === undefined || this.uidOwner.get(uid) !== local ? undefined : this.cards.info(String(id))?.Name;
  }

  private deckBuffOf(uid: number, local: number): DeckBuff | undefined {
    const name = this.ownCardName(uid, local);
    return name === undefined ? undefined : DeckBuffs.find(b => b.card === name);
  }

  private deckBuffOfHeader(item: any, local: number) {
    if (item.EffectTriggerType === TriggerAssemble && !this.replayingPast && this.uidOwner.get(this.headerActor) === local) { this.pendingAssemble++; return; }
    if (item.EffectTriggerType === TriggerSummon) {
      const name = this.ownCardName(this.headerActor, local);
      if (name !== undefined && DeckTransforms.includes(name)) { this.transformDeck(name); return; }
    }
    const buff = this.deckBuffOf(this.headerActor, local);
    if (buff && (buff.on === "summon" && item.EffectTriggerType === TriggerSummon || buff.on === "pilfer" && item.EffectTriggerType === TriggerPilfer))
      this.applyDeckBuff(buff, null);
  }

  // The creature to consume is picked first, so this comes messages after the summon; the item itself names the consuming card
  private deckBuffOfConsume(item: any, local: number) {
    const buff = this.deckBuffOf(item.ActorCardNetUid, local);
    if (buff?.on !== "consume") return;
    for (const card of item.AffectedCardsArray ?? []) {
      const id = card ? card.CardId || this.cardIds.get(card.CardNetUid) : 0;
      if (id) { this.applyDeckBuff(buff, this.keyOf(id)); return; }
    }
  }

  private deckBuffsAtTurnStart(local: number) {
    this.pendingAssemble = 0;
    for (const [uid, zone] of [...this.uidZone]) {
      if (zone !== ZoneCreatureBoard && zone !== ZoneBoard) continue;
      const buff = this.deckBuffOf(uid, local);
      if (buff?.on === "turn") { this.headerSeq++; this.applyDeckBuff(buff, null); }
    }
  }

  // Known copies in the deck get the change in their own label, the unseen ones per row
  private applyDeckBuff(buff: DeckBuff, target: string | null) {
    const hit: string[] = [];
    for (const row of this.deckRows ?? []) {
      if (!buffMatches(this.cards, buff, row.Id, target)) continue;
      hit.push(row.Name);
      const baseCost = this.cards.baseAttribute(row.Id, "ManaCost");
      const gained = { ...buff, keywords: this.notOwnKeywords(row.Id, buff.keywords ?? []) };
      for (const [uid, zone] of this.uidZone) {
        if (zone !== ZoneDeck || this.uidKey.get(uid) !== row.Id || buff.on !== "keyword" && this.buffedBy.get(uid) === this.headerSeq) continue;
        if (buff.on !== "keyword") this.buffedBy.set(uid, this.headerSeq);
        this.deckMods.set(uid, addDelta(this.deckMods.get(uid), gained, baseCost));
      }
      const sum = this.wideMods.get(row.Id) ?? [0, 0, 0, []];
      this.wideMods.set(row.Id, [sum[0] + buff.attack, sum[1] + buff.health, sum[2] + buff.cost, [...new Set([...sum[3], ...buff.keywords ?? []])]]);
    }
    this.log(`Events: deck-wide ${buff.card}${target !== null ? ` (consumed ${this.label(target)})` : ""}: ${deltaLabel(buff.attack, buff.health, buff.cost, -1, buff.keywords)} to ${hit.join(", ") || "no row"}`);
  }

  private wideLabel(key: string): string {
    const sum = this.wideMods.get(key);
    if (!sum) return "";
    return deltaLabel(sum[0], sum[1], sum[2], this.cards.baseAttribute(key, "ManaCost"), this.notOwnKeywords(key, sum[3]));
  }

  private notOwnKeywords(key: string, words: string[]): string[] {
    return words.filter(w => !this.cards.baseFlag(key, KeywordEnum[KeywordShown.indexOf(w)]));
  }

  // The whole deck became random cards: every row is out, as many unknown cards are in
  private transformDeck(by: string) {
    let turned = 0;
    for (const row of this.deckRows ?? []) {
      turned += row.RawRemaining;
      row.Drawn = Math.max(row.Drawn, row.Total);
      row.Copies = row.Sure = 0;
    }
    this.unknownEntered += turned - this.unknownLeftUid.size;   // those had left already, only their row was not known
    this.unknownLeftUid.clear(); this.unknownLeftZone.clear();
    for (const [uid, zone] of [...this.uidZone]) if (zone === ZoneDeck) { this.uidKey.delete(uid); this.deckMods.delete(uid); }
    this.wideMods.clear();
    this.log(`Events: ${by} turned the ${turned} card(s) of the deck into random ones`);
  }

  // The server names the face-down cards an effect changed (by uid), not what they are or what they got. The top card's
  // buffs (Cheesemancer, Bishop of the Hour ...) come only like this, so they cannot be shown on a row.
  private onDeckRefresh() {
    const actor = this.cardIds.get(this.headerActor);
    if (actor === undefined) return;
    const name = this.cards.info(String(actor))?.Name;
    if (name === undefined || DeckBuffs.some(b => b.card === name) || DeckTransforms.includes(name)) return;
    if (this.deckRefreshedBy.has(name)) return;
    this.deckRefreshedBy.add(name);
    this.log(`Events: ${name} changed face-down card(s) of the own deck, which ones is not known`);
  }

  private unseenInDeck(row: OverlayRow): number {
    let known = 0;
    for (const [uid, zone] of this.uidZone) if (zone === ZoneDeck && this.uidKey.get(uid) === row.Id) known++;
    return Math.max(0, row.RawRemaining - known);
  }

  // The card's own text sets its cost (Alduin: "Costs 2 less for each Dragon in your discard pile."), so a different
  // cost alone is not a modification. The server lists who enchanted the card: another card's cost change still counts.
  // By card ids, so in any language (the PC goes by the English text and hides other cards' changes too).
  private onlyOwnCostChange(card: any, key: string): boolean {
    if (!isOwnCostCard(key, this.cards.info(key))) return false;
    if ((card.BaseOverrideAttributeName ?? []).includes(AttrManaCost)) return false;
    let own = false;
    for (const e of card.Enchantments ?? []) {
      if (e.Type !== EnchantmentStandard) continue;
      const source = String(e.SourceCardId);
      if (this.keyOf(e.SourceCardId) === key) own = true;
      else if (!e.SourceCardId || isCostChanger(source, this.cards.info(source))) return false;   // no source given: may be the cost
    }
    return own;
  }

  private attributeLabel(card: any, names: number[], values: number[], id: string): string {
    const attributes = new Map<number, number>();
    for (let i = 0; i < names.length; i++) attributes.set(names[i], values[i]);
    const parts: string[] = [];
    const baseCost = this.cards.baseAttribute(id, "ManaCost");
    const cost = attributes.get(AttrManaCost);
    if (cost !== undefined && baseCost >= 0 && cost !== baseCost && !this.onlyOwnCostChange(card, id)) parts.push(`cost ${cost}`);
    const baseAttack = this.cards.baseAttribute(id, "Attack"), baseHealth = this.cards.baseAttribute(id, "MaxHealth");
    let attack = attributes.get(AttrAttack), health = attributes.get(AttrMaxHealth);
    if ((attack !== undefined || health !== undefined) && baseAttack >= 0 && baseHealth >= 0) {
      if (attack === undefined) attack = baseAttack;
      if (health === undefined) health = baseHealth;
      if (attack !== baseAttack || health !== baseHealth)
        parts.push(`${attack - baseAttack >= 0 ? "+" : ""}${attack - baseAttack}/${health - baseHealth >= 0 ? "+" : ""}${health - baseHealth}`);
    }
    for (let k = 0; k < KeywordAttributes.length; k++) {
      const value = attributes.get(KeywordAttributes[k]);
      if (value !== undefined && value > 0 && !this.cards.baseFlag(id, KeywordEnum[k])) parts.push(KeywordShown[k]);
    }
    return parts.join(", ");
  }

  private verifyPrediction(card: any, key: string, how: string) {
    const names: number[] = card.AffectedAttributeName ?? [], values: number[] = card.AffectedAttributeValue ?? [];
    // the PC sees null lists only when the fields are missing; a decoded message always has (maybe empty) arrays
    if (names.length !== values.length) {
      const predicted = this.predictedDeckUids(key);
      const r = this.rowById!.get(key);
      const left = r ? r.RawRemaining - 1 : 0;
      if (predicted.length > 0 && predicted.length > left) this.uidZone.set(predicted[0], ZoneHand);
      return;
    }
    const actual = modCore(this.attributeLabel(card, names, values, key));
    const modified = this.predictedDeckUids(key);
    let matched = 0;
    for (const u of modified) if (modCore(this.deckMods.get(u)) === actual) { matched = u; break; }
    const row = this.rowById!.get(key);
    const remaining = row ? row.RawRemaining : 0;
    if (matched !== 0) {
      this.uidZone.set(matched, ZoneHand);
      this.log(`MODCHECK ok: ${this.label(key)} ${how} as '${actual}' as predicted (deck uid ${matched})`);
      return;
    }
    const wide = modCore(this.wideLabel(key));
    if (wide.length > 0 && (wide === actual || actual.length === 0)) {
      this.log(wide === actual ? `MODCHECK ok: ${this.label(key)} ${how} as '${actual}' as predicted (deck-wide)`
        : `MODCHECK MISMATCH: ${this.label(key)} ${how} unmodified, predicted deck-wide '${wide}'`);
      return;
    }
    if (actual.length === 0) {
      if (modified.length > 0 && modified.length >= remaining)
        this.log(`MODCHECK MISMATCH: ${this.label(key)} ${how} unmodified, predicted only ${this.predictedLabels(modified)}`);
      return;
    }
    if (modified.length === 0 && wide.length === 0) {
      // a draw effect (Karthspire Scout), an aura or a top-card buff: nothing said this copy was changed in the deck
      this.log(`Events: ${this.label(key)} ${how} as '${actual}', no change in the deck known${this.deckRefreshedBy.size > 0 ? ` (face-down cards were changed by ${[...this.deckRefreshedBy].join(", ")})` : ""}`);
      return;
    }
    this.log(`MODCHECK MISMATCH: ${this.label(key)} ${how} as '${actual}', predicted ${modified.length > 0 ? this.predictedLabels(modified) : `deck-wide '${wide}'`}`);
    if (modified.length > 0) this.uidZone.set(modified[0], ZoneHand);
  }

  private predictedDeckUids(key: string): number[] {
    const uids: number[] = [];
    for (const [uid, zone] of this.uidZone) {
      const mod = this.deckMods.get(uid);
      if (zone === ZoneDeck && this.uidKey.get(uid) === key && mod !== undefined && modCore(mod).length > 0) uids.push(uid);
    }
    return uids;
  }

  private predictedLabels(uids: number[]): string { return uids.map(u => `'${modCore(this.deckMods.get(u))}'`).join(", "); }

  private publishDeckMods() {
    const byRow = this.deckModsByRow();
    for (const row of this.deckRows!) {
      const counts = byRow.get(row.Id);
      row.Mods = counts ? [...counts].map(([label, n]) => `${n}x ${label}`).join("; ") : "";
    }
  }

  private deckModsByRow(): Map<string, Map<string, number>> {
    const byRow = new Map<string, Map<string, number>>();
    for (const [uid, label] of this.deckMods) {
      const key = this.uidKey.get(uid);
      if (this.uidZone.get(uid) !== ZoneDeck || key === undefined) continue;
      let counts = byRow.get(key);
      if (!counts) byRow.set(key, counts = new Map());
      inc(counts, label);
    }
    if (this.wideMods.size > 0)
      for (const row of this.deckRows ?? []) {
        const wide = this.wideLabel(row.Id), unseen = wide.length > 0 ? this.unseenInDeck(row) : 0;
        if (unseen <= 0) continue;
        let counts = byRow.get(row.Id);
        if (!counts) byRow.set(row.Id, counts = new Map());
        counts.set(wide, (counts.get(wide) ?? 0) + unseen);
      }
    return byRow;
  }

  private secondDeathFromDeck(key: string, deathrattle: boolean): boolean {
    const other = deathrattle ? this.diedToDiscard : this.diedToDeathrattle;
    const mine = deathrattle ? this.diedToDeathrattle : this.diedToDiscard;
    const n = other.get(key) ?? 0;
    if (n > 0) { other.set(key, n - 1); return true; }
    inc(mine, key);
    return false;
  }

  private stolenFromOurDeck(uid: number, cardId: number) {
    const key = this.keyOf(cardId);
    this.nonDeckUid.set(uid, true);
    inc(this.opponentCreated, key);
    this.markLeft(uid, key, "stolen from the deck by the opponent");
    this.markGone(uid, key, "stolen from the deck");
  }

  private resolveStolenFromDeck(_local: number) {
    if (this.oppFromDeck.length === 0) return;
    let stolen = this.queueStartCount >= 0 && this.serverDeckCount >= 0 ? this.queueStartCount - this.serverDeckCount - this.ownLeftInQueue + this.ownEnteredInQueue : 0;
    this.oppFromDeck.sort((a, b) => this.inOurDeck(b[1]) - this.inOurDeck(a[1]));
    for (const [uid, cardId, typeName] of this.oppFromDeck) {
      const key = this.keyOf(cardId);
      if (stolen > 0 && this.inOurDeck(cardId) > 0) {
        stolen--;
        this.ownLeftInQueue++;
        this.stolenFromOurDeck(uid, cardId);
        continue;
      }
      if (!this.opponentSeen.has(key)) {
        this.opponentSeen.set(key, true);
        this.log(`Events: opponent card ${this.label(key)} uid=${uid} (${typeName}, from the deck)`);
      }
    }
    if (stolen > 0) this.log(`Events: ${stolen} card(s) left our deck to the opponent without a known identity`);
    this.oppFromDeck = [];
  }

  private inOurDeck(cardId: number): number { return this.rowById?.get(this.keyOf(cardId))?.RawRemaining ?? 0; }

  private markGone(uid: number, key: string, how: string) {
    if (this.goneUid.has(uid)) return;
    this.goneUid.set(uid, true);
    const row = this.rowById!.get(key);
    if (!row) return;
    if (row.Gone < row.Total) row.Gone++;
    this.log(`Events: x ${this.label(key)} uid=${uid} (${how}), gone ${row.Gone}/${row.Total}`);
  }

  private markLeft(uid: number, key: string, how: string, copy = false) {
    let row = this.rowById!.get(key);
    if (!row) {
      if (this.unknownEntered === 0) {
        this.log(`Events: ignored ${this.label(key)} uid=${uid} (${how}): not in the deck list`);
        if (this.ownLeftInQueue > 0) this.ownLeftInQueue--;
        return;
      }
      row = this.addRow(key, this.label(key), this.cards.meta(key));
      row.Total++;
      this.unknownEntered--;
    } else if (this.unknownEntered > 0 && (row.Drawn >= row.Total || copy && row.Copies <= 0)) {
      // an unknown card that had entered: more of them than the deck had, or a created one though no copy is known there
      row.Total++;
      row.Sure++;   // taken off again below: the cards of the deck list stay as sure as they were
      this.unknownEntered--;
    }
    row.Drawn++;
    this.versionLeft(row, 1);
    if (row.Sure > 0) row.Sure--;
    if (copy) this.copyUid.set(uid, true);   // still a copy if it goes back into the deck, maybe face down
    if (this.copyUid.has(uid) && row.Copies > 0) row.Copies--;
    if (row.Copies > row.RawRemaining) row.Copies = row.RawRemaining;
    this.drawnUid.set(uid, key);
    this.log(`Events: - ${this.label(key)} uid=${uid} (${how}) now ${row.RawRemaining}/${row.Total}`);
  }

  private enteredDeck(uid: number, key: string | undefined, typeName: string, creator: number) {
    const drawnKey = this.drawnUid.get(uid);
    if (drawnKey !== undefined) {
      this.drawnUid.delete(uid);
      const back = this.rowById!.get(drawnKey);
      if (back && back.Drawn > 0) {
        back.Drawn--;
        this.versionLeft(back, -1);
        if (this.unknownLeftUid.size > 0) back.Sure++;
        if (this.copyUid.has(uid)) back.Copies++;
      }
      this.log(`Events: + returned ${this.label(drawnKey)} uid=${uid} (${typeName})${back ? ` now ${back.RawRemaining}/${back.Total}` : ""}`);
      return;
    }
    if (key === undefined) {
      this.unknownEntered++;
      this.log(`Events: + unknown card entered the deck uid=${uid} (${typeName})`);
      return;
    }
    let row = this.rowById!.get(key);
    if (creator === 0 && !this.nonDeckUid.has(uid) && row && row.Drawn > 0) {   // face down a created card does not tell its creator
      row.Drawn--;
      this.versionLeft(row, -1);
      if (this.unknownLeftUid.size > 0) row.Sure++;
      this.log(`Events: + returned ${this.label(key)} uid=${uid} (${typeName}, new uid) now ${row.RawRemaining}/${row.Total}`);
      return;
    }
    if (!row) row = this.addRow(key, this.label(key), this.cards.meta(key));
    row.Total++;
    if (this.unknownLeftUid.size > 0) row.Sure++;
    row.Copies++;
    this.copyUid.set(uid, true);
    this.log(`Events: + shuffled in ${this.label(key)} uid=${uid} (${typeName}) now ${row.RawRemaining}/${row.Total}`);
  }

  private stateCards(state: any): any[] {
    const out: any[] = [];
    for (const player of state?.PlayerStates ?? [])
      for (const zones of [player.StaticGameZones, player.DynamicGameZones])
        for (const zone of zones ?? [])
          for (const lane of zone.Lanes ?? [])
            for (const card of lane.Cards ?? []) if (card) out.push(card);
    return out;
  }

  private applyFullGameState(state: any, local: number) {
    if (!state) return;
    if (this.opponentUid === 0) for (const p of state.PlayerStates ?? []) if (p?.Player && p.Player.PlayerUid !== local) this.opponentUid = p.Player.PlayerUid;
    if (state.DuringMulligan) this.saved = "";   // a new match
    // before the first turn the board tells everything; the snapshot goes first, other messages may come before the state
    if (!state.DuringMulligan && (this.restore(state, local) || this.liveEventsSeen && this.turnStarts > 0)) { this.continueFromState(state, local); return; }
    const keep: OverlayRow[] = [];
    for (const row of this.deckRows!) {
      if (row.Start <= 0) { this.rowById!.delete(row.Id); continue; }
      row.Total = row.Start; row.Drawn = 0; row.Gone = 0; row.Copies = 0;
      keep.push(row);
    }
    this.deckRows = keep;
    this.resetCardEvents();
    if (!state.DuringMulligan && this.turnStarts === 0) {
      this.turnStarts = 1;
      if (this.firstPlayer === 0) { this.resumed = true; this.firstPlayer = -1; }
    }
    this.pastHistoryQueue = state.HistoryQueue;
    this.fullStateInQueue = true;
    let cards = 0, inDeck = 0;
    for (const card of this.stateCards(state)) {
      this.onHistoryCard(card, TypeFullGameState, "FullGameState", local);
      cards++;
      const position = card.CurrentPosition;
      if (position && position.OwningPlayerUid === local && position.GameZoneName === ZoneDeck) inDeck++;
    }
    this.publish();
    if (inDeck > this.trackedTotal) {
      this.unknownEntered += inDeck - this.trackedTotal;
      this.log(`Events: ${inDeck - this.trackedTotal} card(s) in the deck not in the deck list (shuffled in before the reconnect)`);
    }
    this.log(`Events: full game state received (${cards} cards, ${inDeck} in our deck), deck recounted from the board`);
    if (!state.DuringMulligan) this.alignToState(state, local);
  }

  private stateDeckCount(state: any, local: number): number {
    for (const p of state.PlayerStates ?? []) if (p?.Player?.PlayerUid === local && p.Player.ValidDeckCount) return p.Player.DeckCardCount;
    return -1;
  }

  // A created card out of the deck after the gap: one of the copies we saw shuffled in, or one that entered unknown. One made
  // and drawn in the gap was never counted: the server has no fewer cards then.
  private copyLeftInGap(card: any, key: string): boolean {
    if ((card.PreviousGameZoneType & ZoneTypeDeck) === 0 || (this.rowById!.get(key)?.Copies ?? 0) <= 0 && this.unknownEntered <= 0) return false;
    return this.stateCount < 0 || this.trackedInDeck() > this.stateCount;
  }

  // A card that died in the gap has a new uid: it is the one drawn before, unless the state shows more of them (banished and
  // stolen ones are not in it). A card made in the gap has its creator in the state (all of them in the recordings); one with
  // neither a creator nor a zone it came from is ours only while the server has fewer cards in the deck than the tracking.
  private leftDeckInGap(card: any, key: string): boolean {
    let before = (this.rowById!.get(key)?.Drawn ?? 0) - (this.goneBefore.get(key) ?? 0);
    for (const [uid, drawn] of this.drawnUid) if (drawn === key && this.nonDeckUid.has(uid) && !this.goneUid.has(uid)) before--;   // not in stateOut either
    if ((this.stateOut.get(key) ?? 0) <= before) return false;
    return (card.PreviousGameZoneType & ~ZoneTypeNone) !== 0 || this.stateCount < 0 || this.trackedInDeck() > this.stateCount;
  }

  // Cards the tracking has in the deck, whatever they are
  private trackedInDeck(): number {
    let n = this.unknownEntered - this.unknownLeftUid.size;
    for (const row of this.deckRows ?? []) n += row.RawRemaining;
    return n;
  }

  // The state has no cards of the deck, only their number
  private alignToState(state: any, local: number) {
    const count = this.stateDeckCount(state, local);
    if (count < 0) return;
    this.serverDeckCount = count;
    this.deckCounts.set(local, count);
    const off = this.trackedInDeck() - count;
    if (off !== 0) this.reconcile(off);
  }

  // A state in the middle of a tracked match (a reconnect, the end of the mulligan): the tracking knows more than the
  // state (what was created, banished, played, changed in the deck), so it goes on; only cards that left the deck while
  // no messages came are taken from the state; the server's deck count settles the rest.
  private continueFromState(state: any, local: number) {
    this.pastHistoryQueue = state.HistoryQueue;
    this.fullStateInQueue = true;
    // drawn last first; created ones at the end, those known in the deck by uid, then by their copies: the server's number tells
    // of a new one only when all the others are off it
    const order = (card: any) => card.CreatorCardId !== 0 ? (this.uidZone.has(card.CardNetUid) ? 2 : (this.rowById!.get(this.keyOf(card.CardId))?.Copies ?? 0) > 0 ? 3 : 4) : (card.PreviousGameZoneType & ZoneTypeDeck) !== 0 ? 0 : 1;
    const cards = this.stateCards(state).sort((a, b) => order(a) - order(b));
    this.stateOut.clear();
    this.goneBefore = new Map(this.deckRows!.map(r => [r.Id, r.Gone - (this.cameBack.get(r.Id) ?? 0)]));
    this.stateCount = this.stateDeckCount(state, local);
    for (const card of cards) {
      const position = card.CurrentPosition;
      if (!position || !card.CardId || position.OwningPlayerUid !== local || position.GameZoneName === ZoneDeck) continue;
      if (card.CreatorCardId === 0 && !this.nonDeckUid.has(card.CardNetUid) && !this.goneUid.has(card.CardNetUid)) inc(this.stateOut, this.keyOf(card.CardId));
    }
    this.incrementalState = true;
    try { for (const card of cards) this.onHistoryCard(card, TypeFullGameState, "FullGameState", local); }
    finally { this.incrementalState = false; }
    this.alignToState(state, local);
    this.publish();
    this.log(`Events: full game state during the match (${cards.length} cards), checked against the tracking, deck not recounted`);
  }

  // ---- the match across a restart of the game or a new connection ----

  private deckSignature(): string {
    return (this.deckRows ?? []).filter(r => r.Start > 0).map(r => `${r.Id}x${r.Start}`).sort().join(" ");
  }

  // Everything the server does not send again, as text; "" while there is nothing worth keeping
  snapshot(): string {
    if (!this.deckRows || this.gameEnded) return "";
    if (this.turnStarts === 0) return this.saved;   // the offered one, until a state decides about it
    const maps: any = {}, values: any = {}, self = this as any;
    for (const name of SavedMaps) maps[name] = [...self[name]];
    for (const name of SavedValues) values[name] = self[name];
    const rows = this.deckRows.map(r => [r.Id, r.Start, r.Total, r.Drawn, r.Copies, r.Gone, r.Sure, [...r.VersionDrawn]]);
    return JSON.stringify({ v: 1, local: this.local, deck: this.deckSignature(), rows, maps, values,
      refreshed: [...this.deckRefreshedBy], oppDeck: this.oppDeck ? [...this.oppDeck] : null });
  }

  // Kept until the first full state shows whether it is the same match
  offerSnapshot(text: string) { this.saved = text; }

  private restore(state: any, local: number): boolean {
    const text = this.saved;
    this.saved = "";
    if (text.length === 0) return false;
    try {
      const s = JSON.parse(text);
      if (s.v !== 1 || s.local !== local || s.deck !== this.deckSignature()) return false;
      // The same match: its cards still have the same uids. Avatars have the same ones in every match, they say nothing.
      const known = new Map<number, number>(s.maps.cardIds), avatars = new Map<number, boolean>(s.maps.avatarUid);
      let same = 0, other = 0;
      for (const card of this.stateCards(state)) {
        const before = known.get(card.CardNetUid);
        if (!card.CardId || before === undefined || avatars.has(card.CardNetUid)) continue;
        if (before === card.CardId) same++; else other++;
      }
      if (same < 3 || same <= other * 3) { this.log(`Events: the saved match is another one (${same} same cards, ${other} different)`); return false; }
      const self = this as any;
      const opponentUid = this.opponentUid;
      this.resetCardEvents();
      for (const name of SavedMaps) for (const [k, v] of s.maps[name] ?? []) self[name].set(k, v);   // a map a newer version added is not there
      for (const name of SavedValues) self[name] = s.values[name];
      if (this.opponentUid === 0) this.opponentUid = opponentUid;
      for (const name of s.refreshed) this.deckRefreshedBy.add(name);
      this.oppDeck = s.oppDeck ? new Map(s.oppDeck) : null;
      for (const [id, start, total, drawn, copies, gone, sure, versions] of s.rows) {
        const row = this.rowById!.get(id) ?? this.addRow(id, this.label(id), this.cards.meta(id));
        row.Start = start; row.Total = total; row.Drawn = drawn; row.Copies = copies; row.Gone = gone; row.Sure = sure;
        row.VersionDrawn = new Map(versions);
      }
      this.liveEventsSeen = true;
      this.log(`Events: the match goes on from the saved tracking (${same} cards agree)`);
      return true;
    } catch (e) {
      this.log(`Events: saved match not usable (${e})`);
      return false;
    }
  }


  private onGameEnd() {
    // replay: only the check; live recording, stats and upload come with the phone UI (M5)
    if (this.gameEnded) return;
    this.gameEnded = true;
    this.publish();
    this.logWindowSnapshot(true);
    this.logCheck();
  }

  // ---- opponent (MatchTracker.Opponent.cs) ----

  private onOpponentKnown() {
    if (this.opponentHuman) return; // profiles and Reborn history are not part of the core yet
    const lookup = botLookup(this.env.bots, this.opponentAiId, this.env.scenario ?? "");
    if (lookup) {
      this.oppDeck = new Map();
      for (const [id, n] of lookup.cards) {
        const key = /^-?\d+$/.test(id) ? this.keyOf(Number(id)) : id;
        inc(this.oppDeck, key, n);
      }
      this.oppDeckName = lookup.name.length > 0 ? lookup.name : "Bot deck";
      this.log(`Opponent: bot deck from tesl-decks.com: '${this.oppDeckName}' (${this.oppDeck.size} different cards)`);
    }
    this.refreshOpponent();
  }

  // A card gets a new uid when it goes to the discard pile: in one message the new uid comes first (30077), then the old
  // one moves to the deathrattle zone. Replayed from there it is the same copy, not another one (PC 908e83e).
  private linkDiscardedCopy(uid: number, owner: number, zone: number, type: number) {
    const cardId = this.cardIds.get(uid);
    if (cardId === undefined) return;
    if (type === TypeAddToDiscard) {
      if (!this.earlierUid.has(uid)) this.oppDiscarded.push([uid, owner]);
      return;
    }
    if (zone !== ZoneDeathrattle) return;
    const i = this.oppDiscarded.findIndex(([fresh, by]) => fresh !== uid && by === owner && this.cardIds.get(fresh) === cardId);
    if (i < 0) return;
    const [[fresh]] = this.oppDiscarded.splice(i, 1);
    if (this.firstUid(uid) === fresh) return;   // no loop
    this.earlierUid.set(fresh, uid);
    if (this.nonDeckUid.has(uid)) this.nonDeckUid.set(fresh, true);   // a created card stays one in the discard pile
  }

  private firstUid(uid: number): number {
    for (let earlier = this.earlierUid.get(uid); earlier !== undefined; earlier = this.earlierUid.get(uid)) uid = earlier;
    return uid;
  }

  private opponentSeenCounts(): Map<string, number> {
    const counts = new Map<string, number>();
    for (const key of this.opponentSeen.keys()) counts.set(key, 1);
    const played = new Map<string, number>();
    const counted = new Set<number>();
    for (const [player, uid] of this.plays) {
      const cardId = this.cardIds.get(uid);
      if (player !== this.opponentUid || this.nonDeckUid.has(uid) || cardId === undefined) continue;
      const first = this.firstUid(uid);
      if (counted.has(first)) continue;
      counted.add(first);
      inc(played, this.keyOf(cardId));
    }
    for (const [key, n] of played) {
      const copies = n - (this.oppBackToHand.get(key) ?? 0);
      counts.set(key, Math.max(Math.max(1, copies), counts.get(key) ?? 0));
    }
    return counts;
  }

  refreshOpponent() {
    const seen = this.opponentSeenCounts();
    const rows: OverlayRow[] = [];
    if (this.oppDeck) {
      for (const [key, n] of this.oppDeck) {
        const row = this.newRow(key, this.label(key), this.cards.meta(key));
        row.Total = row.Start = n;
        row.Drawn = Math.min(n, seen.get(key) ?? 0);
        rows.push(row);
      }
      for (const [key, n] of seen) {
        if (this.oppDeck.has(key)) continue;
        const row = this.newRow(key, this.label(key), this.cards.meta(key));
        row.Total = row.Drawn = n; row.Start = 0;
        rows.push(row);
      }
    } else {
      for (const [key, n] of seen) {
        const row = this.newRow(key, this.label(key), this.cards.meta(key));
        row.Total = row.Drawn = n; row.Start = -1;
        rows.push(row);
      }
    }
    sortRows(rows);
    this.oppRows = rows;
  }

  // ---- window contents (Picker.cs DeckEntries, Native.cs WindowEntries) ----

  private countText(left: number, total: number): string {
    if (total <= 1) return "";
    return this.settings.countLeftOnly ? String(left) : `${left}/${total}`;
  }

  // { key, available, mod, label }
  deckEntries(): [string, boolean, string, string][] {
    const mods = this.deckModsByRow();
    const entries: [string, boolean, string, string][] = [];
    for (const row of this.deckRows!) {
      let left = row.Remaining, carved = 0;
      const byLabel = mods.get(row.Id);
      if (byLabel)
        for (const [label, count] of byLabel) {
          const n = Math.min(count, left);
          if (n <= 0) continue;
          entries.push([row.Id, true, label, n > 1 ? String(n) : ""]);
          left -= n; carved += n;
        }
      if (this.settings.artVersions && row.Versions.size > 1) {
        for (const [version, count] of row.Versions) {
          const drawn = row.VersionDrawn.get(version) ?? 0;
          const vLeft = Math.max(0, Math.min(count - drawn, left));
          if (vLeft <= 0 && !this.settings.showLeft) continue;
          entries.push([row.Id, vLeft > 0, "", this.countText(vLeft, count)]);
        }
      } else {
        const total = Math.max(left, row.Total - carved);
        if (total <= 0 || (left <= 0 && !this.settings.showLeft)) continue;
        entries.push([row.Id, left > 0, "", this.countText(left, total)]);
      }
    }
    return entries;
  }

  oppEntries(): [string, boolean, string, string][] {
    const entries: [string, boolean, string, string][] = [];
    for (const row of this.oppRows) {
      if (row.Start > 0) {
        if (row.Remaining <= 0 && !this.settings.showLeft) continue;
        entries.push([row.Id, row.Remaining > 0, "", this.countText(row.Remaining, row.Start)]);
      } else entries.push([row.Id, true, "", row.Total > 1 ? `x${row.Total}` : "seen"]);
    }
    return entries;
  }

  // The cards a window shows as (card id, copies): the deck's remaining copies; the opponent's remaining copies of a
  // known deck, otherwise the cards seen (as often as played). Feeds the game's own card list on the phone.
  // The third value is the label the PC shows in the count's place ("left/total", "x2", "seen"; "" for single copies).
  // Deck: modified copies in the deck ("cost 0", "+5/+5, Guard") come first as their own rows, like DeckEntries on PC
  // (label = their count when more than one), then the plain copies with "left/total" of what is not carved out.
  // The fourth value is the modification ("" for plain copies).
  windowCards(side: "deck" | "opp"): [string, number, string, string][] {
    const out: [string, number, string, string][] = [];
    if (side === "deck") {
      const mods = this.deckModsByRow();
      for (const row of this.deckRows ?? []) {
        let left = row.Remaining, carved = 0;
        for (const [label, count] of mods.get(row.Id) ?? []) {
          const n = Math.min(count, left);
          if (n <= 0) continue;
          out.push([row.Id, n, n > 1 ? String(n) : "", label]);
          left -= n; carved += n;
        }
        const total = Math.max(left, row.Total - carved);
        if (left > 0) out.push([row.Id, left, this.countText(left, total), ""]);
      }
    } else {
      for (const row of this.oppRows) {
        if (row.Start > 0) { if (row.Remaining > 0) out.push([row.Id, row.Remaining, this.countText(row.Remaining, row.Start), ""]); }
        else if (row.Total > 0) out.push([row.Id, row.Total, row.Total > 1 ? `x${row.Total}` : "seen", ""]);
      }
    }
    return out;
  }

  // Banished cards of one side (PC Publish: MyBanishedRows / OppBanishedRows), as (card id, copies); face-down ones
  // (unknown) are left out, the phone shows them nowhere.
  banishedCards(side: "mine" | "opp"): [string, number][] {
    const out: [string, number][] = [];
    for (const [key, n] of side === "mine" ? this.myBanished : this.oppBanished) if (key !== UnknownCard && n > 0) out.push([key, n]);
    out.sort((a, b) => (this.cards.meta(a[0])?.Cost ?? 0) - (this.cards.meta(b[0])?.Cost ?? 0) || ordinal(this.label(a[0]), this.label(b[0])));
    return out;
  }

  // A modification label as card attributes to set on a shown copy (PC Picker.cs ApplyMods): [attribute id, value].
  modAttributes(id: string, label: string): [number, number][] {
    const out: [number, number][] = [];
    for (const raw of label.split(",")) {
      const part = raw.trim();
      if (part.startsWith("cost ")) out.push([AttrManaCost, Number(part.slice(5))]);
      else if (part.startsWith("+") || part.startsWith("-")) {
        const ah = part.split("/");
        if (ah.length !== 2) continue;
        out.push([AttrAttack, this.cards.baseAttribute(id, "Attack") + Number(ah[0])]);
        out.push([AttrMaxHealth, this.cards.baseAttribute(id, "MaxHealth") + Number(ah[1])]);
      } else {
        const k = KeywordShown.indexOf(part);
        if (k >= 0) out.push([KeywordAttributes[k], 1]);
      }
    }
    return out.filter(([, v]) => Number.isFinite(v));
  }

  // ---- log checks (Replay.cs LogWindowSnapshot, Events.cs LogCheck) ----

  logWindowSnapshot(full: boolean) {
    if (!this.deckRows || !this.rowById) return;
    for (let side = 0; side < 2; side++) {
      const entries = side === 0 ? this.deckEntries() : this.oppEntries();
      const now = new Map<string, string>(), order: string[] = [];
      for (const [key, available, mod, label] of entries) {
        const name = this.label(key) + (mod.length > 0 ? ` [${mod}]` : "");
        let unique = name;
        for (let n = 2; now.has(unique); n++) unique = `${name} #${n}`;
        now.set(unique, (label.length > 0 ? label : "-") + (available ? "" : " grey"));
        order.push(unique);
      }
      const title = side === 0 ? "UI deck" : "UI opp";
      if (full) this.log(`${title} (all ${order.length}): ${order.map(k => `${k} ${now.get(k)}`).join("; ")}`);
      else {
        const before = this.lastSnapshot[side], changes: string[] = [];
        for (const key of order) {
          const old = before.get(key);
          if (old === undefined) changes.push(`+${key} ${now.get(key)}`);
          else if (old !== now.get(key)) changes.push(`${key} ${old}->${now.get(key)}`);
        }
        for (const key of before.keys()) if (!now.has(key)) changes.push(`-${key}`);
        if (before.size === 0 && order.length > 0) this.log(`${title}: ${order.length} rows`);
        else if (changes.length > 0) this.log(`${title}: ${changes.join("; ")}`);
      }
      this.lastSnapshot[side] = now;
    }
  }

  logCheck() {
    const warn: string[] = [], info: string[] = [];
    if (this.deckRows && this.rowById) {
      this.publish();
      const tracked = this.trackedTotal + this.unknownEntered - this.unknownLeftUid.size;
      const final = this.serverDeckCount >= 0 ? tracked - this.serverDeckCount : 0;
      const deck = `deck diff ${final} (max ${this.maxEventsDiff}, ${this.eventsDiffChanges}x)`;
      if (final !== 0 || this.maxEventsDiff > 1) warn.push(deck); else info.push(deck);
      if (this.unknownLeftUid.size > 0) warn.push(`${this.unknownLeftUid.size} unknown left`);
      const bad: string[] = [];
      for (const row of this.deckRows)
        if (row.Drawn > row.Total || row.Copies > row.Total || row.Copies < 0) bad.push(`${row.Name} ${row.Drawn}/${row.Total}+${row.Copies}`);
      if (bad.length > 0) warn.push(`own rows: ${bad.join(", ")}`);
    } else warn.push("no deck loaded");
    if (this.graveyardIssue.length > 0) warn.push(`graveyard: ${this.graveyardIssue}`);
    if (this.reconciled > 0) info.push(`reconciled ${this.reconciled}`);
    const seen = this.opponentSeenCounts();
    const avatar: string[] = [], many: string[] = [], outside: string[] = [];
    for (const [key, n] of seen) {
      const meta = this.cards.meta(key);
      const name = this.label(key);
      if (meta && meta.Avatar || name === "Avatar") avatar.push(name);
      let limit = meta && meta.Unique ? 1 : 3;
      const inDeck = this.oppDeck?.get(key);
      if (inDeck !== undefined) limit = inDeck;
      if (n > limit) many.push(`${name} x${n} (uids ${this.playedUids(key)})`);
      if (this.oppDeck && !this.oppDeck.has(key)) outside.push(name);
    }
    if (avatar.length > 0) warn.push(`opp avatar card: ${avatar.join(", ")}`);
    if (many.length > 0) warn.push(`opp over limit: ${many.join(", ")}`);
    if (outside.length > 0) warn.push(`opp not in their deck '${this.oppDeckName}': ${outside.join(", ")}`);
    info.push(`opp seen ${seen.size}${this.oppDeck ? ` vs deck '${this.oppDeckName}'` : ""}`);
    let created = 0, mine = 0;
    for (const n of this.opponentCreated.values()) created += n;
    for (const n of this.myCreated.values()) mine += n;
    info.push(`created opp ${created} / own ${mine}`);
    if (this.resumed) info.push("resumed");
    if (this.debugCommands.size > 0) info.push(`debug ${[...this.debugCommands].map(([k, n]) => k + (n > 1 ? ` x${n}` : "")).join(", ")}`);
    this.log(`CHECK: ${warn.length === 0 ? "OK" : `WARN ${warn.join(" | ")}`} || ${info.join(" | ")}`);
  }

  private playedUids(key: string): string {
    const uids: string[] = [];
    for (const [player, uid] of this.plays) {
      const cardId = this.cardIds.get(uid);
      if (player === this.opponentUid && cardId !== undefined && this.keyOf(cardId) === key && !uids.includes(String(uid))) uids.push(String(uid));
    }
    return uids.join(",");
  }
}

// The tracker's fields a snapshot keeps: maps by name, then plain values
const SavedMaps = ["cameBack", "uidZone", "uidKey", "drawnUid", "unknownLeftUid", "unknownLeftZone", "viewFromDeck", "deckMods", "ownState", "wideMods",
  "buffedBy", "cardIds", "opponentSeen", "oppBackToHand", "oppBackToHandUid", "earlierUid", "stolenUid", "nonDeckUid", "uidOwner", "opponentCreated",
  "myCreated", "myBanished", "oppBanished", "banishedUid", "goneUid", "firstCardId", "copyUid", "avatarUid", "changedSeen", "deckCounts"];
const SavedValues = ["unknownEntered", "pendingAssemble", "assembledSeq", "headerSeq", "queueSeq", "reconciled", "fakeUnknownUid", "plays", "serverDeckCount",
  "maxEventsDiff", "eventsDiffChanges", "opponentUid", "opponentName", "opponentHuman", "opponentAiId", "opponentColors", "firstPlayer", "turnStarts", "resumed", "oppDeckName"];

function sameQueue(a: any, b: any): boolean {
  if (a === b) return true;
  const n = a?.Queue?.length ?? 0;
  return n > 0 && n === b?.Queue?.length && JSON.stringify(a.Queue) === JSON.stringify(b.Queue);
}

function sortRows(rows: OverlayRow[]) { rows.sort((a, b) => (a.Cost - b.Cost) || ordinal(a.Name, b.Name)); }

function modCore(label: string | undefined): string {
  if (!label) return "";
  return label.split(",").map(p => p.trim()).filter(p => p.startsWith("cost ") || p.startsWith("+") || p.startsWith("-")).join(", ");
}

function botLookup(bots: BotDecks | undefined, aiId: number, scenario: string): { cards: Map<string, number>; name: string } | null {
  if (!bots) return null;
  let key = "";
  if (bots.byAiId && String(aiId) in bots.byAiId) key = bots.byAiId[String(aiId)];
  else if (bots.byScenario && scenario.length > 0 && scenario in bots.byScenario) key = bots.byScenario[scenario];
  const deck = key && bots.decks ? bots.decks[key] : undefined;
  if (!deck?.cards) return null;
  const cards = new Map<string, number>();
  for (const c of deck.cards) {
    const id = String(c.id ?? ""), n = Number(c.count ?? 0);
    if (id.length === 0 || n <= 0) continue;
    inc(cards, id, n);
  }
  return cards.size > 0 ? { cards, name: deck.name ?? "" } : null;
}
