// Orders the magistrate gives in person (civicRevision 'civic-v5'): on the wall, at the gate, on the quay and abroad.
import { WALL_ORDER, wall } from './battle.js';
import { DEAL_ORDER, AUDIENCE_ORDER, deal, audience } from './callers.js';
import { go, act, home, away } from './visit.js';

const ORDERS = Object.freeze({ [WALL_ORDER]: wall, [DEAL_ORDER]: deal, [AUDIENCE_ORDER]: audience, 'visit.go': go, 'visit.act': act, 'visit.home': home });
/** Nobody can be in two places. */
const HERE = new Set([WALL_ORDER, DEAL_ORDER, AUDIENCE_ORDER, 'games.open', 'games.close', 'civic.speech']);
export const isVenture = type => Object.hasOwn(ORDERS, type);
export const ventureSyntax = c => ORDERS[c.type].syntax(c);
export const ventureIssue = (w, c) => HERE.has(c.type) && away(w) ? 'You are away from the town.' : isVenture(c.type) ? ORDERS[c.type].issue(w, c) : '';
export const runVenture = (w, c, ctx) => ORDERS[c.type].run(w, c, ctx);
