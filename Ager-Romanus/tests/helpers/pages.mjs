// The pages of a governed town as text, without a browser: `[name, html]` for each.
import { panelContent } from '../../src/panels.js';
import { REALM_TABS, realmPanel, setRealmTab } from '../../src/realm-ui.js';
import { POLITY_PANELS, polityPanel, pollPanel, phasePanel } from '../../src/polity-ui.js';
import { tenantsPanel } from '../../src/tenants-ui.js';
import { societyPanel } from '../../src/society-ui.js';
import { defenceWatch, animalsPanel, healthPanel } from '../../src/settlement-world-ui.js';
import { neighboursPanel } from '../../src/gate-ui.js';
import { householdPanel, rollPanel } from '../../src/roll-ui.js';
import { storyPanel } from '../../src/settlement-story-ui.js';
import { goalsPanel } from '../../src/lessons-ui.js';
import { supplyPanel } from '../../src/town-supply-ui.js';
import { watchPanel } from '../../src/civic-ui.js';
import { chapterHTML, timelineHTML, inscriptionsHTML, verdict } from '../../src/town-glance.js';
import { getBuildings } from '../../src/sim.js';
import { you } from '../../src/polity/state.js';

const state = () => ({ open: null, all: true, find: '', kind: 'near', face: null, purpose: null });
export function* pages(w) {
  const draw = (name, run) => { const html = run(); return [name, typeof html === 'string' ? html : JSON.stringify(html ?? '')]; };
  for (const name of ['provisions', 'region', 'people', 'chronicle', 'economy', 'resources', 'land']) yield draw(name, () => panelContent(w, name, {}));
  for (const tab of REALM_TABS) { setRealmTab(tab); yield draw(`realm:${tab}`, () => realmPanel(w)); }
  for (const name of POLITY_PANELS) if (name !== 'raid' || w.constitution.raid) yield draw(name, () => polityPanel(w, name, state()));
  yield draw('face', () => polityPanel(w, 'faces', { ...state(), face: w.people.find(p => p.id !== you(w)).id }));
  yield draw('tenants', () => tenantsPanel(w)); yield draw('society', () => societyPanel(w)); yield draw('neighbours', () => neighboursPanel(w)); yield draw('news of the roads', () => defenceWatch(w)); yield draw('animals', () => animalsPanel(w)); yield draw('health', () => healthPanel(w));
  yield draw('story', () => storyPanel(w)); yield draw('goals', () => goalsPanel(w, {}, { lessons: {}, campaigns: {}, guides: {} })); yield draw('supply', () => supplyPanel(w)); yield draw('watch', () => watchPanel(w));
  yield draw('timeline', () => chapterHTML(w) + timelineHTML(w) + inscriptionsHTML(w, getBuildings(w)) + JSON.stringify(verdict(w)));
  yield draw('news', () => w.events.map(x => `${x.title}. ${x.text}`).join('\n')); 
}
/** What a reader sees of it. */
export const words = html => html.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\u0001').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
