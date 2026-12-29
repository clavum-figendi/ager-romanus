# Presentation extension API v1

The game exposes a versioned **read-only presentation boundary**, not arbitrary mutable simulation objects. The browser extension manager is reachable at Settings → Advanced → Extensions. No extension is loaded until the player loads one. The Civic ledger, an example with live metrics, cohort rows, a price series and a construction-progress overlay, can be downloaded there as an `.rpanel` file and loaded without recompiling.

## Declarative files

A `.rpanel` is bounded JSON with `id`, `name`, semantic `version`, `apiVersion:1`, `panels`, and `overlays`. No script, HTML, filesystem path, dynamic expression, network URL, or executable import is accepted. Unknown schema fields, prototype paths, unsupported API versions and duplicate IDs are rejected. The loader allows at most 128 KiB per file, eight panels/eight overlays per file and sixteen installed browser packages.

Panels declare named metrics by property path. Optional `aggregate` is `sum`, `mean` or `count`; `field` names the numeric field of a collection. Tables use an existing collection path and explicit columns, capped at 256 displayed rows. Charts use numeric x/y properties of an existing series, capped at 256 samples. All displayed labels and values are escaped.

Overlays read a numeric/boolean field of a visible parcel collection. Increasing numeric thresholds map values to validated six-digit hex colors. Missing data stays neutral. The renderer receives copied cell IDs/colors; applying an overlay never changes the world.

The current public snapshot contains day, public treasury/grain, population, grain price, visible parcel/building data, cohort count/food summaries and selected public series. It deliberately excludes authentication/session data, other administrations, hidden actor intentions, arbitrary content objects and raw mutable authority. Extensions cannot discover omitted fields by path traversal. The caller is responsible for the observation policy used to construct the presentation model.

## Trusted local JavaScript

Developers can instantiate `ExtensionHost({read, dispatch})` and call `registerTrusted({id,name,version,apiVersion,setup})`. The supplied API is:

- `version`: API version number.
- `snapshot()`: recursively frozen structured copy of the provided read model.
- `command(command)`: forwards a frozen copy to the host's ordinary validated-command adapter. This is not authority to bypass the command pipeline.
- `subscribe(callback)`: receives immutable snapshots from `host.publish()` and returns an unsubscribe function. At most sixteen subscriptions per extension.

`setup` may return a disposal function. Failed setup removes its subscriptions. `host.remove(id)` disposes and unregisters an extension; `host.destroy()` removes all. Declarative registration uses the same host via `registerDeclarative`.

**Trusted JavaScript executes with its process/browser privileges. It is not sandboxed.** The game does not fetch, evaluate, or auto-install JavaScript plugins from `.rpanel` or `.rmod` files. Native executable extensions require an explicit trusted-code integration; no permission boundary is implied by this API.

## Tests

`tests/extensions.test.js` checks immutable snapshots, validated command forwarding, dynamic metrics, parcel overlays, invalid paths and executable schema fields, setup cleanup and HTML escaping. `tests/extensions.browser.mjs` opens the real panel, applies an overlay while checking unchanged authoritative hash, and downloads the example file.

The API is independent of the renderer and of core mutation; a future presentation adapter can consume the same descriptor/read-model format. Changing its version is a deliberate compatibility gate rather than silently accepting incompatible extensions.
