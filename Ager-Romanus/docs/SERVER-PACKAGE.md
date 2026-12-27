# Ager Romanus operator package

Requires Node 22+ only. The authority is bundled as one ESM file; npm and node_modules are not needed. This is a trusted-LAN tool, not a production Internet service.

In two terminals from this directory:

```
node serve-client.mjs client
node server.mjs --immersive --rules living --slots 2 --realtime --origin http://127.0.0.1:4173
```

Open http://127.0.0.1:4173 in two separate browser sessions, take office, and open Settings → Tabularium → Multiplayer. The source helper binds loopback; for remote LAN browsers, serve **only client/** with your trusted static HTTP host and allow its exact origin on the authority. An explicit `--host 0.0.0.0` enables the authority's LAN listener; never expose it directly to the public Internet.

Modded authority example:

```
node server.mjs --immersive --rules living --mod mods/clayworks.rmod --scenario clay-colony --origin http://127.0.0.1:4173
```

The server defaults to Classic rules; `--immersive` expands the map/content only. Use `--rules living` for Living clients or `--rules classic` for Classic clients; mixed rules are unsupported. Restore full regional snapshots with `--load region.json` without any rules or content overrides.

Import the matching pack into each browser and start a matching local-content campaign before joining. Keep profiles, downloaded host snapshots, replays and credentials **outside client/** and outside every served directory. No secrets or live sessions are included in this archive.

See NETWORK.md for bounded request shapes, restore/replay semantics, caretaker policies and security limits. Players may instead open client/index.html directly for offline single-player without Node. Local road-plan batch construction/undo is unavailable while connected; individual construction remains server-authorized.

The application and bundled libraries retain their software licenses. Separate `0ad-art-LICENSE.txt` and `0ad-audio-LICENSE.txt` notices cover the CC BY-SA 3.0 Wildfire Games assets, not MIT. `ASSET-MANIFEST.json` and `assets/` retain attribution, pinned originals and conversion records; these directories are not needed for runtime asset requests because the client embeds everything but the town and situation recordings, which lie beside it in `client/Ager Romanus sounds.js`. Keep serving only `client/`. The full source archive supplies conversion tooling. Geography notices remain in `geography-LICENSE.txt`.
