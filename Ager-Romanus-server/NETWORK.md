# Authoritative shared regional campaigns

Optional Node 22+ trusted-LAN multiplayer runs beside offline play. It is **not a public Internet service**: accounts, token recovery, public lobbies, TLS termination and signing are out of scope. The authority does not serve static files.

## Run and local mods

```sh
npm start
node src/server.js --slots 2 --realtime --origin http://127.0.0.1:4173
node src/server.js --immersive --rules living --slots 2 --realtime --origin http://127.0.0.1:4173
node src/server.js --slots 4 --mod content/examples/clayworks.rmod --scenario clay-colony
node src/server.js --profile /operator/private/profile.json
node src/server.js --load /operator/private/region.json
node --test tests/network*.test.js tests/network-reconnect.test.js
```

Defaults: loopback `127.0.0.1:4174`, two slots, seed 240, paused, speed one, manual game clock. Explicit `--host 0.0.0.0` exposes a LAN listener. Port accepts 0–65535 (0 selects an ephemeral port), slots 2–8, seed an unsigned 32-bit integer. `--realtime` enables one-second ticks; the host controls pause/speed. Repeatable `--origin` accepts exact HTTP(S) origins, not wildcards, paths or `file:`. Unlisted browser origins fail; origin-less operator requests remain possible.

Repeatable `--mod` accepts up to 32 bounded local files. Final symlinks/nonregular files are refused. `readContentPack` performs real ZIP preflight; `resolveContent` validates dependencies and definitions before listening. Renamed JSON, executable archives, URLs, missing dependencies and conflicts fail. Entries are never extracted, code is never evaluated and nothing is automatically downloaded. Intermediate filesystem components remain operator-trusted, not an adversarially writable input sandbox. See [CONTENT-PACKS.md](CONTENT-PACKS.md).

A profile is local JSON (at most 65,536 bytes), exactly:

```json
{"mods":["./clayworks.rmod"],"options":{"scenario":"clay-colony","climate":"normal","historyMode":"grounded"}}
```

Paths resolve relative to the profile; options may contain any subset of those three fields plus `rules:"living"` or `rules:"classic"`. CLI mods append; `--scenario` and `--rules` override the corresponding profile values. Rules default to classic (the world options omit `rules`); `--immersive` selects expanded content, not Living mechanics. Use `--rules living` to match a Living client. `--load` uses embedded definitions and rules and refuses content/profile/scenario/rules overrides, even `--rules classic`.

Compatibility is **campaign-specific**: hello/join/reconnect/view use `getContent(city).hash`, not the default DB constant. Compare the locally selected DB, never echo a remote hash. `NETWORK_COMPATIBILITY` is a default-content convenience; `campaign.compatibility()` returns active identity. Protocol is 1, simulation version 3, regional schema **regionVersion 2**. Old disjoint-catchment prototype snapshots are rejected rather than silently reinterpreted.

Living compatibility additionally carries `rules:'living'` on hello/join/reconnect/view. Classic omits this field, preserving its original handshake and persisted state. The content hash alone cannot distinguish these mechanics. Server join/reconnect and client handshake/view validation reject mixed rules in both directions; mixed-rules regions are unsupported. All administration options must match, including rules. Snapshots and replays persist Living in the origin and each city's options, with age structure, chronicle, honours and shifted harvest state validated and deterministically replayed.

The Living rules are covered by `node --test tests/living-network.test.js`, which uses a real loopback HTTP authority and two administrators to verify rules selection, mismatch rejection, grain/freight escrow and delivery, host-only shared pause/speed/time, detached caretaker policy, in-transit restore, cold-process snapshot replay, day-120 Living harvest, reconnect and final regional replay/conservation. It does not require a browser or paid service.

## Shared physical economy and audit

Each administration owns municipal stores, households, estates and local external-market catchments. **All cities reference the same four finite NPC communities**, not renamed copies. Imports, merchants, aid, visitors and society actions operate on that pool. A purchase removes stock available to another city. Local city-to-NPC routes are distinct approach roads to the same communities. Farms and generic external markets remain city-specific.

Days advance in slot order. Slot 0 runs automatic NPC production/consumption; later cities call `advance(city,1,{regionalEconomy:false})`, skipping only those automatic phases. Their purchases/visits/aid still run. Regional weather, forecast and strategic history appear once in `region.conditions`. Institutions/upkeep continue in every city. All configured cities advance once two slots join, including unoccupied slots.

