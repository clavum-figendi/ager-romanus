// The driver's clock keeps the same fixed steps whether or not the last picture has finished.
// Sample just before any change of reins so that a short press between frames is still felt.
import { step, STEP } from './race-model.js';

export function raceClock(race, held, ride, start) {
  let last = start, rest = 0;
  return {
    advance(now) {
      if (!Number.isFinite(now) || now <= last || race.over) return;
      // A stall must not carry a team round a bend before the driver can react.
      rest += Math.min(.5, (now - last) / 1000);
      last = now;
      const hands = ride ? { steer: Number(held.has('right')) - Number(held.has('left')), urge: held.has('up'), rein: held.has('down') } : { auto: true };
      while (rest + 1e-12 >= STEP) { step(race, hands); rest -= STEP; }
    },
    // Keep any fraction of a step earned before the pause. No part of the pause is driven.
    resume(now) { last = now; }
  };
}
