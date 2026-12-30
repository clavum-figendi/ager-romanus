// Giving the games: the programme, the purse, the benches, and then the race itself or an afternoon at the play.
import { tally } from './number-words.js';
import { GAMES_ORDER, PALM_ORDER, SHOWS, GRANT, BREAD, aimedAt, gamesQuote, gamesIssue, gamesDuty, lastPlay, palms, playsFor, hasGames } from './games.js';
import { REPERTOIRE, TURNS, playOf, turnOf } from './repertoire.js';
import { runRace, teamCards } from './race-ui.js';
import { runPlay } from './play-ui.js';
import { POSTERS } from './stage-plates.js';
import { landscapeOf, anyField } from './stage/landscape.js';
import { townSeen } from './stage/town-seen.js';
import { stagePlan } from './stage-plan.js';
import { ico } from './icons.js';
import { escapeHTML as e, number as n } from './view.js';
import { keyedRandom } from './kernel.js';
import { getBuildings } from './content.js';
import { disc, tuckPassages } from './surety.js';

const year = w => w.startYearBCE - Math.floor(w.day / 360), signed = v => v > 0 ? '+' + v : v < 0 ? '−' + -v : '0';
const PACE = { easy: .955, normal: .985, hard: 1.015 };
const COLOURS = [['White', '#efe8d6'], ['Red', '#c4442f'], ['Ochre', '#d8a13d'], ['Umber', '#8a6a55']];
const SOURCE = disc('partly', `<p>The charter of Urso, a colony of 44 BCE, tells each of its two magistrates to give a show for Jupiter, Juno and Minerva, to spend at least 2,000 sesterces of his own on it, and not to take more than 2,000 from the town (chapter 70). It names the circus and the forum as places for games (71) and keeps seats for the town council (125–127). Livy dates the starting stalls at Rome to 329 BCE (8.20) and the eggs that count the circuits to 174 (41.27). White and red are the oldest colours (Tertullian, <i>On the Shows</i> 9).</p><p>One coin here stands for ten sesterces. That every town had this duty, two centuries early in some, and what it does to a vote, are rules of this game. The course outside the walls is a reconstruction.</p>`);

