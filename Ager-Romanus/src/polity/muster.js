// The men who go to war have names and farms. When a contingent leaves, a handful of its men are remembered: where they
// come from, who asked to be excused, who writes, who does not come back. The rest are a number, as they are in Livy.
import { listed, roll } from '../kernel.js';
import { fit, placeIn } from './state.js';
import { localName } from './people.js';

const NAMED = 8;
const farms = w => w.country.reduce((n, d) => n + d.households.voters + d.households.settlers + d.households.tenants, 0);
/** Men from the farms: two in three of those who go, as far as the farms can give them. */
export const fromFarms = w => w.constitution.muster ? w.constitution.muster.away.reduce((a, b) => a + b, 0) : 0;
function callUp(w, ctx) {
  const men = w.activeLevy, all = farms(w) || 1, want = Math.min(Math.floor(men * 2 / 3), Math.floor(all / 3)), away = w.country.map(d => Math.floor(want * (d.households.voters + d.households.settlers + d.households.tenants) / all));
  w.constitution.muster = { day: w.day, men, away, named: Array.from({ length: Math.min(NAMED, Math.max(3, men >> 3)) }, (_, i) => ({ name: localName(w, 'latin', `soldier-${w.day}-${i}`), from: i % 3 === 2 ? -1 : i % w.country.length, state: 'serving' })), lost: 0 };
  for (const d of w.country) if (away[d.id]) d.mood = fit(d.mood - 3, 0, 100);
  ctx.open('muster', {});
}
/** The share that does not come back in a half-year, in the hundred: war is worse than waiting, and sickness is part of both. */
const risk = w => (w.living?.war ? 9 : 3) + (w.constitution.service < 40 ? 2 : 0);
function news(w, ctx) {
  const m = w.constitution.muster, dead = m.named.filter(s => s.state === 'serving' && roll(w, 'soldier-death', w.day * 16 + m.named.indexOf(s), 100) < risk(w)); if (!dead.length) return;
  for (const s of dead) { s.state = 'dead'; if (s.from >= 0) w.country[s.from].mood = fit(w.country[s.from].mood - 2, 0, 100); }
  const s = dead[0], place = s.from < 0 ? 'the town' : placeIn(w.country[s.from].name); m.lost += dead.length;
  ctx.report('politics', `${s.name} is dead`, `The letter came with a mule-driver. ${s.name}, from ${place}, ${roll(w, 'soldier-how', w.day, 2) ? 'died of a fever in camp' : 'fell in a fight that has no name'}.${dead.length > 1 ? ` So did ${dead.slice(1).map(x => x.name).join(' and ')}.` : ''} His mother has asked who has his cloak.`, 'significant');
  if (s.from >= 0) ctx.open('empty-farm', { soldier: s.name, district: s.from });
}
function home(w, ctx) {
  const m = w.constitution.muster, back = m.named.filter(s => s.state === 'serving'), hurt = back.filter((s, i) => roll(w, 'soldier-hurt', w.day * 16 + i, 6) === 0); w.constitution.muster = null;
  ctx.report('politics', 'The men come home', `Of those whose names you wrote down, ${back.length ? `${listed(back.map(s => s.name))} ${back.length === 1 ? 'is' : 'are'} back${m.lost ? `, and ${m.named.filter(s => s.state === 'dead').map(s => s.name).join(' and ')} ${m.lost === 1 ? 'is' : 'are'} not` : ''}` : 'nobody is back'}.${hurt.length ? ` ${hurt[0].name} walks with a stick.` : ''} They stand in the forum for a while, as if somebody had to dismiss them.`, 'significant');
  if (m.lost && roll(w, 'pay-owed', w.day, 2) === 0) ctx.open('pay-owed', { men: back.length, soldier: (hurt[0] ?? back[0])?.name ?? 'A centurion' });
}
export function musterDay(w, ctx) {
  const m = w.constitution.muster;
  if (!m) { if (w.activeLevy > 0) callUp(w, ctx); return; }
  if (!w.activeLevy) return home(w, ctx);
  if ((w.day - m.day) % 55 === 54) news(w, ctx);
}
export function validateMuster(w, must, record, int) {
  const m = w.constitution.muster; if (m === null) return; record(m, 'day men away named lost');
  must(int(m.day, 0, w.day) && int(m.men, 1, 1e6) && m.away.length === w.country.length && m.named.length <= NAMED && m.named.every(s => typeof s.name === 'string' && int(s.from, -1, 15) && ['serving', 'dead'].includes(s.state)), 'muster');
}
