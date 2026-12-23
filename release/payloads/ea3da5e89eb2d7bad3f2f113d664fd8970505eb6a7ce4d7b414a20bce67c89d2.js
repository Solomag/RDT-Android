// RDT-ANDROID-MODULE v1

(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/core/deckcode.ts
  function deckCode(countsByBase, codeOf) {
    const byCount = Array.from({ length: 9 }, () => []);
    let max = 3;
    for (const [hash, count] of countsByBase) {
      const code = codeOf(hash);
      if (!code || count <= 0 || count >= 9) return "";
      max = Math.max(max, count);
      byCount[count].push(code);
    }
    let out = "SP";
    for (let count = 1; count <= max; count++) {
      const n = byCount[count].length;
      out += String.fromCharCode(65 + Math.floor(n / 26), 65 + n % 26) + byCount[count].join("");
    }
    return out;
  }

  // src/core/rdtrec.ts
  var ChunkHeader = 0;
  var ChunkQueue = 1;
  function encodeChunk(type, data) {
    const out = new Uint8Array(5 + data.length);
    out[0] = type;
    new DataView(out.buffer).setInt32(1, data.length, true);
    out.set(data, 5);
    return out;
  }
  function encodeHeader(h) {
    const keys = ["local", "deck", "code", "name"];
    for (const k of Object.keys(h)) if (!keys.includes(k)) keys.push(k);
    const text = keys.map((k) => `${k}=${h[k] ?? ""}`).join("\n") + "\n";
    return utf8Encode(text);
  }
  function utf8Encode(s) {
    const bytes = [];
    for (const ch of s) {
      let c = ch.codePointAt(0);
      if (c < 128) bytes.push(c);
      else if (c < 2048) bytes.push(192 | c >> 6, 128 | c & 63);
      else if (c < 65536) bytes.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
      else bytes.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63);
    }
    return Uint8Array.from(bytes);
  }
  function utf8Decode(b) {
    let s = "";
    for (let i = 0; i < b.length; ) {
      const x = b[i++];
      let c;
      if (x < 128) c = x;
      else if (x < 224) c = (x & 31) << 6 | b[i++] & 63;
      else if (x < 240) c = (x & 15) << 12 | (b[i++] & 63) << 6 | b[i++] & 63;
      else c = (x & 7) << 18 | (b[i++] & 63) << 12 | (b[i++] & 63) << 6 | b[i++] & 63;
      s += String.fromCodePoint(c);
    }
    return s;
  }

  // src/core/proto/schema.json
  var schema_default = {
    "CcgRpc.CardCommandItem": {
      "1": {
        name: "CommandList",
        type: "message",
        message: "CcgRpc.CardCommandList"
      },
      "2": {
        name: "OpponentCommandList",
        type: "message",
        message: "CcgRpc.OpponentCardCommandList"
      }
    },
    "CcgRpc.CardCommandList": {
      "1": {
        name: "ListUid",
        type: "int32"
      },
      "4": {
        name: "MustSelectCommand",
        type: "bool"
      },
      "5": {
        name: "IsMulliganPhase",
        type: "bool"
      },
      "6": {
        name: "ValidCommands",
        type: "message",
        repeated: true,
        message: "CcgRpc.CardCommandState"
      },
      "7": {
        name: "AlreadyUsedCardUids",
        type: "int32",
        repeated: true
      },
      "8": {
        name: "NotReadyCardUids",
        type: "int32",
        repeated: true
      },
      "9": {
        name: "FullLaneCardUids",
        type: "int32",
        repeated: true
      }
    },
    "CcgRpc.CardCommandState": {
      "1": {
        name: "CardNetUid",
        type: "int32"
      },
      "2": {
        name: "SourceOverrideNetUid",
        type: "int32"
      },
      "3": {
        name: "ValidCardCommandMask",
        type: "int32"
      },
      "4": {
        name: "ValidBoardLanes",
        type: "int32"
      },
      "5": {
        name: "FullBoardLanes",
        type: "int32"
      },
      "6": {
        name: "PlayTargets",
        type: "int32",
        repeated: true
      },
      "7": {
        name: "AttackTargets",
        type: "int32",
        repeated: true
      },
      "8": {
        name: "ActiveAbilityTargets",
        type: "int32",
        repeated: true
      },
      "9": {
        name: "EquipTargets",
        type: "int32",
        repeated: true
      },
      "10": {
        name: "LaneTargets",
        type: "enum",
        repeated: true
      },
      "11": {
        name: "CustomCardUiEnum",
        type: "int32"
      },
      "12": {
        name: "DisplayCards",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryCard"
      },
      "13": {
        name: "NumActionChoices",
        type: "int32"
      },
      "14": {
        name: "TargetingPromptLocKey",
        type: "string"
      },
      "15": {
        name: "CustomPromptLocKey",
        type: "string"
      }
    },
    "CcgRpc.CardLink": {
      "1": {
        name: "LinkedToCardUid",
        type: "int32"
      },
      "2": {
        name: "HiddenFromOwner",
        type: "bool"
      },
      "3": {
        name: "HiddenFromOppponent",
        type: "bool"
      },
      "4": {
        name: "LinkOwnerNetId",
        type: "int32"
      }
    },
    "CcgRpc.CardPosition": {
      "1": {
        name: "OwningPlayerUid",
        type: "int32"
      },
      "2": {
        name: "GameZoneName",
        type: "int32"
      },
      "3": {
        name: "GameZoneType",
        type: "int32"
      },
      "4": {
        name: "LaneIndex",
        type: "int32"
      },
      "5": {
        name: "PositionIndex",
        type: "int32"
      }
    },
    "CcgRpc.Doinker": {
      "1": {
        name: "DoinkerIdShow",
        type: "int32"
      },
      "2": {
        name: "DoinkerIdHide",
        type: "int32"
      }
    },
    "CcgRpc.DynamicTagReference": {
      "1": {
        name: "CardIdReference",
        type: "int32"
      },
      "2": {
        name: "TagId",
        type: "int32"
      }
    },
    "CcgRpc.Enchantment": {
      "1": {
        name: "SourceCardId",
        type: "int32"
      },
      "2": {
        name: "TitleLocKey",
        type: "string"
      },
      "3": {
        name: "TextLocKey",
        type: "string"
      },
      "4": {
        name: "EnchantmentMechanics",
        type: "message",
        repeated: true,
        message: "CcgRpc.UIMechanicsInformation"
      },
      "5": {
        name: "EnchantmentCardReferences",
        type: "int32",
        repeated: true
      },
      "6": {
        name: "Type",
        type: "enum"
      },
      "7": {
        name: "AdditionalCreatureSubtypes",
        type: "int32",
        repeated: true
      },
      "8": {
        name: "NewColorSubtypes",
        type: "int32",
        repeated: true
      },
      "9": {
        name: "TagReferences",
        type: "message",
        repeated: true,
        message: "CcgRpc.DynamicTagReference"
      }
    },
    "CcgRpc.FloatingCards": {
      "1": {
        name: "CardNetUids",
        type: "int32",
        repeated: true
      }
    },
    "CcgRpc.FullGameState": {
      "1": {
        name: "PlayerStates",
        type: "message",
        repeated: true,
        message: "CcgRpc.FullPlayerState"
      },
      "2": {
        name: "NeverExclude",
        type: "bool"
      },
      "3": {
        name: "HistoryQueue",
        type: "message",
        message: "CcgRpc.HistoryQueue"
      },
      "4": {
        name: "CurrentTurnPlayerId",
        type: "int32"
      },
      "5": {
        name: "DuringMulligan",
        type: "bool"
      }
    },
    "CcgRpc.FullPlayerState": {
      "1": {
        name: "Player",
        type: "message",
        message: "CcgRpc.HistoryPlayer"
      },
      "2": {
        name: "StaticGameZones",
        type: "message",
        repeated: true,
        message: "CcgRpc.NetStaticGameZone"
      },
      "3": {
        name: "DynamicGameZones",
        type: "message",
        repeated: true,
        message: "CcgRpc.NetDynamicGameZone"
      }
    },
    "CcgRpc.Hanger": {
      "1": {
        name: "TitleLocKey",
        type: "string"
      },
      "2": {
        name: "TextLocKey",
        type: "string"
      },
      "3": {
        name: "ImageSourceReference",
        type: "int32"
      }
    },
    "CcgRpc.HistoryCard": {
      "1": {
        name: "CardNetUid",
        type: "int32"
      },
      "2": {
        name: "CurrentPosition",
        type: "message",
        message: "CcgRpc.CardPosition"
      },
      "3": {
        name: "IsFullState",
        type: "bool"
      },
      "4": {
        name: "Silenced",
        type: "bool"
      },
      "5": {
        name: "CardId",
        type: "int32"
      },
      "6": {
        name: "CurrentHealth",
        type: "int32"
      },
      "7": {
        name: "AffectedAttributeName",
        type: "int32",
        repeated: true
      },
      "8": {
        name: "AffectedAttributeValue",
        type: "int32",
        repeated: true
      },
      "9": {
        name: "AffectedRareAttributeName",
        type: "int32",
        repeated: true
      },
      "10": {
        name: "AffectedRareAttributeValue",
        type: "int32",
        repeated: true
      },
      "11": {
        name: "BaseOverrideAttributeName",
        type: "int32",
        repeated: true
      },
      "12": {
        name: "BaseOverrideAttributeValue",
        type: "int32",
        repeated: true
      },
      "13": {
        name: "Enchantments",
        type: "message",
        repeated: true,
        message: "CcgRpc.Enchantment"
      },
      "14": {
        name: "HuntStates",
        type: "message",
        repeated: true,
        message: "CcgRpc.TreasureHuntState"
      },
      "15": {
        name: "Hangers",
        type: "message",
        repeated: true,
        message: "CcgRpc.Hanger"
      },
      "16": {
        name: "Links",
        type: "message",
        repeated: true,
        message: "CcgRpc.CardLink"
      },
      "17": {
        name: "OverrideCardId",
        type: "int32"
      },
      "18": {
        name: "IsPremium",
        type: "bool"
      },
      "19": {
        name: "UseCurrentHealth",
        type: "bool"
      },
      "20": {
        name: "TotalAbilityUses",
        type: "int32"
      },
      "21": {
        name: "CreatorCardId",
        type: "int32"
      },
      "22": {
        name: "PreviousGameZoneType",
        type: "int32"
      },
      "23": {
        name: "ItemOwnerNetUid",
        type: "int32"
      },
      "24": {
        name: "GrantsAuras",
        type: "bool"
      },
      "25": {
        name: "HasHealthDebuff",
        type: "bool"
      },
      "26": {
        name: "HasPowerDebuff",
        type: "bool"
      },
      "27": {
        name: "HasCostDebuff",
        type: "bool"
      },
      "28": {
        name: "ComponentCards",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryCard"
      },
      "29": {
        name: "IsRevealed",
        type: "bool"
      },
      "30": {
        name: "HideAuraStatusFx",
        type: "bool"
      }
    },
    "CcgRpc.HistoryInputVisualization": {
      "1": {
        name: "PlayerInstanceId",
        type: "int32"
      },
      "2": {
        name: "Card",
        type: "message",
        message: "CcgRpc.HistoryCard"
      },
      "3": {
        name: "TargetCard",
        type: "message",
        message: "CcgRpc.HistoryCard"
      },
      "4": {
        name: "EmoteType",
        type: "int32"
      },
      "7": {
        name: "DragLaneIndex",
        type: "int32"
      }
    },
    "CcgRpc.HistoryItem": {
      "1": {
        name: "Type",
        type: "enum"
      },
      "2": {
        name: "ActingPlayerInstanceId",
        type: "int32"
      },
      "3": {
        name: "ActorCardNetUid",
        type: "int32"
      },
      "4": {
        name: "TargetCardNetUid",
        type: "int32"
      },
      "5": {
        name: "AssetHash",
        type: "int32"
      },
      "6": {
        name: "EffectTriggerType",
        type: "int32"
      },
      "7": {
        name: "PlayerAttributeName",
        type: "int32"
      },
      "8": {
        name: "PlayerAttributeValue",
        type: "int32"
      },
      "9": {
        name: "GameZoneName",
        type: "int32"
      },
      "10": {
        name: "DrainTargetCardNetUid",
        type: "int32"
      },
      "11": {
        name: "AffectedPlayersArray",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryPlayer"
      },
      "12": {
        name: "AffectedCardsArray",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryCard"
      },
      "13": {
        name: "AffectedLanesArray",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryLane"
      },
      "14": {
        name: "TestSubtype",
        type: "int32"
      },
      "15": {
        name: "CardCommandItem",
        type: "message",
        message: "CcgRpc.CardCommandItem"
      },
      "16": {
        name: "FullGameState",
        type: "message",
        message: "CcgRpc.FullGameState"
      },
      "17": {
        name: "InputVisualization",
        type: "message",
        message: "CcgRpc.HistoryInputVisualization"
      },
      "18": {
        name: "MatchIntroPlayers",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryPlayerDescription"
      },
      "19": {
        name: "MatchIntroLanes",
        type: "message",
        repeated: true,
        message: "CcgRpc.MessageDynamicCardLane"
      },
      "20": {
        name: "MulliganDisabled",
        type: "bool"
      },
      "21": {
        name: "IsBonusMatch",
        type: "bool"
      },
      "22": {
        name: "IsLegendsMatch",
        type: "bool"
      },
      "23": {
        name: "DoinkerInformation",
        type: "message",
        message: "CcgRpc.Doinker"
      },
      "24": {
        name: "DialogueId",
        type: "int32"
      },
      "25": {
        name: "FloatingCardsUpdate",
        type: "message",
        message: "CcgRpc.FloatingCards"
      },
      "26": {
        name: "IgnoredByClientLog",
        type: "bool"
      },
      "27": {
        name: "SanitizeRule",
        type: "enum"
      },
      "28": {
        name: "MechanicType",
        type: "int32"
      },
      "29": {
        name: "EquipCardNetUid",
        type: "int32"
      },
      "30": {
        name: "UseProphecyBanner",
        type: "bool"
      },
      "31": {
        name: "UseActingLane",
        type: "bool"
      },
      "32": {
        name: "ActingLaneType",
        type: "int32"
      },
      "33": {
        name: "ActingLaneIndex",
        type: "int32"
      },
      "34": {
        name: "TimeRemainingMillisecondsUpdate",
        type: "int32"
      },
      "35": {
        name: "InitialAllowedMillisecondsUpdate",
        type: "int32"
      }
    },
    "CcgRpc.HistoryLane": {
      "1": {
        name: "PlayerInstanceId",
        type: "int32"
      },
      "2": {
        name: "ZoneName",
        type: "int32"
      },
      "3": {
        name: "ZoneType",
        type: "int32"
      },
      "4": {
        name: "LaneIndex",
        type: "int32"
      },
      "5": {
        name: "LaneType",
        type: "int32"
      },
      "6": {
        name: "ExtraLaneType",
        type: "int32"
      }
    },
    "CcgRpc.HistoryPlayer": {
      "1": {
        name: "IsFullState",
        type: "bool"
      },
      "2": {
        name: "PlayerUid",
        type: "int32"
      },
      "3": {
        name: "DeckCardCount",
        type: "int32"
      },
      "4": {
        name: "AttributeNames",
        type: "int32",
        repeated: true
      },
      "5": {
        name: "AttributeValues",
        type: "int32",
        repeated: true
      },
      "6": {
        name: "RareAttributeNames",
        type: "int32",
        repeated: true
      },
      "7": {
        name: "RareAttributeValues",
        type: "int32",
        repeated: true
      },
      "8": {
        name: "ActionLevelCardIds",
        type: "int32",
        repeated: true
      },
      "9": {
        name: "ActionLevelValues",
        type: "int32",
        repeated: true
      },
      "11": {
        name: "Spectators",
        type: "string",
        repeated: true
      },
      "12": {
        name: "ValidDeckCount",
        type: "bool"
      },
      "13": {
        name: "DualSpectators",
        type: "string",
        repeated: true
      }
    },
    "CcgRpc.HistoryPlayerDescription": {
      "1": {
        name: "PlayerInstanceId",
        type: "int32"
      },
      "2": {
        name: "PlayerName",
        type: "string"
      },
      "3": {
        name: "AiOpponentId",
        type: "int32"
      },
      "4": {
        name: "DeckColorNames",
        type: "int32",
        repeated: true
      },
      "5": {
        name: "InventoryTypes",
        type: "string",
        repeated: true
      },
      "6": {
        name: "InventoryValues",
        type: "string",
        repeated: true
      },
      "7": {
        name: "Health",
        type: "int32"
      },
      "8": {
        name: "IsHuman",
        type: "bool"
      },
      "9": {
        name: "NumStartingRunes",
        type: "int32"
      },
      "10": {
        name: "Rank",
        type: "int32"
      },
      "11": {
        name: "LegendRank",
        type: "int32"
      },
      "12": {
        name: "VoOverride",
        type: "string"
      },
      "13": {
        name: "ArenaBonusMatch",
        type: "bool"
      }
    },
    "CcgRpc.HistoryQueue": {
      "1": {
        name: "Queue",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryItem"
      }
    },
    "CcgRpc.MessageDynamicCardLane": {
      "1": {
        name: "Cards",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryCard"
      },
      "2": {
        name: "LaneType",
        type: "int32"
      },
      "3": {
        name: "LaneSize",
        type: "int32"
      },
      "4": {
        name: "ExtraLaneType",
        type: "int32"
      },
      "5": {
        name: "ZoneName",
        type: "int32"
      },
      "6": {
        name: "LaneIndex",
        type: "int32"
      }
    },
    "CcgRpc.MessageStaticCardLane": {
      "1": {
        name: "Cards",
        type: "message",
        repeated: true,
        message: "CcgRpc.HistoryCard"
      },
      "2": {
        name: "LaneType",
        type: "int32"
      },
      "3": {
        name: "LaneSize",
        type: "int32"
      }
    },
    "CcgRpc.NetDynamicGameZone": {
      "1": {
        name: "ZoneName",
        type: "int32"
      },
      "2": {
        name: "ZoneType",
        type: "int32"
      },
      "3": {
        name: "TotalCardCount",
        type: "int32"
      },
      "4": {
        name: "Lanes",
        type: "message",
        repeated: true,
        message: "CcgRpc.MessageDynamicCardLane"
      }
    },
    "CcgRpc.NetStaticGameZone": {
      "1": {
        name: "ZoneName",
        type: "int32"
      },
      "2": {
        name: "ZoneType",
        type: "int32"
      },
      "3": {
        name: "TotalCardCount",
        type: "int32"
      },
      "4": {
        name: "Lanes",
        type: "message",
        repeated: true,
        message: "CcgRpc.MessageStaticCardLane"
      }
    },
    "CcgRpc.OpponentCardCommandList": {
      "1": {
        name: "ActionablePublicCardNetUids",
        type: "int32",
        repeated: true
      },
      "4": {
        name: "ValidCommands",
        type: "message",
        repeated: true,
        message: "CcgRpc.CardCommandState"
      },
      "5": {
        name: "ListUid",
        type: "int32"
      }
    },
    "CcgRpc.TreasureHuntState": {
      "1": {
        name: "HuntType",
        type: "int32"
      },
      "2": {
        name: "HuntProgress",
        type: "int32",
        repeated: true
      },
      "3": {
        name: "Complete",
        type: "bool"
      }
    },
    "CcgRpc.UIMechanicsInformation": {
      "1": {
        name: "UiMechanicType",
        type: "int32"
      },
      "2": {
        name: "DisplayHanger",
        type: "bool"
      },
      "3": {
        name: "DisplayIcon",
        type: "bool"
      }
    }
  };

  // src/core/proto/decode.ts
  var schema = schema_default;
  function decodeMessage(bytes, message, stats = { unknownFields: 0 }) {
    return new Reader(bytes, stats).message(message, bytes.length);
  }
  function decodeHistoryQueue(bytes, stats) {
    return decodeMessage(bytes, "CcgRpc.HistoryQueue", stats);
  }
  var prototypes = /* @__PURE__ */ new Map();
  var NONE = Object.freeze([]);
  var EMPTY = new Uint8Array(0);
  function defaults(message) {
    let proto = prototypes.get(message);
    if (!proto) {
      const fields = schema[message];
      if (!fields) throw Error(`unknown message ${message}`);
      proto = {};
      for (const f of Object.values(fields))
        proto[f.name] = f.repeated ? NONE : f.type === "message" ? null : f.type === "bool" ? false : f.type === "string" ? "" : f.type === "bytes" ? EMPTY : 0;
      prototypes.set(message, proto);
    }
    return Object.create(proto);
  }
  var numberTables = /* @__PURE__ */ new Map();
  function byNumber(message) {
    let table = numberTables.get(message);
    if (!table) {
      const fields = schema[message];
      if (!fields) throw Error(`unknown message ${message}`);
      table = [];
      for (const [n, f] of Object.entries(fields)) table[Number(n)] = f;
      numberTables.set(message, table);
    }
    return table;
  }
  function own(o, name) {
    let list = o[name];
    if (list === NONE) o[name] = list = [];
    return list;
  }
  var Reader = class {
    constructor(buf, stats) {
      __publicField(this, "buf", buf);
      __publicField(this, "stats", stats);
      __publicField(this, "pos", 0);
    }
    message(name, end) {
      const fields = byNumber(name), o = defaults(name);
      while (this.pos < end) {
        const tag = this.varint();
        const number = Math.floor(tag / 8), wire = tag & 7;
        const f = fields[number];
        if (!f) {
          this.stats.unknownFields++;
          this.skip(wire);
          continue;
        }
        if (f.repeated && wire === 2 && f.type !== "message" && f.type !== "string" && f.type !== "bytes") {
          const stop = this.length();
          const list = own(o, f.name);
          while (this.pos < stop) list.push(this.scalar(f.type, f.type === "float" ? 5 : f.type === "double" ? 1 : 0));
          continue;
        }
        const v = this.value(f, wire);
        if (f.repeated) own(o, f.name).push(v);
        else o[f.name] = v;
      }
      if (this.pos !== end) throw Error(`${name}: read past its end`);
      return o;
    }
    value(f, wire) {
      if (f.type === "message") {
        this.expect(wire, 2, f);
        const stop = this.length();
        return this.message(f.message, stop);
      }
      if (f.type === "string") {
        this.expect(wire, 2, f);
        const stop = this.length();
        const s = utf8Decode(this.buf.subarray(this.pos, stop));
        this.pos = stop;
        return s;
      }
      if (f.type === "bytes") {
        this.expect(wire, 2, f);
        const stop = this.length();
        const b = this.buf.slice(this.pos, stop);
        this.pos = stop;
        return b;
      }
      return this.scalar(f.type, wire);
    }
    scalar(type, wire) {
      if (wire === 5) {
        const v2 = new DataView(this.buf.buffer, this.buf.byteOffset + this.pos, 4);
        this.pos += 4;
        return type === "float" ? v2.getFloat32(0, true) : type === "int32" ? v2.getInt32(0, true) : v2.getUint32(0, true);
      }
      if (wire === 1) {
        const v2 = new DataView(this.buf.buffer, this.buf.byteOffset + this.pos, 8);
        this.pos += 8;
        return type === "double" ? v2.getFloat64(0, true) : Number(v2.getBigInt64(0, true));
      }
      if (wire !== 0) throw Error(`${type}: unexpected wire type ${wire}`);
      const start = this.pos, b = this.buf;
      let small = 0, shift = 0;
      for (let i = 0; i < 4; i++) {
        if (this.pos >= b.length) throw Error("varint past the end");
        const byte = b[this.pos++];
        small += (byte & 127) * 2 ** shift;
        if (byte < 128) return type === "bool" ? small !== 0 : small;
        shift += 7;
      }
      this.pos = start;
      const v = this.varintBig();
      if (type === "bool") return v !== 0n;
      if (type === "int32" || type === "enum") return Number(BigInt.asIntN(32, v));
      if (type === "uint32") return Number(BigInt.asUintN(32, v));
      if (type === "int64") return Number(BigInt.asIntN(64, v));
      return Number(v);
    }
    expect(wire, want, f) {
      if (wire !== want) throw Error(`${f.name}: wire type ${wire}, expected ${want}`);
    }
    length() {
      const n = this.varint(), stop = this.pos + n;
      if (stop > this.buf.length) throw Error("length past the end");
      return stop;
    }
    varint() {
      let result = 0, shift = 0;
      for (; ; ) {
        if (this.pos >= this.buf.length) throw Error("varint past the end");
        const byte = this.buf[this.pos++];
        result += (byte & 127) * 2 ** shift;
        if (byte < 128) return result;
        shift += 7;
        if (shift > 49) throw Error("varint too long");
      }
    }
    varintBig() {
      let result = 0n, shift = 0n;
      for (; ; ) {
        if (this.pos >= this.buf.length) throw Error("varint past the end");
        const b = this.buf[this.pos++];
        result |= BigInt(b & 127) << shift;
        if (b < 128) return result;
        shift += 7n;
        if (shift > 63n) throw Error("varint too long");
      }
    }
    skip(wire) {
      if (wire === 0) this.varintBig();
      else if (wire === 1) this.pos += 8;
      else if (wire === 5) this.pos += 4;
      else if (wire === 2) this.pos = this.length();
      else throw Error(`cannot skip wire type ${wire}`);
    }
  };

  // src/core/tracker/deckbuffs.ts
  var TriggerSummon = 7;
  var TriggerPilfer = 8;
  var TriggerAssemble = 13;
  var TypeConsume = 30085;
  var CategoryCreature = 0;
  var CategoryItem = 3;
  var DeckBuffs = [
    { card: "Praetorian Commander", on: "summon", scope: "creatures", attack: 1, health: 1, cost: 0 },
    { card: "Khamira", on: "pilfer", scope: "race", race: "Khajiit", attack: 1, health: 1, cost: 0 },
    { card: "Master Swordsmith", on: "turn", scope: "items", attack: 1, health: 1, cost: 0 },
    { card: "Shrewd Strategist", on: "consume", scope: "sameCard", attack: 2, health: 2, cost: 0 },
    { card: "Rimmen Purveyor", on: "consume", scope: "sharesRace", attack: 0, health: 0, cost: -1 }
  ];
  var DeckTransforms = ["Dragon Mound", "Gates of Madness"];
  var SharesKeywords = "Nereid Sister";
  var words = (label) => label.split(",").map((p2) => p2.trim()).filter((p2) => /^[A-Z]/.test(p2));
  var gainedKeywords = (before, after) => words(after).filter((w) => !words(before).includes(w));
  function assembledBuff(before, after, baseCost) {
    const read = (label) => {
      const stats = /(?:^|, )([+-]\d+)\/([+-]\d+)/.exec(label), price = /(?:^|, )cost (\d+)/.exec(label);
      return [stats ? Number(stats[1]) : 0, stats ? Number(stats[2]) : 0, price ? Number(price[1]) : baseCost];
    };
    const a = read(before), b = read(after);
    return {
      card: "Assemble",
      on: "assemble",
      scope: "race",
      race: "Factotum",
      attack: b[0] - a[0],
      health: b[1] - a[1],
      cost: b[2] - a[2],
      keywords: gainedKeywords(before, after)
    };
  }
  var NotRaces = [
    "Creature",
    "Item",
    "Support",
    "Avatar",
    "Spell",
    "Shout",
    "Double",
    "HasAction",
    "HasAbility",
    "Strength",
    "Intelligence",
    "Willpower",
    "Agility",
    "Endurance",
    "Neutral",
    "Ongoing",
    "Uses",
    "Imbued",
    "Recruit",
    "Prisoner",
    "Defense",
    "Trap"
  ];
  var isRace = (name) => name.length > 0 && !NotRaces.includes(name) && !/[a-z][A-Z]/.test(name);
  var AnyRace = "All Creature Types";
  function buffMatches(cards, buff, key, target) {
    const kind = cards.category(key);
    if (buff.scope === "items") return kind === CategoryItem;
    if (kind !== CategoryCreature) return false;
    if (buff.scope === "creatures") return true;
    const races = cards.races(key);
    if (buff.scope === "race") return races.includes(buff.race) || races.includes(AnyRace);
    if (target === null) return false;
    if (buff.scope === "sameCard") return key === target;
    const wanted = cards.races(target);
    if (wanted.includes(AnyRace)) return races.length > 0;
    return races.includes(AnyRace) ? wanted.length > 0 : races.some((r) => wanted.includes(r));
  }
  function deltaLabel(attack, health, cost, baseCost, keywords = []) {
    const sign = (n) => `${n >= 0 ? "+" : ""}${n}`;
    const parts = [];
    if (cost !== 0) {
      const now = Math.max(0, baseCost + cost);
      if (baseCost < 0) parts.push(`cost ${sign(cost)}`);
      else if (now !== baseCost) parts.push(`cost ${now}`);
    }
    if (attack !== 0 || health !== 0) parts.push(`${sign(attack)}/${sign(health)}`);
    return [...parts, ...keywords].join(", ");
  }
  function addDelta(label, buff, baseCost) {
    let attack = buff.attack, health = buff.health, cost = baseCost;
    const rest = [];
    for (const raw of (label ?? "").split(",")) {
      const part = raw.trim();
      const stats = /^([+-]\d+)\/([+-]\d+)$/.exec(part), price = /^cost (\d+)$/.exec(part);
      if (stats) {
        attack += Number(stats[1]);
        health += Number(stats[2]);
      } else if (price) cost = Number(price[1]);
      else if (part.length > 0) rest.push(part);
    }
    for (const word of buff.keywords ?? []) if (!rest.includes(word)) rest.push(word);
    if (cost >= 0) cost = Math.max(0, cost + buff.cost);
    const head = deltaLabel(attack, health, cost - baseCost, baseCost);
    return [head, ...rest].filter((p2) => p2.length > 0).join(", ");
  }

  // src/core/tracker/cards.ts
  function dbSource(db) {
    const codeToId = /* @__PURE__ */ new Map();
    for (const c of Object.values(db)) {
      if (!c.exportCode || !c.inInventory) continue;
      if (!codeToId.has(c.exportCode) || c.id === c.baseId) codeToId.set(c.exportCode, c.id);
    }
    return { get: (id) => db[id], idOfCode: (code) => codeToId.get(code) };
  }
  var Cards = class {
    constructor(source) {
      __publicField(this, "src");
      this.src = typeof source.get === "function" && typeof source.idOfCode === "function" ? source : dbSource(source);
    }
    rec(id) {
      return this.src.get(id);
    }
    // GameData.MetaOf: inventory cards only, with the base card's data
    meta(id) {
      const c = this.rec(id);
      if (!c || !c.inInventory) return null;
      const b = this.rec(c.baseId) ?? c;
      return {
        BaseId: c.baseId,
        Name: b.name ?? b.label ?? "",
        Color: b.color ?? "",
        Cost: b.cost ?? -1,
        Category: b.category ?? 1,
        Unique: !!b.unique,
        Prophecy: !!b.prophecy,
        Avatar: !!b.avatar
      };
    }
    // GameData.InfoOf: the game's card data (tokens and bot cards too)
    info(id) {
      const c = this.rec(id);
      if (!c) return null;
      return { Name: c.infoName ?? "", Text: c.text ?? "", Avatar: !!c.infoAvatar, Cost: c.infoCost ?? 0, Colors: c.colors ?? "", Type: c.type ?? "" };
    }
    // 0 creature, 1 action, 2 support, 3 item; tokens are not in the inventory, theirs comes from the game card
    category(id) {
      const meta = this.meta(id);
      if (meta) return meta.Category;
      const kind = (this.rec(id)?.type ?? "").split(" - ")[0];
      return kind.includes("Creature") ? 0 : kind.includes("Item") ? 3 : kind.includes("Support") ? 2 : 1;
    }
    // The card's creature types by the game's internal (English) names
    races(id) {
      const c = this.rec(id);
      if (!c) return [];
      const known = c.races ?? (c.type ?? "").split(" - ")[1]?.match(/All Creature Types|(?:Dark|High|Wood) Elf|Ash Creature|Blood Magic|\S+/g) ?? [];
      return known.filter(isRace);
    }
    keyOf(cardId) {
      const m = this.meta(String(cardId));
      return m ? m.BaseId : String(cardId);
    }
    // MatchTracker.CardLabel (precomputed in the export)
    label(key) {
      const m = this.meta(key);
      if (m && m.Name.length > 0) return m.Name;
      const c = this.rec(key);
      return c?.label || c?.infoName || key;
    }
    baseAttribute(id, name) {
      const c = this.rec(id);
      if (!c) return -1;
      const v = name === "ManaCost" ? c.baseManaCost : name === "Attack" ? c.baseAttack : c.baseMaxHealth;
      return v ?? -1;
    }
    baseFlag(id, keyword) {
      return !!this.rec(id)?.baseFlags?.includes(keyword);
    }
    // GameData.DecodeDeckCode: base card -> copies, or null; unknown codes are skipped
    decodeDeckCode(text) {
      const code = (text ?? "").trim();
      if (code.length < 8 || !code.startsWith("SP")) return null;
      const cards = /* @__PURE__ */ new Map();
      let pos = 2, unknown = 0;
      const isCount = (ch) => ch >= "A" && ch <= "Z";
      for (let copies = 1; copies < 9 && pos + 1 < code.length && isCount(code[pos]) && isCount(code[pos + 1]); copies++) {
        const n = (code.charCodeAt(pos) - 65) * 26 + (code.charCodeAt(pos + 1) - 65);
        pos += 2;
        if (n < 0 || n > 100) return null;
        for (let i = 0; i < n; i++) {
          if (pos + 1 >= code.length) return null;
          const key = code.substr(pos, 2);
          pos += 2;
          let id = this.src.idOfCode(key);
          if (!id) {
            unknown += copies;
            continue;
          }
          id = this.meta(id)?.BaseId ?? id;
          cards.set(id, (cards.get(id) ?? 0) + copies);
        }
      }
      let name = "";
      if (pos < code.length && (code[pos] === "~" || code[pos] === ":")) name = code.slice(pos + 1).trim().replace(/:+$/, "").trim();
      return cards.size > 0 ? { cards, name, unknown } : null;
    }
  };

  // src/core/tracker/costcards.json
  var costcards_default = { own: ["-1676793170", "-1458382572", "-1364113169", "-1288223944", "-1185235201", "-785934136", "573251342", "834038609", "944213266", "1029378508", "1147296054", "1149132623", "1638037568", "2132112103"], others: ["-2118564082", "-2081071272", "-2048305816", "-2004323685", "-1975997249", "-1970454943", "-1828416483", "-1827271404", "-1748836169", "-1672027986", "-1573359297", "-1570527821", "-1520977423", "-1488052833", "-1228155846", "-1158751833", "-1098640667", "-1068592385", "-947825608", "-863628557", "-840403905", "-756375231", "-712591309", "-701845320", "-647209492", "-489995894", "-488524776", "-486258160", "-302730961", "-255842519", "-108253277", "-100961620", "50577249", "77844850", "146560392", "200833199", "423994753", "522832963", "536540544", "581446917", "621112343", "705904576", "768890407", "1071357461", "1351032432", "1776545585", "1804551013", "1816224884", "1830782677", "1891908716", "2067112919", "2082170389", "2109791405", "2109827020"] };

  // src/core/tracker/costcards.ts
  var plain = (text) => text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  function setsOwnCost(name, text) {
    const t = plain(text), own3 = /(?:^|[.!:]\s*)(?:This card |This creature )?Costs \d+ (?:less|more)\b/;
    return own3.test(t) || name.length > 0 && new RegExp(`(?:^|[.!:]\\s*)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} costs \\d+ (?:less|more)\\b`).test(t);
  }
  function changesOtherCosts(name, text) {
    if (setsOwnCost(name, text)) return false;
    return /\bcosts? (?:\d+ (?:more|less)\b|0\b|a minimum of)|\b(?:reduc|increas)\w* [^.]*\bcosts?\b/i.test(plain(text));
  }
  var own2 = new Set(costcards_default.own);
  var others = new Set(costcards_default.others);
  var isOwnCostCard = (id, info) => own2.has(id) || !!info && setsOwnCost(info.Name, info.Text);
  var isCostChanger = (id, info) => others.has(id) || !!info && changesOtherCosts(info.Name, info.Text);

  // src/core/tracker/tracker.ts
  var OverlayRow = class {
    constructor() {
      __publicField(this, "Id", "");
      __publicField(this, "Name", "");
      __publicField(this, "Color", "");
      __publicField(this, "Cost", -1);
      __publicField(this, "Category", 1);
      __publicField(this, "Unique", false);
      __publicField(this, "Prophecy", false);
      __publicField(this, "Start", 0);
      __publicField(this, "Total", 0);
      __publicField(this, "Drawn", 0);
      __publicField(this, "Copies", 0);
      __publicField(this, "Gone", 0);
      __publicField(this, "Mods", "");
      __publicField(this, "Cap", Number.MAX_SAFE_INTEGER);
      __publicField(this, "Sure", 0);
      __publicField(this, "ArtId", "");
      __publicField(this, "Premium", false);
      __publicField(this, "Versions", /* @__PURE__ */ new Map());
      __publicField(this, "VersionDrawn", /* @__PURE__ */ new Map());
    }
    get RawRemaining() {
      return Math.max(0, this.Total - this.Drawn);
    }
    get Remaining() {
      return Math.min(this.Cap, Math.max(0, this.Total - this.Drawn));
    }
  };
  var ZoneCreatureBoard = 1;
  var ZoneBoard = 5;
  var ZoneAvatarBoard = 2;
  var ZoneDeck = 3;
  var ZoneHand = 4;
  var ZoneView = 15;
  var ZoneRemoveFromGame = 7;
  var ZoneDeathrattle = 17;
  var ZoneAvatarDeck = 10;
  var ZoneAvatarCemetery = 11;
  var ZoneHeroPowerBoard = 12;
  var ZoneTypeDeck = 2;
  var ZoneTypeNone = 16;
  var TypeFullCardRefresh = 30025;
  var TypeFullGameState = 11;
  var TypeGameEnd = 10002;
  var TypeTurnStart = 10005;
  var TypePlayCard = 10007;
  var TypeDrawForMulligan = 30072;
  var TypeCreateToken = 30005;
  var TypeTransformCard = 30018;
  var TypeChangeCard = 30050;
  var TypeRedrawForMulligan = 30073;
  var TypeAddToDiscard = 30077;
  var SubtypeColors = ["Strength", "Intelligence", "Willpower", "Agility", "Endurance"];
  var FirstColorSubtype = 9;
  var UnknownCard = "unknown";
  var KeywordAttributes = [28, 29, 30, 31, 46, 47, 48, 70];
  var KeywordEnum = ["Charge", "Taunt", "Cover", "Deathtouch", "Breakthrough", "Ward", "Regenerate", "Drain"];
  var KeywordShown = ["Charge", "Guard", "Cover", "Lethal", "Breakthrough", "Ward", "Regenerate", "Drain"];
  var AttrManaCost = 22;
  var AttrAttack = 24;
  var AttrMaxHealth = 25;
  var EnchantmentStandard = 2;
  var inc = (m, k, by = 1) => m.set(k, (m.get(k) ?? 0) + by);
  var ordinal = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  var Tracker = class {
    constructor(env, local) {
      __publicField(this, "env", env);
      __publicField(this, "local", local);
      __publicField(this, "lines", []);
      __publicField(this, "cards");
      __publicField(this, "settings");
      // deck
      __publicField(this, "deckRows", null);
      __publicField(this, "rowById", null);
      __publicField(this, "loadedDeckName", "");
      __publicField(this, "trackedTotal", 0);
      __publicField(this, "myCreatedRows", []);
      __publicField(this, "oppRows", []);
      __publicField(this, "currentVersion", "");
      // events
      __publicField(this, "uidZone", /* @__PURE__ */ new Map());
      __publicField(this, "uidKey", /* @__PURE__ */ new Map());
      __publicField(this, "drawnUid", /* @__PURE__ */ new Map());
      __publicField(this, "unknownLeftUid", /* @__PURE__ */ new Map());
      // false: seen since, but as a card the deck had none of
      __publicField(this, "unknownLeftZone", /* @__PURE__ */ new Map());
      __publicField(this, "viewFromDeck", /* @__PURE__ */ new Map());
      __publicField(this, "unknownEntered", 0);
      __publicField(this, "serverDeckCount", -1);
      __publicField(this, "lastEventsDiff", Number.MIN_SAFE_INTEGER);
      __publicField(this, "maxEventsDiff", 0);
      __publicField(this, "eventsDiffChanges", 0);
      __publicField(this, "cardIds", /* @__PURE__ */ new Map());
      __publicField(this, "opponentSeen", /* @__PURE__ */ new Map());
      __publicField(this, "plays", []);
      __publicField(this, "nonDeckUid", /* @__PURE__ */ new Map());
      __publicField(this, "uidOwner", /* @__PURE__ */ new Map());
      __publicField(this, "opponentCreated", /* @__PURE__ */ new Map());
      __publicField(this, "myCreated", /* @__PURE__ */ new Map());
      __publicField(this, "myBanished", /* @__PURE__ */ new Map());
      __publicField(this, "oppBanished", /* @__PURE__ */ new Map());
      __publicField(this, "banishedUid", /* @__PURE__ */ new Map());
      __publicField(this, "goneUid", /* @__PURE__ */ new Map());
      __publicField(this, "firstCardId", /* @__PURE__ */ new Map());
      __publicField(this, "copyUid", /* @__PURE__ */ new Map());
      __publicField(this, "avatarUid", /* @__PURE__ */ new Map());
      __publicField(this, "changedSeen", /* @__PURE__ */ new Map());
      __publicField(this, "headerActor", 0);
      __publicField(this, "queueStartCount", -1);
      __publicField(this, "ownLeftInQueue", 0);
      __publicField(this, "ownEnteredInQueue", 0);
      __publicField(this, "oppFromDeck", []);
      __publicField(this, "stolenUid", /* @__PURE__ */ new Map());
      // left our deck to the opponent, by the item's deck count
      __publicField(this, "queueTrace", []);
      __publicField(this, "diedToDiscard", /* @__PURE__ */ new Map());
      __publicField(this, "diedToDeathrattle", /* @__PURE__ */ new Map());
      __publicField(this, "traceDumps", 0);
      __publicField(this, "deckMods", /* @__PURE__ */ new Map());
      __publicField(this, "pastHistoryQueue", null);
      __publicField(this, "replayingPast", false);
      __publicField(this, "opponentUid", 0);
      __publicField(this, "opponentName", "");
      __publicField(this, "opponentHuman", false);
      __publicField(this, "opponentAiId", 0);
      __publicField(this, "opponentColors", []);
      __publicField(this, "firstPlayer", 0);
      __publicField(this, "turnStarts", 0);
      __publicField(this, "resumed", false);
      __publicField(this, "debugCommands", /* @__PURE__ */ new Map());
      __publicField(this, "liveEventsSeen", false);
      __publicField(this, "incrementalState", false);
      __publicField(this, "headerSeq", 0);
      __publicField(this, "buffedBy", /* @__PURE__ */ new Map());
      __publicField(this, "reconciled", 0);
      __publicField(this, "fakeUnknownUid", 0);
      __publicField(this, "fullStateInQueue", false);
      __publicField(this, "deckCounts", /* @__PURE__ */ new Map());
      // player -> cards in their deck, by the server
      __publicField(this, "itemDecks", /* @__PURE__ */ new Set());
      // the players whose deck the current item takes cards from
      __publicField(this, "stateOut", /* @__PURE__ */ new Map());
      // row -> own cards of the deck list a full state shows outside the deck
      __publicField(this, "goneBefore", /* @__PURE__ */ new Map());
      // row -> its banished and stolen cards before that state
      __publicField(this, "cameBack", /* @__PURE__ */ new Map());
      // row -> of its banished cards, back in play under a new uid
      __publicField(this, "stateCount", -1);
      // the deck count of that state, -1: not told
      __publicField(this, "deckRefreshedBy", /* @__PURE__ */ new Set());
      // what changed face-down cards of the own deck, not in the table
      __publicField(this, "saved", "");
      // a snapshot of an earlier stream, maybe of this match
      __publicField(this, "ownState", /* @__PURE__ */ new Map());
      // own card uid -> [queue it came in, its attribute label]
      __publicField(this, "queueSeq", 0);
      __publicField(this, "wideMods", /* @__PURE__ */ new Map());
      // row -> attack, health, cost, keywords of its unseen copies in the deck
      __publicField(this, "pendingAssemble", 0);
      __publicField(this, "assembledSeq", -1);
      // Assemble picks not seen on a Factotum yet; the header of the last one seen
      __publicField(this, "oppBackToHand", /* @__PURE__ */ new Map());
      __publicField(this, "oppBackToHandUid", /* @__PURE__ */ new Map());
      __publicField(this, "earlierUid", /* @__PURE__ */ new Map());
      // a card's uid in the discard pile -> its uid before
      __publicField(this, "oppDiscarded", []);
      // [uid, owner] put into the discard pile in this message, not linked yet
      __publicField(this, "graveyardIssue", "");
      __publicField(this, "gameEnded", false);
      // opponent window
      __publicField(this, "oppDeck", null);
      __publicField(this, "oppDeckName", "");
      // snapshots
      __publicField(this, "lastSnapshot", [/* @__PURE__ */ new Map(), /* @__PURE__ */ new Map()]);
      this.cards = env.cards;
      this.settings = { showLeft: false, countLeftOnly: false, artVersions: false, ...env.settings ?? {} };
    }
    // the window settings can change during a match (the phone's settings panel)
    setSettings(s) {
      this.settings = { ...this.settings, ...s };
    }
    setLocal(local) {
      if (local > 0) this.local = local;
    }
    // a full state in this queue pointed at a past history (the live adapter compares the Il2Cpp objects instead)
    get expectsPastHistory() {
      return this.pastHistoryQueue != null;
    }
    log(line) {
      this.lines.push(line);
      this.env.log?.(line);
    }
    label(key) {
      return this.cards.label(key);
    }
    keyOf(cardId) {
      return this.cards.keyOf(cardId);
    }
    // ---- deck rows (MatchTracker.Deck.cs) ----
    // The match deck as base card -> copies (LoadDeckRows with the replay's recorded deck).
    loadDeck(cards, name) {
      const rows = [], byId = /* @__PURE__ */ new Map();
      for (const [id, count] of cards) {
        if (count <= 0) continue;
        const meta = this.cards.meta(id);
        const baseId = meta ? meta.BaseId : id;
        let row = byId.get(baseId);
        if (!row) {
          row = this.newRow(baseId, meta && meta.Name.length > 0 ? meta.Name : id, meta);
          byId.set(baseId, row);
          rows.push(row);
        }
        row.Total += count;
        row.Start += count;
      }
      sortRows(rows);
      this.deckRows = rows;
      this.rowById = byId;
      this.loadedDeckName = name;
      this.resetEvents();
      this.publish();
    }
    newRow(id, name, meta) {
      const row = new OverlayRow();
      row.Id = id;
      row.Name = name;
      if (meta) {
        row.Color = meta.Color;
        row.Cost = meta.Cost;
        row.Category = meta.Category;
        row.Unique = meta.Unique;
        row.Prophecy = meta.Prophecy;
      } else {
        const info = this.cards.info(id);
        if (info) {
          row.Cost = info.Cost;
          row.Color = info.Colors;
          row.Category = this.cards.category(id);
        }
      }
      return row;
    }
    addRow(id, name, meta) {
      const row = this.newRow(id, name, meta);
      this.rowById.set(id, row);
      this.deckRows.push(row);
      sortRows(this.deckRows);
      return row;
    }
    versionLeft(row, delta) {
      if (row.Versions.size === 0) return;
      let pick = null;
      const count = row.Versions.get(this.currentVersion);
      if (count !== void 0) {
        const drawn = row.VersionDrawn.get(this.currentVersion) ?? 0;
        if (delta > 0 ? drawn < count : drawn > 0) pick = this.currentVersion;
      }
      if (pick == null)
        for (const [k, v] of row.Versions) {
          const drawn = row.VersionDrawn.get(k) ?? 0;
          if (delta > 0 ? drawn < v : drawn > 0) {
            pick = k;
            break;
          }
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
      const created = [];
      for (const [key, n] of this.myCreated) {
        const row = this.newRow(key, this.label(key), this.cards.meta(key));
        row.Total = row.Drawn = n;
        row.Start = -1;
        created.push(row);
      }
      sortRows(created);
      this.myCreatedRows = created;
    }
    // ---- events (MatchTracker.Events.cs) ----
    resetCardEvents() {
      for (const m of [
        this.uidZone,
        this.uidKey,
        this.drawnUid,
        this.unknownLeftUid,
        this.unknownLeftZone,
        this.viewFromDeck,
        this.deckMods,
        this.ownState,
        this.wideMods,
        this.buffedBy,
        this.cardIds,
        this.opponentSeen,
        this.oppBackToHand,
        this.oppBackToHandUid,
        this.earlierUid,
        this.stolenUid,
        this.nonDeckUid,
        this.uidOwner,
        this.opponentCreated,
        this.myCreated,
        this.myBanished,
        this.oppBanished,
        this.banishedUid,
        this.goneUid,
        this.cameBack,
        this.firstCardId,
        this.copyUid,
        this.avatarUid,
        this.changedSeen
      ]) m.clear();
      this.deckRefreshedBy.clear();
      this.unknownEntered = 0;
      this.pendingAssemble = 0;
      this.assembledSeq = -1;
      this.reconciled = 0;
      this.lastEventsDiff = Number.MIN_SAFE_INTEGER;
      this.maxEventsDiff = this.eventsDiffChanges = this.traceDumps = 0;
      this.graveyardIssue = "";
      this.plays = [];
      this.headerActor = 0;
    }
    resetEvents() {
      this.resetCardEvents();
      this.lastSnapshot = [/* @__PURE__ */ new Map(), /* @__PURE__ */ new Map()];
      this.serverDeckCount = -1;
      this.deckCounts.clear();
      this.opponentUid = 0;
      this.opponentName = "";
      this.opponentHuman = false;
      this.opponentAiId = 0;
      this.opponentColors = [];
      this.firstPlayer = this.turnStarts = 0;
      this.resumed = false;
      this.liveEventsSeen = false;
      this.oppDeck = null;
      this.oppDeckName = "";
      this.oppRows = [];
    }
    // isPast: the live adapter's verdict that this queue is the reconnect's past history (same object as the full state's
    // HistoryQueue); a replay decodes it anew, so there the content decides (the PC replay counts that history twice).
    processQueue(queue, isPast) {
      const local = this.local;
      if (local <= 0) {
        this.log("Events: local player id unknown");
        return;
      }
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
        try {
          this.processQueueItems(queue, local);
        } finally {
          this.replayingPast = false;
          this.oppFromDeck = [];
        }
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
    reconcile(drop) {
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
    processQueueItems(queue, local) {
      this.oppDiscarded = [];
      for (const item of queue?.Queue ?? []) {
        if (!item) continue;
        const type = item.Type;
        this.itemDecks.clear();
        if (type === TypeFullGameState && this.replayingPast) {
          this.log("Events: old game state in the reconnect history skipped");
          continue;
        }
        if (type === TypeFullGameState) {
          this.applyFullGameState(item.FullGameState, local);
          continue;
        }
        for (const player of item.MatchIntroPlayers ?? []) if (player) this.onIntroPlayer(player, local);
        const acting = item.ActingPlayerInstanceId;
        if (type === TypeTurnStart && !this.replayingPast) {
          this.turnStarts++;
          if (acting === local) this.deckBuffsAtTurnStart(local);
          if (this.firstPlayer === 0) this.firstPlayer = acting;
        } else if (type === TypePlayCard) this.plays.push([acting, item.ActorCardNetUid]);
        this.readDeckCounts(item, local);
        if (type >= 1e4 && type < 2e4) {
          this.headerActor = item.ActorCardNetUid;
          this.headerSeq++;
          this.deckBuffOfHeader(item, local);
        } else if (type === 2e4) this.headerActor = 0;
        const typeName = String(type);
        for (const card of item.AffectedCardsArray ?? []) if (card) this.onHistoryCard(card, type, typeName, local);
        if (type === TypeConsume) this.deckBuffOfConsume(item, local);
        if (type === TypeGameEnd && !this.replayingPast) this.onGameEnd();
      }
    }
    // An item that moves a card carries the new count of the deck it came from (a turn start sometimes both players')
    readDeckCounts(item, local) {
      if (this.replayingPast) return;
      const fewer = [];
      let allKnown = true;
      for (const player of item.AffectedPlayersArray ?? []) {
        if (!player || !player.ValidDeckCount) continue;
        const uid = player.PlayerUid, before = this.deckCounts.get(uid);
        this.itemDecks.add(uid);
        if (before === void 0) allKnown = false;
        else if (player.DeckCardCount < before) fewer.push(uid);
        this.deckCounts.set(uid, player.DeckCardCount);
        if (uid === local) this.serverDeckCount = player.DeckCardCount;
      }
      if (allKnown && this.itemDecks.size > 1 && fewer.length > 0) this.itemDecks = new Set(fewer);
    }
    onIntroPlayer(player, local) {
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
    onHistoryCard(card, type, typeName, local) {
      const uid = card.CardNetUid;
      const position = card.CurrentPosition;
      if (uid === 0 || !position) return;
      const owner = position.OwningPlayerUid;
      const zone = position.GameZoneName;
      const cardId = card.CardId;
      if (cardId !== 0) this.cardIds.set(uid, cardId);
      if (owner !== local) this.linkDiscardedCopy(uid, owner, zone, type);
      if (this.queueTrace.length < 40)
        this.queueTrace.push(`${typeName} uid=${uid} owner=${owner === local ? "me" : owner} zone=${zone} prev=${card.PreviousGameZoneType} card=${cardId !== 0 ? this.label(this.keyOf(cardId)) : "?"} creator=${card.CreatorCardId}`);
      if (zone === ZoneAvatarBoard || zone === ZoneAvatarDeck || zone === ZoneAvatarCemetery || zone === ZoneHeroPowerBoard) {
        this.avatarUid.set(uid, true);
        return;
      }
      if (this.avatarUid.has(uid)) return;
      if (cardId !== 0) {
        const avatarInfo = this.cards.info(String(cardId));
        if (avatarInfo && (avatarInfo.Avatar || avatarInfo.Name === "Avatar")) {
          this.avatarUid.set(uid, true);
          return;
        }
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
        if (firstId === void 0) {
          this.firstCardId.set(uid, cardId);
          const actorId = this.cardIds.get(this.headerActor);
          if (this.headerActor !== 0 && this.headerActor !== uid && this.nonDeckUid.has(this.headerActor) && actorId === cardId) this.nonDeckUid.set(uid, true);
        } else if (firstId !== cardId) changed = true;
      }
      const creator = card.CreatorCardId;
      if (owner !== local && cardId !== 0 && !this.replayingPast && this.unknownLeftUid.get(uid) === true) {
        if (this.inOurDeck(cardId) > 0 || this.unknownEntered > 0) {
          this.unknownLeftUid.delete(uid);
          this.unknownLeftZone.delete(uid);
          this.stolenFromOurDeck(uid, cardId);
        } else {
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
      const stolen = previousOwner !== void 0 && previousOwner !== owner;
      this.uidOwner.set(uid, owner);
      if (creator !== 0 || stolen || changed || type === TypeTransformCard || type === TypeChangeCard || this.nonDeckUid.has(uid)) {
        const first = !this.nonDeckUid.has(uid);
        this.nonDeckUid.set(uid, true);
        const count = cardId !== 0 && (first && (type === TypeCreateToken || stolen || type === TypeTransformCard || type === TypeChangeCard) || changed && !this.changedSeen.has(`${uid}:${cardId}`));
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
            if (mine !== void 0) this.markGone(uid, mine, "stolen by the opponent");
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
        const previousZoneType = card.PreviousGameZoneType;
        if (zone === ZoneHand && cardId !== 0 && type !== TypeFullGameState && !this.replayingPast && previousZoneType !== 0 && (previousZoneType & ZoneTypeDeck) === 0 && !this.oppBackToHandUid.has(uid) && !this.earlierUid.has(uid)) {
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
            for (const r of this.deckRows) r.Sure = 0;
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
      let key;
      if (cardId !== 0 && !changed) {
        key = this.keyOf(cardId);
        this.uidKey.set(uid, key);
        if (this.unknownLeftUid.get(uid) === true) {
          if (this.inOurDeck(cardId) > 0 || this.unknownEntered > 0) {
            this.unknownLeftUid.delete(uid);
            this.unknownLeftZone.delete(uid);
            this.markLeft(uid, key, "identified later");
          } else this.unknownLeftUid.set(uid, false);
        }
      } else key = this.uidKey.get(uid);
      if (key !== void 0) this.rememberState(card, uid, key, type);
      const lastZone = this.uidZone.get(uid);
      const known = lastZone !== void 0;
      const wasInDeck = known ? lastZone === ZoneDeck || lastZone === ZoneView && this.viewFromDeck.has(uid) : this.incrementalState ? zone === ZoneDeck || key !== void 0 && (creator === 0 ? this.inOurDeck(cardId) > 0 && this.leftDeckInGap(card, key) : !fromTheirs && this.copyLeftInGap(card, key)) : !fromTheirs && (card.PreviousGameZoneType & ZoneTypeDeck) !== 0 || type === TypeDrawForMulligan || type === TypeRedrawForMulligan || type === TypeFullGameState && creator === 0 || // a card of the deck shown or changed there for the first time; a new one is created (30005) or moved in
      zone === ZoneDeck && creator === 0 && card.PreviousGameZoneType === ZoneTypeNone && type !== TypeCreateToken;
      const inDeck = zone === ZoneDeck || zone === ZoneView && wasInDeck;
      if (zone === ZoneView && wasInDeck) this.viewFromDeck.set(uid, true);
      else this.viewFromDeck.delete(uid);
      if (type === TypeFullCardRefresh && (!known || lastZone === zone)) {
        this.uidZone.set(uid, zone);
        if (inDeck && cardId === 0) this.onDeckRefresh();
        if (inDeck && key !== void 0) this.readDeckMods(card, uid, key, typeName, false);
        return;
      }
      this.uidZone.set(uid, zone);
      if (inDeck && key !== void 0) this.readDeckMods(card, uid, key, typeName, !wasInDeck);
      if (zone === ZoneRemoveFromGame && creator === 0 && !this.nonDeckUid.has(uid) && key !== void 0) this.markGone(uid, key, "banished");
      if (!known && !wasInDeck && !inDeck && type === 30013 && creator === 0 && key !== void 0 && !this.nonDeckUid.has(uid) && card.PreviousGameZoneType === ZoneTypeNone && (this.rowById.get(key)?.Gone ?? 0) > (this.cameBack.get(key) ?? 0)) inc(this.cameBack, key);
      if (wasInDeck && !inDeck && key !== void 0 && (zone === ZoneDeathrattle || type === TypeAddToDiscard) && this.secondDeathFromDeck(key, zone === ZoneDeathrattle)) {
        this.log(`Events: ${this.label(key)} uid=${uid} (${typeName}) is the same card destroyed in the deck, not counted again`);
        return;
      }
      if (wasInDeck && !inDeck) this.ownLeftInQueue++;
      else if (!wasInDeck && inDeck) this.ownEnteredInQueue++;
      const fullRow = key !== void 0 ? this.rowById.get(key) : void 0;
      if (wasInDeck && !inDeck && type === TypeFullGameState && key !== void 0 && fullRow && fullRow.Drawn >= fullRow.Total && !(this.incrementalState && this.unknownEntered > 0)) {
        this.nonDeckUid.set(uid, true);
        inc(this.myCreated, key);
        this.log(`Events: own ${this.label(key)} uid=${uid} counted as a copy (more outside the deck than in the deck list)`);
        return;
      }
      this.currentVersion = `${cardId}|${card.IsPremium ? "1" : "0"}`;
      if (wasInDeck && !inDeck) {
        if (key !== void 0 && type !== TypeFullGameState) this.verifyPrediction(card, key, zone === ZoneHand ? "drawn" : "left the deck");
        if (key !== void 0) this.markLeft(uid, key, `${typeName} -> ${position.GameZoneName}`, creator !== 0);
        else {
          this.unknownLeftUid.set(uid, true);
          this.unknownLeftZone.set(uid, zone);
          for (const r of this.deckRows) r.Sure = 0;
          this.log(`Events: unknown card left the deck uid=${uid} (${typeName} -> ${zone})`);
        }
      } else if (!wasInDeck && inDeck) {
        if (!known && key === void 0 && this.turnStarts === 0) return;
        this.enteredDeck(uid, key, typeName, card.CreatorCardId);
      }
    }
    // The label of a message with the card's attributes; undefined without them
    stateLabel(card, key) {
      const names = card.AffectedAttributeName ?? [], values = card.AffectedAttributeValue ?? [];
      return names.length === 0 || names.length !== values.length ? void 0 : this.attributeLabel(card, names, values, key);
    }
    rememberState(card, uid, key, type) {
      const label = this.stateLabel(card, key);
      if (label === void 0) return;
      const before = this.ownState.get(uid)?.[1] ?? "";
      this.ownState.set(uid, [this.queueSeq, label]);
      const buff = type === 30016 || type === 30079 || type === 30048 || type === 30083;
      if (buff && this.cards.info(key)?.Name === SharesKeywords) {
        const gained = gainedKeywords(before, label).filter((w) => !this.wideMods.get(key)?.[3].includes(w));
        if (gained.length > 0) this.applyDeckBuff({ card: SharesKeywords, on: "keyword", scope: "sameCard", attack: 0, health: 0, cost: 0, keywords: gained }, key);
      }
      if (!buff || this.pendingAssemble === 0 || this.assembledSeq === this.headerSeq || !this.cards.races(key).includes("Factotum")) return;
      this.pendingAssemble--;
      this.assembledSeq = this.headerSeq;
      const picked = assembledBuff(before, label, this.cards.baseAttribute(key, "ManaCost"));
      if (picked.attack || picked.health || picked.cost || picked.keywords.length > 0) this.applyDeckBuff(picked, null);
    }
    // A card entering the deck face down comes without attributes, but it keeps its uid and the server sends its changed
    // state just before, in the same message (Shadowmere, Journey to Sovngarde: 27 of 27 in the recordings). An older state
    // is not used: what the card had on the board or in the hand is gone in the deck.
    readDeckMods(card, uid, key, typeName, entering) {
      let label = this.stateLabel(card, key), from = "";
      if (label === void 0) {
        if (!entering) return;
        const last = this.ownState.get(uid);
        label = last && last[0] === this.queueSeq ? last[1] : "";
        from = ` (its state before entering, ${typeName})`;
        const actor = this.cardIds.get(this.headerActor);
        if (label === "" && actor !== void 0) this.log(`Events: deck card ${this.label(key)} uid=${uid} entered via ${this.label(this.keyOf(actor))} (${typeName}) without a changed state`);
      }
      if (this.deckMods.get(uid) === label) return;
      if (label.length === 0) {
        this.deckMods.delete(uid);
        return;
      }
      this.deckMods.set(uid, label);
      this.log(`Events: deck card ${this.label(key)} uid=${uid} modified: ${label}${from}`);
    }
    // ---- deck-wide buffs (deckbuffs.ts) ----
    ownCardName(uid, local) {
      const id = this.cardIds.get(uid);
      return this.replayingPast || id === void 0 || this.uidOwner.get(uid) !== local ? void 0 : this.cards.info(String(id))?.Name;
    }
    deckBuffOf(uid, local) {
      const name = this.ownCardName(uid, local);
      return name === void 0 ? void 0 : DeckBuffs.find((b) => b.card === name);
    }
    deckBuffOfHeader(item, local) {
      if (item.EffectTriggerType === TriggerAssemble && !this.replayingPast && this.uidOwner.get(this.headerActor) === local) {
        this.pendingAssemble++;
        return;
      }
      if (item.EffectTriggerType === TriggerSummon) {
        const name = this.ownCardName(this.headerActor, local);
        if (name !== void 0 && DeckTransforms.includes(name)) {
          this.transformDeck(name);
          return;
        }
      }
      const buff = this.deckBuffOf(this.headerActor, local);
      if (buff && (buff.on === "summon" && item.EffectTriggerType === TriggerSummon || buff.on === "pilfer" && item.EffectTriggerType === TriggerPilfer))
        this.applyDeckBuff(buff, null);
    }
    // The creature to consume is picked first, so this comes messages after the summon; the item itself names the consuming card
    deckBuffOfConsume(item, local) {
      const buff = this.deckBuffOf(item.ActorCardNetUid, local);
      if (buff?.on !== "consume") return;
      for (const card of item.AffectedCardsArray ?? []) {
        const id = card ? card.CardId || this.cardIds.get(card.CardNetUid) : 0;
        if (id) {
          this.applyDeckBuff(buff, this.keyOf(id));
          return;
        }
      }
    }
    deckBuffsAtTurnStart(local) {
      this.pendingAssemble = 0;
      for (const [uid, zone] of [...this.uidZone]) {
        if (zone !== ZoneCreatureBoard && zone !== ZoneBoard) continue;
        const buff = this.deckBuffOf(uid, local);
        if (buff?.on === "turn") {
          this.headerSeq++;
          this.applyDeckBuff(buff, null);
        }
      }
    }
    // Known copies in the deck get the change in their own label, the unseen ones per row
    applyDeckBuff(buff, target) {
      const hit = [];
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
        this.wideMods.set(row.Id, [sum[0] + buff.attack, sum[1] + buff.health, sum[2] + buff.cost, [.../* @__PURE__ */ new Set([...sum[3], ...buff.keywords ?? []])]]);
      }
      this.log(`Events: deck-wide ${buff.card}${target !== null ? ` (consumed ${this.label(target)})` : ""}: ${deltaLabel(buff.attack, buff.health, buff.cost, -1, buff.keywords)} to ${hit.join(", ") || "no row"}`);
    }
    wideLabel(key) {
      const sum = this.wideMods.get(key);
      if (!sum) return "";
      return deltaLabel(sum[0], sum[1], sum[2], this.cards.baseAttribute(key, "ManaCost"), this.notOwnKeywords(key, sum[3]));
    }
    notOwnKeywords(key, words2) {
      return words2.filter((w) => !this.cards.baseFlag(key, KeywordEnum[KeywordShown.indexOf(w)]));
    }
    // The whole deck became random cards: every row is out, as many unknown cards are in
    transformDeck(by) {
      let turned = 0;
      for (const row of this.deckRows ?? []) {
        turned += row.RawRemaining;
        row.Drawn = Math.max(row.Drawn, row.Total);
        row.Copies = row.Sure = 0;
      }
      this.unknownEntered += turned - this.unknownLeftUid.size;
      this.unknownLeftUid.clear();
      this.unknownLeftZone.clear();
      for (const [uid, zone] of [...this.uidZone]) if (zone === ZoneDeck) {
        this.uidKey.delete(uid);
        this.deckMods.delete(uid);
      }
      this.wideMods.clear();
      this.log(`Events: ${by} turned the ${turned} card(s) of the deck into random ones`);
    }
    // The server names the face-down cards an effect changed (by uid), not what they are or what they got. The top card's
    // buffs (Cheesemancer, Bishop of the Hour ...) come only like this, so they cannot be shown on a row.
    onDeckRefresh() {
      const actor = this.cardIds.get(this.headerActor);
      if (actor === void 0) return;
      const name = this.cards.info(String(actor))?.Name;
      if (name === void 0 || DeckBuffs.some((b) => b.card === name) || DeckTransforms.includes(name)) return;
      if (this.deckRefreshedBy.has(name)) return;
      this.deckRefreshedBy.add(name);
      this.log(`Events: ${name} changed face-down card(s) of the own deck, which ones is not known`);
    }
    unseenInDeck(row) {
      let known = 0;
      for (const [uid, zone] of this.uidZone) if (zone === ZoneDeck && this.uidKey.get(uid) === row.Id) known++;
      return Math.max(0, row.RawRemaining - known);
    }
    // The card's own text sets its cost (Alduin: "Costs 2 less for each Dragon in your discard pile."), so a different
    // cost alone is not a modification. The server lists who enchanted the card: another card's cost change still counts.
    // By card ids, so in any language (the PC goes by the English text and hides other cards' changes too).
    onlyOwnCostChange(card, key) {
      if (!isOwnCostCard(key, this.cards.info(key))) return false;
      if ((card.BaseOverrideAttributeName ?? []).includes(AttrManaCost)) return false;
      let own3 = false;
      for (const e of card.Enchantments ?? []) {
        if (e.Type !== EnchantmentStandard) continue;
        const source = String(e.SourceCardId);
        if (this.keyOf(e.SourceCardId) === key) own3 = true;
        else if (!e.SourceCardId || isCostChanger(source, this.cards.info(source))) return false;
      }
      return own3;
    }
    attributeLabel(card, names, values, id) {
      const attributes = /* @__PURE__ */ new Map();
      for (let i = 0; i < names.length; i++) attributes.set(names[i], values[i]);
      const parts = [];
      const baseCost = this.cards.baseAttribute(id, "ManaCost");
      const cost = attributes.get(AttrManaCost);
      if (cost !== void 0 && baseCost >= 0 && cost !== baseCost && !this.onlyOwnCostChange(card, id)) parts.push(`cost ${cost}`);
      const baseAttack = this.cards.baseAttribute(id, "Attack"), baseHealth = this.cards.baseAttribute(id, "MaxHealth");
      let attack = attributes.get(AttrAttack), health = attributes.get(AttrMaxHealth);
      if ((attack !== void 0 || health !== void 0) && baseAttack >= 0 && baseHealth >= 0) {
        if (attack === void 0) attack = baseAttack;
        if (health === void 0) health = baseHealth;
        if (attack !== baseAttack || health !== baseHealth)
          parts.push(`${attack - baseAttack >= 0 ? "+" : ""}${attack - baseAttack}/${health - baseHealth >= 0 ? "+" : ""}${health - baseHealth}`);
      }
      for (let k = 0; k < KeywordAttributes.length; k++) {
        const value = attributes.get(KeywordAttributes[k]);
        if (value !== void 0 && value > 0 && !this.cards.baseFlag(id, KeywordEnum[k])) parts.push(KeywordShown[k]);
      }
      return parts.join(", ");
    }
    verifyPrediction(card, key, how) {
      const names = card.AffectedAttributeName ?? [], values = card.AffectedAttributeValue ?? [];
      if (names.length !== values.length) {
        const predicted = this.predictedDeckUids(key);
        const r = this.rowById.get(key);
        const left = r ? r.RawRemaining - 1 : 0;
        if (predicted.length > 0 && predicted.length > left) this.uidZone.set(predicted[0], ZoneHand);
        return;
      }
      const actual = modCore(this.attributeLabel(card, names, values, key));
      const modified = this.predictedDeckUids(key);
      let matched = 0;
      for (const u of modified) if (modCore(this.deckMods.get(u)) === actual) {
        matched = u;
        break;
      }
      const row = this.rowById.get(key);
      const remaining = row ? row.RawRemaining : 0;
      if (matched !== 0) {
        this.uidZone.set(matched, ZoneHand);
        this.log(`MODCHECK ok: ${this.label(key)} ${how} as '${actual}' as predicted (deck uid ${matched})`);
        return;
      }
      const wide = modCore(this.wideLabel(key));
      if (wide.length > 0 && (wide === actual || actual.length === 0)) {
        this.log(wide === actual ? `MODCHECK ok: ${this.label(key)} ${how} as '${actual}' as predicted (deck-wide)` : `MODCHECK MISMATCH: ${this.label(key)} ${how} unmodified, predicted deck-wide '${wide}'`);
        return;
      }
      if (actual.length === 0) {
        if (modified.length > 0 && modified.length >= remaining)
          this.log(`MODCHECK MISMATCH: ${this.label(key)} ${how} unmodified, predicted only ${this.predictedLabels(modified)}`);
        return;
      }
      if (modified.length === 0 && wide.length === 0) {
        this.log(`Events: ${this.label(key)} ${how} as '${actual}', no change in the deck known${this.deckRefreshedBy.size > 0 ? ` (face-down cards were changed by ${[...this.deckRefreshedBy].join(", ")})` : ""}`);
        return;
      }
      this.log(`MODCHECK MISMATCH: ${this.label(key)} ${how} as '${actual}', predicted ${modified.length > 0 ? this.predictedLabels(modified) : `deck-wide '${wide}'`}`);
      if (modified.length > 0) this.uidZone.set(modified[0], ZoneHand);
    }
    predictedDeckUids(key) {
      const uids = [];
      for (const [uid, zone] of this.uidZone) {
        const mod = this.deckMods.get(uid);
        if (zone === ZoneDeck && this.uidKey.get(uid) === key && mod !== void 0 && modCore(mod).length > 0) uids.push(uid);
      }
      return uids;
    }
    predictedLabels(uids) {
      return uids.map((u) => `'${modCore(this.deckMods.get(u))}'`).join(", ");
    }
    publishDeckMods() {
      const byRow = this.deckModsByRow();
      for (const row of this.deckRows) {
        const counts = byRow.get(row.Id);
        row.Mods = counts ? [...counts].map(([label, n]) => `${n}x ${label}`).join("; ") : "";
      }
    }
    deckModsByRow() {
      const byRow = /* @__PURE__ */ new Map();
      for (const [uid, label] of this.deckMods) {
        const key = this.uidKey.get(uid);
        if (this.uidZone.get(uid) !== ZoneDeck || key === void 0) continue;
        let counts = byRow.get(key);
        if (!counts) byRow.set(key, counts = /* @__PURE__ */ new Map());
        inc(counts, label);
      }
      if (this.wideMods.size > 0)
        for (const row of this.deckRows ?? []) {
          const wide = this.wideLabel(row.Id), unseen = wide.length > 0 ? this.unseenInDeck(row) : 0;
          if (unseen <= 0) continue;
          let counts = byRow.get(row.Id);
          if (!counts) byRow.set(row.Id, counts = /* @__PURE__ */ new Map());
          counts.set(wide, (counts.get(wide) ?? 0) + unseen);
        }
      return byRow;
    }
    secondDeathFromDeck(key, deathrattle) {
      const other = deathrattle ? this.diedToDiscard : this.diedToDeathrattle;
      const mine = deathrattle ? this.diedToDeathrattle : this.diedToDiscard;
      const n = other.get(key) ?? 0;
      if (n > 0) {
        other.set(key, n - 1);
        return true;
      }
      inc(mine, key);
      return false;
    }
    stolenFromOurDeck(uid, cardId) {
      const key = this.keyOf(cardId);
      this.nonDeckUid.set(uid, true);
      inc(this.opponentCreated, key);
      this.markLeft(uid, key, "stolen from the deck by the opponent");
      this.markGone(uid, key, "stolen from the deck");
    }
    resolveStolenFromDeck(_local) {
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
    inOurDeck(cardId) {
      return this.rowById?.get(this.keyOf(cardId))?.RawRemaining ?? 0;
    }
    markGone(uid, key, how) {
      if (this.goneUid.has(uid)) return;
      this.goneUid.set(uid, true);
      const row = this.rowById.get(key);
      if (!row) return;
      if (row.Gone < row.Total) row.Gone++;
      this.log(`Events: x ${this.label(key)} uid=${uid} (${how}), gone ${row.Gone}/${row.Total}`);
    }
    markLeft(uid, key, how, copy = false) {
      let row = this.rowById.get(key);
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
        row.Total++;
        row.Sure++;
        this.unknownEntered--;
      }
      row.Drawn++;
      this.versionLeft(row, 1);
      if (row.Sure > 0) row.Sure--;
      if (copy) this.copyUid.set(uid, true);
      if (this.copyUid.has(uid) && row.Copies > 0) row.Copies--;
      if (row.Copies > row.RawRemaining) row.Copies = row.RawRemaining;
      this.drawnUid.set(uid, key);
      this.log(`Events: - ${this.label(key)} uid=${uid} (${how}) now ${row.RawRemaining}/${row.Total}`);
    }
    enteredDeck(uid, key, typeName, creator) {
      const drawnKey = this.drawnUid.get(uid);
      if (drawnKey !== void 0) {
        this.drawnUid.delete(uid);
        const back = this.rowById.get(drawnKey);
        if (back && back.Drawn > 0) {
          back.Drawn--;
          this.versionLeft(back, -1);
          if (this.unknownLeftUid.size > 0) back.Sure++;
          if (this.copyUid.has(uid)) back.Copies++;
        }
        this.log(`Events: + returned ${this.label(drawnKey)} uid=${uid} (${typeName})${back ? ` now ${back.RawRemaining}/${back.Total}` : ""}`);
        return;
      }
      if (key === void 0) {
        this.unknownEntered++;
        this.log(`Events: + unknown card entered the deck uid=${uid} (${typeName})`);
        return;
      }
      let row = this.rowById.get(key);
      if (creator === 0 && !this.nonDeckUid.has(uid) && row && row.Drawn > 0) {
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
    stateCards(state) {
      const out = [];
      for (const player of state?.PlayerStates ?? [])
        for (const zones of [player.StaticGameZones, player.DynamicGameZones])
          for (const zone of zones ?? [])
            for (const lane of zone.Lanes ?? [])
              for (const card of lane.Cards ?? []) if (card) out.push(card);
      return out;
    }
    applyFullGameState(state, local) {
      if (!state) return;
      if (this.opponentUid === 0) {
        for (const p2 of state.PlayerStates ?? []) if (p2?.Player && p2.Player.PlayerUid !== local) this.opponentUid = p2.Player.PlayerUid;
      }
      if (state.DuringMulligan) this.saved = "";
      if (!state.DuringMulligan && (this.restore(state, local) || this.liveEventsSeen && this.turnStarts > 0)) {
        this.continueFromState(state, local);
        return;
      }
      const keep = [];
      for (const row of this.deckRows) {
        if (row.Start <= 0) {
          this.rowById.delete(row.Id);
          continue;
        }
        row.Total = row.Start;
        row.Drawn = 0;
        row.Gone = 0;
        row.Copies = 0;
        keep.push(row);
      }
      this.deckRows = keep;
      this.resetCardEvents();
      if (!state.DuringMulligan && this.turnStarts === 0) {
        this.turnStarts = 1;
        if (this.firstPlayer === 0) {
          this.resumed = true;
          this.firstPlayer = -1;
        }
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
    stateDeckCount(state, local) {
      for (const p2 of state.PlayerStates ?? []) if (p2?.Player?.PlayerUid === local && p2.Player.ValidDeckCount) return p2.Player.DeckCardCount;
      return -1;
    }
    // A created card out of the deck after the gap: one of the copies we saw shuffled in, or one that entered unknown. One made
    // and drawn in the gap was never counted: the server has no fewer cards then.
    copyLeftInGap(card, key) {
      if ((card.PreviousGameZoneType & ZoneTypeDeck) === 0 || (this.rowById.get(key)?.Copies ?? 0) <= 0 && this.unknownEntered <= 0) return false;
      return this.stateCount < 0 || this.trackedInDeck() > this.stateCount;
    }
    // A card that died in the gap has a new uid: it is the one drawn before, unless the state shows more of them (banished and
    // stolen ones are not in it). A card made in the gap has its creator in the state (all of them in the recordings); one with
    // neither a creator nor a zone it came from is ours only while the server has fewer cards in the deck than the tracking.
    leftDeckInGap(card, key) {
      let before = (this.rowById.get(key)?.Drawn ?? 0) - (this.goneBefore.get(key) ?? 0);
      for (const [uid, drawn] of this.drawnUid) if (drawn === key && this.nonDeckUid.has(uid) && !this.goneUid.has(uid)) before--;
      if ((this.stateOut.get(key) ?? 0) <= before) return false;
      return (card.PreviousGameZoneType & ~ZoneTypeNone) !== 0 || this.stateCount < 0 || this.trackedInDeck() > this.stateCount;
    }
    // Cards the tracking has in the deck, whatever they are
    trackedInDeck() {
      let n = this.unknownEntered - this.unknownLeftUid.size;
      for (const row of this.deckRows ?? []) n += row.RawRemaining;
      return n;
    }
    // The state has no cards of the deck, only their number
    alignToState(state, local) {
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
    continueFromState(state, local) {
      this.pastHistoryQueue = state.HistoryQueue;
      this.fullStateInQueue = true;
      const order = (card) => card.CreatorCardId !== 0 ? this.uidZone.has(card.CardNetUid) ? 2 : (this.rowById.get(this.keyOf(card.CardId))?.Copies ?? 0) > 0 ? 3 : 4 : (card.PreviousGameZoneType & ZoneTypeDeck) !== 0 ? 0 : 1;
      const cards = this.stateCards(state).sort((a, b) => order(a) - order(b));
      this.stateOut.clear();
      this.goneBefore = new Map(this.deckRows.map((r) => [r.Id, r.Gone - (this.cameBack.get(r.Id) ?? 0)]));
      this.stateCount = this.stateDeckCount(state, local);
      for (const card of cards) {
        const position = card.CurrentPosition;
        if (!position || !card.CardId || position.OwningPlayerUid !== local || position.GameZoneName === ZoneDeck) continue;
        if (card.CreatorCardId === 0 && !this.nonDeckUid.has(card.CardNetUid) && !this.goneUid.has(card.CardNetUid)) inc(this.stateOut, this.keyOf(card.CardId));
      }
      this.incrementalState = true;
      try {
        for (const card of cards) this.onHistoryCard(card, TypeFullGameState, "FullGameState", local);
      } finally {
        this.incrementalState = false;
      }
      this.alignToState(state, local);
      this.publish();
      this.log(`Events: full game state during the match (${cards.length} cards), checked against the tracking, deck not recounted`);
    }
    // ---- the match across a restart of the game or a new connection ----
    deckSignature() {
      return (this.deckRows ?? []).filter((r) => r.Start > 0).map((r) => `${r.Id}x${r.Start}`).sort().join(" ");
    }
    // Everything the server does not send again, as text; "" while there is nothing worth keeping
    snapshot() {
      if (!this.deckRows || this.gameEnded) return "";
      if (this.turnStarts === 0) return this.saved;
      const maps = {}, values = {}, self = this;
      for (const name of SavedMaps) maps[name] = [...self[name]];
      for (const name of SavedValues) values[name] = self[name];
      const rows = this.deckRows.map((r) => [r.Id, r.Start, r.Total, r.Drawn, r.Copies, r.Gone, r.Sure, [...r.VersionDrawn]]);
      return JSON.stringify({
        v: 1,
        local: this.local,
        deck: this.deckSignature(),
        rows,
        maps,
        values,
        refreshed: [...this.deckRefreshedBy],
        oppDeck: this.oppDeck ? [...this.oppDeck] : null
      });
    }
    // Kept until the first full state shows whether it is the same match
    offerSnapshot(text) {
      this.saved = text;
    }
    restore(state, local) {
      const text = this.saved;
      this.saved = "";
      if (text.length === 0) return false;
      try {
        const s = JSON.parse(text);
        if (s.v !== 1 || s.local !== local || s.deck !== this.deckSignature()) return false;
        const known = new Map(s.maps.cardIds), avatars = new Map(s.maps.avatarUid);
        let same = 0, other = 0;
        for (const card of this.stateCards(state)) {
          const before = known.get(card.CardNetUid);
          if (!card.CardId || before === void 0 || avatars.has(card.CardNetUid)) continue;
          if (before === card.CardId) same++;
          else other++;
        }
        if (same < 3 || same <= other * 3) {
          this.log(`Events: the saved match is another one (${same} same cards, ${other} different)`);
          return false;
        }
        const self = this;
        const opponentUid = this.opponentUid;
        this.resetCardEvents();
        for (const name of SavedMaps) for (const [k, v] of s.maps[name] ?? []) self[name].set(k, v);
        for (const name of SavedValues) self[name] = s.values[name];
        if (this.opponentUid === 0) this.opponentUid = opponentUid;
        for (const name of s.refreshed) this.deckRefreshedBy.add(name);
        this.oppDeck = s.oppDeck ? new Map(s.oppDeck) : null;
        for (const [id, start, total, drawn, copies, gone, sure, versions] of s.rows) {
          const row = this.rowById.get(id) ?? this.addRow(id, this.label(id), this.cards.meta(id));
          row.Start = start;
          row.Total = total;
          row.Drawn = drawn;
          row.Copies = copies;
          row.Gone = gone;
          row.Sure = sure;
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
    onGameEnd() {
      if (this.gameEnded) return;
      this.gameEnded = true;
      this.publish();
      this.logWindowSnapshot(true);
      this.logCheck();
    }
    // ---- opponent (MatchTracker.Opponent.cs) ----
    onOpponentKnown() {
      if (this.opponentHuman) return;
      const lookup = botLookup(this.env.bots, this.opponentAiId, this.env.scenario ?? "");
      if (lookup) {
        this.oppDeck = /* @__PURE__ */ new Map();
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
    linkDiscardedCopy(uid, owner, zone, type) {
      const cardId = this.cardIds.get(uid);
      if (cardId === void 0) return;
      if (type === TypeAddToDiscard) {
        if (!this.earlierUid.has(uid)) this.oppDiscarded.push([uid, owner]);
        return;
      }
      if (zone !== ZoneDeathrattle) return;
      const i = this.oppDiscarded.findIndex(([fresh2, by]) => fresh2 !== uid && by === owner && this.cardIds.get(fresh2) === cardId);
      if (i < 0) return;
      const [[fresh]] = this.oppDiscarded.splice(i, 1);
      if (this.firstUid(uid) === fresh) return;
      this.earlierUid.set(fresh, uid);
      if (this.nonDeckUid.has(uid)) this.nonDeckUid.set(fresh, true);
    }
    firstUid(uid) {
      for (let earlier = this.earlierUid.get(uid); earlier !== void 0; earlier = this.earlierUid.get(uid)) uid = earlier;
      return uid;
    }
    opponentSeenCounts() {
      const counts = /* @__PURE__ */ new Map();
      for (const key of this.opponentSeen.keys()) counts.set(key, 1);
      const played = /* @__PURE__ */ new Map();
      const counted = /* @__PURE__ */ new Set();
      for (const [player, uid] of this.plays) {
        const cardId = this.cardIds.get(uid);
        if (player !== this.opponentUid || this.nonDeckUid.has(uid) || cardId === void 0) continue;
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
      const rows = [];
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
          row.Total = row.Drawn = n;
          row.Start = 0;
          rows.push(row);
        }
      } else {
        for (const [key, n] of seen) {
          const row = this.newRow(key, this.label(key), this.cards.meta(key));
          row.Total = row.Drawn = n;
          row.Start = -1;
          rows.push(row);
        }
      }
      sortRows(rows);
      this.oppRows = rows;
    }
    // ---- window contents (Picker.cs DeckEntries, Native.cs WindowEntries) ----
    countText(left, total) {
      if (total <= 1) return "";
      return this.settings.countLeftOnly ? String(left) : `${left}/${total}`;
    }
    // { key, available, mod, label }
    deckEntries() {
      const mods = this.deckModsByRow();
      const entries = [];
      for (const row of this.deckRows) {
        let left = row.Remaining, carved = 0;
        const byLabel = mods.get(row.Id);
        if (byLabel)
          for (const [label, count] of byLabel) {
            const n = Math.min(count, left);
            if (n <= 0) continue;
            entries.push([row.Id, true, label, n > 1 ? String(n) : ""]);
            left -= n;
            carved += n;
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
          if (total <= 0 || left <= 0 && !this.settings.showLeft) continue;
          entries.push([row.Id, left > 0, "", this.countText(left, total)]);
        }
      }
      return entries;
    }
    oppEntries() {
      const entries = [];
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
    windowCards(side) {
      const out = [];
      if (side === "deck") {
        const mods = this.deckModsByRow();
        for (const row of this.deckRows ?? []) {
          let left = row.Remaining, carved = 0;
          for (const [label, count] of mods.get(row.Id) ?? []) {
            const n = Math.min(count, left);
            if (n <= 0) continue;
            out.push([row.Id, n, n > 1 ? String(n) : "", label]);
            left -= n;
            carved += n;
          }
          const total = Math.max(left, row.Total - carved);
          if (left > 0) out.push([row.Id, left, this.countText(left, total), ""]);
        }
      } else {
        for (const row of this.oppRows) {
          if (row.Start > 0) {
            if (row.Remaining > 0) out.push([row.Id, row.Remaining, this.countText(row.Remaining, row.Start), ""]);
          } else if (row.Total > 0) out.push([row.Id, row.Total, row.Total > 1 ? `x${row.Total}` : "seen", ""]);
        }
      }
      return out;
    }
    // Banished cards of one side (PC Publish: MyBanishedRows / OppBanishedRows), as (card id, copies); face-down ones
    // (unknown) are left out, the phone shows them nowhere.
    banishedCards(side) {
      const out = [];
      for (const [key, n] of side === "mine" ? this.myBanished : this.oppBanished) if (key !== UnknownCard && n > 0) out.push([key, n]);
      out.sort((a, b) => (this.cards.meta(a[0])?.Cost ?? 0) - (this.cards.meta(b[0])?.Cost ?? 0) || ordinal(this.label(a[0]), this.label(b[0])));
      return out;
    }
    // A modification label as card attributes to set on a shown copy (PC Picker.cs ApplyMods): [attribute id, value].
    modAttributes(id, label) {
      const out = [];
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
    logWindowSnapshot(full) {
      if (!this.deckRows || !this.rowById) return;
      for (let side = 0; side < 2; side++) {
        const entries = side === 0 ? this.deckEntries() : this.oppEntries();
        const now = /* @__PURE__ */ new Map(), order = [];
        for (const [key, available, mod, label] of entries) {
          const name = this.label(key) + (mod.length > 0 ? ` [${mod}]` : "");
          let unique = name;
          for (let n = 2; now.has(unique); n++) unique = `${name} #${n}`;
          now.set(unique, (label.length > 0 ? label : "-") + (available ? "" : " grey"));
          order.push(unique);
        }
        const title = side === 0 ? "UI deck" : "UI opp";
        if (full) this.log(`${title} (all ${order.length}): ${order.map((k) => `${k} ${now.get(k)}`).join("; ")}`);
        else {
          const before = this.lastSnapshot[side], changes = [];
          for (const key of order) {
            const old = before.get(key);
            if (old === void 0) changes.push(`+${key} ${now.get(key)}`);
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
      const warn = [], info = [];
      if (this.deckRows && this.rowById) {
        this.publish();
        const tracked = this.trackedTotal + this.unknownEntered - this.unknownLeftUid.size;
        const final = this.serverDeckCount >= 0 ? tracked - this.serverDeckCount : 0;
        const deck = `deck diff ${final} (max ${this.maxEventsDiff}, ${this.eventsDiffChanges}x)`;
        if (final !== 0 || this.maxEventsDiff > 1) warn.push(deck);
        else info.push(deck);
        if (this.unknownLeftUid.size > 0) warn.push(`${this.unknownLeftUid.size} unknown left`);
        const bad = [];
        for (const row of this.deckRows)
          if (row.Drawn > row.Total || row.Copies > row.Total || row.Copies < 0) bad.push(`${row.Name} ${row.Drawn}/${row.Total}+${row.Copies}`);
        if (bad.length > 0) warn.push(`own rows: ${bad.join(", ")}`);
      } else warn.push("no deck loaded");
      if (this.graveyardIssue.length > 0) warn.push(`graveyard: ${this.graveyardIssue}`);
      if (this.reconciled > 0) info.push(`reconciled ${this.reconciled}`);
      const seen = this.opponentSeenCounts();
      const avatar = [], many = [], outside = [];
      for (const [key, n] of seen) {
        const meta = this.cards.meta(key);
        const name = this.label(key);
        if (meta && meta.Avatar || name === "Avatar") avatar.push(name);
        let limit = meta && meta.Unique ? 1 : 3;
        const inDeck = this.oppDeck?.get(key);
        if (inDeck !== void 0) limit = inDeck;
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
    playedUids(key) {
      const uids = [];
      for (const [player, uid] of this.plays) {
        const cardId = this.cardIds.get(uid);
        if (player === this.opponentUid && cardId !== void 0 && this.keyOf(cardId) === key && !uids.includes(String(uid))) uids.push(String(uid));
      }
      return uids.join(",");
    }
  };
  var SavedMaps = [
    "cameBack",
    "uidZone",
    "uidKey",
    "drawnUid",
    "unknownLeftUid",
    "unknownLeftZone",
    "viewFromDeck",
    "deckMods",
    "ownState",
    "wideMods",
    "buffedBy",
    "cardIds",
    "opponentSeen",
    "oppBackToHand",
    "oppBackToHandUid",
    "earlierUid",
    "stolenUid",
    "nonDeckUid",
    "uidOwner",
    "opponentCreated",
    "myCreated",
    "myBanished",
    "oppBanished",
    "banishedUid",
    "goneUid",
    "firstCardId",
    "copyUid",
    "avatarUid",
    "changedSeen",
    "deckCounts"
  ];
  var SavedValues = [
    "unknownEntered",
    "pendingAssemble",
    "assembledSeq",
    "headerSeq",
    "queueSeq",
    "reconciled",
    "fakeUnknownUid",
    "plays",
    "serverDeckCount",
    "maxEventsDiff",
    "eventsDiffChanges",
    "opponentUid",
    "opponentName",
    "opponentHuman",
    "opponentAiId",
    "opponentColors",
    "firstPlayer",
    "turnStarts",
    "resumed",
    "oppDeckName"
  ];
  function sameQueue(a, b) {
    if (a === b) return true;
    const n = a?.Queue?.length ?? 0;
    return n > 0 && n === b?.Queue?.length && JSON.stringify(a.Queue) === JSON.stringify(b.Queue);
  }
  function sortRows(rows) {
    rows.sort((a, b) => a.Cost - b.Cost || ordinal(a.Name, b.Name));
  }
  function modCore(label) {
    if (!label) return "";
    return label.split(",").map((p2) => p2.trim()).filter((p2) => p2.startsWith("cost ") || p2.startsWith("+") || p2.startsWith("-")).join(", ");
  }
  function botLookup(bots, aiId, scenario) {
    if (!bots) return null;
    let key = "";
    if (bots.byAiId && String(aiId) in bots.byAiId) key = bots.byAiId[String(aiId)];
    else if (bots.byScenario && scenario.length > 0 && scenario in bots.byScenario) key = bots.byScenario[scenario];
    const deck = key && bots.decks ? bots.decks[key] : void 0;
    if (!deck?.cards) return null;
    const cards = /* @__PURE__ */ new Map();
    for (const c of deck.cards) {
      const id = String(c.id ?? ""), n = Number(c.count ?? 0);
      if (id.length === 0 || n <= 0) continue;
      inc(cards, id, n);
    }
    return cards.size > 0 ? { cards, name: deck.name ?? "" } : null;
  }

  // src/core/index.ts
  var RDT_VERSION = "0.8.4";

  // src/frida/port.ts
  function port() {
    const p2 = globalThis.teslPort;
    if (p2 && typeof p2.log === "function") return p2;
    return { log: (m) => console.log(`[rdt] ${m}`) };
  }

  // src/frida/recorder.ts
  var EXTERNAL = "/sdcard/Android/data/com.bethsoft.theelderscrollslegends/files";
  function startRecorder(p2, onQueue) {
    const image = p2.img ?? Il2Cpp.domain.assembly("Assembly-CSharp").image;
    const klass = (name) => p2.cls ? p2.cls(image, name) : image.class(name);
    const translator = klass("SPTESL.LogMessageTranslator");
    const add = translator.methods.find((m) => m.name === "AddHistoryQueue" && m.parameterCount === 1 && !m.isStatic);
    if (!add || add.virtualAddress.isNull()) {
      p2.log("record: AddHistoryQueue not found; recording off");
      return;
    }
    const byteClass = Il2Cpp.corlib.class("System.Byte");
    const protobuf = Il2Cpp.domain.tryAssembly?.("Google.Protobuf")?.image;
    const outputClass = protobuf ? protobuf.class("Google.Protobuf.CodedOutputStream") : p2.ucls("Google.Protobuf.CodedOutputStream");
    const network = klass("SPTESL.GameNetworkManager");
    const settingsManager = klass("SettingsManager");
    const services = klass("SparkleServices.ServicesManager");
    const dir = `${externalDir(p2)}/rdt/replays`;
    mkdirs(dir);
    const deckInfoCache = /* @__PURE__ */ new Map();
    let source = "", out = null, header = "", failed = false, liveFailed = false, lastStamp = "", sameStamp = 0;
    function serialize(queue) {
      const size = Number(queue.method("CalculateSize").invoke());
      const array = Il2Cpp.array(byteClass, size);
      const stream = outputClass.alloc();
      stream.method(".ctor").overload("System.Byte[]").invoke(array);
      queue.method("WriteTo").invoke(stream);
      stream.method("Flush").invoke();
      return size === 0 ? new ArrayBuffer(0) : array.elements.handle.readByteArray(size);
    }
    function write(type, data) {
      const chunk = encodeChunk(type, data);
      out.write(chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength));
      out.flush();
    }
    function writeHeader() {
      const deck = matchDeckId();
      const arenaKey = `arena:${deck}`;
      let info = deckInfoCache.get(arenaKey) ?? (deck !== "0" ? deckInfoCache.get(deck) : void 0);
      if (!info) {
        const arena = arenaInfo();
        if (arena) {
          info = arena;
          if (arena.code) deckInfoCache.set(arenaKey, arena);
        } else if (deck !== "0") {
          info = deckInfo(deck);
          if (info.code) deckInfoCache.set(deck, info);
        } else info = { name: "", code: "" };
      }
      const h = { local: localPlayerUid(), deck, code: info.code, name: info.name, ...matchSetup() };
      const key = JSON.stringify(h);
      if (key === header) return;
      header = key;
      write(ChunkHeader, encodeHeader(h));
    }
    function manager() {
      return network.method("get_Instance").invoke();
    }
    function isSpectating() {
      try {
        const m = manager();
        return !isNull(m) && m.field("_isSpectating").value === true;
      } catch (_) {
        return false;
      }
    }
    function localPlayerUid() {
      try {
        const m = manager();
        return isNull(m) ? "0" : String(m.field("_localPlayerUid").value.field("Id").value);
      } catch (_) {
        return "0";
      }
    }
    function matchDeckId() {
      try {
        const s = settingsManager.method("get_Instance").invoke();
        const retry = isNull(s) ? null : s.field("LastRetryMatchRequestData").value;
        return isNull(retry) ? "0" : String(retry.field("DeckId").value);
      } catch (_) {
        return "0";
      }
    }
    function matchSetup() {
      const out2 = { ai: "", scenario: "" };
      try {
        const s = settingsManager.method("get_Instance").invoke();
        const retry = isNull(s) ? null : s.field("LastRetryMatchRequestData").value;
        if (isNull(retry)) return out2;
        try {
          const v = retry.field("AiDifficulty").value;
          if (v == null) throw Error("no difficulty");
          const n = typeof v === "number" ? v : Number(v?.field?.("value__")?.value ?? v);
          out2.ai = ["None", "Novice", "Adept", "Expert"][n] ?? String(n);
        } catch (_) {
        }
        try {
          const campaign = retry.field("CampaignData").value;
          if (!isNull(campaign)) out2.scenario = String(campaign.field("scenarioName").value?.content ?? "");
        } catch (_) {
        }
      } catch (_) {
      }
      return out2;
    }
    function deckInfo(id) {
      const info = { name: "", code: "" };
      try {
        const inventory = services.method("get_Instance").invoke().field("Inventory").value;
        const decks = inventory.method("get_InventoryDescription").invoke().field("decks").value;
        const count = Number(decks.method("get_Count").invoke());
        for (let i = 0; i < count; i++) {
          const deck = decks.method("get_Item").invoke(i);
          if (String(deck.field("id").value) !== id) continue;
          let name = null;
          try {
            name = deck.method("get_DisplayName").invoke();
          } catch (_) {
          }
          info.name = String(name?.content ?? deck.field("displayName").value?.content ?? "");
          try {
            info.code = codeOfDeck(inventory, deck);
          } catch (_) {
          }
          break;
        }
      } catch (_) {
      }
      return info;
    }
    function codeOfDeck(inventory, deck) {
      if (isNull(inventory.field("_inventoryDescription").value)) return "";
      const types = inventory.method("get_CardTypeLookup").invoke();
      if (isNull(types) || Number(types.method("get_Count").invoke()) === 0) return "";
      const cached = inventory.field("_hashToCodeCached").value;
      if (!isNull(cached) && Number(cached.method("get_Count").invoke()) === 0) {
        inventory.field("_hashToCodeCached").value = null;
        inventory.field("_codeToHashCached").value = null;
      }
      const codes = inventory.method("get_HashToCodeLookup").invoke();
      const counts = deck instanceof Map ? deck : deckCounts(inventory, deck);
      return deckCode(counts, (h) => codes.method("ContainsKey").invoke(h) ? String(codes.method("get_Item").invoke(h).content) : void 0);
    }
    function deckCounts(inventory, deck) {
      const types = inventory.method("get_CardTypeLookup").invoke();
      const cards = deck.field("cards").value;
      const counts = /* @__PURE__ */ new Map();
      const n = Number(cards.method("get_Count").invoke());
      for (let i = 0; i < n; i++) {
        const card = cards.method("get_Item").invoke(i);
        const hash = Number(card.field("typeHash").value);
        const copies = Number(card.field("numRegular").value) + Number(card.field("numPremium").value);
        if (copies <= 0) continue;
        let base = hash;
        if (!isNull(types) && types.method("ContainsKey").invoke(hash)) {
          const alt = Number(types.method("get_Item").invoke(hash).field("AlternateOfCardTypeHash").value);
          if (alt) base = alt;
        }
        counts.set(base, (counts.get(base) ?? 0) + copies);
      }
      return counts;
    }
    function arenaDeck() {
      try {
        const s = settingsManager.method("get_Instance").invoke();
        const retry = isNull(s) ? null : s.field("LastRetryMatchRequestData").value;
        if (isNull(retry)) return null;
        const v = retry.field("MatchMode").value;
        const mode = Number(typeof v === "number" ? v : v?.field?.("value__")?.value);
        if (mode !== 2 && mode !== 3) return null;
        const arenaType = mode === 2 ? 1 : 2;
        const services_ = services.method("get_Instance").invoke();
        const arena = services_.field("Arena").value;
        if (isNull(arena)) return null;
        const data = arena.method("get_ArenaClientData").invoke();
        const instances = isNull(data) ? null : data.field("instances").value;
        if (isNull(instances)) return null;
        const inventory = services_.field("Inventory").value;
        const types = inventory.method("get_CardTypeLookup").invoke();
        let picked = null;
        const n = Number(instances.method("get_Count").invoke());
        for (let i = 0; i < n; i++) {
          const inst = instances.method("get_Item").invoke(i);
          const t = inst.field("arenaTypeEnum").value;
          if (Number(typeof t === "number" ? t : t?.field?.("value__")?.value) !== arenaType) continue;
          if (inst.field("isCompleted").value === true && picked) continue;
          picked = inst;
        }
        if (!picked) return null;
        const hashes = picked.field("cardTypeHashes").value;
        const counts = /* @__PURE__ */ new Map();
        const m = isNull(hashes) ? 0 : Number(hashes.method("get_Count").invoke());
        for (let i = 0; i < m; i++) {
          const hash = Number(hashes.method("get_Item").invoke(i));
          let base = hash;
          if (!isNull(types) && types.method("ContainsKey").invoke(hash)) {
            const alt = Number(types.method("get_Item").invoke(hash).field("AlternateOfCardTypeHash").value);
            if (alt) base = alt;
          }
          counts.set(base, (counts.get(base) ?? 0) + 1);
        }
        return counts.size > 0 ? { name: mode === 2 ? "Solo Arena" : "Versus Arena", counts } : null;
      } catch (_) {
        return null;
      }
    }
    function arenaInfo() {
      const a = arenaDeck();
      if (!a) return null;
      let code = "";
      try {
        code = codeOfDeck(services.method("get_Instance").invoke().field("Inventory").value, a.counts);
      } catch (_) {
      }
      return { name: a.name, code };
    }
    function matchDeck() {
      const id = matchDeckId();
      const arena = arenaDeck();
      if (arena) {
        const cards = /* @__PURE__ */ new Map();
        for (const [hash, n] of arena.counts) cards.set(String(hash), n);
        return { id, name: arena.name, cards };
      }
      if (id === "0") return null;
      try {
        const inventory = services.method("get_Instance").invoke().field("Inventory").value;
        const decks = inventory.method("get_InventoryDescription").invoke().field("decks").value;
        const count = Number(decks.method("get_Count").invoke());
        for (let i = 0; i < count; i++) {
          const deck = decks.method("get_Item").invoke(i);
          if (String(deck.field("id").value) !== id) continue;
          const cards = /* @__PURE__ */ new Map();
          for (const [hash, n] of deckCounts(inventory, deck)) cards.set(String(hash), n);
          return { id, name: deckInfo(id).name, cards };
        }
      } catch (_) {
      }
      return null;
    }
    function pastHistoryHandle(queue) {
      try {
        const items = queue.method("get_Queue").invoke();
        const n = Number(items.method("get_Count").invoke());
        for (let i = 0; i < n; i++) {
          const state = items.method("get_Item").invoke(i).method("get_FullGameState").invoke();
          if (isNull(state)) continue;
          const past = state.method("get_HistoryQueue").invoke();
          if (!isNull(past)) return past.handle.toString();
        }
      } catch (_) {
      }
      return "";
    }
    function record(self, queue) {
      if (failed || isSpectating()) return null;
      const key = self.handle.toString();
      if (key !== source) {
        close();
        source = key;
        for (const k of [...deckInfoCache.keys()]) if (k.startsWith("arena:")) deckInfoCache.delete(k);
        const now = stamp();
        sameStamp = now === lastStamp ? sameStamp + 1 : 0;
        lastStamp = now;
        const path = `${dir}/${now}${sameStamp ? `-${sameStamp}` : ""}.rdtrec`;
        out = new File(path, "wb");
        header = "";
        p2.log(`record: ${path.slice(path.lastIndexOf("/") + 1)}`);
      }
      writeHeader();
      const bytes = new Uint8Array(serialize(queue));
      write(ChunkQueue, bytes);
      return bytes;
    }
    function close() {
      if (out) {
        try {
          out.close();
        } catch (_) {
        }
        out = null;
      }
    }
    const attach = p2.hookAttach ?? ((target, callbacks) => Interceptor.attach(target, callbacks));
    attach(add.virtualAddress, {
      onEnter(args) {
        const self = new Il2Cpp.Object(args[0]), queue = new Il2Cpp.Object(args[1]);
        let bytes = null;
        try {
          bytes = record(self, queue);
        } catch (error) {
          failed = true;
          close();
          p2.log(`record failed, off until restart: ${error}`);
        }
        if (!onQueue || liveFailed) return;
        try {
          if (isSpectating()) return;
          if (!bytes) bytes = new Uint8Array(serialize(queue));
          onQueue({
            translator: self.handle.toString(),
            bytes,
            handle: queue.handle.toString(),
            pastHandle: () => pastHistoryHandle(queue),
            local: Number(localPlayerUid()),
            deck: matchDeck
          });
        } catch (error) {
          liveFailed = true;
          p2.log(`tracking failed, off until restart: ${error?.stack ?? error}`);
        }
      }
    });
    p2.log(`record: on, ${dir}`);
  }
  function isNull(o) {
    return o == null || o.handle && o.handle.isNull();
  }
  function stamp() {
    const d = /* @__PURE__ */ new Date(), two = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}`;
  }
  function externalDir(p2) {
    try {
      const path = p2.ucls("UnityEngine.Application").method("get_persistentDataPath").invoke();
      if (path?.content) return String(path.content);
    } catch (_) {
    }
    return EXTERNAL;
  }
  function mkdirs(path) {
    const mkdir = new NativeFunction(Process.getModuleByName("libc.so").getExportByName("mkdir"), "int", ["pointer", "int"]);
    let at = "";
    for (const part of path.split("/").filter(Boolean)) {
      at += `/${part}`;
      mkdir(Memory.allocUtf8String(at), 509);
    }
  }

  // src/frida/cardsource.ts
  var ATTR = { ManaCost: 22, Attack: 24, MaxHealth: 25 };
  var KEYWORDS = [["Charge", 28], ["Taunt", 29], ["Cover", 30], ["Deathtouch", 31], ["Breakthrough", 46], ["Ward", 47], ["Regenerate", 48], ["Drain", 70]];
  var COLORS = ["Strength", "Intelligence", "Willpower", "Agility", "Endurance"];
  var TRACKED = ["Creature", "Avatar", "Item", "Spell", "Shout", "Support", "HasAction", "HasAbility", "Prophecy", "Unknown"];
  var isNull2 = (o) => o == null || o.handle && o.handle.isNull();
  var num = (v) => typeof v === "number" ? v : Number(v?.field?.("value__")?.value ?? v);
  function prop(o, name) {
    try {
      return o.field(name).value;
    } catch (_) {
    }
    return o.method(`get_${name}`).invoke();
  }
  var str = (v) => v == null ? "" : typeof v === "string" ? v : String(v.content ?? "");
  function gameCardSource(p2, log) {
    const image = p2.img ?? Il2Cpp.domain.assembly("Assembly-CSharp").image;
    const klass = (name) => p2.cls ? p2.cls(image, name) : image.class(name);
    const services = klass("SparkleServices.ServicesManager");
    const gameManager = klass("SPTESL.GameManager");
    const attrClass = klass("SPTESL.AttributeType");
    const nested = (outer, ...path) => {
      let k = klass(outer);
      for (const name of path) k = k.nestedClasses.find((n) => n.name === name);
      return k;
    };
    const subtypeNames = enumNames(() => klass("SPTESL.CardSubtype"), CARD_SUBTYPES);
    const colorNames = enumNames(() => nested("Inventory", "CardType", "ColorSubType"), ["None", "Strength", "Intelligence", "Willpower", "Agility", "Endurance", "Neutral"]);
    const cache = /* @__PURE__ */ new Map();
    let codeTable = null;
    let failures = 0;
    function inventory() {
      return services.method("get_Instance").invoke().field("Inventory").value;
    }
    function enumValue(type, n) {
      const box = type.alloc();
      box.field("value__").value = n;
      return box.unbox();
    }
    const attr = (n) => enumValue(attrClass, n);
    function subtypesOf(card) {
      const own3 = listOf(card.field("Subtypes").value).map((v) => subtypeNames.get(num(v)) ?? "");
      const kinds = ["Creature", "Item", "Support", "Avatar", "Spell", "Shout"].filter((kind) => {
        if (own3.includes(kind)) return true;
        try {
          for (const [n, name] of subtypeNames) if (name === kind) return card.method("HasSubtype").invoke(enumValue(klass("SPTESL.CardSubtype"), n)) === true;
        } catch (e) {
          if (failures++ < 5) log(`cards: HasSubtype failed: ${e}`);
        }
        return false;
      });
      return [...kinds, ...own3.filter((name) => !kinds.includes(name))];
    }
    function listOf(list) {
      if (isNull2(list)) return [];
      const n = Number(list.method("get_Count").invoke()), out = [];
      for (let i = 0; i < n; i++) out.push(list.method("get_Item").invoke(i));
      return out;
    }
    function build(id) {
      const hash = Number(id);
      if (!Number.isInteger(hash)) return null;
      const rec = { id, baseId: id, inInventory: false, label: "" };
      let noData = false;
      try {
        const inv = inventory();
        const types = inv.method("get_CardTypeLookup").invoke();
        if (!isNull2(types) && types.method("ContainsKey").invoke(hash)) {
          const type = types.method("get_Item").invoke(hash);
          const alt = Number(prop(type, "AlternateOfCardTypeHash"));
          const base = alt && types.method("ContainsKey").invoke(alt) ? types.method("get_Item").invoke(alt) : type;
          rec.inInventory = true;
          rec.baseId = String(alt || hash);
          const data = prop(base, "ClientCardData");
          rec.color = listOf(prop(base, "ColorSubTypes")).map((v) => colorNames.get(num(v)) ?? "").filter((c) => c && c !== "Neutral" && c !== "None").join("/");
          if (!isNull2(data)) {
            rec.name = str(prop(data, "Name")) || str(prop(base, "TypeName"));
            rec.cost = Number(prop(data, "ManaCost"));
            const tracked = listOf(prop(data, "TrackedSubTypes")).map((v) => TRACKED[num(v)] ?? "");
            rec.category = tracked.includes("Creature") ? 0 : tracked.includes("Item") ? 3 : tracked.includes("Support") ? 2 : 1;
            rec.unique = prop(data, "Unique") === true;
            rec.prophecy = tracked.includes("Prophecy");
            rec.avatar = tracked.includes("Avatar");
          } else {
            rec.name = str(prop(base, "TypeName"));
            noData = true;
          }
        }
      } catch (e) {
        if (failures++ < 5) log(`cards: ${id} inventory data unreadable: ${e}`);
      }
      let card = null;
      try {
        card = gameManager.method("get_Instance").invoke().method("GetCard").overload("System.Int32").invoke(hash);
        if (!isNull2(card)) {
          rec.infoName = str(card.field("Name").value);
          const type = [], races = [], colors = [];
          let creature = false;
          for (const name of subtypesOf(card)) {
            if (COLORS.includes(name)) colors.push(name);
            if (name === "Avatar") rec.infoAvatar = true;
            if (name === "Creature") creature = true;
            if (["Creature", "Item", "Support", "Avatar"].includes(name)) type.push(name);
            else if (name === "Spell" || name === "Shout") {
              if (type.length === 0) type.push("Action");
            } else if (name.length > 0 && !["Double", "HasAction", "HasAbility", "Neutral", ...COLORS].includes(name)) races.push(name.replace(/_/g, " "));
          }
          rec.races = races.map((r) => r.replace(/_/g, " "));
          rec.type = type.join(", ") + (races.length > 0 ? ` - ${races.join(" ")}` : "");
          if (noData) {
            rec.name = rec.infoName || rec.name;
            rec.category = creature ? 0 : type.includes("Item") ? 3 : type.includes("Support") ? 2 : 1;
            rec.avatar = !!rec.infoAvatar;
          }
          rec.colors = colors.join("/");
          const intAttr = (n) => {
            try {
              return Number(card.method("GetIntegerAttribute").invoke(attr(n)));
            } catch (_) {
              return -1;
            }
          };
          rec.infoCost = rec.baseManaCost = intAttr(ATTR.ManaCost);
          if (noData) rec.cost = rec.infoCost;
          rec.baseAttack = intAttr(ATTR.Attack);
          rec.baseMaxHealth = intAttr(ATTR.MaxHealth);
          rec.attack = creature || rec.baseAttack > 0 ? rec.baseAttack : -1;
          rec.health = creature || rec.baseAttack > 0 ? rec.baseMaxHealth : -1;
          try {
            rec.text = cleanCardText(str(card.field("Description").value));
          } catch (_) {
            rec.text = "";
          }
          rec.baseFlags = [];
          for (const [name, n] of KEYWORDS) {
            let on = false;
            try {
              on = card.method("GetBoolAttribute").invoke(attr(n)) === true;
            } catch (_) {
            }
            if (on || intAttr(n) > 0) rec.baseFlags.push(name);
          }
        }
      } catch (e) {
        if (failures++ < 5) log(`cards: ${id} game card data unreadable: ${e}`);
      }
      if (!rec.inInventory && isNull2(card)) return null;
      rec.label = (rec.inInventory ? rec.name : "") || rec.infoName || id;
      return rec;
    }
    return {
      get(id) {
        if (cache.has(id)) return cache.get(id) ?? void 0;
        let rec = null;
        try {
          rec = build(id);
        } catch (e) {
          if (failures++ < 5) log(`cards: ${id} unreadable: ${e}`);
        }
        cache.set(id, rec);
        return rec ?? void 0;
      },
      idOfCode(code) {
        try {
          const inv = inventory();
          if (isNull2(inv.field("_inventoryDescription").value)) return void 0;
          if (isNull2(codeTable)) codeTable = inv.method("get_CodeToHashLookup").invoke();
          if (isNull2(codeTable) || !codeTable.method("ContainsKey").invoke(Il2Cpp.string(code))) return void 0;
          return String(codeTable.method("get_Item").invoke(Il2Cpp.string(code)));
        } catch (_) {
          return void 0;
        }
      }
    };
  }
  function enumNames(find, fallback) {
    const names = /* @__PURE__ */ new Map();
    try {
      for (const f of find().fields) if (f.isLiteral) names.set(num(f.value), f.name);
    } catch (_) {
    }
    if (names.size === 0) fallback.forEach((n, i) => names.set(i, n));
    return names;
  }
  var CARD_SUBTYPES = "Creature Avatar Item Spell Shout Support Double HasAction HasAbility Strength Intelligence Willpower Agility Endurance Neutral Abomination Animated_Item Argonian Ash_Creature Atronach Automaton Ayelid Baliwog Beast Breton Centaur Chaurus Daedra Dark_Elf Defense Dragon Dreugh Dwemer Egg Elytra Fabricant Factotum Falmer Fish Fyr Gargoyle Giant Gnarl Goblin God Grummite Harpy High_Elf Insect Imp Imperial Khajiit Kwama Lurcher Mammoth Mantikora Minotaur Mudcrab Mummy Nereid Netch Nord Ogre Orc Pastry Portal Reachman Redguard Reptile Scalon Skeever Skeleton Spider Spirit Spriggan Trap Troll".split(" ");
  function cleanCardText(text) {
    if (text.length === 0) return text;
    let out = "", i = 0;
    while (i < text.length) {
      if (text[i] === "<") {
        const end = text.indexOf(">", i);
        if (end > i) {
          const tag = text.slice(i + 1, end).toLowerCase().replace(/^\/+/, "");
          if (tag === "b" || tag === "i" || tag.startsWith("color")) out += text.slice(i, end + 1);
          i = end + 1;
          continue;
        }
      }
      out += text[i++];
    }
    return out.split("\\n").join("\n").trim();
  }

  // src/frida/live.ts
  var TypeFullGameState2 = 11;
  var SaveEvery = 1500;
  function startLive(p2, logDir, source, makeDirs, bots) {
    const cards = new Cards(source ?? gameCardSource(p2, (m) => p2.log(m)));
    let log = null, logTries = 0;
    const write = (line) => {
      if (line.startsWith("CHECK:")) p2.log(line);
      if (!log && logTries < 3) {
        logTries++;
        try {
          makeDirs?.(logDir);
          log = new File(`${logDir}/Match.log`, "a");
        } catch (e) {
          p2.log(`tracking: no Match.log (${e})`);
        }
      }
      if (!log) return;
      try {
        log.write(`${stamp2()} ${line}
`);
        log.flush();
      } catch (_) {
      }
    };
    const savedFile = p2.dataDir ? `${p2.dataDir}/match.json` : "";
    let saved = "", saveTimer = null, onDisk = "";
    try {
      if (savedFile) saved = onDisk = String(File.readAllText(savedFile));
    } catch (_) {
    }
    function save() {
      if (saveTimer !== null) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      try {
        if (!tracker?.deckRows) return;
        saved = tracker.snapshot();
        if (!savedFile || saved === onDisk) return;
        const f = new File(savedFile, "wb");
        f.write(saved);
        f.flush();
        f.close();
        onDisk = saved;
      } catch (e) {
        p2.log(`tracking: match not saved (${e})`);
        onDisk = saved;
      }
    }
    function saveSoon() {
      if (saveTimer === null) saveTimer = setTimeout(() => {
        saveTimer = null;
        save();
      }, SaveEvery);
    }
    let stream = "", tracker = null, pending = [], pastHandle = "";
    function newMatch(e) {
      if (saveTimer !== null) save();
      stream = e.translator;
      tracker = new Tracker({ cards, log: write, bots: bots?.(), settings: { countLeftOnly: p2.settings?.get("rdt.countLeftOnly") === true } }, e.local);
      pending = [];
      pastHandle = "";
      write("Events: new match stream");
    }
    function loadDeck(e) {
      const deck = e.deck();
      if (!deck || deck.cards.size === 0) return false;
      let total = 0;
      for (const n of deck.cards.values()) total += n;
      tracker.loadDeck(deck.cards, deck.name);
      tracker.offerSnapshot(saved);
      try {
        live.onDeckLoaded?.();
      } catch (_) {
      }
      write(`Overlay: deck '${deck.name}' (by id ${deck.id}) ${total} cards, ${deck.cards.size} distinct`);
      if (pending.length > 0) write(`Events: replaying ${pending.length} queued message(s)`);
      const queued = pending;
      pending = [];
      for (const q of queued) process(q.queue, q.handle);
      return true;
    }
    function process(queue, handle) {
      const t = tracker;
      const isPast = pastHandle !== "" && handle === pastHandle;
      if (isPast) pastHandle = "";
      t.processQueue(queue, isPast);
    }
    const onQueue = (e) => {
      if (e.translator !== stream || !tracker) newMatch(e);
      const t = tracker;
      t.setLocal(e.local);
      const queue = decodeHistoryQueue(e.bytes);
      if (queue.Queue.some((item) => item.Type === TypeFullGameState2 && item.FullGameState?.HistoryQueue)) pastHandle = e.pastHandle();
      if (!t.deckRows && !loadDeck(e)) {
        if (pending.length < 5e3) pending.push({ queue, handle: e.handle });
        return;
      }
      process(queue, e.handle);
      t.publish();
      t.refreshOpponent();
      t.logWindowSnapshot(false);
      saveSoon();
      try {
        live.onUpdate?.();
      } catch (_) {
      }
    };
    const live = { onQueue, current: () => tracker && tracker.deckRows ? tracker : null };
    return live;
  }
  function stamp2() {
    const d = /* @__PURE__ */ new Date(), two = (n) => String(n).padStart(2, "0");
    return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
  }

  // src/frida/deckwindow.ts
  var FakeUidBase = 9e5;
  var PickerCustomUI = 3;
  var PickerMyGraveyard = 1;
  var PickerOtherGraveyard = 2;
  var BanishedUidBase = 95e4;
  var isNull3 = (o) => o == null || o.handle && o.handle.isNull();
  function startDeckWindow(p2, current) {
    if (!p2.frameGate) throw Error("the port has no frameGate");
    const image = p2.img ?? Il2Cpp.domain.assembly("Assembly-CSharp").image;
    const klass = (name) => p2.cls ? p2.cls(image, name) : image.class(name);
    const conductorClass = klass("SPTESL.BoardConductor");
    const clientCard = klass("SPTESL.ClientCard");
    const netUidClass = klass("SPTESL.CardNetUid");
    const gameManager = klass("SPTESL.GameManager");
    const pickerType = klass("SPTESL.MatchUI").nestedClasses.find((n) => n.name === "CardListPickerType");
    const listClass = Il2Cpp.corlib.class("System.Collections.Generic.List`1").inflate(clientCard);
    let errors = 0, builtFor = "";
    let board = null, matchUi = null, openSide = null;
    let shown = "", refreshDue = false, settleAt = 0;
    const fail = (what, e) => {
      if (errors++ < 5) p2.log(`window: ${what} failed: ${e}`);
    };
    function boxed(k, field, value) {
      const box = k.alloc();
      box.field(field).value = value;
      return box.unbox();
    }
    const labels = /* @__PURE__ */ new Map();
    const modified = /* @__PURE__ */ new Set();
    const attrClass = klass("SPTESL.AttributeType");
    function cardList(cards, t) {
      labels.clear();
      modified.clear();
      const list = listClass.alloc();
      list.method(".ctor", 0).invoke();
      const gm = gameManager.method("get_Instance").invoke();
      const getCard = gm.method("GetCard").overload("System.Int32");
      let fake = FakeUidBase;
      for (const [id, copies, label, mod] of cards) {
        const attrs = mod ? t.modAttributes(id, mod) : [];
        const card = getCard.invoke(Number(id));
        if (isNull3(card)) continue;
        for (let i = 0; i < copies; i++) {
          const cc = clientCard.alloc();
          cc.method(".ctor").overload("SPTESL.Card").invoke(card);
          cc.method("set_NetUid").invoke(boxed(netUidClass, "Id", ++fake));
          labels.set(fake, label);
          if (attrs.length > 0) {
            try {
              for (const [attr, value] of attrs) cc.method("SetAttribute").invoke(boxed(attrClass, "value__", attr), value);
              const health = attrs.find(([a]) => a === 25);
              if (health) try {
                cc.method("set_CurrentHealth").invoke(health[1]);
              } catch (_) {
              }
              modified.add(fake);
            } catch (e) {
              fail("modified copy", e);
            }
          }
          list.method("Add").invoke(cc);
        }
      }
      return list;
    }
    let heldList = null;
    function withBanished(original, side) {
      const t = current();
      if (!t || isNull3(original)) return null;
      const banished = t.banishedCards(side);
      if (banished.length === 0) return null;
      const list = listClass.alloc();
      list.method(".ctor", 0).invoke();
      const n = Number(original.method("get_Count").invoke());
      for (let i = 0; i < n; i++) list.method("Add").invoke(original.method("get_Item").invoke(i));
      const getCard = gameManager.method("get_Instance").invoke().method("GetCard").overload("System.Int32");
      let fake = BanishedUidBase;
      for (const [id, copies] of banished) {
        const card = getCard.invoke(Number(id));
        if (isNull3(card)) continue;
        for (let i = 0; i < copies; i++) {
          const cc = clientCard.alloc();
          cc.method(".ctor").overload("SPTESL.Card").invoke(card);
          cc.method("set_NetUid").invoke(boxed(netUidClass, "Id", ++fake));
          labels.set(fake, `${copies} banished`);
          list.method("Add").invoke(cc);
        }
      }
      try {
        heldList?.free?.();
      } catch (_) {
      }
      heldList = list.ref(true);
      return list;
    }
    function open(side) {
      const t = current();
      if (!t) {
        p2.log("window: no tracked deck yet");
        return;
      }
      applySettings();
      if (isNull3(board) || isNull3(matchUi)) {
        p2.log("window: no board");
        return;
      }
      const active = matchUi.method("GetCardListPickerActive").invoke() === true;
      if (active) {
        matchUi.method("HideAndCleanupCardListPicker").invoke();
        try {
          placePicker(false);
        } catch (e) {
          fail("list place", e);
        }
        if (openSide === side) {
          openSide = null;
          return;
        }
      }
      const cards = t.windowCards(side);
      ourCall = true;
      try {
        board.method("ToggleGenericCardPicker").invoke(cardList(cards, t), boxed(pickerType, "value__", PickerCustomUI));
      } finally {
        ourCall = false;
      }
      shiftLogged = false;
      try {
        placePicker(true);
      } catch (e) {
        fail("list place", e);
      }
      openSide = side;
      shown = JSON.stringify(cards);
    }
    function refresh() {
      refreshDue = false;
      if (!openSide || isNull3(matchUi)) return;
      const live = current();
      if (!live || live.gameEnded) {
        openSide = null;
        return;
      }
      if (Date.now() < settleAt) {
        refreshDue = true;
        p2.frameGate("rdt window refresh", guarded);
        return;
      }
      if (matchUi.method("GetCardListPickerActive").invoke() !== true) {
        openSide = null;
        try {
          placePicker(false);
        } catch (_) {
        }
        return;
      }
      const type = matchUi.method("GetCardListPickerType").invoke();
      if (Number(typeof type === "number" ? type : type?.field?.("value__")?.value) !== PickerCustomUI) {
        openSide = null;
        try {
          placePicker(false);
        } catch (_) {
        }
        return;
      }
      const t = current();
      if (!t) return;
      const cards = t.windowCards(openSide);
      const key = JSON.stringify(cards);
      if (key === shown) return;
      shown = key;
      t.log(`Window: refresh ${openSide} (${cards.length} rows)`);
      matchUi.method("HideAndCleanupCardListPicker").invoke();
      ourCall = true;
      try {
        board.method("ToggleGenericCardPicker").invoke(cardList(cards, t), boxed(pickerType, "value__", PickerCustomUI));
      } finally {
        ourCall = false;
      }
      try {
        placePicker(true);
      } catch (e) {
        fail("list place", e);
      }
      t.log("Window: refresh done");
    }
    const guarded = () => {
      try {
        refresh();
      } catch (e) {
        refreshDue = false;
        fail("refresh", e);
      }
    };
    function applySettings() {
      current()?.setSettings({ countLeftOnly: p2.settings?.get("rdt.countLeftOnly") === true });
    }
    const buttonClass = p2.ucls("UnityEngine.UI.Button");
    const imageClass = p2.ucls("UnityEngine.UI.Image");
    const actionClass = p2.ucls("UnityEngine.Events.UnityAction");
    const panelClass = klass("PlayerInfoPanel");
    const gameWants = /* @__PURE__ */ new Map();
    const keep = [];
    function component(go, k) {
      return go.method("GetComponent", 1).overload("System.Type").invoke(k.type.object);
    }
    function color(r, g, b, a) {
      const c = p2.ucls("UnityEngine.Color").alloc();
      c.field("r").value = r;
      c.field("g").value = g;
      c.field("b").value = b;
      c.field("a").value = a;
      return c.unbox();
    }
    const canvasClass = p2.ucls("UnityEngine.Canvas");
    const ShiftPx = 260;
    let pickerRect = null, pickerX = NaN, ourCall = false;
    {
      const setData2 = klass("SPTESL.MatchUI").methods.find((m) => m.name === "SetCardListPickerData" && m.parameterCount === 6);
      if (setData2 && !setData2.virtualAddress.isNull()) {
        const attach = p2.hookAttach ?? ((target, callbacks) => Interceptor.attach(target, callbacks));
        attach(setData2.virtualAddress, {
          onEnter(args) {
            if (ourCall) return;
            if (!isNull3(pickerRect)) {
              openSide = null;
              this.restore = true;
            }
            try {
              const type = args[2].toInt32(), single = (args[5].toInt32() & 255) !== 0;
              if ((type === PickerMyGraveyard || type === PickerOtherGraveyard) && args[3].isNull() && !single) {
                const list = withBanished(new Il2Cpp.Object(args[1]), type === PickerMyGraveyard ? "mine" : "opp");
                if (list) args[1] = list.handle;
              }
            } catch (e) {
              fail("banished", e);
            }
          },
          onLeave() {
            if (this.restore) try {
              placePicker(false);
            } catch (e) {
              fail("list place", e);
            }
          }
        });
      }
    }
    function pickerTransform() {
      if (!isNull3(pickerRect)) return pickerRect;
      const picker = matchUi.field("_cardListPicker").value;
      if (isNull3(picker)) return null;
      pickerRect = picker.method("get_transform").invoke();
      pickerX = Number(pickerRect.method("get_anchoredPosition").invoke().field("x").value);
      return pickerRect;
    }
    let shiftLogged = false;
    {
      const late = klass("SPTESL.CardListPicker").methods.find((m) => m.name === "LateUpdate" && m.parameterCount === 0);
      if (late && !late.virtualAddress.isNull()) {
        const attach = p2.hookAttach ?? ((target, callbacks) => Interceptor.attach(target, callbacks));
        attach(late.virtualAddress, {
          onLeave() {
            if (!openSide || isNull3(pickerRect)) return;
            try {
              placePicker(true);
            } catch (e) {
              fail("list place", e);
            }
          }
        });
      }
    }
    function describe(rect) {
      const v = (x) => `${Math.round(Number(x.field("x").value))},${Math.round(Number(x.field("y").value))}`;
      const names = [];
      let t = rect;
      for (let i = 0; i < 3 && !isNull3(t); i++) {
        names.unshift(String(t.method("get_name").invoke()?.content ?? "?"));
        t = t.method("get_parent").invoke();
      }
      return `${names.join("/")} pos ${v(rect.method("get_anchoredPosition").invoke())} size ${v(rect.method("get_sizeDelta").invoke())} anchors ${v(rect.method("get_anchorMin").invoke())}-${v(rect.method("get_anchorMax").invoke())} local ${v(rect.method("get_localPosition").invoke())}`;
    }
    function placePicker(ours) {
      const rect = pickerTransform();
      if (isNull3(rect)) return;
      let shift = 0;
      if (ours) {
        const canvas = rect.method("GetComponentInParent", 1).overload("System.Type").invoke(canvasClass.type.object);
        const scale = isNull3(canvas) ? 1 : Number(canvas.method("get_rootCanvas").invoke().method("get_scaleFactor").invoke()) || 1;
        shift = ShiftPx / scale;
      }
      const pos = rect.method("get_anchoredPosition").invoke();
      const want = pickerX - shift;
      if (Math.abs(Number(pos.field("x").value) - want) < 0.5) return;
      const before = ours && !shiftLogged ? describe(rect) : "";
      pos.field("x").value = want;
      rect.method("set_anchoredPosition").invoke(pos);
      if (before) {
        shiftLogged = true;
        current()?.log(`Window: list moved by ${Math.round(shift)} units: ${before} -> ${describe(rect)}`);
      }
    }
    function deckButton(panel, side) {
      if (isNull3(panel)) return false;
      const go = panel.field("_deckBtn").value;
      if (isNull3(go)) return false;
      const button = component(go, buttonClass);
      if (isNull3(button)) return false;
      if (isNull3(component(go, imageClass))) {
        const image2 = go.method("AddComponent").overload("System.Type").invoke(imageClass.type.object);
        image2.method("set_color").invoke(color(1, 1, 1, 0));
        image2.method("set_raycastTarget").invoke(true);
        button.method("set_targetGraphic").invoke(image2);
      }
      button.method("set_interactable").invoke(true);
      const key = go.handle.toString();
      const click = Il2Cpp.delegate(actionClass, () => {
        if (gameWants.get(key)) return;
        try {
          open(side);
        } catch (e) {
          fail("open", e);
        }
      });
      keep.push(click);
      button.method("get_onClick").invoke().method("AddListener").invoke(click);
      return true;
    }
    function build() {
      const boards = Il2Cpp.gc.choose(conductorClass);
      if (boards.length === 0) {
        p2.log("window: no board yet");
        return;
      }
      board = boards[boards.length - 1];
      const key = board.handle.toString();
      if (key === builtFor) return;
      matchUi = board.field("MatchUI_Mobile").value;
      if (isNull3(matchUi)) matchUi = board.field("MatchUI_PC").value;
      if (isNull3(matchUi)) {
        p2.log("window: no match UI");
        return;
      }
      openSide = null;
      pickerRect = null;
      pickerX = NaN;
      const mine = deckButton(matchUi.field("_myInfoPanel").value, "deck");
      const theirs = deckButton(matchUi.field("_urInfoPanel").value, "opp");
      applySettings();
      builtFor = key;
      p2.log(`window: deck buttons ${mine ? "on" : "missing"} / ${theirs ? "on" : "missing"}`);
    }
    {
      const interact = panelClass.methods.find((m) => m.name === "SetPlayerDeckIconInteract" && m.parameterCount === 1);
      if (interact && !interact.virtualAddress.isNull()) {
        const attach = p2.hookAttach ?? ((target, callbacks) => Interceptor.attach(target, callbacks));
        attach(interact.virtualAddress, {
          onEnter(args) {
            this.panel = args[0];
            this.can = (args[1].toInt32() & 255) !== 0;
          },
          onLeave() {
            try {
              const go = new Il2Cpp.Object(this.panel).field("_deckBtn").value;
              if (isNull3(go)) return;
              gameWants.set(go.handle.toString(), this.can);
              const button = component(go, buttonClass);
              if (!isNull3(button)) button.method("set_interactable").invoke(true);
            } catch (e) {
              fail("deck button state", e);
            }
          }
        });
      }
    }
    const item = klass("SPTESL.CardListItem");
    const setData = item.methods.find((m) => m.name === "SetData" && m.parameterCount === 1);
    if (setData && !setData.virtualAddress.isNull()) {
      const attach = p2.hookAttach ?? ((target, callbacks) => Interceptor.attach(target, callbacks));
      attach(setData.virtualAddress, {
        onEnter(args) {
          this.item = args[0];
          if (modified.size === 0) return;
          try {
            const data = new Il2Cpp.Object(args[1]);
            const cc = data.field("ClientCard").value;
            if (!isNull3(cc) && modified.has(Number(cc.method("get_NetUid").invoke().field("Id").value)))
              data.field("OverrideNameColorHex").value = Il2Cpp.string("#7CFF5A");
          } catch (e) {
            fail("colour", e);
          }
        },
        onLeave() {
          if (labels.size === 0) return;
          try {
            const row = new Il2Cpp.Object(this.item);
            const cc = row.field("Data").value.field("ClientCard").value;
            if (isNull3(cc)) return;
            const label = labels.get(Number(cc.method("get_NetUid").invoke().field("Id").value));
            if (label === void 0 || label === "") return;
            const count = row.field("_count").value;
            if (!isNull3(count)) count.method("set_text").invoke(Il2Cpp.string(label));
            const box = row.field("_countContainer").value;
            if (!isNull3(box)) box.method("SetActive").invoke(true);
          } catch (e) {
            fail("count", e);
          }
        }
      });
    }
    p2.log("window: on");
    return {
      onMatch() {
        p2.frameGate("rdt window", () => {
          try {
            build();
          } catch (e) {
            fail("deck buttons", e);
          }
        });
      },
      // at most one refresh per frame, however many messages arrive
      onUpdate() {
        if (current()?.gameEnded) {
          openSide = null;
          labels.clear();
          modified.clear();
          return;
        }
        settleAt = Date.now() + 400;
        if (!openSide || refreshDue) return;
        refreshDue = true;
        p2.frameGate("rdt window refresh", guarded);
      }
    };
  }

  // src/frida/bots.ts
  var URLS = ["https://tesl-decks.com/tracker/bots-v1.json", "https://dev.tesl-decks.com/tracker/bots-v1.json"];
  function startBots(p2) {
    const file = p2.dataDir ? `${p2.dataDir}/bots-v1.json` : "";
    let bots;
    const use = (text, from) => {
      const data = JSON.parse(text);
      if (!data || typeof data.decks !== "object") throw Error("no decks");
      bots = data;
      p2.log(`bots: ${Object.keys(data.decks).length} bot decks (${from})`);
    };
    try {
      if (file) use(File.readAllText(file), "saved copy");
    } catch (_) {
    }
    if (p2.httpGetBytes) {
      const fetch = (i) => {
        if (i >= URLS.length) return;
        p2.httpGetBytes(URLS[i]).then((bytes) => {
          const text = utf8Decode(bytes);
          use(text, URLS[i].replace("https://", "").split("/")[0]);
          if (file) try {
            const f = new File(file, "wb");
            f.write(text);
            f.flush();
            f.close();
          } catch (e) {
            p2.log(`bots: not saved (${e})`);
          }
        }).catch(() => fetch(i + 1));
      };
      fetch(0);
    }
    return () => bots;
  }

  // src/frida/main.ts
  var p = port();
  try {
    p.log(`rdt ${RDT_VERSION} (port ${p.version ?? "?"}, il2cpp ${typeof globalThis.Il2Cpp !== "undefined" ? "ok" : "missing"})`);
    if (typeof globalThis.Il2Cpp !== "undefined") {
      let live;
      try {
        let bots;
        try {
          bots = startBots(p);
        } catch (e) {
          p.log(`bots: off (${e})`);
        }
        live = startLive(p, `${externalDir(p)}/rdt`, void 0, mkdirs, bots);
        p.log("tracking: on");
      } catch (e) {
        p.log(`tracking: off (${e})`);
      }
      if (live) {
        const current = live.current;
        try {
          const w = startDeckWindow(p, current);
          live.onDeckLoaded = w.onMatch;
          live.onUpdate = w.onUpdate;
        } catch (e) {
          p.log(`window: off (${e})`);
        }
      }
      startRecorder(p, live?.onQueue);
    }
  } catch (e) {
    try {
      p.log(`rdt start failed: ${e}`);
    } catch (_) {
    }
  }
})();