The grain audit counts shared NPC stock **once** and subtracts `(slots - 1) * initialSharedGrain` from summed initial city endowments. It also counts public stores, estates, households, municipal in-flight grain and regional escrow. Grain reservations use core outbound adapter counters (`grainLedger.aid`, `stats.grainExported`), and deliveries/refunds use `grainLedger.imports`, `stats.imported`. These are ledger categories, not a claim that trade is humanitarian aid. Adding back all contract grain reservations removes internal transfers from external-export accounting. Losses and genuine external levies remain sinks.

Other root goods and arbitrary custom `world.inventory` goods use actual stock. Core logistics ledgers record `boundaryOut`/`boundaryIn`; regional commodity accounting removes these internal boundaries and includes escrow. `audit()` returns `{balanced,grain,expected,grainEscrow,coinEscrow,freightSpent,commodities}`, each commodity `{actual,expected,escrow,balanced}`. Cash is escrowed rather than minted. Freight is an explicit service sink. **Global money conservation is not claimed**: taxes, wages and upkeep retain core economic abstractions.

## Contracts and transport

A full proposal has exactly eight fields:

```js
{buyer:1,commodity:'clay',quantity:3,unitPrice:100,
 transitDays:6,route:0,window:30,transport:'seller'}
```

Seller identity comes only from its bearer capability. Buyer is another occupied slot. Quantity is 1–1,000; unit price 1–10,000 hundredths of coin/unit; purchase cost is `ceil(quantity * unitPrice / 100)`. Commodity must exist in the active DB. Proposing removes actual unreserved public goods into `goodsEscrow`; `grainEscrow` mirrors only grain. Window is 1–360 days; expiry is `created + window`. Either principal can cancel a proposal. Refund/expiry returns goods once.

Only the buyer accepts. Spending/trade authority, actual funds and the full route are checked **before** any debit. Lost elected office can prevent new public contracts. `transport:'seller'|'buyer'` assigns quoted freight to that principal at dispatch: ten hundredths of coin/unit/edge, rounded per edge by the planner. Buyer also escrows purchase cost; delivery releases seller payment. Freight is `contract.freightCost` and regional `freightSpent`. Detours never debit extra unapproved funds. Accepted shipments cannot be cancelled.

Legacy exact `{buyer,quantity,unitPrice,transitDays,route}` still works: grain, 30-day window, seller responsibility, all-inclusive/no-extra-freight pricing (`freightRate:0`). Full requests use `freightRate:10`. Do not partially mix schemas.

One region-owned bidirectional road connects every city pair, with 1,000 units of shared in-flight capacity and six days per leg. All commodities/directions share capacity. Transit is 6–360 days and cannot beat the available path. Occupied nominated direct roads return `CAPACITY`; detours cannot evade their booking.

Planning uses core logistics' immutable `planRoute`/`edgeAvailable` helpers. Host policies set real closures and inclusive seasonal windows using `day % 360`, including wraparound. Unavailable direct roads can detour through other cities if initial transit permits. A leg underway completes; at each junction the remaining path is replanned. Without a route, cargo waits with escrow intact and retries daily, updating arrival instead of teleporting through closures. Delivery settles after that day's municipal events/distributions.

Contracts include terms plus `id,seller,cost,created,expires,status,grainEscrow,goodsEscrow,coinEscrow,depart,arrival,path,node,leg,legArrival,remaining,reroutes,freightRate,freightCost`. Path is remaining road IDs; node is the last reached city; `legArrival:null` on transit means held. Status is proposed/transit/delivered/cancelled/expired.

## Presence and caretaker AI

Slots remain occupied after disconnect and are not reassigned. First join owns slot 0/host. No eviction, host migration or recovery exists. Original capabilities reconnect after server restore.

`/disconnect {}` explicitly detaches; `/heartbeat {}` refreshes server-local liveness. Heartbeats/timestamps are **not simulation authority**; expiration emits a canonical disconnect event. HTTP presence checks run every ten seconds even with manual game time; over thirty seconds without heartbeat detaches. Closing the server removes timers. Embeddings call `expirePresence()` or `tick()`; tick also advances an unpaused clock. Replay never consults wall time.

Standing routine is `{ration:false,conserve:false}`, changed with `/routine`. On detached slots' simulated days, normal core commands apply only changed settings and only if authorized. Matching settings never repeat actions. Rations consume real reserves through monthly distributions; normal upkeep continues. This conservative caretaker does **not** build arbitrarily, steal funds, accept contracts, change taxes, raise money or invent authority. Reconnect changes presence, not time, and never repeats a day's actions. Mixed live/detached cities remain independent.

## Privacy and browser integration

Views are:

