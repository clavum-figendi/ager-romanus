// The engines written in Rust (rust/src) travel deflated inside the script, so that one file plays without a network.
import { inflateSync } from 'fflate';

export const bytesOf = text => Uint8Array.fromBase64?.(text) ?? Uint8Array.from(atob(text), c => c.charCodeAt(0));
/**
 * An engine by its text and its `name`. Where WebAssembly has no vectors (Firefox on 32-bit phones) the hosted page has put
 * all of them here built without, before its script.
 */
export const moduleOf = (text, name) => new WebAssembly.Module(inflateSync(bytesOf(globalThis.AGER_PLAIN?.[name] ?? text)));
export const engineOf = (text, name, imports) => new WebAssembly.Instance(moduleOf(text, name), imports).exports;
