// The constitutions say the same thing of many towns. In a build every repeated part is written once and shared; the file
// that people read and edit stays whole.
import { readFile } from 'node:fs/promises';

/** Below this a part costs as much to name as to write out. */
const SHORT = 24;
/** The source of a module that rebuilds `value`, with each object or list that occurs more than once written a single time. */
export function sharedSource(value) {
  const ids = new Map(), parts = [], uses = [], made = [], code = [];
  // An object or list is known by its number, anything else by its own JSON.
  const visit = v => {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    const links = [], inner = x => { const part = visit(x); if (typeof part === 'string') return part; links.push(part); return `\0${part}\0`; };
    const text = Array.isArray(v) ? `[${v.map(inner)}]` : `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}:${inner(x)}`)}}`;
    if (!ids.has(text)) { ids.set(text, parts.length); parts.push(text); uses.push(0); for (const link of links) uses[link]++; }
    return ids.get(text);
  };
  const root = visit(value);
  // A part always has a higher number than what it holds.
  for (const [id, text] of parts.entries()) {
    const whole = text.replace(/\0(\d+)\0/g, (_, n) => made[n]), share = uses[id] > 1 && whole.length > SHORT;
    if (share) code.push(`const p${id}=${whole};`); made.push(share ? `p${id}` : whole);
  }
  return `${code.join('\n')}\nexport default ${typeof root === 'number' ? made[root] : root};\n`;
}
/** For esbuild: the constitutions in that form. */
export const sharedJson = { name: 'shared-json', setup(b) { b.onLoad({ filter: /[\\/]content[\\/]constitutions[\\/]constitutions\.json$/ }, async ({ path }) => ({ contents: sharedSource(JSON.parse(await readFile(path, 'utf8'))), loader: 'js' })); } };
