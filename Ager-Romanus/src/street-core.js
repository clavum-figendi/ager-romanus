// Shared within each realm. The character worker needs no town or media imports.
import { engineOf } from './engine.js';
import bytes from './wasm/street.js';

let engine;
export const streetCore = () => engine ??= engineOf(bytes, 'street');
