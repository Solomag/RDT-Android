// Live tracking on the phone: every HistoryQueue (as protobuf bytes from the recorder's hook) goes through the same TS core
// that the golden bench checks against the PC (core/tracker), the way the PC's MatchTracker.OnHistoryQueue drives it.
// Log lines go to <external files>/rdt/Match.log (like the PC's Match.log); CHECK also to the port's log. M5 step 1: no UI yet.
import { decodeHistoryQueue } from "../core/proto/decode";
import { Cards } from "../core/tracker/cards";
import { Tracker, BotDecks } from "../core/tracker/tracker";
import { gameCardSource } from "./cardsource";
import type { QueueEvent } from "./recorder";
import type { TeslPort } from "./port";
import type { CardSource } from "../core/tracker/cards";

const TypeFullGameState = 11, SaveEvery = 1500;

export interface Live { onQueue: (e: QueueEvent) => void; current: () => Tracker | null; onDeckLoaded?: () => void; onUpdate?: () => void }

export function startLive(p: TeslPort, logDir: string, source?: CardSource, makeDirs?: (path: string) => void, bots?: () => BotDecks | undefined): Live {
  const cards = new Cards(source ?? gameCardSource(p, m => p.log(m)));
  // opened on the first line, after creating the folder (a fresh install has no rdt folder yet); retried if it fails
  let log: File | null = null, logTries = 0;
  const write = (line: string) => {
    if (line.startsWith("CHECK:")) p.log(line);
    if (!log && logTries < 3) {
      logTries++;
      try { makeDirs?.(logDir); log = new File(`${logDir}/Match.log`, "a"); }
      catch (e) { p.log(`tracking: no Match.log (${e})`); }
    }
    if (!log) return;
    try { log.write(`${stamp()} ${line}\n`); log.flush(); } catch (_) { /* logging must never stop tracking */ }
  };

  // The tracking so far, written after every change (at most once in SaveEvery ms): a new connection or a restarted game
  // makes a new stream, and the server does not send again what was played, created or changed in the deck.
  const savedFile = p.dataDir ? `${p.dataDir}/match.json` : "";
  let saved = "", saveTimer: any = null, onDisk = "";
  try { if (savedFile) saved = onDisk = String((File as any).readAllText(savedFile)); } catch (_) { /* none yet */ }

  function save() {
    if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
    try {
      if (!tracker?.deckRows) return;
      saved = tracker.snapshot();
      if (!savedFile || saved === onDisk) return;
      const f = new File(savedFile, "wb");
      f.write(saved); f.flush(); f.close();
      onDisk = saved;
    } catch (e) { p.log(`tracking: match not saved (${e})`); onDisk = saved; }
  }
  function saveSoon() { if (saveTimer === null) saveTimer = setTimeout(() => { saveTimer = null; save(); }, SaveEvery); }

  let stream = "", tracker: Tracker | null = null, pending: { queue: any; handle: string }[] = [], pastHandle = "";

  function newMatch(e: QueueEvent) {
    if (saveTimer !== null) save();
    stream = e.translator;
    tracker = new Tracker({ cards, log: write, bots: bots?.(), settings: { countLeftOnly: p.settings?.get("rdt.countLeftOnly") === true } }, e.local);
    pending = [];
    pastHandle = "";
    write("Events: new match stream");
  }

  function loadDeck(e: QueueEvent): boolean {
    const deck = e.deck();
    if (!deck || deck.cards.size === 0) return false;
    let total = 0;
    for (const n of deck.cards.values()) total += n;
    tracker!.loadDeck(deck.cards, deck.name);
    tracker!.offerSnapshot(saved);
    try { live.onDeckLoaded?.(); } catch (_) { /* the window must never stop tracking */ }
    write(`Overlay: deck '${deck.name}' (by id ${deck.id}) ${total} cards, ${deck.cards.size} distinct`);
    if (pending.length > 0) write(`Events: replaying ${pending.length} queued message(s)`);
    const queued = pending;
    pending = [];
    for (const q of queued) process(q.queue, q.handle);
    return true;
  }

  function process(queue: any, handle: string) {
    const t = tracker!;
    const isPast = pastHandle !== "" && handle === pastHandle;
    if (isPast) pastHandle = "";
    t.processQueue(queue, isPast);
  }

  const onQueue = (e: QueueEvent) => {
    if (e.translator !== stream || !tracker) newMatch(e);
    const t = tracker!;
    t.setLocal(e.local);
    const queue = decodeHistoryQueue(e.bytes);
    // a full state may carry the reconnect's past history; the game then passes that object through AddHistoryQueue
    if ((queue.Queue as any[]).some(item => item.Type === TypeFullGameState && item.FullGameState?.HistoryQueue)) pastHandle = e.pastHandle();
    if (!t.deckRows && !loadDeck(e)) {
      if (pending.length < 5000) pending.push({ queue, handle: e.handle });
      return;
    }
    process(queue, e.handle);
    t.publish();
    t.refreshOpponent();
    t.logWindowSnapshot(false);
    saveSoon();
    try { live.onUpdate?.(); } catch (_) { /* the window must never stop tracking */ }
  };
  const live: Live = { onQueue, current: () => (tracker && tracker.deckRows ? tracker : null) };
  return live;
}

function stamp(): string {
  const d = new Date(), two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