```js
{ok:true,protocol:1,version:3,contentHash:'active DB hash',
 own:{slot:0,host:true,city:/* own administrative read model */,
      routine:{ration:false,conserve:false}},
 region:{day:0,paused:true,speed:1,host:0,
  conditions:{weather:'fair',harvestForecast:100,disruptionUntil:0,strategic:/* core record */},
  administrations:[{id:0,name:'Host',occupied:true,connected:true},/* ... */],
  routes:[],contracts:[]}}
```

Other cities/treasuries/credentials are absent. `own.routine` is a detached copy of the saved standing policy, not the city's current ration/conservation settings. It is required on state/reconnect views and strictly validated as exactly two boolean fields, `ration` and `conserve`; missing/extra fields and nonbooleans fail. Other administrations' routines are never included. After `setRoutine`, refresh the view before rendering checked policy controls; reconnect/restore returns the saved policy. Contracts are public regional relationships. NPC grain/price/population are latest received society **observation estimates**, not true authoritative stock. Trust is the local society relation; wealth is redacted to zero and internal NPC memories omitted. Panels should use the society observation read view for source/confidence/age. **Do not simulate this read model or treat neighbors as ground truth.** Server commands use unredacted state. Host snapshots/replays contain private economic history and must stay private.

`network-client.js` exports `RemoteSession`, `validateClientView`, `networkPanel`. Parent integration must call the exact setter before join/reconnect:

```js
const remote = new RemoteSession();
remote.setCompatibilityFromWorld(selectedWorld); // locally selected actual DB
await remote.join(serverOrigin,name);
// Alternatively new RemoteSession(selectedWorld).
```

The setter validates the world and refuses active/in-progress changes. Without it, `join(url,name)` stays default-compatible. Generation guards cancel stale join/reconnect/refresh commits. Successful join/reconnect starts ten-second heartbeats. `disconnect()` clears authority synchronously, invalidates generations and returns a best-effort disconnect promise. Tab session storage retains credentials for explicit reconnect; closing the tab can lose access. Expired background tabs should reconnect explicitly.

Methods: `propose(terms)`, `accept(id)`, `cancel(id)`, `setRoutine(ration,conserve)`, `heartbeat()`, `replay()`, existing `request(path,body)` and `refresh()`. Panel IDs: `trade-buyer`, `trade-commodity`, `trade-quantity`, `trade-price`, `trade-days`, `trade-window`, `trade-transport`. **Parent network-propose wiring must send all eight full fields** to honor selected commodity/window/freight. Five-field callers still produce grain offers. Select the pair road from `region.routes`; server independently validates it. Content labels use `getContent(own.city)`. Network changes do not edit main.js/renderer ownership.

## HTTP API and bounds

POSTs require JSON (optional UTF-8 charset); compressed request bodies fail. Auth is `Authorization: Bearer <64 lowercase hexadecimal characters>`, never URLs/queries. Join generates a random 256-bit capability once; only SHA-256 digests are stored and timing-safe compared. Tokens are never logged. Queries fail; HTTP errors omit credentials, stacks and snapshot contents.

| Method | Path | Body/result | Authority |
|---|---|---|---|
| GET | `/hello` | Compatibility, min/max slots, scope | Public |
| POST | `/join` | `{protocol,version,contentHash,name}` plus `rules:'living'` for Living → token/slot/host/compatibility | Free slot |
| POST | `/reconnect` | `{protocol,version,contentHash}` plus `rules:'living'` for Living → own view | Session |
| GET | `/state` | Own view | Session |
| POST | `/heartbeat` | `{}` → `{ok,day}` | Connected session |
| POST | `/disconnect` | `{}` → `{ok}` | Own presence |
| POST | `/routine` | `{ration:true,conserve:true}` | Own routine |
| POST | `/command` | Bare validated core command | Own city |
| POST | `/trade/propose` | Eight-field full or five-field legacy → `{ok,contract}` | Seller |
| POST | `/trade/accept` | `{id:'contract-0'}` → `{ok,contract}` | Named buyer |
| POST | `/trade/cancel` | `{id:'contract-0'}` → `{ok,contract}` | Principal/proposal |
| POST | `/route-policy` | `{route:0,closedUntil:20,seasonStart:0,seasonEnd:359}` | Host; closure now..now+360 |
| POST | `/advance` | `{days:6}`, whole 1–360 | Host/even paused |
| POST | `/clock` | `{paused:true,speed:1}`, speed 1/2/4/8 | Host |
| GET | `/save` | `{ok,save:'regional JSON'}` | Host/private |
| POST | `/load` | `{save:'regional JSON'}` | Host/atomic |
| GET | `/replay` | `{ok,replay:'regional replay JSON'}` | Host/private |

