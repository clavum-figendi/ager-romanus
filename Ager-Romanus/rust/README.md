# Ager Romanus — Rust core

Current civic v7 campaigns use a Rust clock and calculations over a JavaScript host. See [Civic v7 in WebAssembly](../docs/CIVIC-WASM.md) for scope, builds and performance.

## Earlier rulesets

A byte-identical Rust port of the deterministic simulation (`src/sim.js`, its dependencies including the Towns & trades rulesets, and the frozen simulation-2 rules).

- `ager-core` is the library.
- `ager-cli` is the native `ager` command line.
- `ager-wasm` is the WebAssembly module the browser can use (*Settings → Advanced → Rust clock*).

```
npm run build:rust                    # from the repository root
rust/target/release/ager --help
npm run conformance:rust              # verify parity against the JavaScript core
```

Architecture, the C ABI and measurements: `docs/RUST-1.12.md`. The Towns & trades port: `docs/RUST-1.17.md`.
