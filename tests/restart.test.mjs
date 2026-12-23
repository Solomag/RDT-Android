// The phone's live path across a restart of the game: the saved match file gives back what the server does not send again.
import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { startLive } from "../build/live.mjs";
import { dbSource } from "../build/core.mjs";

test("a restarted game reads the saved match, a finished match leaves nothing", async () => {
  const files = new Map();
  globalThis.File = class {
    constructor(path, mode) { this.path = path; if (mode === "wb") files.set(path, ""); }
    write(s) { files.set(this.path, (files.get(this.path) ?? "") + s); } flush() {} close() {}
    static readAllText(path) { if (!files.has(path)) throw Error("no file"); return files.get(path); }
  };
  const start = () => startLive({ log() {}, dataDir: "/data" }, "/x", dbSource({}));
  const deck = () => ({ id: "7", name: "x", cards: new Map([["6", 3]]) });
  const send = (live, translator) => live.onQueue({ translator, bytes: new Uint8Array(0), handle: "h", pastHandle: () => "", local: 1000, deck });
  const live = start();
  send(live, "t1");
  const tracker = live.current();
  tracker.turnStarts = 1;                                // the match is on
  tracker.wideMods.set("6", [1, 1, 0, []]);
  send(live, "t1");
  await wait(1700);
  assert.match(files.get("/data/match.json"), /"wideMods":\[\["6",\[1,1,0,\[\]\]\]\]/);
  const again = start();
  send(again, "t2");
  assert.equal(again.current().saved, files.get("/data/match.json"));
  tracker.gameEnded = true;
  send(live, "t1");
  await wait(1700);
  assert.equal(files.get("/data/match.json"), "");
});
