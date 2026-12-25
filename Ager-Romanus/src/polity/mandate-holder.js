// The one question about mandates that modules below the desk may ask.
import { personOf } from './state.js';

/** Whoever has instructions from you for an affair, or null. */
export const mandateHolder = (w, affair) => { const m = w.desk.mandates.find(x => x.scope.includes(affair)); return m ? personOf(w, m.to) : null; };