/** The line on the goals card, and the state of the duty. */
export function gamesLink(w) {
  const duty = gamesDuty(w);
  if (!duty || duty.given || duty.due < w.day) return '';
  return `<button class="story-link" data-action="games" aria-haspopup="dialog">${ico('quadriga', 20)}The games are owed <b>${duty.due - w.day} d</b></button>`;
}
/** What the Council page says about the games. */
export function gamesCard(w) {
  if (!hasGames(w)) return '';
  const duty = gamesDuty(w), won = palms(w);
  return `<section class="stage-invite"><img src="${POSTERS.circus}" alt=""><div><h3>The games</h3><p>${duty ? duty.given ? 'You have given your games this term.' : `Your office owes the town a show for Jupiter, Juno and Minerva within ${tally(Math.max(0, duty.due - w.day), 'days')}.` : w.constitution && w.authority.spend ? 'Nobody requires them of you here. A magistrate who gives them pays most of it himself, and is remembered for it.' : 'Only the magistrate in office gives the games.'}${won ? ` Your colours have won ${won === 1 ? 'one palm' : won + ' palms'}.` : ''}</p>
   ${w.authority.spend ? `<button class="act primary" data-action="games">${ico('quadriga', 24)}<span>Plan the games</span></button>` : ''}</div></section>`;
}
export function showGames(w, { issue, settings, sound, onDone, host = null }) {
  const d = stagePlan('games'), c = { type: GAMES_ORDER, show: 'circus', purse: 0, grant: w.treasury > 900, bread: false }, race = { team: 'rosea', colour: 1, laps: 3 };
  // What the town has not seen yet comes first.
  const seen = new Set(w.journal.filter(x => x.command.type === GAMES_ORDER).map(x => x.command.play)), choose = show => { const list = show === 'circus' ? [] : playsFor(w, show); if (list.length) c.play = (list.find(p => !seen.has(p.id)) ?? list[0]).id; else delete c.play; };
  const paint = () => {
    const q = gamesQuote(w, c), why = gamesIssue(w, c), duty = gamesDuty(w), chosen = playOf(c.play);
    d.innerHTML = `<header><div><p class="stage-kicker">Ludi · ${year(w)} BCE</p><h2>Give the games</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header>
     <p class="lead">${duty && !duty.given ? `You owe the town a show within ${tally(duty.due - w.day, 'days')}, before the vote. ` : ''}The charter is plain: your own purse opens first, and the town adds no more than ${tally(GRANT, 'coins')}.</p>
     <div class="shows">${Object.entries(SHOWS).map(([id, s]) => `<label class="show"><input type="radio" name="show" value="${id}" ${id === c.show ? 'checked' : ''}><img src="${POSTERS[id]}" alt=""><span><b>${e(s.name)}</b><i>${e(s.latin)}</i><small>${e(s.text)}</small></span></label>`).join('')}</div>
     <div class="terms"><fieldset><legend>From your family’s purse</legend><div class="colours">${q.show.purses.map((p, i) => `<label class="chip"><input type="radio" name="purse" value="${i}" ${i === c.purse ? 'checked' : ''}><span>${n(p)}<small>${['What the law asks', 'A handsome show', 'They will talk for years'][i]}</small></span></label>`).join('')}</div></fieldset>
      <fieldset><legend>And besides</legend><label class="check"><input type="checkbox" name="grant" ${c.grant ? 'checked' : ''}> ${tally(GRANT, 'coins')} from the town</label><label class="check"><input type="checkbox" name="bread" ${c.bread ? 'checked' : ''}> Bread for the benches · ${BREAD} grain</label><small>Benches: ${q.timber} timber</small></fieldset></div>
     ${chosen ? `<fieldset class="bill"><legend>What the players can give</legend><div class="colours">${playsFor(w, c.show).map(p => `<label class="chip"><input type="radio" name="play" value="${p.id}" ${p === chosen ? 'checked' : ''}><span>${e(p.english)}<small>${e(p.author)} · ${e(p.when)}${seen.has(p.id) ? ' · seen here' : ''}</small></span></label>`).join('')}</div>
      <p class="fine"><b${chosen.greek ? ' lang="grc"' : ' lang="la"'} translate="no">${e(chosen.title)}</b> · <span>${e(chosen.note)}</span></p></fieldset>` : ''}
     ${c.show === 'circus' ? `<div class="stable"><fieldset><legend>Your horses</legend>${teamCards(race.team)}</fieldset><fieldset><legend>Your colour</legend><div class="colours">${COLOURS.map(([name, hue], i) => `<label class="colour"><input type="radio" name="colour" value="${i}" ${i === race.colour ? 'checked' : ''}><span style="--hue:${hue}">${name}</span></label>`).join('')}</div>
      <legend>The distance</legend><div class="colours">${[[3, 'Three circuits'], [7, 'Seven, as at Rome']].map(([l, t]) => `<label class="colour"><input type="radio" name="laps" value="${l}" ${l === race.laps ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset></div>` : ''}
     <p class="worth">${[['Households', q.people], ['Council', q.council], ['Priests', q.gods]].map(([t, v]) => `<span>${t} <b>${signed(v)}</b></span>`).join('')}${c.show === 'circus' ? '<span>A win <b>+4</b> households</span>' : ''}</p>
     ${why ? `<p class="refusal" role="alert">${e(why)}</p>` : ''}
     <div class="stage-choices">${c.show === 'circus' ? `<button class="cta" data-go="ride" ${why ? `disabled title="${e(why)}"` : ''}>${ico('quadriga', 24)} Take the reins</button><button data-go="watch" ${why ? `disabled title="${e(why)}"` : ''}>${ico('sella', 22)} Preside from the tribunal</button>` : `<button class="cta" data-go="play" ${why ? `disabled title="${e(why)}"` : ''}>${ico('festival', 24)} Give the play</button>`}</div>${SOURCE}`; tuckPassages(d);
  };
  d.addEventListener('change', ({ target: t }) => {
    if (t.name === 'show') { c.show = t.value; c.purse = Math.min(c.purse, 2); choose(c.show); } else if (t.name === 'play') c.play = t.value; else if (t.name === 'purse') c.purse = +t.value; else if (t.name === 'grant' || t.name === 'bread') c[t.name] = t.checked; else if (t.name === 'team') race.team = t.value; else race[t.name] = +t.value;
    const top = d.scrollTop, sel = `[name="${t.name}"]${t.type === 'radio' ? `[value="${t.value}"]` : ''}`; paint(); d.scrollTop = top; d.querySelector(sel)?.focus({ preventScroll: true });
  });
  d.addEventListener('click', async ev => {
    if (ev.target.closest('[data-x]')) return d.close();
    const go = ev.target.closest('[data-go]')?.dataset.go;
    if (!go) return;
    if (!issue({ ...c }).ok) return paint();
    d.close();
    if (go === 'play') { const given = { ...lastPlay(w), aimed: aimedAt(w, w.day) }; await runPlay(w, given, { settings, sound, host }); return afterPlay(given, onDone); }
    const { place } = await runRace({ seed: keyedRandom(w.seed, 'games', w.day), ...race, ride: go === 'ride', place: { ...landscapeOf(w), town: townSeen(w, getBuildings(w)) }, eggs: year(w) <= 174, pace: PACE[w.options.difficulty] ?? PACE.normal, settings, reduced: settings.reducedMotion, sound, title: `Games at ${w.content.scenarios[w.options.scenario]?.name ?? 'the town'}` });
    issue({ type: PALM_ORDER, place });
    onDone?.();
  });
  paint(); d.showModal();
}
/** An afternoon at the theatre, told by how it went. */
function afterPlay({ play, turn, aimed }, onDone) {
  const d = stagePlan('played'), [heading, story] = TURNS[turn];
  d.innerHTML = `<img class="played-art" src="${POSTERS[play.kind]}" alt=""><p class="stage-kicker"><span translate="no">${e(play.genre)}</span> · <span>${e(play.english)}</span></p><h2>${e(heading)}</h2>
   <p>${e(story.replace('{who}', aimed))}</p><p class="fine">${e(play.note)}</p>
   <div class="stage-choices"><button class="cta" data-x>${ico('laurel', 22)} Thank the players</button></div>`; tuckPassages(d);
  d.addEventListener('click', ev => { if (ev.target.closest('[data-x]')) d.close(); });
  d.addEventListener('close', () => onDone?.());
  d.showModal();
}
/** Any play of the repertoire for its own sake, from the title page. `back` returns to the other pastimes. */
export function showFreePlay({ settings, sound, back }) {
  const d = stagePlan('games free'); let chosen = REPERTOIRE[Math.floor(Math.random() * REPERTOIRE.length)];
  const paint = () => {
    d.innerHTML = `<header><div><p class="stage-kicker">Ludi scaenici</p><h2>An afternoon at the play</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header>
    <img class="played-art" src="${POSTERS[chosen.kind]}" alt=""><p class="lead">Real plays, with a line or two of each in its own words. How the afternoon goes is up to the benches.</p>
    ${[['Comedies', 'comedy'], ['Tragedies', 'tragedy']].map(([title, kind]) => `<fieldset class="bill"><legend>${title}</legend><div class="colours">${REPERTOIRE.filter(p => p.kind === kind).map(p => `<label class="chip"><input type="radio" name="play" value="${p.id}" ${p === chosen ? 'checked' : ''}><span>${e(p.english)}<small>${e(p.author)} · ${e(p.when)}</small></span></label>`).join('')}</div></fieldset>`).join('')}
    <p class="fine"><b${chosen.greek ? ' lang="grc"' : ' lang="la"'} translate="no">${e(chosen.title)}</b> · <span>${e(chosen.note)}</span></p>
    <div class="stage-choices"><button class="cta" data-go>${ico('festival', 24)} Take a seat</button><button data-back>Other pastimes</button></div>`; tuckPassages(d);
  };
  d.addEventListener('change', ({ target: t }) => { chosen = playOf(t.value); const top = d.scrollTop, lists = [...d.querySelectorAll('.colours')].map(x => x.scrollTop); paint(); d.scrollTop = top; d.querySelectorAll('.colours').forEach((x, i) => { x.scrollTop = lists[i]; }); d.querySelector(`[value="${chosen.id}"]`).focus({ preventScroll: true }); });
  d.addEventListener('click', async ev => {
    if (ev.target.closest('[data-x]')) return d.close();
    if (ev.target.closest('[data-back]')) { d.close(); return back(); }
    if (!ev.target.closest('[data-go]')) return;
    d.close(); const given = { play: chosen, turn: turnOf(Math.floor(Math.random() * 1e9), 0, chosen.id), aimed: 'one of the councillors' };
    await runPlay(null, given, { settings, sound }); afterPlay(given, () => showFreePlay({ settings, sound, back }));
  });
  paint(); d.showModal(); const label = d.querySelector(':checked').closest('label'), list = label.parentElement; list.scrollTop = label.offsetTop - list.offsetTop;
}
/** A race for its own sake, from the title page. `back` returns to the other pastimes. */
export function showFreeRace({ settings, sound, back }) {
  const d = stagePlan('games free'), race = { team: 'rosea', colour: 1, laps: 3 };
  let level = 'normal';
  const paint = () => {
    d.innerHTML = `<header><div><p class="stage-kicker">Ludi circenses</p><h2>A day at the races</h2></div><button class="stage-close" data-x aria-label="Close">${ico('close', 24)}</button></header>
    <img class="played-art" src="${POSTERS.circus}" alt=""><p class="lead">Four teams race round a bank of earth with three posts at either end.</p>
    <div class="stable"><fieldset><legend>Your horses</legend>${teamCards(race.team)}</fieldset><fieldset><legend>Your colour</legend><div class="colours">${COLOURS.map(([name, hue], i) => `<label class="colour"><input type="radio" name="colour" value="${i}" ${i === race.colour ? 'checked' : ''}><span style="--hue:${hue}">${name}</span></label>`).join('')}</div>
    <legend>The distance</legend><div class="colours">${[[3, 'Three circuits'], [7, 'Seven, as at Rome']].map(([l, t]) => `<label class="colour"><input type="radio" name="laps" value="${l}" ${l === race.laps ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
    <legend>The other drivers</legend><div class="colours">${[['easy', 'Town boys'], ['normal', 'Hired men'], ['hard', 'Men from Rome']].map(([l, t]) => `<label class="colour"><input type="radio" name="level" value="${l}" ${l === level ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset></div>
    <div class="stage-choices"><button class="cta" data-go>${ico('quadriga', 24)} To the rope</button><button data-back>Other pastimes</button></div>${SOURCE}`;
  };
  d.addEventListener('change', ({ target: t }) => { if (t.name === 'level') level = t.value; else race[t.name] = t.name === 'team' ? t.value : +t.value; });
  d.addEventListener('click', async ev => {
    if (ev.target.closest('[data-x]')) return d.close();
    if (ev.target.closest('[data-back]')) { d.close(); return back(); }
    if (!ev.target.closest('[data-go]')) return;
    d.close();
    await runRace({ seed: Math.floor(Math.random() * 1e9), ...race, pace: PACE[level], place: anyField(), settings, reduced: settings.reducedMotion, sound, title: 'A day at the races' });
    showFreeRace({ settings, sound, back });
  });
  paint(); d.showModal();
}