Names are 1–40 letters/numbers/spaces/dots/hyphens/underscores. Shapes are exact; unsafe prototype keys, extra authority selectors, invalid numbers/nesting fail. Bodies: 16,384 bytes except escaped load at 20,000,000. Inner snapshots/replays: 16,000,000 UTF-8 bytes. Client streamed response reads: 20,000,000 bytes. Headers: 8 KiB; targets: 1,024 chars; request timeout: ten seconds. History caps: 4,096 contracts, 10,000 municipal commands/city, 50,000 regional events, 100 years. Initial compact region/content must fit 8,000,000 bytes or construction rejects before join. Growing histories can reach final snapshot bounds; export regularly. No autosave or silent replay truncation exists.

Responses contain ok; failures add code/message. Unauthorized is 401, host/office authority 403, compatibility/capacity/stock/funds/lifecycle generally 409, malformed 400, oversized 413, wrong type/encoding 415. Operator invalid saves/replays throw. No production rate limiting, TLS/signing, remote registry, global accounts or tactical warfare is claimed complete.

## Snapshot/provenance and canonical replay

`CampaignServer({seed,slots,options})` accepts normal core scenario/content options. `createCampaignHttpServer({campaign,allowedOrigins:[],realtime:false,tickMilliseconds:1000})` returns an unlistened Node server. `parseServerArgs(args)` and `loadServerCampaign(config)` support operator tooling. Imports never listen.

Snapshot is `{format:'ager-romanus-region-save',checksum,state}`. State carries regionVersion 2, clock/conditions/routes/contracts, slot capability **digests**, routines/presence, initialSharedGrain/freight sink, origin `{seed,slots,options,content}`, journal and checkpoints. DB and ordered pack provenance appear **once in origin.content**. City content is restored/frozen after validation. Serialized municipal neighbor aliases must deep-equal the authoritative shared pool before reattachment; conflicting copies are rejected.

`CampaignServer.fromSave(text)` checks SHA-256 checksum, closed versions/schemas, DB, scenario/clocks, topology/capacity, principals/escrow, chronology, physical conservation, deterministic replay and exact municipal journals. To avoid repeating origin playback for byte-identical, already validated authority exports, the process retains a bounded 32-entry set of full SHA-256 snapshot checksums. An exact match reuses that trusted execution evidence; all schema/world/chronology/conservation checks still run. Any changed snapshot byte, including an intermediate history hash, misses the memo and requires full origin replay; cold-process loads always replay. The memo never uses the shorter public state fingerprint and is not serialized. Rehashing forged closed contracts, divergent aliases or counter-adjusted minted stores cannot bypass it. Live `load(token,{save})` validates a candidate before replacement and requires the saved host digest to match the current operator. CLI load deliberately switches campaigns. Original capabilities reconnect; raw capabilities never appear in saves.

`exportReplay(hostToken)` emits `{format:'ager-romanus-region-replay',regionVersion:2,origin,journal,checkpoints,hash}`. Entries `{seq,day,type,slot,data,hash}` order accepted joins/commands/contracts/clock/presence/routine/route operations. Every day explicitly records `advance {days:1}`; routine effects, expiry and arrivals derive inside it. Heartbeats are transport-only; resulting detach events are journaled.

Every thirty days, checkpoint `{day,seq,hash,snapshot}` is retained; the latest eight include base64 raw-DEFLATE compact actual state/maps with command counts, but no credentials, duplicate content or duplicate command logs. These are verification/inspection checkpoints, not account-restoration files. `CampaignServer.playReplay(text)` verifies from the content-bearing origin, regenerating checkpoint bytes and checking each event/final fingerprint. Fast seeking from unchecked checkpoints is deliberately not offered. Unknown events, changed chronology and excessive work fail.

Session randomness/digests and local heartbeat times are outside the simulation fingerprint; occupied slots and recorded presence remain inside. Fingerprints use deterministic authority field order, native SHA-256 truncated to 64 bits, map fingerprints and active DB identity. Duplicate municipal journals are checked separately against replay on restore. Checksums/fingerprints detect corruption/incompatibility, **not authenticity or signatures**. Replay exports redact digests even inside compressed checkpoints, but retain private finances/history; do not publish them.

Keep snapshots/profiles/token files outside the development server's public tree. Existing static-server symlink protections and trusted-tree/TOCTOU limitations remain. City-only replay is not regional history; continue multiplayer using a full regional snapshot.

