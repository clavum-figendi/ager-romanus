import {withOwnedParcels,touchBuilt} from './built.js';
import { tally } from './number-words.js';
import { beginTour } from './town-tour.js';
import {STORY_LIMIT,storyClock,storyFor} from './embassies.js';
import {showStory,storyLink} from './embassy-ui.js';
import {hasGames} from './games.js';
import { battleLinks, battleLive, battleOrder, runBattle } from './battle-ui.js';
import { atTheWall } from './battle.js';
import { runAbroad } from './abroad-ui.js';
import { bargain, receive, gateButtons, neighboursPanel, abroadLink, journey } from './gate-ui.js';
import {showGames,gamesLink,gamesCard} from './games-ui.js';
import {showChallenge} from './board-ui.js';
import {runContio,contioLink,contioCard} from './contio-ui.js';
import {removableWork} from './sim.js';
import {housingLens} from './settlement-ui.js';
import {bindWalkStick} from './walk-stick.js';
import { guardBack } from './back-button.js';
import { canKeep, dropGame, keepGame } from './kept-game.js';
import { leaveScene } from './stage/layer.js';
import {electionForecast} from './society.js';
import {townCoordinates} from './country-relief.js';
import {householdPanel,rollPanel,forecast as grainForecast} from './roll-ui.js';
import {petitionChoices, petitionData, petitionOrder, petitionWay} from './petition-ui.js';
import {openWeather,skyName} from './weather-office.js';
import {weatherVeil} from './weather-veil.js';
import {officeAdvice} from './office-advice.js';
import {canTend,wetCells,wetColors} from './furrows.js';
import {localDay,windNames} from './local-weather.js';
import {canSignal,signalCells} from './signals.js';
import {openSignals} from './signal-ui.js';
import {openWater} from './water-ui.js';
import {waterAvailable} from './water-service.js';
import {openFair} from './market-ui.js';
import {canFair} from './market-day.js';
import {openWatch,watchAvailable} from './watch-ui.js';
// Ager Romanus browser client.
// The client is a view and command surface over the deterministic simulation
// (sim.js). Nothing here owns authoritative state: every change goes through
// command()/validateCommand(), the shared server, or portable-file loaders.
import {openFields} from './field-office.js';
import {mountDispatch,quickPurchase} from './dispatch.js';
import { createInquest, inquestBanner } from './inquest.js';
import { LYING, PHONE, SHEETS, installMobileHUD } from './mobile-hud.js';
import {appointed,hearing} from './civic-year.js';
import {latitudeOf} from './scene-scale.js';
import {DAY_SHARE,DAY_SECONDS,romanHour} from './roman-day.js';
import {moonOf,moonIcon} from './moon.js';
import {workBefore} from './walk-path.js';
import {doorBefore, interiorPlan, ownHouse, hourNumber} from './interior-plan.js';
import { booked, clockHTML, completed, elapsedOrder, livePage, partName, phaseAt, readingRate, solarPhase } from './business-clock.js';
import { firstFree, orders as deskOrders, petitionsToYou } from './polity/desk.js';
import { openingVista } from './opening-vista.js';
import { makeOpening } from './opening-world.js';
import { deepFreeze } from './content.js';
import {cityEncounter,contactStep} from './encounter.js';
import {alarmText} from './military-picture.js';
import {territoryTravellers} from './travellers.js';
import {SICILY_ID,SICILY_PACK,provincialContent,provincialDuty} from './provincial-scenario.js';
import {canonicalHash,lower,upper} from './kernel.js';
import {hearOffer, marketLink} from './seal-ui.js';
import {sealView, sealPhase} from './polity/seal.js';
import { hearingDue, hearingView, HEARING_INTERVAL } from './polity/hearing.js';
import { sceneAfter } from './polity/private-matters.js';
import { hearingLink, showHearing } from './hearing-ui.js';
import {showCampaignBriefing} from './campaign-briefing.js';
import { prepareCountry } from './hinterland-geo.js';
import {campaignPainting, settingPicture} from './campaign-art.js';
import {frontierContent} from './frontier-cities.js';
import { BUCKET_CHAIN, HAZARD_REVISION, fireRisk, guardSites } from './fire.js';
import {ECONOMY_REVISION, ECONOMY_FUND} from './frontier-economy.js';
import { removalWarning } from './town-supply-ui.js';
import {economyPanel,bindEconomyForms} from './frontier-economy-ui.js';
import {GOVERNANCE_REVISION, institutionalProfile} from './republican-governance.js';
import {POPULATION_REVISION} from './legal-population.js';
import {provincialBriefing} from './provincial-ui.js';
import {FISCAL_REVISION,budgetLine,fiscalOutlook,deadlineCost} from './civic-costs.js';
import {newCampaignRuleOptions,newContracts} from './contracts.js';
import { createWorld, inspectQueue, inspectionPending, validateCommand, stateHash, saveWorld, loadWorld, exportReplay, playReplay, getBuildings, getContent, NUNDINAE, ERRANDS, benefaction, benefactionCost } from './sim.js';
import { LocalRecovery } from './local-recovery.js';
import { Renderer, cachedBuildingPreview, createBuildingPreviewAsync } from './scene-renderer.js';
import { bundledContent } from './bundled-content.js';
import { expandedContent } from './expansion.js';
import { buildingPreview } from './building-previews.js';
import { civicSpriteURL, cardArtURL, sceneArtURL } from './city-sprites.js';
import { CITY_MEDIA } from './city-media.js';
import { SOUNDS, MUSIC, eventCue, districtClip, countryClip, ruralSounds } from './city-sounds.js';
import { streetMusic } from './music-plan.js';
import { basis, tuckPassages } from './surety.js';
import { bare } from './citations.js';
import { earshot, streetSources } from './sound-routing.js';
import { situationsOf } from './situations.js';
import { nextPoll } from './polity/government.js';
import { skyOf, pavedStreets } from './scene-model.js';
import { Soundscape, lacksVorbis } from './audio.js';
import { StreetVoices } from './street-voices.js';
import { saying } from './street-talk.js';
import { currentLanguage, latinNames, setLanguage, setLatinNames, translate } from './localization.js';
import { languages, languageOptions, speakerOf } from './languages.js';
import { ahead, civil, yearLabel } from './civil-calendar.js';
import { dateLinesOf, dateUnder } from './date-lines.js';
import { dateLabel as calendarDate, fullDate, season, number as n, escapeHTML as e, shown as readable, prose, whereabouts, foodSummary, dayLabel, passedOver, seatOf, outOfOffice, votePrognosis, familyOf, errandsOf, errandName } from './view.js';
import { panelContent } from './panels.js';
import { HISTORY, historyFor } from './history.js';
import { exportObject, loadObject, exportWorld, loadWorldPackage } from './portable.js';
import { RemoteSession, networkPanel } from './network-client.js';
import { ExtensionController } from './extension-controller.js';
import { ContentController } from './content-ui.js';
import { societyPanel, bindSocietyForms, commandFromFields } from './society-ui.js';
import { assetImageURL } from './asset-view.js';
import { EditorController } from './world-editor-ui.js';
import { constructionGroups, parcelStatus, cityDiagnostics, CityMinimap } from './city-ui.js';
import { canUndoRoad, planRoad } from './construction-planner.js';
import { RoadInput } from './road-input.js';
import { thanks } from './plans-ui.js';
import { worksImpact, isServiceWork, roadBenefit, siteCheck, siteSearch, WorksPlacement, WORKS_COLORS } from './works-impact.js';
import { PARTS_OF_PAGE, STATIONS, openedBy, stationNow, tapsOf, waitsForTime } from './first-days.js';
import { isFirstDays } from './lesson-seeds.js';
import { firstDaysStill, storyOver } from './polity/first-days.js';
import { chapterOf, hintFor, showable, stepNow } from './hints.js';
import { back, said, tap } from './taps.js';
import { Spotlight } from './spotlight.js';
import { LEVELS, endingHTML, levelOf, levelsHTML, stakesLines } from './hints-ui.js';
import { pickTile as canvasPick } from './renderer.js';
import { bindLogisticsForms, logisticsCommandFromFields } from './logistics-ui.js';
import { publicProjectsPanel, publicProjectInspector, bindConstructionForms } from './construction-ui.js';
import { HinterlandView } from './hinterland-view.js';
import { WAYSIDE, parcelFacts, placementBenefit } from './parcel-info.js';
import { StreetNews } from './street-news.js';
import { happeningNear, ruleOf } from './happenings.js';
import { answersHTML } from './answer-ui.js';
import { answersSince } from './polity/answers.js';
import { faceHTML, paintFaces, schedulePortraits } from './face-picture.js';
import { createVisit } from './visit-ui.js';
import { WorldMatters } from './world-matters.js';
import { controlBoxes, footed, overlaps, spareLandmark, unchanged, within } from './map-chrome.js';
import { createWalkabout } from './walkabout-ui.js';
import { createRounds } from './rounds-ui.js';
import { coramLive, runCoram } from './coram-ui.js';
import { atDoor, sceneOf as coramScene, waiting as callersWaiting } from './coram.js';
import { raidStage } from './polity/raids.js';
import { newsSince, headline, forecast, seasonalOutlook, priority, roomAdvice, ownerPlots } from './town-feedback.js';
import { flowSnapshot, flowReport } from './flows.js';
import { sampleSeries, sparkline, trendStrip, needsNow, needsHTML, chapterHTML, timelineHTML, moveSnapshot, moved, standingHTML, standingAnswers, rivalsHTML, inscriptionsHTML } from './town-glance.js';
import { colleagueOf } from './house.js';
import { createCards } from './about-ui.js';
import { LOOSE_PAGES, REPLACED, TAB_GROUPS, TOWN_HUBS, hubsOf, titleOf } from './pages.js';
import { changedHTML, fillTerms, stockHTML } from './outcome-ui.js';
import { since, snapshot } from './outcome.js';
import { linkWords } from './about-words.js';
import { TraceMarks, traceSpot } from './traces-ui.js';
import { traceIcon } from './about.js';
import { traceOf, traces } from './traces.js';
import * as asks from './polity/asking.js';
import { POLITY_PANELS, fatePanel, rememberedPanel, leavingPanel, counsel, steward, officeLine, phasePanel, pollPanel, pollSteps, polityPanel, districtHTML } from './polity-ui.js';
import { governed, decrees, state as polity, CONSTITUTION_REVISION, PURPOSES } from './polity/index.js';
import { placesToGo, arrived } from './visit.js';
import { visitDestination } from './visit-destination.js';
import { foundingCeremony } from './founding-ui.js';
import { IMAGINED_SPAN, imagined, LAND_REVISION } from './founding.js';
import { LESSONS, lessonOf, campaignGoals, closingDay } from './lessons.js';
import { firstDaysWorld, lessonWorld } from './lesson-worlds.js';
import { RELEASE } from './credits.js';
import { closeTerm, PROGRESS_KEY, readProgress, campaignKey, ladderHTML, goalsFor, goalsCard, goalsPanel } from './lessons-ui.js';
import { inspectorHTML, bindHinterlandInspector } from './hinterland-ui.js';
import { hamletSpot, hinterlandModel } from './hinterland-model.js';
import { atlasBounds } from './atlas-view.js';
import { RegionalView } from './regional-view.js';
import { atlasPlace, placeForWorld } from './atlas-data.js';
import { civilopediaPanel, CivilopediaHints } from './civilopedia-ui.js';
import { ico, workIcon } from './icons.js';
import { doneWords } from './done-words.js';
import { magistrates, mandates, pledgeOrder, pledgeStatus } from './mandates.js';
import { SETTLEMENT_REVISION } from './settlement.js';
import { GENERATED_SCENARIO } from './settlement-catalog.js';
import { storyPanel } from './settlement-story-ui.js';
import { animalsPanel, healthPanel, defenceWatch, shown } from './settlement-world-ui.js';
import { realmPanel, setRealmTab, realmTab, setRealmPlan, realmPlanCommand } from './realm-ui.js';
import { tenantsPanel } from './tenants-ui.js';
import { PLATES, plateFor } from './plates.js';
import { shopCard, shopsPanel } from './shops-ui.js';
import { askInstead, refusal, shut } from './ask-instead.js';
import { signHeadings } from './heading-signs.js';
import { SIGNS } from './signs.js';
import { parcelIcon, parcelName } from './parcel-name.js';
import { openLand } from './land-ui.js';
import { shopAt } from './polity/shops.js';
import { comfortCells, COMFORT_LEGEND, houseComfort, eraNote, tradesPanel, groundFacts, drainButton, groundCells, GROUND_LEGEND } from './settlement-ui.js';
import { panelHero, yearReport } from './panel-visuals.js';
import { titleMapSVG, PLACES, PITCH, placeOf } from './title-map.js';
import { TOWNS, openingTerms, peoplesOf } from './towns.js';
import { dressOf } from './gate-scenes.js';
import { bindGallery, showTowns } from './town-gallery.js';
import { browseYears, openings, openingPicture } from './openings-ui.js';
import { EMPORIA, listedMarket, marketOf } from './realm.js';
import { kilometres, sailingDays, portAt } from './sea-lanes.js';
/** Distant markets under the names the atlas gives their towns. */
const EMPORIUM_PLACES = { Carthage: 'Carthago', Rhodes: 'Rhodos', Syracuse: 'Syracusae', Gades: 'Gadeira', Athens: 'Athenae' };
import { mirror, restoreMirror } from './storage-mirror.js';
import { shelf } from './save-shelf.js';
import { backgroundReady, inBackground } from './background-client.js';
import { rehearse } from './combat.js';
import { loadRelief } from './colony-relief.js';
import { loadLandform } from './landform.js';
import { LandNames } from './land-names.js';
import { bordersOf } from './border-villages.js';
import { dignitas, CHRONICLE, CHRONICLE_REVISION, deedsFor, deedProgress } from './living.js';
import { almanacDate, almanacForWorld } from './almanac.js';
import { campaignEvidence } from './evidence-ui.js';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const STORAGE = 'ager-romanus.save.v1', SETTINGS = 'ager-romanus.settings.v1';
import {dayRate,paces,FestivalDiary} from './quiet-town.js';
import { keptFeast } from './feasts.js';
import {lastPoll} from './election-day.js';
import {dedication,dedicationAt} from './town-fates.js';
import {comitiaPanel,comitiaSteps} from './election-day-ui.js';
let diary = new FestivalDiary();
const SPEEDS = [1, 2, 5, 20, 80];

// Download names follow the town: Cosa-day-90.rsave, Ostia.rworld, Agyrium-day-12.rreplay.
// Election day: the step of the reading now shown, and the day of the last poll already seen.
let comitiaStep = 0, comitiaSeen = 0;
const townName = () => placeForWorld(world)?.name || imagined(world.options)?.place || getContent(world).scenarios[world.options.scenario]?.name.split(/ · |,/)[0] || 'the town';
const fileStem = () => (placeForWorld(world)?.name || getContent(world).scenarios[world.options.scenario]?.name.split(/ · |,/)[0] || 'Settlement').replace(/[^A-Za-z0-9-]+/g, '-');
// The monthly trend lines are the player's view, not the world's: they are kept beside the save, so Continue does not
// open on two months of dashes. A list from another campaign is not used, nor a point later than the save.
const TRENDS = 'ager-romanus.trends.v1';
function keepSeries() { try { localStorage.setItem(TRENDS, JSON.stringify({ campaign: campaignKey(world), series })); } catch { /* storage unavailable */ } }
function keptSeries(w) { try { const kept = JSON.parse(stored(TRENDS)); return kept?.campaign === campaignKey(w) && Array.isArray(kept.series) && kept.series.every(p => Number.isFinite(p?.day)) ? kept.series.filter(p => p.day <= w.day) : []; } catch { return []; } }
function stored(key) { try { return localStorage.getItem(key); } catch { return null; } }
function readSettings() { try { return JSON.parse(stored(SETTINGS)) || {}; } catch { return {}; } }
installMobileHUD();
// The maps letter on canvas. Repaint with the real faces on the next visible frame.
// Drawing the hidden atlas here would sample a million points of Latium before a town was even chosen.
Promise.all(['600 16px "Ager Serif"', 'italic 16px "Ager Serif"', '16px "Ager Sans"'].map(face => document.fonts?.load(face))).then(() => {
  rural.draw(); atlas.backgroundKey = null; atlas.invalidate();
}).catch(() => {});
const settings = { audio: true, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, guide: true, fontSize: 15, hoverCards: true, ...readSettings() };
document.body.classList.toggle('hud-folded', !!settings.hudFolded);
document.body.classList.toggle('unmarked', settings.sources === false);
document.documentElement.style.setProperty('--inscription-stone', `url("${CITY_MEDIA['inscription-stone']}")`);
let languageRequest = 0;
async function switchLanguage(code, save = false) {
  const request = ++languageRequest;
  if (!Object.hasOwn(languages, code)) code = 'en';
  let speaker;
  try {
    speaker = await speakerOf(code);
  } catch {
    if (request !== languageRequest) return;
    const select = $('#language-setting');
    if (select) select.value = currentLanguage();
    notify('Could not load this language. Please try again.', true);
    return;
  }
  if (request !== languageRequest) return;
  settings.language = code;
  setLanguage(code, speaker, settings.latin); if (save) keepWhole(); // with the dictionary of this language
  $('#latin-names').checked = latinNames();
  $('#latin-names').disabled = code === 'la';
  if (save) persistSettings();
  updateHUD(true);
  if (started) { updateInspector(); nameRail(); }
  atlas.dirty = true;
  rural.draw?.();
  if (panel === 'settings') {
    renderPanel();
    $('#language-setting')?.focus({ preventScroll: true });
  }
}
setLatinNames(settings.latin);
$('#latin-names').checked = !!settings.latin;
function persistSettings() { try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch { /* storage unavailable */ } }

// ── The game as an app, and the whole of it on this device ──────────────────
// The browser offers to install the hosted page when it sees fit; its offer waits here for the button that takes it up.
let installOffer = null;
function offerInstall(offer) { installOffer = offer; $('#install-app').hidden = !offer; if (panel === 'settings') renderPanel(); }
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); offerInstall(ev); });
addEventListener('appinstalled', () => offerInstall(null));
// An installed game keeps itself whole (kept-game.js), unless the device spares data. In a tab it is for the player to say.
const asApp = matchMedia('(display-mode: standalone)').matches, UNKEPT = `about ${document.documentElement.dataset.weight} MB`;
const keeps = () => canKeep() && (settings.keep ?? (asApp && !navigator.connection?.saveData));
let keptShare = UNKEPT, keepHalted = false;
function showKept(text) { keptShare = text; const out = $('#keep-state'); if (out) out.textContent = text; }
async function keepWhole() {
  if (!keeps()) return;
  const megabytes = bytes => Math.round(bytes / 1e6); keepHalted = false;
  try {
    const first = await keepGame([currentLanguage(), lacksVorbis() && 'mp3', globalThis.AGER_PLAIN && 'plain'], (here, all) => showKept(`${megabytes(here)} of ${megabytes(all)} MB`));
    showKept('Ready'); if (first) notify('The whole game is on this device now. It opens and plays without a network.', false, 'offline');
  } catch (err) {
    if (err.name === 'AbortError') return; // the player, or a newer call, put an end to it
    keepHalted = true; const full = err.name === 'QuotaExceededError';
    if (full) { settings.keep = false; persistSettings(); await dropGame(); showKept(UNKEPT); if (panel === 'settings') renderPanel(); }
    if (full || panel === 'settings') notify(full ? 'There is no room on this device for the whole game.' : 'The network does not answer. The rest is fetched when it does.', true);
  }
}
// What was cut short goes on when there is a network again, or when somebody looks at the page again.
for (const [target, type] of [[window, 'online'], [document, 'visibilitychange']]) target.addEventListener(type, () => { if (keepHalted && !document.hidden) keepWhole(); });

// Shortcuts are presentation preferences, never campaign or replay state.
const KEY_COMMANDS = {
  pause: ['Pause', 'Space'], works: ['Build', 'b'], lenses: ['Map lenses', 'v'], photo: ['Picture mode', 'p'], walk: ['Walk the streets', 'f'],
  region: ['Region', 'r'], realm: ['Trade & neighbours', 'm'], day: ['The day', 'd'], council: ['The desk', 'c'], people: ['People', 'h'], chronicle: ['Books', 'j'],
  history: ['Compendium', 'l'], almanac: ['Farmer’s year', 'a'], goals: ['Goals', 'g'],
  'zoom-in': ['Zoom in', '='], 'zoom-out': ['Zoom out', '-'], home: ['Whole map', 'Home'],
  'speed-1': ['Slow calendar', '1'], 'speed-2': ['4 days/s', '2'], 'speed-3': ['10 days/s', '3'], 'speed-4': ['40 days/s', '4'], 'speed-5': ['Fastest', '5'],
  'select-tile': ['Choose a parcel by arrows', 't'], alert: ['Next thing that needs you', 'x'], keys: ['This list', '?']
};
const FIXED_KEYS = new Set(['Escape','Tab','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','q','e']);
const keyToken = ev => ev.code === 'Space' ? 'Space' : ev.key === '+' ? '=' : ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
const allowedKey = key => typeof key === 'string' && (key === 'Space' || key === 'Home' || /^[a-z0-9?=\-]$/.test(key)) && !FIXED_KEYS.has(key);
const keyLabel = key => key === 'Space' ? 'Space' : key === '=' ? '+ / =' : key.length === 1 ? key.toUpperCase() : key;
const defaultBindings = () => Object.fromEntries(Object.entries(KEY_COMMANDS).map(([id, [, key]]) => [id,key]));
function readBindings(value) {
  const defaults = defaultBindings();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaults;
  const candidate = {...defaults};
  for (const id of Object.keys(defaults)) if (Object.hasOwn(value,id)) {
    if (!allowedKey(value[id])) return defaults;
    candidate[id] = value[id];
  }
  return new Set(Object.values(candidate)).size === Object.keys(candidate).length ? candidate : defaults;
}
let keyBindings = readBindings(settings.keyBindings), rebinding = null, keysFocus = null, keyboardTile = null;


// ── Icon painting ───────────────────────────────────────────────────────────
function paintIcons(root = document) {
  for (const el of root.querySelectorAll('[data-ico]')) { if (!el.firstChild) el.innerHTML = ico(el.dataset.ico, Number(el.dataset.size) || 28); }
  for (const el of root.querySelectorAll('[data-ico-btn]')) {
    if (el.querySelector(':scope>svg.ico')) continue;
    el.insertAdjacentHTML('afterbegin', ico(el.dataset.icoBtn, Number(el.dataset.size) || 28));
    if (!el.hasAttribute('aria-label') && el.dataset.tip) el.setAttribute('aria-label', el.dataset.tip.split(' · ')[0]);
  }
  for (const el of root.querySelectorAll('[data-ico-inline]')) { if (!el.firstChild) el.innerHTML = ico(el.dataset.icoInline, Number(el.dataset.size) || 22); }
}
paintIcons();

// ── Tooltips: one floating plate for every [data-tip] ───────────────────────
const tip = document.createElement('div');
tip.className = 'tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
document.body.append(tip);
let tipFor = null, tipTouch = false, tipTimer = 0, mouseX = -1, mouseY = -1;
function showTip(el) {
  if (!el?.dataset.tip || document.body.classList.contains('photo')) return;
  // A finger has no hover to end: the label shows for as long as it takes to read, without the key it cannot press.
  clearTimeout(tipTimer); if (tipTouch) tipTimer = setTimeout(hideTip, Math.max(1600, el.dataset.tip.length * 55));
  const binding = keyBindings[el.dataset.shortcut];
  const shortcut = binding ? keyLabel(binding) : el.dataset.action === 'palette' ? '/' : '';
  const label = tipTouch ? el.dataset.tip.replace(/ · (Ctrl\+Z|drag)$/, '') : el.dataset.tip;
  tipFor = el; const r = el.getBoundingClientRect(), tray = el.closest('.work-tray');
  // What a work is for stands above the tray: over its card it would hide the heading or the row before.
  plate(readable(label) + (!tipTouch && shortcut ? ' · ' + shortcut : ''), tray && r.left >= 90 ? new DOMRect(r.x, tray.getBoundingClientRect().y, r.width, r.height) : r, r.left < 90, !!tray);
}
/** Sets the plate beneath a place on the page, above it near the foot of the window (or when `above`), or to its right when `beside`. */
function plate(text, r, beside = false, above = false) {
  tip.textContent = text; tip.classList.toggle('lines', text.includes('\n')); tip.hidden = false;
  const t = tip.getBoundingClientRect();
  let x = r.left + r.width / 2 - t.width / 2, y = r.bottom + 8;
  if (beside) { x = r.right + 10; y = r.top + r.height / 2 - t.height / 2; }
  else if (above || r.bottom > innerHeight - 140) y = r.top - t.height - 8;
  tip.style.left = `${Math.max(6, Math.min(innerWidth - t.width - 6, x))}px`;
  tip.style.top = `${Math.max(6, Math.min(innerHeight - t.height - 6, y))}px`;
}
function hideTip(el) { if (!el || el === tipFor) { tip.hidden = true; tipFor = null; } }
// Two things say more under the pointer wherever they stand, without a mark on the page: a Roman date, whose consulship it was and who
// was archon at Athens; and a named road on the maps, who made it. A finger asks with a tap, and has longer to read.
let toldOf = null, tellFrame = 0;
/** What is known of the named road under the pointer, a line each: on the region's sheet, the plan of the farms, or the country itself. */
function roadUnder(ev) {
  const view = [atlas, rural, renderer].find(v => v.canvas === ev.target); if (!view) return null;
  const box = view.canvas.getBoundingClientRect(); return view === renderer && !overCountry() ? null : view.roadAt(ev.clientX - box.left, ev.clientY - box.top);
}
function tell(ev) {
  let text = null, rect = null;
  if (started && world && !document.body.classList.contains('photo')) {
    if (ev.target.tagName === 'CANVAS') { text = roadUnder(ev)?.join('\n'); rect = new DOMRect(ev.clientX, ev.clientY - 4, 1, 18); }
    else if (!ev.target.closest?.('[data-tip],input,textarea')) { const found = dateUnder(world, ev.clientX, ev.clientY); if (found) { text = dateLinesOf(world, found.day).join('\n'); ({ rect } = found); } }
  }
  if (!text) { if (toldOf) { toldOf = null; if (!tipFor) hideTip(); } return; }
  toldOf = text; hideHoverCard(); clearTimeout(tipTimer); if (ev.pointerType === 'touch') tipTimer = setTimeout(hideTip, 7000);
  plate(text, rect);
}
document.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' && !ev.buttons) { cancelAnimationFrame(tellFrame); tellFrame = requestAnimationFrame(() => tell(ev)); } }, { passive: true });
document.addEventListener('click', ev => { if (ev.pointerType === 'touch' && !ev.target.closest?.('button,a,summary,label,select')) tell(ev); });
document.addEventListener('pointermove', ev => { if (ev.pointerType !== 'touch') { mouseX = ev.clientX; mouseY = ev.clientY; } }, { capture: true, passive: true });
document.addEventListener('pointerover', ev => {
  // The page has moved beneath a mouse that lies still: nobody is pointing at anything.
  if (ev.clientX === mouseX && ev.clientY === mouseY) return;
  tipTouch = ev.pointerType === 'touch'; const el = ev.target.closest?.('[data-tip]'); if (el) showTip(el);
});
document.addEventListener('pointerout', ev => { const el = ev.target.closest?.('[data-tip]'); if (el && !el.contains(ev.relatedTarget)) hideTip(el); });
// Focus moved by the game itself after a click is not a request for a label: only keyboard focus shows one.
document.addEventListener('focusin', ev => { const el = ev.target.closest?.('[data-tip]'); if (el?.matches(':focus-visible')) showTip(el); });
// A label has done its work once its button is pressed; left up, it sits over whatever the button opened beneath it.
document.addEventListener('click', ev => { if (ev.pointerType) tipTouch = ev.pointerType === 'touch'; hideTip(); }, true);
document.addEventListener('focusout', ev => hideTip(ev.target.closest?.('[data-tip]')));
document.addEventListener('pointerdown', ev => { tipTouch = ev.pointerType === 'touch'; hideTip(); }, true);
// A greyed button says why when it is pressed: a finger has no hover to read its tooltip with. Browsers do not agree
// whether a shut button hears of the press, so its place is asked and not the event.
const shutAt = ev => { const near = ev.target.closest?.('button,label,form,section,article,li,td,div,p') ?? ev.target; return [near, near.parentElement].flatMap(box => [...box?.querySelectorAll?.(':scope :is(button,input,select):disabled') ?? []]).concat(near.matches?.(':disabled') ? near : []).find(b => { const r = b.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }); };
/** Why a button is shut: its own label, what it says in small print, or the line beside it. */
const whyShut = b => b.title || b.dataset.tip || b.dataset.refused || document.getElementById(b.getAttribute('aria-describedby') ?? '')?.textContent || [b.querySelector('small'), b.nextElementSibling, b.parentElement.nextElementSibling].find(x => x?.matches('small,.pl-why,.refused') && x.textContent.trim())?.textContent || '';
document.addEventListener('pointerup', ev => { if (ev.button) return; const b = shutAt(ev); if (b) notify(whyShut(b).trim() || 'Not open to you now.', true); }, true);

// ── Session state ───────────────────────────────────────────────────────────
import {docketPanel,brokerPanel,hearingPanel} from './civic-ui.js';
import {patrolPath,canvasser,streetCase} from './street-business.js';
let patrolStart=null;
/** A fire patrol between two posts: in a governed town a night crew like the others, elsewhere the older order. */
const patrolOrder=to=>world.constitution?{type:'quarter',duty:'fire',tile:patrolStart.tile,to}:{type:'civic.patrol',tile:patrolStart.tile,to};
let clearance = null;
let world = createWorld(240, { content: bundledContent() }), started = false, paused = true, speed = 1, selected = null, tool = null, panel = null, modalFocus = null, wasPaused = true, lastEvent = -1, feastDay = -1, saveStatus = '', historyKey = null, logFilter = 'all', lastSave = 0, lastRender = 0;
let BUILDINGS = getBuildings(world);
const dateLabel = day => calendarDate(day, world.startYearBCE ?? 240);
const contentUI = new ContentController({ notify, refreshPanel: () => { if (panel === 'content') renderPanel(); } });
const sound = new Soundscape({ onScoreStatus: titleState, heard: Array.isArray(settings.heard) ? settings.heard : [], onHeard(list) { settings.heard = list; persistSettings(); } });
try { sound.setMix(settings.audioMix || {}); } catch { delete settings.audioMix; }
const scoreButton=$('#title-score'), effectsButton=$('#title-effects');
function setMenuEffects(enabled){
  settings.menuEffects=enabled;
  sound.setMenuEffects(enabled);refreshMixer();
  effectsButton.setAttribute('aria-pressed',String(enabled));
  effectsButton.dataset.tip=enabled?'Menu sounds: on':'Menu sounds: off';
  if(tipFor===effectsButton)showTip(effectsButton);
}
setMenuEffects(settings.menuEffects!==false);
effectsButton.addEventListener('click',()=>{
  setMenuEffects(!settings.menuEffects);
  persistSettings();
});
function mixHint(){
  if(!sound.enabled||sound.mix.master===0)return 'Turn on sound and raise the volume to listen.';
  if(sound.view==='title'&&!sound.menuEffects)return 'Menu effects are off. Town sounds are unchanged.';
  return started ? '' : 'Menu effects apply only to the title screen.';
}
function refreshMixer(){
  const hint=$('#mix-hint');if(!hint)return;
  hint.textContent=mixHint();
}
function titleState(){
  refreshMixer();
  const active=settings.audio && sound.ready() && sound.score?.playing && sound.mix.music>0 && sound.mix.master>0;
  scoreButton.dataset.tip=active?'Mute sound':'Play title music';
  scoreButton.setAttribute('aria-label',scoreButton.dataset.tip);
  scoreButton.setAttribute('aria-pressed',String(!!active));
  if(tipFor===scoreButton&&tip.textContent!==scoreButton.dataset.tip)showTip(scoreButton);
  const menu=$('#score-choice');
  if(menu){menu.disabled=!sound.enabled;menu.value=sound.score?.asked?sound.score.key:'';menu.options[0].textContent=byPlace();}
}
titleState();
/** The first piece belongs to the town shown: it waits until the towns are listed. */
function startTitle(ev){
  if(started || !settings.audio || !$('#scenario').value || ev?.target?.closest?.('.title-audio'))return;
  sound.setScene('title');tuneMusic();
  if(sound.ready() && sound.score?.status!=='failed'){titleState();return;}
  if(sound.score?.status==='failed')sound.score.play();
  sound.setEnabled(true).then(()=>sound.score?.pending).then(titleState).catch(titleState);
}
scoreButton.addEventListener('click',()=>{
  settings.audio=scoreButton.getAttribute('aria-pressed')!=='true';
  if(settings.audio){
    if(!sound.mix.music||!sound.mix.master){sound.setMix({music:sound.mix.music||.48,master:sound.mix.master||.7});settings.audioMix={...sound.mix};}
    startTitle();
  }else sound.setEnabled(false).then(titleState);
  persistSettings();
});
// A suspended autoplay attempt may be resumed only by a real gesture.
document.addEventListener('pointerdown',startTitle);
document.addEventListener('keydown',startTitle);
let viewLevel = 'city';
// Lesson and goal progress is a client preference store, like settings; never campaign state.
const storedProgress = () => readProgress((() => { try { return localStorage.getItem(PROGRESS_KEY); } catch { return null; } })());
let progress = storedProgress();
const uiSeen = new Set();
let goalsHTML = '', lessonCelebrated = false, termReviewed = false;
// Daily ledger snapshots for the last 30 days, so the top-bar numbers can say why they moved.
const news = new StreetNews($('#town-signals'), $('#dispatch'));
const voices = new StreetVoices($('#app'), { sound });
let signalFrame = 0;
let flowHistory = [], flowOpen = null;
function saveProgress() { const text = JSON.stringify(progress); try { localStorage.setItem(PROGRESS_KEY, text); } catch { /* storage unavailable */ } mirror(PROGRESS_KEY, text); }
const remote = new RemoteSession();
let remoteBusy = false, remoteSignature = '';
const editor = new EditorController({
  getWorld: () => { if (remote.view) throw new Error('Disconnect before authoring a separate world.'); return world; },
  download, start: candidate => begin(candidate, () => { if (panel) closePanel(); }), notify,
  refresh: () => { if (panel === 'editor') renderPanel(); },
});
let blueprint = null, blueprintContext = null, campaignGeneration = 0, importGeneration = 0;
let category = null, roadMode = false, roadPlan = null, roadUndo = null, roadInput = null, commandRevision = 0, lastProject = null;
const worksPlacement = new WorksPlacement();
let placementPointer = 'mouse', workRightStart = null;
let trend = { day: -1, treasury: 0, grain: 0, population: 0, samples: [] }, series = [];
let pointer = { x: 0, y: 0 };

function beginCampaignIntent() { campaignGeneration++; roadUndo = null; clearTool(); return campaignGeneration; }
function localContextCurrent(context) { return context.campaign === campaignGeneration && context.remote === remote.generation && context.world === world && !remote.view && !remote.joining && !remote.token; }

const modalNotice = document.createElement('div');
modalNotice.className = 'modal-notice'; modalNotice.hidden = true; modalNotice.setAttribute('role', 'status');
$('#modal-body').before(modalNotice);

// The 400 ms district snapshots can miss a zoom that returns to the same span.
$('#world').addEventListener('wheel', () => sound.cameraMoved(), { passive: true });
/** Said once, and in the settings, where a browser leaves the graphics chip idle: nothing the game does makes up for that. */
const UNAIDED = 'This browser draws without your graphics chip, which makes the game slow. Turn on graphics acceleration in the browser’s own settings (System or Performance) and start it again.';
/** A browser that took the graphics chip from the page and does not give it back leaves an empty map: only a fresh page gets another. */
function missChip(present) {
  $('#chip-gone')?.remove(); if (present) return;
  raiseToasts(); const t = document.createElement('button'); Object.assign(t, { id: 'chip-gone', type: 'button', className: 'toast over error' }); t.dataset.action = 'load-again';
  t.innerHTML = `${ico('cross', 26)}<span>The browser has taken the graphics chip from this page and has not given it back. Press here to load the page again; the game is saved first.</span>`; $('#toasts').prepend(t);
}
const renderer = new Renderer($('#world'), { onSelect: selectTile, onHover: hoverTile, onUnit: showUnit, onContext: missChip, quality: settings.graphicsQuality || 'auto', graphics: settings.graphicsQuality === 'canvas' ? 'canvas' : 'webgl', level: settings.graphicsLevel, onLevel: found => { settings.graphicsLevel = found; if (renderer.software && !settings.toldUnaided) { settings.toldUnaided = true; notify(UNAIDED, false, 'info'); } persistSettings(); } });
const atlas = new RegionalView($('#atlas'), { onPlace: showAtlasPlace, onEnter: enterAtlasPlace });
let weatherState={},signalState={},watchState={},fairState={},waterState={};
const landState = {};
let ruralSelection = null, fieldState={layer:'soil'};
let wasOut = false, officeCampaign = -1;
// The country and the maps are painted on the graphics card wherever the town is drawn in full; otherwise by hand.
const paintedMaps = renderer.budget === 'high';
const rural = new HinterlandView($('#hinterland'), { onSelect: selectRural, onCommand: issue });
// The country is drawn at the turns of the main loop, and both maps as finely as the chip was found to manage in the town.
rural.paced = true; rural.plain = () => (renderer.pace?.level ?? 0) > 1;
rural.density = atlas.density = () => ['map', 'near', 'plain', 'plain', 'lean'][renderer.pace?.level ?? 0];
bindHinterlandInspector($('#rural-inspector'), { getWorld: () => world, getSelection: () => ruralSelection, onSelect: s => { selectRural(s); rural.focusEntity(s); }, onCommand: issue });
function activeMap() { return viewLevel === 'city' ? renderer : viewLevel === 'hinterland' ? rural : atlas; }

// Match the relief's actual town footprint, including its compressed N-S axis.
// Keep wheel momentum from bouncing immediately between levels.
let crossing=false;
function passBoundary(move){
 if(crossing)return true;
 crossing=true;
 const done=()=>{crossing=false;};
 if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.startViewTransition(move).finished.then(done,done);
 }else try{move();}finally{done();}
 return true;
}
// Town and country are one scene where it can be drawn in 3D: the two buttons are two heights of the same view, and beyond
// the farthest of them lies the painted map of the region. The plain picture keeps its plan of the farms.
const oneWorld = () => renderer.mode === 'webgl', COUNTRY_SPAN = 58;
/** Whoever has a farm or a hamlet before him is in the country, however near he has come to it. */
const overCountry = () => viewLevel === 'city' && !pendingScene && oneWorld() && (!!ruralSelection || (renderer.rig.flight?.goal.span ?? renderer.rig.wish?.span ?? renderer.span) > COUNTRY_SPAN);
/** The scale the player is looking at, whichever of the views draws it. */
const scaleNow = () => overCountry() ? 'hinterland' : viewLevel;
/** The fields and hamlets of the plan at their places in the country, for the ear. */
function countryHeard() {
 const { model } = rural, at = e => world.map.tiles[e.tile]; if (!model) return [];
 const estates = model.estates.filter(at).map(e => ({ ...e, x: at(e).x + .5, y: at(e).y + .5 })), hamlets = model.hamlets.flatMap(h => { const s = hamletSpot(world, model, h); return s ? [{ x: s.x, y: s.z }] : []; });
 return ruralSounds({ model: { ...model, estates, hamlets }, width: renderer.width, height: renderer.height, project: (x, y) => renderer.screenForPoint(x, y) ?? { x: -1, y: -1 } });
}
const landNames = new LandNames($('#land-names'), renderer, (item, aside) => {
 // What stands at the edge of the picture leads to the village; the name over the village, to what the town and its people have to do with each other.
 if (item.people !== undefined) { if (aside) showRural({ kind: 'people', id: item.people });
   else {
     openPanel('realm:peoples');
     $('#modal [data-action="walk-village"][data-people="'+item.people+'"]')?.scrollIntoView({block:'nearest'});
   } }
 else if (item.select) showRural(item.select);
 else if (item.neighbour !== undefined) openPanel('region');
 else if (item.kind === 'town' || item.kind === 'peak') notify(`${item.name}: ${item.note}.`, false, 'region');
});
/** Where the player stood over the town before going up over the country: "Town" leads back there. */
let stoodAt = null;
/** Goes to one of the heights the country is seen from. */
function goScale(level) {
 if (!oneWorld() || !['city', 'hinterland'].includes(level) || !started) { setViewLevel(level); return; }
 if (pendingScene) return whenCityReady(() => goScale(level));
 const away = viewLevel !== 'city' || walking(), high = overCountry(); if (walking()) toggleWalk(false); if (viewLevel !== 'city') setViewLevel('city');
 const up = overCountry(); noteSight('view', level);
 if (level === 'hinterland' && (!high || away)) { if (!up) stoodAt = { ...renderer.rig.state }; renderer.fly(renderer.countryView(), away ? .01 : 1.7); }
 // Back from a farm or from the country one stands where one stood in the town before, or else at the forum.
 else if (level === 'city' && (up || cameFrom)) { const back = [stoodAt, cameFrom].find(v => v?.span <= COUNTRY_SPAN) ?? renderer.civicView(); ruralSelection = cameFrom = stoodAt = null; updateRuralInspector(); renderer.fly(back, away ? .01 : 1.7); }
 markScale();
}
/** Where the player stood before going down to a farm: closing its card leads back there. */
let cameFrom = null;
/** A farm, a hamlet or the village of a border people, wherever the player asked for it: in the country itself, or on the plan. */
function showRural(site) {
 const people = site.kind === 'people';
 if (!oneWorld() || viewLevel === 'hinterland') { setViewLevel('hinterland'); selectRural(people ? null : site); rural.focusEntity(site); return; }
 if (walking()) toggleWalk(false); if (viewLevel !== 'city') setViewLevel('city');
 if (!ruralSelection) cameFrom = { ...renderer.rig.state };
 selectRural(people ? null : site); markScale();
 if (people) { const village = renderer.villages?.seats.find(s => s.id === site.id); if (village) renderer.fly({ x: village.x, z: village.y, span: 40 }, 1.5); return; }
 const m = hinterlandModel(world), hamlet = site.kind === 'hamlet', tile = world.map.tiles[m.estates.find(e => !hamlet && e.id === site.id)?.tile], at = hamlet ? hamletSpot(world, m, m.hamlets.find(h => h.id === site.id)) : tile && { x: tile.x + .5, z: tile.y + .5 };
 if (at) renderer.fly({ x: at.x, z: at.z, span: hamlet ? 26 : 13 }, 1.5);
}
renderer.crossScale=()=>{
 if(!started||viewLevel!=='city'||walking()||panel||!world?.geography)return false;
 if(oneWorld())return placeForWorld(world)?passBoundary(()=>setViewLevel('world')):false;
 if(!rural.model?.geo)rural.setWorld(world);
 if(!rural.model?.geo)return false;
 const {center}=renderer.getViewContext(),{X,Z}=townCoordinates(rural.model,world);
 return passBoundary(()=>{
  setViewLevel('hinterland');
  rural.center={x:X(center.x),y:Z(center.z)};
  rural.zoom=4;rural.draw();
 });
};
rural.crossScale=()=>{
 if(!started||viewLevel!=='hinterland'||panel||!rural.model?.geo)return false;
 const {toTown}=townCoordinates(rural.model,world);
 const {x,z}=toTown(rural.center.x,rural.center.y);
 if(x<0||x>=world.map.width||z<0||z>=world.map.height)return false;
 return passBoundary(()=>{
  setViewLevel('city');
  if(renderer.mode==='webgl')renderer.span=renderer.fitSpan();
  else renderer.camera.zoom=.2;
  renderer.focusPoint(x,z,Math.max(world.map.width,world.map.height));
  renderer.zoomBy(1.12);
 });
};
function setAtlasLevel(level) {
  atlas.setLevel(level); atlas.setWorld(world);
  const select = $('#atlas-location'), value = select.value;
  select.replaceChildren(new Option('Choose a place', ''));
  for (const place of atlas.places()) select.add(new Option(place.name, place.id));
  select.value = value;
  markScale();
}
// The four map scales read as one switch: the atlas serves both Region and World, so World is pressed in place of Region.
let viewSeen = '';
function markScale() {
  const outer = viewLevel === 'world' && atlas.level === 'world';
  const at = scaleNow(), onFoot = walking();
  for (const b of $$('.scales [data-view-level]')) b.setAttribute('aria-pressed', String(b.dataset.viewLevel === at && !outer && !onFoot));
  $('.scales [data-action="scale-world"]').setAttribute('aria-pressed', String(outer));
  // High over the country the works of the town give way to the finder of the farms and the way to their plan.
  const { classList } = document.body, wide = overCountry(); if (classList.contains('over-country') === wide) return;
  classList.toggle('over-country', wide); if (viewLevel !== 'city') return;
  $('.rural-finder').hidden = !wide; $('.works').hidden = wide; $('[data-action="country-relief"]').hidden = true; if (wide) fillRuralFinder(); updateHUD(); lastDistrict = 0;
  // The finder replaces the works and moves the goals and messages. Use
  // the new controls now, before placing the first country labels.
  bars = unchanged(bars, controlBoxes());
}
function selectRural(s) {
  if (!started || viewLevel !== 'hinterland' && !(oneWorld() && viewLevel === 'city')) return;
  // A village of a subject or allied people: its dealings are with the town's envoys.
  if (s?.kind === 'people') { openPanel('realm:peoples'); return; }
  if (viewLevel === 'city' && s) { letGo(); $('#inspector').hidden = true; foldLenses(); }
  ruralSelection = s; rural.selection = s; updateRuralInspector();
}
/** The folds that stand open on a card, by their headings, so that the card can be drawn anew without closing them. */
const openFolds = box => [...box.querySelectorAll('details[open] > summary')].map(s => s.textContent);
const reopenFolds = (box, headings) => { for (const s of box.querySelectorAll('details > summary')) if (headings.includes(s.textContent)) s.parentElement.open = true; };
function updateRuralInspector() {
  const box = $('#rural-inspector');
  box.hidden = !started || viewLevel === 'world' || walking() || !ruralSelection;
  if (box.hidden) return;
  const key = JSON.stringify(ruralSelection), same = box.dataset.selection === key, open = same ? openFolds(box) : [], focus = box.contains(document.activeElement) ? document.activeElement.dataset.ruralAction : null, scroll = same ? box.scrollTop : 0;
  box.innerHTML = inspectorHTML(world, ruralSelection, id => districtHTML(world, world.country[id])); paintPeople(box);
  box.dataset.selection = key; reopenFolds(box, open);
  if (focus) box.querySelector(`[data-rural-action="${focus}"]`)?.focus({ preventScroll: true });
  box.scrollTop = scroll;
}
window.addEventListener('resize', () => rural.resize());
const sourceHints = new CivilopediaHints();

function fillRuralFinder() {
  const m = hinterlandModel(world), select = $('#rural-location'), value = select.value;
  select.replaceChildren(new Option('Choose a place', ''));
  for (const h of m.hamlets) select.add(new Option(h.name, `hamlet:${h.id}`));
  for (const { id, def, p } of bordersOf(world)) if (p.strength) select.add(new Option(upper(def.name), `people:${id}`));
  for (const a of m.estates) select.add(new Option(a.name, `estate:${a.id}`));
  select.value = value;
}
function setViewLevel(level) { patrolStart=null; clearance=null;
  if (!['city', 'hinterland', 'world'].includes(level)) return;
  if (level !== 'city' && walking()) toggleWalk(false);
  keyboardTile = null; closeFlow();
  viewLevel = level; noteSight('view', level);
  const city = level === 'city';
  document.body.dataset.view = level;
  renderer.setVisible?.(city && !pendingScene); renderer.canvas.hidden = !city;
  // The country gets its town and its size before it is shown, and so is drawn once and not three times.
  rural.canvas.hidden = level !== 'hinterland'; if (level === 'hinterland') { rural.setWorld(world); rural.resize(); }
  rural.setVisible(level === 'hinterland');
  atlas.setVisible(level === 'world'); $('#atlas').hidden = level !== 'world';
  // Measure the town view as soon as it is shown, not a frame later when the resize observer fires.
  if (city) renderer.resize?.();
  if (!city) {
    clearTool(); category = null; renderBuildTray(); foldLenses();
    if (level === 'world') { try { atlas.setPainted(paintedMaps); } catch (error) { console.warn(error); } setAtlasLevel('region'); }
    else { if ((settings.relief ?? paintedMaps) && !rural.relief) try { rural.toggleRelief(); } catch (error) { console.warn(error); } }
  }
  $('#inspector').hidden = !city || selected === null;
  $('#atlas-inspector').hidden = true;
  $('.atlas-finder').hidden = level !== 'world';
  const relief=$('[data-action="country-relief"]');
  relief.hidden=!rural.model;
  relief.textContent=rural.relief?'Illustrated':'3D relief';
  relief.setAttribute('aria-pressed',String(!!rural.relief));
  $('#rural-key').hidden = level !== 'hinterland';
  $('.chart-room').hidden = !started;
  $('.lenses').hidden = !city;
  $('#overlay-legend').hidden = !city || $('#overlay').value === 'none';
  $$('[data-view-level]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewLevel === level)));
  markScale();
  const wide = overCountry(); $('.rural-finder').hidden = level !== 'hinterland' && !wide; $('.works').hidden = !city || wide;
  $('[data-action="farm-plan"]').hidden = level === 'hinterland'; viewSeen = '';
  if (level === 'hinterland') fillRuralFinder();
  hideHoverCard(); updateHUD(); updateLandmarks();
}

function showAtlasPlace(place) {
  if (!place) return;
  const box = $('#atlas-inspector'), home = world.geography?.placeId === place.id;
  box.hidden = false;
  // What the town can do with this place: a neighbour on its own roads, a distant port its ships can reach, or neither.
  const town = TOWNS[world.options.scenario], origin = placeForWorld(world), realm = world.settlement?.realm, year = world.startYearBCE - Math.floor(world.day / 360);
  const neighbour = world.neighbors.find(n => n.name === place.name), port = EMPORIA.findIndex(x => (EMPORIUM_PLACES[x.name] ?? x.name) === place.name);
  const index = world.neighbors.length + port, hiddenPort = port >= 0 && !listedMarket(world, index);
  const emporium = port < 0 || hiddenPort ? null : world.options.scenario === 'tarracina-329' ? marketOf(world, index) : EMPORIA[port];
  const miles = origin && !home ? Math.round(kilometres([origin.lon, origin.lat], [place.lon, place.lat]) / 1.48) : 0;
  const sea = !home && !hiddenPort && town?.harbour ? emporium ? emporium.days[world.options.scenario] ?? emporium.days.default : sailingDays(town.harbour, portAt([place.lon, place.lat])) : 0;
  const shut = emporium?.closed.find(([from, to]) => year <= from && year >= to);
  const travel = home ? '' : `<dl class="place-travel">${miles && miles <= 400 && !emporium ? `<div><dt>${ico('road', 18)}By road</dt><dd>${n(miles)} Roman miles in a straight line · about ${daysOf(Math.max(1, Math.ceil(miles * 1.25 / 20)))} on foot, ${daysOf(Math.max(1, Math.ceil(miles * 1.25 / 40)))} by mounted courier</dd></div>` : miles ? `<div><dt>${ico('milestone', 18)}Distance</dt><dd>${n(miles)} Roman miles in a straight line</dd></div>` : ''}${sea ? `<div><dt>${ico('ship', 18)}By sea</dt><dd>${daysOf(sea)} from your harbour by the sea lanes, with ordinary winds</dd></div>` : ''}</dl>`;
  const rome = place.id === 'roma' && !!realm;
  const dealings = home ? '' : rome ? `<p class="place-deal">${ico('rome', 18)}The senate sits here and answers when it chooses. A town needs a friend who brings it in.</p>` : neighbour ? `<p class="place-deal">${ico('amphora', 18)}One of the towns on your own roads. You can buy its grain, send it gifts and letters, open a route and ask it for men.</p>`
    : emporium ? `<p class="place-deal">${ico('ship', 18)}${shut ? `No Roman ship can put in here now (${shut[0]}–${shut[1]} BCE). ` : realm ? 'Your ships can trade here. ' : ''}It sells ${e(emporium.offers.join(' and '))} and pays well for ${e(emporium.seeks.join(', '))}. ${e(emporium.note)}</p>`
    : `<p class="place-deal">${ico('info', 18)}Your town has no standing business here. News of it comes with the traders.</p>`;
  // Only the home town has a painting that is sure to be of its own year.
  const painting = home && settingPicture(world);
  box.innerHTML = `<button class="x" data-action="close-atlas-place" aria-label="Close" data-ico-btn="close"></button>${painting ? `<div class="portrait unit"><img class="painted" src="${painting}" alt=""></div>` : ''}<div class="ins-head${painting ? '' : ' bare'}">${painting ? '' : `<span class="ins-glyph">${ico(home ? 'forum' : rome ? 'rome' : neighbour || emporium ? 'landing' : 'region', 30)}</span>`}<h3>${e(place.name)}</h3></div><p class="sub">${e(place.region)}</p>${travel}${dealings}
   <div class="act-row">${home ? `<button class="act" data-action="atlas-city">${ico('city', 26)}<span>Enter city</span></button>` : ''}${rome ? `<button class="act" data-panel="realm:rome">${ico('rome', 26)}<span>${e(pageTitle('realm:rome'))}</span></button>` : ''}${neighbour ? `<button class="act" data-panel="region" data-origin="${neighbour.id}">${ico('amphora', 26)}<span>Trade</span></button>` : emporium && realm ? `<button class="act" data-panel="realm:trade" ${shut ? 'disabled' : ''}>${ico('ship', 26)}<span>Send a ship</span></button>` : ''}${home ? '' : `<button class="act" data-action="atlas-locate">${ico('target', 26)}<span>Show on the map</span></button>`}<button class="act" data-history="${home ? 'scenario' : 'neighbors'}" data-quote="${home ? 'scenario' : 'neighbors'}">${ico('history', 26)}<span>Compendium</span></button></div>
   <details class="more"><summary>${ico('info', 18)}Sources</summary><p>${e(place.modernName || place.name)}</p><a href="${e(place.sourceUrl)}" target="_blank" rel="noopener noreferrer">Pleiades gazetteer ↗</a></details>`;
  paintIcons(box);
  atlas.selected = place.id;
}
function enterAtlasPlace(place) {
  if (!place) return;
  if (world.geography?.placeId === place.id) { setViewLevel('city'); return; }
  const [west, south, east, north] = atlasBounds('hinterland');
  if (viewLevel === 'world' && place.lon >= west && place.lon <= east && place.lat >= south && place.lat <= north) setViewLevel('world');
  atlas.focusPlace(place.id); showAtlasPlace(place);
}

const extensions = new ExtensionController({
  read: () => ({ day: world.day, treasury: world.treasury, grain: world.grain, population: world.population, price: world.price, cohorts: world.cohorts.map(c => ({ id: c.id, name: c.name, count: c.count, food: c.food })), map: world.map, stats: { privateBuildings: world.stats.privateBuildings, priceHistory: world.stats.priceHistory } }),
  dispatch: cmd => issue(cmd), renderer, notify, download, close: closePanel, onOverlayChange: syncLenses,
  refreshPanel: () => { if (panel === 'extensions') renderPanel(); },
});
renderer.setDefinitions(BUILDINGS);
document.documentElement.style.setProperty('--harbour', `url("${CITY_MEDIA['ostia-harbour']}")`);
// The title page covers the town: build its scene only when a term of office begins.
renderer.setVisible?.(false);
renderer.setReducedMotion(settings.reducedMotion);
renderer.setLivingLight?.(settings.livingLight !== false); renderer.setBrightness?.(settings.brightness);
if (settings.look === 'drag') renderer.lookSense = 1;
atlas.setReducedMotion(settings.reducedMotion);
rural.setVisible(false); rural.setReducedMotion(settings.reducedMotion);
document.documentElement.style.setProperty('--font', `${settings.fontSize === 17 ? 17 : 15}px`);
document.documentElement.style.setProperty('--ts', settings.fontSize === 17 ? String(17 / 15) : '1');
document.body.classList.toggle('reduced-motion', !!settings.reducedMotion);
if (stored(STORAGE) || stored(STORAGE + '.backup') || stored(STORAGE + '.pending')) $('#continue').hidden = false;
restoreMirror(STORAGE).then(restored => { if (restored && !started) $('#continue').hidden = false; });
restoreMirror(PROGRESS_KEY).then(restored => { if (restored) { progress = storedProgress(); renderLadder(); } });

// ── Building pictures ───────────────────────────────────────────────────────
/** A definition list of [term, value] rows; nothing when there are none. */
const daysOf = k => `${k} day${k === 1 ? '' : 's'}`;
const dl = rows => rows.length ? `<dl>${rows.map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`).join('')}</dl>` : '';
function portrait(type, size = 192) {
  // Rendered at twice the display size so cards and portraits stay crisp on high-density screens.
  // A painted card picture comes first; forum, temple, well and market use sprites rendered from the 3D models.
  // A pit or a body of water has no model worth a portrait: those works show their painted plate.
  const painted = PLATE_PORTRAITS.has(type) && PLATES[type];
  const ready = !painted && (cardArtURL(type) || civicSpriteURL(BUILDINGS[type]?.visual || type) || cachedBuildingPreview(type, Math.min(512, size * 2), BUILDINGS));
  const miniature = ready || (!painted && buildingPreview(type, BUILDINGS));
  const image = miniature || painted || plateFor(type, BUILDINGS[type]);
  const pending = image && !painted && !ready && renderer.mode === 'webgl';
  if (pending) requestPreview();
  return image ? `<img class="building-thumbnail${miniature ? '' : ' painted'}" ${pending ? `data-model-preview="${e(type)}"` : ''} src="${image}" alt="" width="${size}" height="${size}">` : ico(roleIcon(type), Math.round(size * 0.7));
}
// A preview needs a second WebGL context and a readback. Begin with the supplied picture,
// then refine one mounted card at a time between town frames. Never replace a focused button.
let previewPending = false;
schedulePortraits(() => !started || renderer.mode !== 'webgl' || renderer.contextLost ||
  (!pendingScene && (!renderer.visible ||
    (!renderer.compiling && renderer.frames > 0 && !renderer.gpuFence))));
function requestPreview() {
  if (previewPending) return;
  previewPending = true;
  requestAnimationFrame(async () => {
    const img = document.querySelector('img[data-model-preview]');
    if (!img) { previewPending = false; return; }
    if (renderer.compiling || !renderer.frames || !renderer.gpuReady()) { previewPending = false; requestPreview(); return; }
    const type = img.dataset.modelPreview;
    try {
      const url = await createBuildingPreviewAsync(type, Math.min(512, Number(img.getAttribute('width')) * 2), BUILDINGS);
      if (url && img.isConnected) { img.src = url; img.classList.remove('painted'); }
    } catch { /* Keep the supplied picture if WebGL cannot draw a miniature. */ }
    delete img.dataset.modelPreview;
    previewPending = false;
    requestPreview();
  });
}
const PLATE_PORTRAITS = new Set(['claypit', 'cistern', 'fishery']);
// Show the work in its setting first. Hover or keyboard focus reveals its map model.
const paintingURL = type => sceneArtURL(type) || sceneArtURL(BUILDINGS[type]?.visual) || plateFor(type, BUILDINGS[type]);
function catalogueArt(type, size = 168) {
  const painting = paintingURL(type);
  return portrait(type, size) + (painting ? `<img class="card-plate" src="${painting}" alt="" loading="lazy">` : '');
}
const nameOf = key => BUILDINGS[key]?.name ?? key;
const roleIcon = key => workIcon(key, BUILDINGS[key]);

/** What may be built today, and by whose leave: the open works decrees, or who has to agree first. */
function worksNote(group) {
  const open = decrees.openDecrees(world, 'works'), mine = polity.rights(world, polity.you(world), 'works').carry;
  if (!mine && !group?.items.some(k => asks.role(world, k) === 'build')) return `<p class="tray-note">${ico('laurel', 18)} <strong>Ask for this.</strong> Choose a work and a place. It becomes a proposal: ${e(polity.settles(world, 'works'))}. ${polity.rights(world, polity.you(world), 'works').propose ? 'You may bring it yourself.' : 'Somebody with the right must bring it for you.'}</p>`;
  return `<p class="tray-note">${ico('laurel', 18)} ${open.length ? `Decreed: ${open.map(d => `${e(lower(PURPOSES[d.terms.purpose].name))}, ${tally(n(decrees.left(d).coins), 'coins')} left`).join('; ')}. ${mine ? '' : 'Others carry it out.'}` : `Public works need a decree. ${e(decrees.mustAgree(world, 'works'))}`} <button type="button" class="text-button" data-panel="government" data-purpose-go="water">Bring a proposal</button></p>`;
}
function costChips(def, { compact = false, own = false } = {}) {
  const parts = [[own ? 'domus' : 'coin', def.cost, (own ? SIGNS.purse : SIGNS.chest).name, own ? familyOf(world)?.wealth : world.treasury], ['timber', def.timber, 'Timber', world.timber], ['stone', def.stone, 'Stone', world.stone]];
  for (const [k, q] of Object.entries(def.materials || {})) parts.push([k, q, getContent(world).commodities[k]?.name || k, world.inventory?.[k] ?? world[k] ?? 0]);
  if (!compact && def.days) parts.push(['clepsydra', `${def.days}d`, 'Days']);
  return `<span class="chips">${parts.filter(([, q]) => q).map(([i, q, label, have]) => { const short = typeof q === 'number' && have !== undefined && have < q; return `<span class="chip${short ? ' short' : ''}" title="${e(label || i)}${short ? ` · only ${n(have)} on hand` : ''}">${ico(i, 16)}${typeof q === 'number' ? n(q) : e(q)}</span>`; }).join('')}</span>`;
}
/** Why a work cannot be commissioned anywhere today, in two or three words on its card. */
const GROUND_WANTED = { bridge: 'Nothing to bridge here', landing: 'No shore for it', quarry: 'No hill for it', mine: 'No hill for it', forester: 'No woods for it', saltworks: 'No sea near here' };
function whyBlocked(def, own, refusal) {
  switch (refusal) {
    case 'LIMIT': return 'The town has one';
    case 'ERA': return 'Not in this town';
    case 'NO_DECREE': return 'Needs a decree';
    case 'NO_OFFICE': return 'Others see to it';
    case 'AUTHORITY': return 'Out of office';
    case 'NOT_PRESENT': return 'You are away';
    case 'NO_TIME': return 'Not today any more';
    case 'OVER_BUDGET': return 'More than was voted';
    case 'TERRAIN': return GROUND_WANTED[def.visual] ?? GROUND_WANTED[def.role] ?? (def.adjacentTerrain === 'water' ? 'No shore for it' : 'No site for it');
    case '': return 'No free ground';
  }
  const purse = own ? familyOf(world)?.wealth ?? 0 : world.treasury, cost = own ? benefactionCost(def) : def.cost || 0;
  const short = [[purse < cost, 'coin'], [world.timber < (def.timber || 0), 'timber'], [world.stone < (def.stone || 0), 'stone'], ...Object.entries(def.materials || {}).map(([k, q]) => [(world.inventory?.[k] ?? world[k] ?? 0) < q, (getContent(world).commodities[k]?.name || k).toLowerCase()])].filter(([lack]) => lack).map(([, name]) => name);
  if (short.length) return `Short of ${short.slice(0, 2).join(', ')}`;
  return world.labor < 12 ? 'No free hands' : 'No site for it';
}

const CATEGORY_ICON = { routes: 'road', sea: 'harbor', water: 'well', food: 'granary', industry: 'tools', trades: 'amphora', military: 'tower', civic: 'temple', other: 'workshop' };
const CATEGORY_LABEL = { routes: 'Roads', sea: 'Harbour', water: 'Water', food: 'Food', industry: 'Industry', trades: 'Trades', military: 'Defence', civic: 'Civic', other: 'Other' };
function availableWorks(lesson) {
  return constructionGroups(BUILDINGS).map(g => ({ ...g, items: g.items.filter(k => !lesson || lesson.tools.includes(k)) })).filter(g => g.items.length);
}
function renderBuildTray() {
  const lesson = started ? lessonOf(world) : null;
  const groups = availableWorks(lesson);
  if (!groups.some(g => g.id === category)) category = null;
  const next = started ? marking()?.tool : null;
  $('#construction-categories').innerHTML = groups.map(g => {
    return `<button data-category="${g.id}" class="${g.items.includes(next) ? 'asked' : ''}" data-label="${e(CATEGORY_LABEL[g.id] ?? g.label)}" data-tip="${e(g.label)}" aria-label="${e(g.label)}" aria-expanded="${category === g.id}" aria-controls="build-flyout">${ico(CATEGORY_ICON[g.id] || 'tools', 34)}</button>`;
  }).join('');
  const group = groups.find(g => g.id === category);
  $('#build-flyout').hidden = !group;
  $('#category-title').textContent = readable(group?.label || 'Public works');
  const own = benefaction(world);
  $('#build-tray').innerHTML = (governed(world) ? worksNote(group) : world.authority.construct && world.authority.spend ? '' : own ? `<p class="tray-note">${ico('domus', 18)} Out of office you build as a benefactor: the cost comes from your family’s purse (${tally(n(familyOf(world).wealth), 'coins')}), the town sells you its timber and stone, and your name goes on the work. ${appointed(world)?'The next command review decides your return.':'Each gift is remembered at the next vote.'}</p>` : `<p class="tray-note">${ico('laurel', 18)} You hold no office with works and spending powers, so nothing can be commissioned until ${appointed(world)?'the commander restores your commission':'you win the next vote'}.</p>`) + (group?.items || []).map(key => {
    const d = BUILDINGS[key];
    const { tile, refusal } = siteSearch(world, key), eligible = !!tile;
    return `<button class="card ${eligible ? '' : 'blocked'} ${tool === key ? 'active' : ''}${key === next ? ' asked' : ''}" data-tool="${e(key)}" aria-label="Build ${e(d.name)}" data-tip="${e(eraNote(world,d)?d.history??d.description:d.description)}"><span class="card-art">${catalogueArt(key)}</span><span class="card-name">${e(nameOf(key))}</span>${eraNote(world, d) || costChips(own ? { ...d, cost: benefactionCost(d) } : d, { own }) + (eligible ? '' : `<span class="card-why">${e(whyBlocked(d, own, refusal))}</span>`)}</button>`;
  }).join('');
  const many = (group?.items?.length ?? 0) > 5; $('#build-tray').classList.toggle('many', many); $('#build-tray').style.setProperty('--cols', many ? Math.ceil(group.items.length / 2) : '');
  $('#build-tray').scrollTop = 0;
}
function showCategory(id) { category = category === id ? null : id; renderBuildTray(); updateGuide(); if (tipTouch) hideTip(); else if (category) $('#build-tray button:not(:disabled)')?.focus(); }

/** Runs a placement; on success keeps a snapshot that can be restored while nothing else has happened. */
function undoable(label, run) {
  const before = remote.view ? null : saveWorld(world), result = run();
  if (result.ok && before) { roadUndo = { before, after: stateHash(world), day: world.day, campaign: campaignGeneration, revision: commandRevision, label }; refreshUndo(); }
  return result;
}
function refreshUndo() {
  const undo = viewLevel === 'city' ? undoAction() : null, chip = $('#road-undo');
  chip.hidden = !undo; if (undo) { chip.dataset.tip = `${undo.tip} · Ctrl+Z`; chip.setAttribute('aria-label', undo.tip); }
}
/** What Ctrl+Z would do now: restore the snapshot, or cancel the last project while it is unfinished. */
function undoAction() {
  if (canUndoRoad(world, roadUndo, roadContext())) return { kind: 'restore', tip: `Undo ${roadUndo.label}` };
  if (lastProject && lastProject.campaign === campaignGeneration && validateCommand(world, { type: 'construction.cancel', tile: lastProject.tile }).ok) return { kind: 'cancel', tip: `Cancel ${nameOf(world.map.tiles[lastProject.tile].building.type)} (unspent share returns)` };
  return null;
}
function roadContext() { return { campaign: campaignGeneration, revision: commandRevision, connected: !!(remote.view || remote.joining || remote.token) }; }
function showRoadPlan(start, end) {
  // Reuse only the fingerprint as the pointer crosses parcels. Every cost and
  // eligibility check runs again, and commissioning verifies the live town.
  const same = roadPlan?.day === world.day && roadPlan.revision === commandRevision && roadPlan.campaign === campaignGeneration && roadPlan.remote === remote.generation;
  roadPlan = { ...planRoad(world, start, end, tool, same ? roadPlan.hash : undefined), campaign: campaignGeneration, revision: commandRevision, remote: remote.generation };
  renderer.setPlanPreview?.(roadPlan.cells); renderRoadPlacement();
}
function renderRoadPlacement() {
  const p = roadPlan, box = $('#placement');
  box.hidden = false;
  box.innerHTML = `<span class="pl-ico">${ico('road', 40)}</span><span class="pl-main"><strong>${p ? `${p.ids.length} tiles` : BUILDINGS[tool]?.role === 'bridge' ? 'Drag from bank to bank' : 'Drag a road'}</strong>${p ? `<span class="chips">${Object.entries(p.cost).map(([k, v]) => `<span class="chip">${ico(k, 16)}${n(v)}</span>`).join('')}</span>` : '<small>Click start and end, or drag</small>'}${p?.ok ? `<small class="pl-benefit">${e(roadBenefit(world, p.ids))}</small>` : ''}${p?.message ? `<small class="${p.ok ? '' : 'bad'}">${e(p.message)}</small>` : ''}</span>
   <button class="pl-go" data-action="commission-road" ${p?.ok ? '' : 'disabled'} data-tip="${p?.ok ? 'Build route' : e(p?.message ?? 'Choose where the street begins and ends.')}">${ico('check', 26)}</button><button class="pl-alt" data-action="single-road" data-tip="Single tiles">${ico('tools', 22)}</button><button class="pl-x" data-action="cancel-tool" data-tip="Cancel · Esc">${ico('close', 22)}</button>`;
}
function cancelRoadPlan() {
  const hadPlan = roadPlan !== null;
  roadInput?.cancel(); roadPlan = null; renderer.setPlanPreview?.(null);
  if (roadMode || hadPlan) renderRoadPlacement();
}
renderBuildTray();
// Advice and messages stand below the goals card, however tall it is, and beside the rail, however long its words are.
{
  const goals = $('#goals-card'), knock = $('#knock'), rail = $('.rail'), root = document.documentElement.style;
  const hang = new ResizeObserver(() => { const own = goals.offsetHeight; root.setProperty('--goals-own', `${Math.ceil(own)}px`); root.setProperty('--goals-h', `${Math.ceil(own + (knock.offsetHeight && knock.offsetHeight + 10))}px`); if (rail.offsetHeight > rail.offsetWidth) root.setProperty('--rail', `${rail.offsetWidth}px`); });
  for (const el of [goals, knock, rail]) hang.observe(el);
}
const minimap = new CityMinimap($('#city-minimap'), { getWorld: () => world, focus: id => { if (!started) return; clearTool(); setViewLevel('city'); renderer.focusTile?.(id); selectTile(id); }, pan: id => { if (started) renderer.focusTile?.(id); } });
roadInput = new RoadInput(renderer.canvas, {
  active: () => started && viewLevel === 'city' && !panel && roadMode && !remote.view && !remote.joining && !remote.token,
  pick: event => { const r = renderer.canvas.getBoundingClientRect(), p = { x: event.clientX - r.left, y: event.clientY - r.top }; return renderer.pick ? renderer.pick(p) : canvasPick(p.x, p.y, world.map, renderer.camera); },
  preview: showRoadPlan, cancel: clearTool,
});

// ── Notifications ───────────────────────────────────────────────────────────
const CHRONICLE_ICON = { war: 'military', peace: 'laurel', religion: 'temple', politics: 'council' };
function eventIcon(ev) {
  if (ev.title.startsWith('Honour: ')) return 'laurel';
  const c = CHRONICLE.find(x => ev.provenance ? x.id === ev.provenance.eventId : x.title === ev.title);
  return c ? CHRONICLE_ICON[c.kind] || 'chronicle' : ev.category;
}
/** Occasions shown as a picture card when they happen: what was done, and what came of it. First match wins. */
const SCENES = [
  [/^(The earth shakes|A year of earthquakes|Earthquakes without end|The mountains at Mutina)/i, null, 'earthquake'],
  [/^(The river is over|.*\bflood carries)/i, null, 'flood'],
  [/^A gale on the coast/i, null, 'gale'],
  [/^Locusts/i, null, 'locusts'],
  [/^Fire\b|\bis burning\b/i, null, 'fire'],
  [/\bpestilence\b/i, null, 'pestilence'],
  [/\bfever\b/i, null, 'fever'],
  [/is the town’s patron$|^The patron dies/i, null, 'patron-heir'],
  [/has died$|dies out$|heads the house$/i, null, 'house-death'],
  [/\bcensus\b/i, null, 'census'],
  [/^(A recruitment demand|Rome calls for|The legions need|War (?:with|is declared|at)\b)|\b(?:levy|dilectus)\b/i, 'barracks', 'levy'],
  [/^(Raiders|Brigands|War bands|Pirates strike|(?:Pirate|Enemy) ships|Foragers|Enemy foragers|The raiders take)/i, 'tower', 'raid'],
  [/^(Envoys (?:set out|to the senate)|A legate leaves for Rome|A delegation sets out)/i, 'caravan', 'caravan'],
  [/festival|feast|days of holiday|games/i, 'festival-procession', 'festival-procession'],
  [/^(Office transferred|Second of the two magistrates)/, 'forum', 'office'],
  [/auspices|vow|prodigy|portent|supplicatio|holy day|The spear that burned|Etna erupts/i, 'temple', 'omen'],
  [/^(Regional agreement|An agreement with|Alliance with|The .* submit|Truce with|Peace with|Trade with the|Gifts for the|Parley with)|border fair/i, 'border-fair', 'border-fair'],
  [/^(A gift for|.* speaks for the town|The senate)/i, 'curia', 'senate-answer'],
  [/harvest/i, 'tenant-harvest', 'tenant-harvest'],
  // The painting of the fair has a man of the north in it. For the visit of any other people the common one of the market serves.
  [{ test: title => peoplesOf(world.options).some(d => title === `The ${d.name} at market` && dressOf(d) === 'gallic') }, 'border-fair', 'border-fair'],
  [/market|caravan|cargo|voyage/i, 'market-day', 'market-day'],
  [/^An errand comes to nothing/, null],
];
/** The picture of what is to be seen in the town on account of a report (happenings.js), or null. */
const sightOf = event => { const scene = 'event-' + ruleOf(event.title)?.[1]; return sceneArtURL(scene) ? scene : null; };
/** Pictures that serve for many occasions: a report with a sight of its own is shown with that. */
const COMMON = new Set(['caravan', 'festival-procession', 'market-day']);
/** The occasion an event is, as [plate, wide scene]: a listed one, or the completion of a public work. */
function occasionOf(event) {
  if (event.category === 'construction' && event.title.endsWith(' completed')) {
    const type = Object.keys(BUILDINGS).find(key => BUILDINGS[key].name + ' completed' === event.title);
    if (!type) return null;
    const def = BUILDINGS[type], scene = [type, def.visual, def.role].find(key => sceneArtURL(key));
    return scene || plateFor(type, def) ? [type, scene] : null;
  }
  const listed = SCENES.find(([test]) => test.test(event.title));
  return listed ? [listed[1], COMMON.has(listed[2]) ? sightOf(event) ?? listed[2] : listed[2]] : null;
}
/** The painting of an occasion: the wide scene, or the plate where there is none. */
const paintingOf = (plate, scene) => sceneArtURL(scene) ?? PLATES[plate] ?? plateFor(plate, BUILDINGS[plate]);
/** The painting a report is illustrated with in the chronicle, or null. */
const pictureOf = event => paintingOf(...occasionOf(event) ?? [null, sightOf(event)]);
/** A picture card for an occasion: the painting, the title and the account of it; opens the chronicle. */
function festivalCard(title,text,scene,opens,year=null) {
  if(settings.feastCards===false || !diary.admit(title,performance.now(),year)) return;
  $('#feast-card')?.remove();
  const card=document.createElement('div'), picture=sceneArtURL(scene);
  card.id='feast-card';card.className='toast';card.dataset.ui='';
  card.innerHTML=`<button class="feast-open" data-panel="${e(opens)}">${picture?`<img alt="" src="${picture}">`:''}<span><strong>${e(title)}</strong><small>${e(bare(text).text)}</small></span></button><button aria-label="Dismiss festival" class="feast-close">${ico('close',22)}</button>`;
  card.addEventListener('click',ev=>{card.remove();if(ev.target.closest('.feast-close'))ev.stopPropagation();});
  $('#toasts').prepend(card);setTimeout(()=>card.remove(),3000+45*text.length); // long enough to read
}
function showScene(event, plate, scene, opens = 'chronicle') {
  if(plate==='festival-procession' && event.severity!=='urgent' && opens!=='council') {
    const year = civil(event.day ?? world.day, world.startYearBCE, !world.options.constitutionRevision).yearBCE;
    festivalCard(event.title,event.text,scene,opens,year);return;
  }
  const box = $('#toasts'), t = document.createElement('button'), wide = sceneArtURL(scene), picture = paintingOf(plate, scene);
  t.className = `toast scene${wide ? ' lavish' : ''}`; t.dataset.panel = opens; t.dataset.day = world.day; t.dataset.shown = performance.now();
  // A finished work is announced by what it does for the town.
  const text = event.category === 'construction' && BUILDINGS[plate] ? BUILDINGS[plate].description : event.text;
  // A public work carries the names of the magistrates who saw it built, as the towns of Italy cut theirs.
  const cut = event.category === 'construction' && BUILDINGS[plate] ? dedication(world, plate) : null;
  t.innerHTML = `${picture ? `<img src="${picture}" alt="">` : `<i class="scene-ico">${ico(eventIcon(event), 44)}</i>`}<span><strong>${e(event.title)}</strong><small>${e(prose(bare(text).text))}</small>${cut ? `<span class="dedication" title="${e(cut.meaning)}">${cut.latin.map(l => `<i>${e(l)}</i>`).join('')}</span>` : ''}</span>`;
  const site = news.anchors?.get(event.id);
  if (site !== undefined && opens === 'chronicle' && !remote.view) {
    delete t.dataset.panel;
    t.dataset.tile = site;
    t.querySelector('span').insertAdjacentHTML('beforeend', '<small>Show on the map</small>');
  }
  box.prepend(t);
  while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 9000);
}
/** Counts what has been said, so that an order can tell whether anything answered it. */
let spoken = 0;
/** Lifts the messages over whatever is open: a page, a talk, a dialog of the browser's own. */
function raiseToasts() { const box = $('#toasts'); if (!box.showPopover) return; box.popover = 'manual'; if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); }
function notify(text, error = false, icon = null, kind = '') {
  spoken++;
  // An open story, and a scene, tell their own outcome; what they refuse is still said over them.
  const scene = $('dialog.civic-story[open],.stage'); if (scene && !error) return;
  text = readable(text);
  if (error && icon !== 'military') sound.cue('refuse');
  if (panel && !scene && !$('#answer-card')) {
    modalNotice.icon = icon; modalNotice.replaceChildren(document.createTextNode(text)); modalNotice.insertAdjacentHTML('afterbegin', ico(icon || (error ? 'cross' : 'check'), 22)); modalNotice.classList.toggle('error', error); modalNotice.classList.remove('again');
    // The same words a second time look like no answer at all: the plate gives a start.
    if (!modalNotice.hidden) { void modalNotice.offsetWidth; modalNotice.classList.add('again'); }
    modalNotice.hidden = false; modalNotice.at = performance.now();
    clearTimeout(modalNotice.timer); modalNotice.timer = setTimeout(() => (modalNotice.hidden = true), error ? 6500 : 4500);
  } else {
    raiseToasts();
    const box = $('#toasts'), t = document.createElement('div');
    t.className = `toast over ${error ? 'error' : ''} ${kind}`; t.at = performance.now();
    t.innerHTML = `${ico(icon || (error ? 'cross' : 'check'), 26)}<span>${e(text)}</span>`;
    box.prepend(t);
    while (box.children.length > 3) box.lastChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, error ? 6500 : 4200);
  }
}

// ── HUD ─────────────────────────────────────────────────────────────────────
// The year's outlook, which the harvest follows, and the sky of the day.
const WEATHER_TIP = { fair: 'Outlook for the crops: an ordinary year', rain: 'Outlook for the crops: a wet year', storm: 'Outlook for the crops: a stormy year', dry: 'Outlook for the crops: a dry year' };
const SKY_TIP = { fair: 'Fair today', dry: 'Clear and dry today', rain: 'Rain today', storm: 'A storm today' };
function trendMark(id, now, before) {
  const el = $(id), d = now - before;
  if (!el) return;
  el.className = `trend ${d > 0 ? 'up' : d < 0 ? 'down' : ''}`;
  el.textContent = d > 0 ? '▲' : d < 0 ? '▼' : '';
  el.title = d ? `${d > 0 ? '+' : ''}${n(d)} in 30 days` : '';
}
function updateTrends() {
  if (world.day === trend.day) return;
  if (world.day < trend.day) trend.samples = [];
  trend.day = world.day;
  trend.samples.push({ day: world.day, treasury: world.treasury, grain: world.grain, population: world.population });
  while (trend.samples.length > 2 && world.day - trend.samples[1].day >= 30) trend.samples.shift();
  const base = trend.samples[0];
  trendMark('#treasury-trend', world.treasury, base.treasury);
  trendMark('#grain-trend', world.grain, base.grain);
  trendMark('#population-trend', world.population, base.population);
  const points = series.length; sampleSeries(series, world);
  if (series.length !== points && started && !remote.view) keepSeries();
}

/** Faults met while drawing, by their message: each is told once, and written down for the diagnostics. */
const drawingFaults = new Set();
/**
 * Runs something that only shows the town. A picture that cannot be drawn must not stop the campaign, which is whole without
 * it: the player is told, may take a copy away with him, and time goes on.
 */
function drawn(show) {
  try { return show(); } catch (err) {
    console.error(err); const key = String(err?.message ?? err); if (drawingFaults.has(key)) return undefined;
    drawingFaults.add(key); recovery.error('drawing', err);
    const note = $('#fault-note') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fault-note' })); note.setAttribute('role', 'alert'); note.dataset.ui = '';
    note.innerHTML = `<span><strong>Something here could not be drawn.</strong> The town goes on, and nothing of it is lost.</span><button data-action="download-save">Download the campaign</button><button data-action="fault-close" aria-label="Close this note">${ico('close', 20)}</button>`;
    return undefined;
  }
}
// All views share the single calendar below. Slow it down to reading pace
// while someone is speaking. A player pause survives entering and leaving.
function livePanel() {
  return started && !remote.view && !lessonOf(world) && livePage(panel);
}
const businessDialogs = 'dialog.hearing[open],dialog.civic-story[open],dialog.bargain[open],dialog.audience-plan[open],dialog.seal-scene[open],#inquest[open]';
// The loop asks at every turn what lies over the map: it looks through these lists, which the browser keeps, and not through the page.
const dialogs = document.getElementsByTagName('dialog'), stages = document.getElementsByClassName('stage');
const isUp = (which = '*') => Array.prototype.some.call(dialogs, d => d.open && d.matches(which));
function reading() {
  return livePanel() || visit.at || matters.talking || rounds.active || !!$('#answer-card') || !!$('#walk-audience').querySelector('[data-business-clock]') || isUp(businessDialogs);
}
function calendarRate() {
  return quiet ? dayRate(5) : reading() ? readingRate : dayRate(speed, settings.daySeconds);
}
function updateBusinessClock() {
  if (!started || remote.view) return;
  const part = partName(budget), key = [world.day, part, paused, !!quiet].join('/');
  for (const el of $$('[data-business-clock]')) {
    if (el.dataset.businessClock === key) continue;
    const focus = el.contains(document.activeElement) && document.activeElement.dataset.clock;
    el.innerHTML = clockHTML(dayLabel(world, world.day), part, !paused, !quiet, 'beside' in el.dataset);
    el.dataset.businessClock = key;
    if (focus) el.querySelector('[data-clock="' + focus + '"]')?.focus({preventScroll:true});
  }
}
// Fast forwarding must not flash a succession of nights at the player.
function showHour(rate = 0) {
  const phase = rate > .25 ? .45 : solarPhase(Math.min(.99999, budget));
  if (renderer.civicPhase !== phase) {
    renderer.civicPhase = phase;
    if (paused) renderer.applyLight?.();
  }
  renderer.dayFraction = Math.min(1, budget);
  if (renderer.activity) renderer.activity.dayFraction = renderer.dayFraction;
}
function honourAgenda() {
  budget = Math.max(budget, phaseAt(booked(world)));
  showHour(paused ? 0 : calendarRate());
  updateBusinessClock();
}
function refreshBusiness() {
  if (livePanel()) renderPanel();
  if (visit.at && !$('#answer-card')) visit.show();
  for (const dialog of $$(businessDialogs)) dialog.dispatchEvent(new Event('civic-time'));
  updateBusinessClock();
}
function markElapsed(refresh = true) {
  if (!ruled() || remote.view || lessonOf(world)) return;
  const order = elapsedOrder(world, budget);
  if (order && command(world, order).ok) {
    commandRevision++;
    if (refresh) refreshBusiness();
  }
}
/** Stops the calendar at the hour it has reached. */
function halt() { paused = true; budget -= Math.floor(budget); }
function clockControl(action) {
  if (!started || remote.view) return;
  quiet = false;
  if (action === 'toggle') {
    paused = !paused;
    if (paused) markElapsed();
  } else {
    // Use the ordinary advancement, including appointments and interruptions.
    budget = 1;
    passDays(performance.now());
    // Whoever lets a day pass over an open page is told at once how the vote went that he was waiting for.
    if (voteUntold()) answer();
  }
  if (livePanel()) wasPaused = paused;
  sound.cue('time');
  updateHUD(action === 'next');
}
document.addEventListener('click', event => {
  const b = event.target.closest?.('[data-clock]');
  if (!b) return;
  event.preventDefault(); event.stopPropagation();
  clockControl(b.dataset.clock);
}, true);
const ROOM_MUSIC = Object.freeze({ templum: 'temple', caupona: 'tavern', horreum: 'granary' });
/** The kind of place the player is at (music-plan.js SCENES). */
function musicScene() {
  if (!started) return 'title';
  const scale = scaleNow();
  if (scale !== 'city') return scale === 'world' ? 'world' : 'country';
  if (!walking()) return 'town';
  if (indoors()) return ROOM_MUSIC[housePlan?.type] ?? 'house';
  const at = renderer.walkInfo?.();
  return at && !at.raised ? streetMusic(world.map, at.x, at.z) : 'street';
}
/** The music goes with the player. A town with no place of its own (a lesson, a seeded colony) hears what is common to Italy. */
function tuneMusic() { sound.setMusic(musicScene(), (started ? world.geography?.placeId : placeOf($('#scenario')?.value)?.id) ?? 'italia'); }
function updateHUD(redraw = false, effects = []) { drawn(() => paintHUD(redraw, effects)); paintKnock(); rehearseRaid(); }
function paintHUD(redraw, effects) {
  if (roadPlan && (roadPlan.day !== world.day || roadPlan.revision !== commandRevision || roadPlan.campaign !== campaignGeneration || roadPlan.remote !== remote.generation || remote.view || remote.joining || remote.token)) cancelRoadPlan();
  if (started && viewLevel === 'world') atlas.setWorld(world);
  if (started && viewLevel === 'hinterland') rural.setWorld(world);
  updateRuralInspector();
  sound.setScene(started ? scaleNow() : 'title');
  sound.setPlace(started ? world.geography?.placeId ?? 'italia' : null); tuneMusic();
  if (started && !remote.view) honourAgenda();
  renderer.setActivity?.({ paused, speed });
  const scenario = getContent(world).scenarios[world.options.scenario || 'colony'];
  if (scenario) $('#scenario-name').textContent = readable(scenario.name.split(' · ')[0]);
  refreshRiskOverlay();
  // Fire alert and the next town deed: always one glance away.
  const fires = world.fires?.length ?? 0, alert = $('#fire-alert');
  alert.hidden = !started || !fires; if (fires) alert.querySelector('span').textContent = fires > 1 ? `${fires} fires` : 'Fire!';
  if (redraw && started && !pendingScene) renderer.setWorld(world);
    const field = renderer.military, band = field?.band, war = $('#war-alert');
  // At contact the clock drops to normal speed, once: the fight should not pass unseen at ×5.
  if (band?.phase === 'fight' && contactSeen !== band.id) {
    contactSeen = band.id;
    const slowed = speed > 1;
    if (slowed) { speed = 1; budget = 0; renderer.setActivity?.({paused,speed}); }
    sound.cue('alarm');
    notify(`${band.name} reached ${band.place}.${slowed ? ' The clock slowed so you can respond.' : ''}`, true, 'military');
  }
  const alarm = started ? alarmText(world, field) : null; war.hidden = !alarm; if (alarm) war.querySelector('span').textContent = alarm;
  // Out of office: the reason every works button is refused must be one glance away.
  const seat = seatOf(world), out = started && outOfOffice(world), office = $('#office-chip'), toVote = seat ? Math.max(0, seat.nextElection - world.day) : 0;
  office.hidden = !started || !seat || !!lessonOf(world) || governed(world);
  const race = seat ? electionForecast(world) : null;
  const prognosis = seat && world.options.information !== 'strict' ? votePrognosis(world,race) : '';
  const rival = race?.rival && world.society.actors.find(a => a.id === race.rival.actor);
  const weakest = rival && world.factions.reduce((a,b) => a.support <= b.support ? a : b);
  const contest = rival ? `Leading rival ${rival.name} · Least support from ${weakest.name} (${weakest.support}%)` : '';
  office.dataset.tip = seat ? `${seat.name} · ${appointed(world) ? 'Command review' : 'Vote'} ${ahead(toVote)}${prognosis ? ' · ' + prognosis : ''}` : '';
  if (contest) office.dataset.tip += ' · ' + contest;
  office.classList.toggle('held', !out);
  if (!office.hidden) {
    office.querySelector('span').textContent = out ? `Out · ${toVote} d` : `${appointed(world)?'Review':'Vote'} · ${toVote} d`;
    const forecast = document.createElement('small');
    forecast.className = 'vote-outlook'; forecast.textContent = prognosis;
    if (prognosis) office.querySelector('span').append(forecast);
    if (rival) {
      const detail = document.createElement('small');
      detail.className = 'vote-contest';
      detail.textContent = `vs ${rival.name} · ${weakest.name} ${weakest.support}%`;
      office.querySelector('span').append(detail);
    }
    office.setAttribute('aria-label', office.dataset.tip);
  }
  if (governed(world) && started) {
    const line = officeLine(world); office.hidden = false; office.classList.toggle('held', line.held !== 'No office'); office.querySelector('span').textContent = line.held; office.dataset.tip = `${line.held} · ${line.vote}`; office.setAttribute('aria-label', office.dataset.tip); wasOut = out;
  }
  if (out !== wasOut && started && officeCampaign === campaignGeneration) { if(appointed(world))notify(out?'The commander has recalled you.':'Your commission has been restored.',out,'laurel'); else if (out) notify(`You lost the vote for ${seat.name}. Works, spending and taxes pass to the new holder until you win it back.`, true, 'laurel'); else if (wasOut) notify(`You hold ${seat.name} again.`, false, 'laurel'); }
  wasOut = out; officeCampaign = campaignGeneration;
  const next = deedsFor(world).filter(d => !world.living.honours.some(h => h.id === d.id)).map(d => ({ d, p: deedProgress(world, d.id) })).sort((a, b) => b.p - a.p)[0], chip = $('#deed-chip');
  chip.hidden = !started || !next || learning();
  if (next && chip.dataset.deed !== `${next.d.id}:${next.p}`) { chip.dataset.deed = `${next.d.id}:${next.p}`; chip.querySelector('i').innerHTML = ico(next.d.icon, 28); chip.querySelector('strong').textContent = next.d.title; chip.querySelector('small').textContent = `${next.p}%`; chip.querySelector('b').style.setProperty('--p', `${next.p}%`); chip.dataset.tip = next.d.text; }
  // Strict information (v4) shows the council's estimates, not exact figures.
  $('#treasury').textContent = world.options.information === 'strict' ? shown(world, world.treasury, 50) : n(world.treasury);
  // Standing orders answer routine petitions as they arrive.
  if (started && !remote.view && !governed(world)) for (const [id, choice, title] of standingAnswers(world, settings.standing)) { const r = command(world, { type: 'decide', id, choice }); if (r.ok) notify(`Standing order: ${title}`, false, 'council'); }
  const needs = started && !remote.view && !governed(world) ? needsNow(world, advice()) : [], needChip = $('#needs-chip');
  needChip.hidden = !needs.length || !hubTabs('town').some(([key]) => key === 'advisors'); if (needs.length) { needChip.querySelector('span').textContent = needs.length; needChip.dataset.tone = needs.some(x => x[4] === 'urgent') ? 'urgent' : ''; needChip.dataset.tip = needs.slice(0, 3).map(x => x[1]).join(' · '); }
  const family = familyOf(world), purse = $('#purse'), onRoad = started ? errandsOf(world) : [], errandChip = $('#errand-chip');
  purse.hidden = !started || !family || !!lessonOf(world);
  if (family) $('#purse-coins').textContent = n(family.wealth);
  errandChip.hidden = !onRoad.length;
  if (onRoad.length) { errandChip.querySelector('span').textContent = `${onRoad.length} · ${onRoad[0].due - world.day} d`; errandChip.dataset.tip = 'Messengers on the road\n' + onRoad.map(x => `${errandName(world, x.command)} · ${x.due - world.day} d`).join('\n'); }
  $('#grain').textContent = world.options.information === 'strict' ? shown(world, world.grain, 100) : n(world.grain);
  $('#population').textContent = world.options.information === 'strict' ? shown(world, world.population, 10) : n(world.population);
  $('#timber').textContent = n(world.timber);
  $('#stone').textContent = n(world.stone);
  const food = foodSummary(world);
  $('#food').textContent = `${food}%`;
  const ring = $('#food-ring');
  ring.style.strokeDasharray = `${(food * 0.9425).toFixed(1)} 94.25`;
  ring.closest('.stat').dataset.level = food >= 75 ? 'good' : food >= 45 ? 'fair' : 'poor';
  updateTrends();
  const when = almanacDate(world.day, world.startYearBCE ?? 240);
  const nundinae = world.settlement && world.day % NUNDINAE === 0;
  // The Roman date with the year of the city, and the Gregorian one beneath it; the consuls and the archon are in the tooltip and the almanac.
  const [romanDate, gregorianDate] = dateLabel(world.day).split(' · ');
  $('#date-label').textContent = romanDate;
  $('#year-label').innerHTML = `${nundinae ? '<span>Market day</span>' : ''}${e(gregorianDate)}`;
  const s = season(world.day);
  if ($('#season-ico').dataset.s !== s) { $('#season-ico').dataset.s = s; $('#season-ico').innerHTML = ico(s.toLowerCase(), 34); }
  // The icon is today's sky; the year's outlook, which the harvest follows, is in the label.
  const sky = skyOf(world);
  const local=canTend(world),conditions=local?localDay(world):null;
  document.body.classList.toggle('local-sky',local);
  $('#date').dataset.panel=local&&!lessonOf(world)?'weather':'economy';
  if ($('#weather-ico').dataset.w !== sky) { $('#weather-ico').dataset.w = sky; $('#weather-ico').innerHTML = ico(sky === 'dry' ? 'drought' : sky, 26); }
  $('#date').dataset.tip = `${dateLinesOf(world).join('\n')}\n${s} by the sun${when.civil.julian ? '' : when.civil.ahead > 20 ? `: the calendar runs ${tally(when.civil.ahead, 'days')} ahead` : ''}${when.civil.added && !when.civil.julian ? ` · a year of ${tally(when.civil.days, 'days')}, with an intercalary month` : ''} · ${conditions?skyName(conditions)+' today · '+windNames[conditions.wind]+' wind':SKY_TIP[sky]} · ${WEATHER_TIP[world.weather] || world.weather}${nundinae ? ' · Market day: stall-holders pay fees at each working market' : ''}`;
  const L = world.living, ribbon = $('#war-ribbon');
  ribbon.hidden = !started || !L?.war;
  if (L?.war) { ribbon.querySelector('span').textContent = readable(L.war); ribbon.dataset.tip = `At war: ${readable(L.war)}`; }
  const dig = $('#dignitas');
  const points = L && !governed(world) ? dignitas(world) : 0;
  dig.hidden = !points;
  dig.textContent = points;
  // Let the closing review take precedence when the census falls on the same day.
  checkYear();
  // The veil over the map follows the day's sky; the icon beside the date keeps the year's outlook.
  document.body.dataset.weather = started && viewLevel === 'city' ? skyOf(world) : '';
  document.body.dataset.season = s.toLowerCase();
  const pauseBtn = $('#pause');
  pauseBtn.innerHTML = ico(paused ? 'play' : 'pause', 34);
  pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  pauseBtn.dataset.tip = paused ? 'Resume' : 'Pause';
  pauseBtn.dataset.shortcut = 'pause';
  pauseBtn.classList.toggle('running', !paused);
  $('#time-status').textContent = paused ? 'Paused' : started && !quiet && reading() ? '2 min/day' : speed === 1 ? `${1/dayRate(1,settings.daySeconds)} s/day` : `${tally(dayRate(speed), 'days')}/s`;
  for (const b of $$('[data-speed]')) {
    const active = Number(b.dataset.speed) === speed;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  }
  if (remote.view) { $('#time-status').textContent = remote.view.region.paused ? 'Shared clock paused' : 'Shared clock'; pauseBtn.disabled = !remote.view.own.host; }
  else pauseBtn.disabled = false;
  $$('[data-speed]').forEach(b => (b.disabled = !!remote.view));
  const waiting = mattersWaiting();
  $('#petition-count').hidden = !waiting;
  $('#petition-count').textContent = waiting;

  lead(); updateGuide(); updateInspector(); updateGoals(); updateFlows();
  minimap.draw(renderer.getViewContext?.(), selected);
  refreshUndo();
  extensions.refresh();
  if (worksPlacement.pending) hoverTile(null);
  const batch = started ? newsSince(world.events, lastEvent) : [];
  // A private bargain shows its own findings, terms, and receipt. Preserve
  // the event log and other headlines without repeating the tablet as a toast.
  const dealing = batch.length && (sealDawn === world.day || $('dialog.seal-scene[open]'));
  const deal = dealing && sealView(world);
  const event = headline(deal ? batch.filter(ev => ev.title !== (sealDawn === world.day ? deal.record[0]?.title : deal.title)) : batch, occasionOf, world);
  if (deal) lastEvent = batch[0].id;
  news.button.hidden = !started || !!remote.view || viewLevel !== 'city' || !!lessonOf(world);
  if (started && !remote.view) {
    news.observe(world, BUILDINGS, batch, effects);
    if (!news.button.hidden) news.summary(world, event);
  }
  if (event) {
    lastEvent = batch[0].id;
    // Petitions open the council so the player can act directly from their card.
    const occasion = occasionOf(event), honour = event.title.startsWith('Honour: '), petition = priority(world, event) === 'decision';
    const announced = !panel && ((occasion && !honour) || ['urgent', 'significant'].includes(event.severity));
    if (occasion && !panel && !honour) showScene(event, occasion[0], occasion[1], petition ? 'council' : 'chronicle');
    // A report pinned to its building on the map and listed beside the lenses needs no third copy in the middle of the screen.
    else if (event.severity === 'significant' && !honour && !news.button.hidden && news.anchors.has(event.id)) { /* seen on the map */ }
    else if (['urgent', 'significant'].includes(event.severity) && !panel && !honour && sightOf(event)) showScene(event, null, sightOf(event), petition ? 'council' : 'chronicle');
    else if (['urgent', 'significant'].includes(event.severity) && !panel) notify(honour ? event.title.slice(8) : event.title, false, eventIcon(event), honour ? 'honour' : '');
    // What is announced is also heard: the horn for the levy, beaten bronze for an alarm, the drum for a feast.
    if (announced && occasion?.[0] !== 'festival-procession') sound.cue(honour ? 'news' : eventCue(event));
  }
  // Election day: when the town has voted, the count is read out before anything else is done.
  if (started && !remote.view && !lessonOf(world)) {
    const poll = lastPoll(world);
    if (poll && poll.day > comitiaSeen) {
      comitiaSeen = poll.day;
      if (!panel && settings.comitia !== false && world.settlement?.realm?.house && world.day - poll.day <= 3) { comitiaStep = 0; openPanel('comitia'); }
    }
  }
  // At speed a card would outlive its news by months: one is taken down once its day is a month past (and it has had a few seconds).
  for (const t of $$('#toasts .scene[data-day]')) if (!t.classList.contains('out') && (world.day < Number(t.dataset.day) || (world.day - Number(t.dataset.day) > 30 && performance.now() - Number(t.dataset.shown) > 4000))) { t.classList.add('out'); setTimeout(() => t.remove(), 400); }
  // A feast the town keeps: the procession, and what is done that day.
  if (started && !remote.view && world.day !== feastDay) {
    const previous=feastDay; feastDay=world.day;
    if(!panel && !lessonOf(world) && settings.feastCards!==false && event?.severity!=='urgent') {
      for(let d=world.day;d>Math.max(previous,world.day-32);d--){
        const feast=keptFeast(world,d);
        if(!feast)continue;
        const year = civil(d, world.startYearBCE, !world.options.constitutionRevision).yearBCE;
        festivalCard(feast.title,feast.text,feast.art,world.settlement?.realm ? 'realm:gods' : 'almanac',year);
        break;
      }
    }
  }
}

const FLOW_TITLES = { treasury: SIGNS.chest.name, grain: SIGNS.store.name, population: SIGNS.people.name, timber: SIGNS.timber.name, stone: SIGNS.stone.name };
const FLOW_PANEL = { treasury: 'economy', grain: 'economy', population: 'people', timber: 'resources', stone: 'resources' };
const signed = n => `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toLocaleString('en')}`;
/** Keeps one snapshot per day for 30 days and redraws an open flow popover. The newest snapshot that is at least
 * 30 days old stays as the base: a fast calendar can pass a month between two refreshes, and with every older
 * snapshot dropped the popover compared today with today and said nothing had moved. */
function updateFlows() {
  if (!started || !flowHistory.length) return;
  if (remote.view) {
    for (const stat of $$('.ledger [data-flow]')) {
      stat.querySelector('.runway')?.remove();
      stat.classList.remove('depleting');
      if (stat.dataset.baseTip) stat.dataset.tip = stat.dataset.baseTip;
    }
    const line = $('#outlook-line'); line.replaceChildren(); delete line.dataset.now; return;
  }
  // What runs out stands under its figure, what is to come in its account; on a phone all of it is one line across the bar.
  const seasonal = lessonOf(world) ? {} : seasonalOutlook(world), ending = [], line = $('#outlook-line');
  if (world.day < flowHistory.at(-1).day) flowHistory = [];
  if (world.day !== flowHistory.at(-1)?.day) { flowHistory.push(flowSnapshot(world)); while (flowHistory.length > 2 && flowHistory[1].day <= world.day - 30) flowHistory.shift(); }
  for (const key of ['treasury','grain','timber','stone','population']) {
    const stat = $('[data-flow="' + key + '"]'), projection = forecast(flowHistory[0], world, key);
    const warn = projection?.days != null && projection.days <= 30 && key !== 'population';
    stat.classList.toggle('depleting', warn);
    if (!stat.dataset.baseTip) stat.dataset.baseTip = stat.dataset.tip;
    stat.dataset.tip = stat.dataset.baseTip + (projection ? ' · Recent pace ' + signed(projection.monthly) + ' per 30 days' + (projection.days !== null ? ' · At this pace, depleted in ' + projection.days + ' days' : '') : '');
    if (seasonal[key]) stat.dataset.tip += ' · ' + seasonal[key] + (key === 'grain' ? ` · Regional estimate ${world.harvestForecast}%, not a guaranteed delivery` : '');
    let cue = stat.querySelector('.runway');
    if (warn) {
      if (!cue) { cue = document.createElement('small'); cue.className = 'runway'; stat.append(cue); }
      cue.textContent = '≈ ' + projection.days + ' d'; ending.push(`<b><span>${e(stat.dataset.label)}</span> ${cue.textContent}</b>`);
    } else cue?.remove();
  }
  const words = [...ending, ...[seasonal.grain, seasonal.settlers].filter(Boolean).map(x => `<span>${x}</span>`)].join(' · ');
  if (line.dataset.now !== words) { line.dataset.now = words; line.innerHTML = words; }
  if (flowOpen) renderFlow(flowOpen);
}
function flowTable(report) {
  return `<table class="flow-table">${report.rows.map(([label, n, icon]) => `<tr class="${n < 0 ? 'out' : 'in'}"><td>${ico(icon, 18)}${e(label)}</td><td>${signed(n)}</td></tr>`).join('')}<tr class="net"><td>Change</td><td>${signed(report.net)}</td></tr></table>`;
}
function renderFlow(kind) {
  const pop = $('#flow-pop'), base = flowHistory[0], now = flowReport(world, base, kind), days = world.day - base.day, outlook = lessonOf(world) ? null : seasonalOutlook(world)[kind];
  const projection = forecast(base, world, kind);
  pop.innerHTML = `<header><strong>${FLOW_TITLES[kind]}</strong><button class="x" data-action="close-flow" aria-label="Close" data-ico-btn="close"></button></header>
   <p class="flow-when">${days ? `Last ${days} day${days === 1 ? '' : 's'}, since ${e(fullDate(world, base.day))}` : 'Let time pass to see what moves it.'}</p>
   ${outlook ? `<p class="flow-when">${e(outlook)}</p>` : ''}
   ${projection ? `<p class="projection"><b>${signed(projection.monthly)} per 30 days</b>${projection.days !== null && kind !== 'population' ? projection.days > 360 ? ' · More than a year in hand' : ' · About ' + projection.days + ' days left' : ''}<br>At the recent pace, including one-off orders. Future deliveries and harvests may change this.</p>` : ''}
   ${(kind === 'treasury' || kind === 'grain') && series.filter(x => Number.isFinite(x[kind])).length > 2 ? `<div class="flow-spark">${sparkline(series.map(x => x[kind]), FLOW_TITLES[kind], 260, 44)}<small>Month by month</small></div>` : kind === 'population' && world.stats.populationHistory.length > 1 ? `<div class="flow-spark">${sparkline(world.stats.populationHistory.map(h => h.count), 'Residents', 260, 44)}<small>Month by month</small></div>` : ''}
   ${now.context ? days ? `<p class="flow-net">${tally(signed(now.net), 'residents')}</p>` : '' : days || now.rows.length ? flowTable(now) : ''}
   ${now.context ? `<ul class="flow-context">${now.context.map(([label, value, icon, tone]) => `<li class="${tone}">${ico(icon, 18)}<span>${e(label)}<b>${e(value)}</b></span>${ico(tone === 'warn' ? 'warning' : 'check', 18)}</li>`).join('')}</ul>` : ''}
   ${kind === 'timber' && world.logistics?.wildlife?.length ? `<p class="small">${world.conserve ? 'Conservative land use has stopped public hunting.' : 'Every 90 days hunters spend 1 timber per animal for 6 meat. Conservative land use stops these hunts.'}</p>` : ''}
   <button class="secondary" data-panel="${FLOW_PANEL[kind]}">${e(pageTitle(FLOW_PANEL[kind]))}</button>`;
  paintIcons(pop);
}
function openFlow(kind, anchor) {
  const pop = $('#flow-pop');
  if (flowOpen === kind && !pop.hidden) { closeFlow(); return; }
  flowOpen = kind; renderFlow(kind); pop.hidden = false;
  const r = anchor.getBoundingClientRect(), rail = $('.rail').getBoundingClientRect();
  const left = rail.left < 40 && rail.height > rail.width ? rail.right + 8 : 8;
  pop.style.left = `${Math.min(innerWidth - pop.offsetWidth - 8, Math.max(left, r.left + (r.width - pop.offsetWidth) / 2))}px`;
  pop.style.top = `${r.bottom + 8}px`; pop.style.maxHeight = `${innerHeight - r.bottom - 16}px`;
}
function closeFlow() { flowOpen = null; $('#flow-pop').hidden = true; }

const RAIL_TIPS = { town: 'The day: what is left of it, who is waiting, what the steward says', council: 'The desk: matters, decrees, offices, the forum, the watch, Rome', people: 'People: faces, your house, your kin, your land', trade: 'Trade: neighbours, merchants, market day, shops and works', records: 'Books: money, bread, the annals, the Compendium' };
const ruled = () => started && !remote.view && governed(world);
const hubs = () => hubsOf(ruled());
const polityState = { open: null, all: false, find: '', kind: 'near', face: null, purpose: null, place: null, budget: 0 };
const lastTab = {};
/** How many matters wait for your answer. */
const mattersWaiting = () => ruled() ? officeLine(world).waiting : world.decisions.length;
/** The words of the rail as the page was written, in English. */
const RAIL_WORDS = $$('.rail button[data-label]').map(b => [b, b.dataset.label]);
/** Under the icons of a phone there is room for one short word: each language has its own (“Settings · phone”). */
function nameRail() {
  for (const [b, name] of RAIL_WORDS) { const word = (ruled() && b.dataset.hub ? TOWN_HUBS[b.dataset.hub][0].split(' &')[0] : name).replace(/^The (.)/, (_, x) => x.toUpperCase()); b.dataset.short = translate(`${word} · phone`).replace(/ · phone$/, ''); }
}
/** Shows only what the current lesson teaches; real campaigns show everything. */
function applyLessonGates() {
  const lesson = started ? lessonOf(world) : null;
  const keep = (el, allowed) => el.classList.toggle('lesson-hidden', !allowed);
  const panels = key => !lesson || ['goals', 'settings', 'history'].includes(key) || lesson.panels.includes(key);
  const views = level => !lesson || lesson.views.includes(level);
  const lenses = key => !lesson || key === 'none' || !!lesson.overlays?.includes(key);
  for (const b of $$('.rail [data-panel]:not([data-hub])')) keep(b, panels(b.dataset.panel));
  // A hub shows while any of its tabs is open to the player, and names the first of them.
  for (const b of $$('.rail [data-hub]')) { const first = started ? hubTabs(b.dataset.hub)[0]?.[0] : hubs()[b.dataset.hub][1][0][0]; b.hidden = !first; if (first) b.dataset.panel = first; if (ruled()) { b.dataset.label = TOWN_HUBS[b.dataset.hub][0].split(' &')[0]; b.dataset.tip = RAIL_TIPS[b.dataset.hub]; b.setAttribute('aria-label', TOWN_HUBS[b.dataset.hub][0]); } }
  nameRail();
  for (const b of $$('.scales [data-view-level]')) keep(b, views(b.dataset.viewLevel));
  keep($('.scales [data-action="scale-world"]'), views('world'));
  keep($('.scales [data-action="walk"]'), !lesson);
  // A switch with one position is no switch.
  $('.scales').classList.toggle('lesson-hidden', $$('.scales button:not(.lesson-hidden)').length < 2);
  for (const b of $$('#lens-list [data-overlay]')) keep(b, lenses(b.dataset.overlay));
  for(const k of ['thirsty','needs'])$('#lens-list [data-overlay="'+k+'"]').hidden=!world.settlement;
  $('#lens-list [data-overlay="wetness"]').hidden=!started||!canTend(world);
  $('#lens-list [data-overlay="signals"]').hidden=!started||!canSignal(world);
  keep($('.lenses'), !lesson || !!lesson.overlays?.length);
  applyGuideGates();
}

/** The goals card, goal records, the lesson-complete moment and the end-of-term review. */
/** Says once that a local dispute has come before the council, and again when the parties return. */
let disputeSeen = '';
function announceDispute() {
  const dispute = remote.view || governed(world) || !world.authority.spend || lessonOf(world) ? null : streetCase(world), key = dispute && !dispute.wait ? dispute.site + dispute.stage + dispute.due : '';
  if (key && key !== disputeSeen) notify(`${dispute.title} · ${dispute.stage === 1 ? 'The parties are' : 'The parties are back'} before the council.`, false, 'council');
  disputeSeen = key;
}
function updateGoals() {
  const card = $('#goals-card');
  card.hidden = !started || !!remote.view || viewLevel !== 'city' || learning();
  if (!started || remote.view) return;
  const set = goalsFor(world, { seen: uiSeen }, progress);
  if (set?.kind === 'campaign') {
    const key = campaignKey(world), record = progress.campaigns[key] ??= {};
    let changed = false;
    for (const g of set.goals) if (g.state === 'met') { record[g.id] = world.day; changed = true; notify(`Goal reached: ${g.text}`, false, 'laurel', 'honour'); }
    // A replay of the same seed can reach closing day with a different balance.
    if (!termReviewed && world.day === set.deadline && !panel) delete record.closing;
    if (closeTerm(world,record)) changed=true;
    if (world.day >= set.deadline && !termReviewed && !panel) {
      // Mark the review only when we can display it. Closing it leaves the clock stopped.
      termReviewed = record.reviewed = true;
      changed = true; halt();
      if (document.body.classList.contains('photo')) togglePhoto(false);
      openPanel('goals');
    }
    if (!governed(world) && passedOver(world) && !record.passedOver) { record.passedOver = world.day; changed = true; paused = true; openPanel('goals'); }
    if (changed) saveProgress();
  }
  if (set?.kind === 'lesson' && set.goals.every(g => g.state === 'done')) {
    if (!progress.lessons[set.lesson.id]) { progress.lessons[set.lesson.id] = true; saveProgress(); }
    // Whatever page is open is read to its end first.
    if (!lessonCelebrated && !panel) { lessonCelebrated = true; paused = true; openPanel('goals'); }
  }
  if (card.hidden) return;
  const free = !lessonOf(world), html = (free ? battleLinks(world) : '') + goalsCard(world, { seen: uiSeen }, progress) + (free ? marketLink(world) : '') + storyLink(world, true) + (free ? abroadLink(world) + gamesLink(world) + contioLink(world) : '');
  announceDispute();
  if (html !== goalsHTML) { goalsHTML = html; card.innerHTML = html; paintIcons(card); }
}

/** Starts a lesson: a morning at Cosa, with its briefing. */
function startLesson(id) {
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson) return;
  begin(lessonWorld(lesson)).then(begun => { if (begun) openPanel('goals'); }).catch(err => notify(err.message, true));
}

/** Starts the first days: the short story by which the game is learnt (first-days.js). */
const startFirstDays = () => begin(firstDaysWorld()).catch(err => { notify(err.message, true); return false; });
/** Whether somebody plays here for the first time: nothing has been saved, learnt or finished, and he has not been asked yet. */
const newcomer = () => settings.hints === undefined && !navigator.webdriver && $('#continue').hidden && !progress.learnt.length && !Object.keys(progress.lessons).length && !Object.keys(progress.campaigns).length;

function renderLadder() { const box = $('#lesson-ladder'); if (box) { box.innerHTML = ladderHTML(progress); paintIcons(box); } }

// The guide shows what it asks for: the work to build, painted as in the build menu, or the panel's engraving.
const GUIDE_PLATES = { road: 'road', well: 'well', people: 'people', region: 'landing', economy: 'grain', chronicle: 'book', council: 'temple', coin: 'treasury', bread: 'grain', grain: 'grain', petition: 'temple', temple: 'temple', market: 'market' };
const guidePicture = (tool, panel, glyph) => tool && BUILDINGS[tool] && tool !== 'road' ? portrait(tool, 64) : ico(GUIDE_PLATES[glyph] ?? glyph ?? GUIDE_PLATES[tool] ?? GUIDE_PLATES[panel] ?? 'book', 60);
// ── Being shown the game ── the first days, press by press (first-days.js), and a word in time in any other campaign (hints.js).
const hubOf = panel => Object.keys(hubs()).find(h => hubs()[h][1].some(([k]) => k === panel)) ?? null;
/** What the page lends to whoever leads the player over it (taps.js). A tab may stand for several pages and carry their common name. */
const lent = () => ({
  paused, walks: !!renderer.enterWalk, speaker: steward(world), hub: hubOf, page: pageTitle,
  tab: panel => { const group = TAB_GROUPS.ruled[hubOf(panel)]?.find(g => g.keys.includes(panel)); return group && hubTabs(hubOf(panel)).filter(([k]) => group.keys.includes(k)).length > 1 ? group.label : pageTitle(panel); },
  rail: panel => { const b = $(hubOf(panel) ? `.rail [data-hub="${hubOf(panel)}"]` : `.rail [data-panel="${panel}"]`); return (matchMedia(PHONE).matches ? b?.dataset.short : b?.dataset.label) ?? pageTitle(panel); }
});
const HINT_ICON = 'laurel', ASIDE = new Set(['settings', 'menu', 'howto', 'history', 'advanced', 'editor']);
let stationAt = { key: null, now: null }, wasAt = null, waited = false, ending = false, hint = null, hintDay = 0, chosenTown = '';
/** Where the player stands in the first days: { station, index }, or null. Read once for each state of the campaign: every gate asks for it. */
function firstDaysNow() {
  if (!started || remote.view || !ruled()) return null;
  const key = `${campaignGeneration}/${world.day}/${world.journal.length}/${uiSeen.size}`;
  if (stationAt.key !== key) stationAt = { key, now: stationNow(world, uiSeen) };
  return stationAt.now;
}
const learning = () => !!firstDaysNow(), hintsOn = () => levelOf(settings) !== 'goal';
/** The step of a hint that is being shown: { step, at, of }, or null. */
const hintStep = () => hint?.open ? stepNow(world, hint.chapter, uiSeen, lent()) : null;
const spotlight = new Spotlight({
  // Whoever opens the settings or a book to read is not led on until he closes it.
  dark: () => !started || battleLive() || ASIDE.has(panel) || !!$('#welcome:not([hidden]), dialog.levels[open]'), ground: groundBox,
  paint: el => { paintIcons(el); if (started) paintFaces(el, world); }, press: spotPressed
});
let sightTold = 0;
/** Something was opened or looked at. If whoever leads waited for it, the next step is there with the next picture. */
function noteSight(kind, key) {
  const known = uiSeen.size; uiSeen.add(`${kind}:${key}`);
  if (uiSeen.size > known && (learning() || hint)) sightTold ||= requestAnimationFrame(() => { sightTold = 0; updateHUD(); });
}
/** What a hint teaches is known from now on, and in every campaign. */
function learn(...ids) { const known = new Set(progress.learnt); for (const id of ids) known.add(id); if (known.size > progress.learnt.length) { progress.learnt = [...known]; saveProgress(); } }
/** The chapters that could be shown in this campaign now, for the list under “How to play”. */
const hintable = () => started && ruled() && !lessonOf(world) && !learning() ? showable(world, lent()) : [];
/** Goes on with the first days, or with a hint: called whenever the campaign or the page has changed. */
function lead() {
  const now = firstDaysNow(), level = levelOf(settings), waits = !!now && waitsForTime(world, now.station);
  // The days rest as soon as there is something to do again.
  if (waited && !waits) { paused = true; if (livePanel()) wasPaused = true; sound.cue('news'); } waited = waits;
  const at = now ? `${campaignGeneration}/${now.station.id}` : isFirstDays(world) && storyOver(world) ? `${campaignGeneration}/over` : null;
  if (at !== wasAt) {
    const before = wasAt; wasAt = at; if (before && now) { if (tool) clearTool(); if (selected !== null) { selected = null; renderer.setSelected(null); } }
    applyGuideGates(!!before); renderBuildTray(); if (at?.endsWith('/over') && before?.startsWith(`${campaignGeneration}/`)) { ending = true; whenQuiet(endFirstDays); }
  }
  // The last word is read to its end before the story is.
  if (ending) { const last = STATIONS.at(-1); spotlight.show(level === 'goal' ? null : { key: at, level, title: last.title, count: `${STATIONS.length} of ${STATIONS.length}`, speaker: steward(world), taps: said() }); return; }
  if (now) { hint = null; spotlight.show({ key: at, level, title: now.station.title, count: `${now.index + 1} of ${STATIONS.length}`, speaker: steward(world), wish: now.station.wish, taps: tapsOf(world, now.station, lent()) }); return; }
  if (!hintsOn() || !started || remote.view || !ruled() || lessonOf(world) || world.fate.over || world.fate.house || world.fate.town) { hint = null; spotlight.show(null); return; }
  if (hint?.open && !hintStep()) { learn(hint.chapter.id); hint = null; notify('You know that now.', false, HINT_ICON); }
  if (!hint) { const chapter = hintFor(world, progress.learnt, hintDay, uiSeen, lent()); if (chapter) { hint = { chapter, open: false }; hintDay = world.day; } }
  if (!hint) { spotlight.show(null); return; }
  const step = hintStep(), { chapter } = hint, own = { key: `${campaignGeneration}/${chapter.id}/${step?.step.id ?? 'word'}`, level, title: chapter.title, speaker: steward(world) };
  // First the word itself, on the map and never over a page; whoever wants to be shown says so.
  spotlight.show(step ? { ...own, count: step.of > 1 ? `${step.at + 1} of ${step.of}` : '', taps: [...said(), ...step.step.taps(world, lent()), ...back] }
    : { ...own, count: '', offer: true, taps: [tap(['.works', '.rail'], '', chapter.lesson, { bare: true, clear: ['#knock', '#goals-card', '#guide', '.chart-room', '.rail', '.works', '.timepiece'] })] });
}
/** One of the buttons on the card of whoever leads. */
function spotPressed(act) {
  if (act === 'hide') { settings.hintsWas = settings.hints; settings.hints = 'goal'; persistSettings(); if (!learning()) notify('No more hints. Settings bring them back.', false, 'howto'); }
  else if (act === 'show') { settings.hints = settings.hintsWas ?? 'full'; persistSettings(); }
  else if (act === 'open') hint.open = true;
  else if (act === 'later') { learn(hint.chapter.id); hint = null; }
  else if (act === 'seen') { const step = hintStep(); if (step) uiSeen.add(`step:${step.step.id}`); }
  $('#guide').dataset.step = ''; applyGuideGates(); renderBuildTray(); updateHUD(); paintGuide();
}
/** Runs once no page, scene or card is open. */
function whenQuiet(run) { const generation = campaignGeneration, look = () => { if (generation !== campaignGeneration) return; if (panel || coramLive() || $('#answer-card, dialog[open], .stage')) setTimeout(look, 300); else run(); }; setTimeout(look, 900); }
/** A dialog of the course, which answers with the `data-level` of what was pressed in it. */
function askLevel(html, name) {
  return new Promise(done => {
    const d = Object.assign(document.createElement('dialog'), { className: `levels ${name}`, innerHTML: html }); d.setAttribute('aria-labelledby', 'levels-title'); document.body.append(d); paintIcons(d); if (started) paintFaces(d, world);
    d.addEventListener('click', ev => { const b = ev.target.closest('[data-level]'); if (b) { d.returnValue = b.dataset.level; d.close(b.dataset.level); } }); d.addEventListener('close', () => { d.remove(); done(d.returnValue || 'close'); }, { once: true });
    d.showModal(); d.querySelector('button').focus({ preventScroll: true });
  });
}
/** The town and the year chosen on the title page. */
const choice = () => { const id = $('#scenario').value; return { id, town: TOWNS[id]?.town ?? 'the town', year: TOWNS[id]?.eras?.[chosenEra - 1]?.start ?? contentUI.baseCatalog.scenarios[id]?.startYearBCE }; };
/** Asks how much is to be explained, and begins the first days unless the answer is no. `going`: whether a town has been chosen, to which one may go at once and to which the story leads on. */
async function offerFirstDays(going = false) {
  const { id, town, year } = choice(), name = year ? `${town}, ${yearLabel(year)}` : town, level = await askLevel(levelsHTML(going ? name : ''), 'choose'); if (level === 'close') return 'close';
  settings.hints = level === 'none' ? 'short' : level; persistSettings(); if (level === 'none') return 'none';
  // The story is played at Cosa in 197 itself: whoever had chosen that has no further to go.
  chosenTown = going && !(id === 'cosa-218' && year === 197) ? name : ''; return startFirstDays();
}
/** The end of the first days. What they taught is known; the town that had been chosen is a press away. */
async function endFirstDays() {
  ending = false; learn('door', 'decide', 'works', 'beyond'); paused = true; updateHUD(); const way = await askLevel(endingHTML(world, chosenTown), 'ending');
  if (way === 'on' || way === 'menu') { await action('menu'); if (way === 'on') await action('new', $('[data-action="new"]')); } else $('#world').focus({ preventScroll: true });
}

// What the open step marks on the map, under the reach of a work being placed.
let guidePaint = [], guidePins = [], markedAt = { key: null, ground: null };
const GUIDE_GROUND = '#ff8c2b', marking = () => { const step = hintsOn() ? firstDaysNow()?.station ?? hintStep()?.step : null; return step?.site ? step : null; };
/** The ground marked: { tile, cells, homes }. Kept for the day, since the search reads the whole map. */
function markedGround() {
  const step = marking(); if (!step || !step.site) return null; const key = `${campaignGeneration}/${step.id}/${world.day}/${world.journal.length}`;
  if (markedAt.key !== key) markedAt = { key, ground: step.site(world) }; return markedAt.ground;
}
function paintGuide() {
  const ground = viewLevel === 'city' && started ? markedGround() : null; guidePaint = ground && tool === marking().tool ? ground.cells.map(id => ({ id, color: GUIDE_GROUND })) : [];
  const pins = ground ? [[ground.tile, nameOf(marking().tool)]] : [], nav = $('#guide-pins'), key = JSON.stringify(pins);
  if (nav.dataset.key !== key) { nav.dataset.key = key; nav.innerHTML = pins.map(([, label]) => `<span>${e(label)}</span>`).join(''); guidePins = pins.map(([id], i) => ({ id, el: nav.children[i] })); }
  if (!worksPlacement.pending) showReach(null);
}
/** The best of the marked ground as a box on the screen, while the work for it is in hand and the ground is to be seen. */
function groundBox() {
  const ground = tool && viewLevel === 'city' && !panel && tool === marking()?.tool ? markedGround() : null, t = ground && world.map.tiles[ground.tile]; if (!t || !renderer.screenForPoint) return null;
  const r = $('#world').getBoundingClientRect(), at = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, z]) => renderer.screenForPoint(t.x + x, t.y + z)), xs = at.map(p => r.left + p.x), ys = at.map(p => r.top + p.y), box = { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
  return box.right > 0 && box.bottom > 0 && box.left < innerWidth && box.top < innerHeight ? box : null;
}
/** Keeps the pins over their parcels as the camera moves. */
function placePins() {
  const hidden = !started || viewLevel !== 'city' || walking() || !!panel || document.body.classList.contains('photo');
  for (const { id, el } of guidePins) { const p = hidden ? null : renderer.screenForTile(id); el.hidden = !p || p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight; if (!el.hidden) el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-140%)`; }
}
/** Which parts of the page the first days have come to. Everything, where nobody is led. */
const partOpen = key => { const now = hintsOn() ? firstDaysNow() : null; return !now || !PARTS_OF_PAGE.includes(key) || openedBy(now.index).has(key); };
const PART = Object.freeze({ works: '.works', lenses: '.lenses', scales: '.scales', map: '.chart-room', goals: '.rail [data-panel="goals"]' });
/** Shows as much of the page as has been needed; what has just been opened glows for a moment. */
function applyGuideGates(fresh = false) {
  for (const key of PARTS_OF_PAGE) { const el = $(PART[key] ?? (key.startsWith('hub:') ? `.rail [data-hub="${key.slice(4)}"]` : 'nothing')); if (!el) continue; const shut = !partOpen(key); if (el.classList.contains('not-yet') === shut) continue; el.classList.toggle('not-yet', shut); if (!shut && fresh) { el.classList.add('fresh'); setTimeout(() => el.classList.remove('fresh'), 5200); } }
  document.body.classList.toggle('taught', hintsOn() && learning());
}
/** The steward’s word on the map, as things change. */
function updateGuide() {
  const guide = $('#guide'); guide.hidden = !started || !settings.guide || !!lessonOf(world) || learning() || !!hint || viewLevel !== 'city' || selected !== null || !!tool || !!category;
  if (guide.hidden) return;
  const live = governed(world) ? [] : officeAdvice(world).filter(tip => !dismissedTips.has(tip.key));
  showAdvice(guide, live[0]?.tone === 'bad' ? live[0] : advice(live)[0]);
}

function advice(live = officeAdvice(world)) {
  // The steward keeps the house while you are away: he has nothing to tell you on the road.
  const alarm = !!world.settlement?.world?.threats.length;
  if (governed(world)) { if (!polity.inTown(world, polity.you(world))) return []; const [text, page] = counsel(world); return [{ alarm, key: `${alarm ? 'alarm' : 'morning'}:${world.day - world.day % 10}`, icon: 'domus', title: 'Your steward', speaker: steward(world), text, panel: page }].filter(t => !dismissedTips.has(t.key)); }
  const tips = [], food = foodSummary(world), L = world.living, m = Math.floor((world.day % 360) / 30);
  const wells = world.map.tiles.filter(t => (BUILDINGS[t.building?.type]?.role || t.building?.type) === 'well' && t.building.progress === 100).length;
  const overdueCost = world.decisions.reduce((sum,d)=>sum+deadlineCost(world,d),0);
  if (world.decisions.length) tips.push({ key: 'petitions', icon: 'petition', title: `${world.decisions.length} petition${world.decisions.length > 1 ? 's' : ''} at the council`, text: overdueCost ? `Miss these deadlines and the treasury could pay up to ${tally(overdueCost, 'coins')}. Answer before the dates shown.` : 'Silence costs support. Hear the petitioners before the deadlines.', panel: 'council' });
  if (food < 80) tips.push({ key: 'hunger', icon: 'bread', title: 'Households go hungry', text: !world.authority.spend?'Check which households need food. Your office cannot release the public reserve.':
    !world.grain?'The granary is empty. Check neighbouring grain supplies and open routes.':
    world.ration?'The ration is already open. Distribute more now or arrange imports.':'Distribute grain now or open a standing ration.', panel: 'economy' });
  if (world.grain < world.population * 6) tips.push({ key: 'reserve', icon: 'grain', title: 'The public reserve runs low', text: 'Arrange an import before the lean months of late winter.', panel: 'region' });
  if (world.population > world.housing * 0.95) tips.push({ key: 'crowded', icon: 'road', title: 'The town is crowded', text: roomAdvice(world), ...(ownerPlots(world).length ? { tool: 'road' } : { panel: 'people' }) });
  if (!wells) tips.push({ key: 'well', icon: 'well', title: 'No public well', text: 'Fire and fever spread where water is far.', tool: 'well' });
  if (world.treasury < 300) {
    const bill = world.options.fiscalRevision ? fiscalOutlook(world).upkeep : 0;
    const warning = bill ? `Monthly upkeep costs ${tally(bill, 'coins')}. ` : '';
    const remedy = world.authority.tax ? 'Check taxes and food access before starting new works.' : 'Only the sitting magistrate can adjust taxes.';
    tips.push({key:'coin',icon:'coin',title:'The chest is nearly empty',text:warning+remedy,panel:'economy'});
  } else if (world.options.fiscalRevision) {
    const {upkeep,assessed} = fiscalOutlook(world);
    if (upkeep > assessed) tips.push({key:'budget',icon:'coin',title:'Taxes fall short of upkeep',
      text:`Allow at least ${tally(upkeep-assessed, 'coins')} a month from trade or reserves to keep public works in repair.`,panel:'economy'});
  }
  if (L?.war) tips.push({ key: 'war', icon: 'military', title: L.war, text: 'Expect requisitions, the tributum and levies. Keep grain in hand.', panel: 'chronicle' });
  tips.push(...live);
  const seasonal = almanacForWorld(world);
  if (seasonal.calendar.profile === 'mediterranean-v1') {
    if (seasonal.month.tags.length) tips.push({ key: 'crop-window', icon: seasonal.month.icon, title: 'Seasonal crop work', text: seasonal.month.work, panel: 'almanac' });
  } else {
    if (m === 3 || m === 4) tips.push({ key: 'harvest', icon: 'grain', title: 'Harvest season', text: 'Keep hands free: works and levies compete with the reapers.', panel: 'almanac' });
    if (m === 7 || m === 8) tips.push({ key: 'sowing', icon: 'amphora', title: 'Vintage and sowing', text: 'Autumn work fills the fields; the year turns in March.', panel: 'almanac' });
  }
  return tips.filter(t => !dismissedTips.has(t.key));
}
const dismissedTips = new Set();
function showAdvice(guide, tip) {
  if (!tip) { guide.hidden = true; guide.dataset.step = ''; return; }
  const personal = tip.speaker && ruled(), due = personal ? hearingDue(world) : null;
  const latest = personal && world.constitution.hearings?.at(-1);
  const countdown = due == null ? '' : Math.max(0, due - world.day);
  const next = latest?.reply && world.day >= latest.closed + HEARING_INTERVAL;
  const key = [tip.key, tip.title, tip.text, tip.panel, tip.speaker?.id, campaignGeneration,
    latest?.kind, latest?.witness, latest?.reply, countdown, next].join(':');
  if (guide.dataset.step === key) return;
  guide.dataset.step = key;
  const portrait = personal ? faceHTML(tip.speaker.id, tip.speaker.name) : `<span class="guide-ico guide-picture">${guidePicture(tip.tool, tip.panel, tip.icon)}</span>`;
  const title = personal ? tip.speaker.name + ' · Steward' : tip.title;
  const page = personal && hearingView(world);
  const links = [];
  if (page && page.stage !== 'end' && !tip.alarm) {
    const label = due == null ? 'Resume the hearing' : due <= world.day ? 'They return' : 'Return in ' + (due - world.day) + 'd';
    links.push(`<button data-action="private-hearing">${ico('council',18)} ${label}</button>`);
  }
  if (personal && renderer.enterWalk && !tip.alarm) links.push(`<button data-action="rounds">${ico('walk',18)} Make the rounds</button>`);
  guide.innerHTML = `${portrait}<span class="guide-text"><strong>${e(title)}</strong><small>${e(tip.text)}</small></span><button class="guide-go" ${tip.tool ? `data-tool="${tip.tool}"` : `data-panel="${tip.panel}"`} aria-label="${e(tip.action?.label || tip.title)}" data-tip="${e(tip.action?.label || tip.title)}">${ico('forward', 22)}</button><button class="x" data-action="dismiss-tip" data-key="${tip.key}" aria-label="Dismiss advice" data-ico-btn="close"></button>`;
  if (links.length) guide.insertAdjacentHTML('beforeend', `<div class="guide-meet">${links.join('')}</div>`);
  paintIcons(guide);
  if (personal && renderer.enterWalk) {
    const whenIdle = globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 200));
    whenIdle(() => { if (!guide.hidden && guide.dataset.step === key) paintFaces(guide, world); }, { timeout: 1500 });
  }
}

let seenYears = 0;
function checkYear() {
  const years = world.living?.years || [];
  if (!started || remote.view) { seenYears = years.length; return; }
  if (years.length > seenYears && settings.yearCards !== false) {
    seenYears = years.length;
    yearShown = years.at(-1);
    if (!panel && world.day !== closingDay(world)) openPanel('year');
  } else seenYears = years.length;
}
let yearShown = null;

/** Where the enemy stands on the town map, or where the last fight was; null in peace. */
function enemyPlace() { const field = renderer.military, band = field?.band; return band ? { x: band.from.x + (band.to.x - band.from.x) * band.progress, z: band.from.z + (band.to.z - band.from.z) * band.progress } : field?.aftermath?.to ?? null; }
let alertTurn = 0, contactSeen = null;
/** The bars of the page, measured now and then and not in every picture, and the badges that stand over the picture between them. */
let landmarkTiles = null, bars = [], badges = [];
/** `quick`: only the view has moved. */
function updateLandmarks(quick = false) {
  const nav = $('#city-landmarks');
  nav.hidden = !started || !!pendingScene || !!vista || viewLevel !== 'city' || document.body.classList.contains('photo') || walking();
  // While a work is placed only the forum keeps its marker, out of the pointer's way: streets are reckoned from it.
  nav.classList.toggle('placing', !!tool);
  if (nav.hidden) return;
  const tiles = quick && landmarkTiles ? landmarkTiles : landmarkTiles = world.map.tiles.filter(t => ['forum', 'temple', 'granary', 'market', 'landing'].includes(BUILDINGS[t.building?.type]?.role || t.building?.type));
  const signature = tiles.map(t => `${t.id}:${t.building.type}`).join('/');
  if (nav.dataset.signature !== signature) {
    nav.dataset.signature = signature; nav.replaceChildren();
    const rank = t => ['forum', 'temple', 'market', 'granary', 'landing'].indexOf(BUILDINGS[t.building.type].role || t.building.type);
    for (const t of [...tiles].sort((x, y) => rank(x) - rank(y) || x.id - y.id)) {
      const d = BUILDINGS[t.building.type], b = document.createElement('button');
      b.dataset.landmark = String(t.id); b.setAttribute('aria-label', `Inspect ${d.name}`); b.dataset.tip = d.name;
      b.innerHTML = ico(workIcon(t.building.type, d), 30);
      nav.append(b);
    }
  }
  // The enemy has a marker of its own, so a war band a few pixels tall can be found at any zoom.
  const at = renderer.screenForPoint ? enemyPlace() : null; let foe = nav.querySelector('.enemy');
  if (!at) foe?.remove();
  else if (!foe) { foe = document.createElement('button'); foe.className = 'enemy'; foe.dataset.action = 'war-alert'; foe.dataset.tip = 'The enemy'; foe.setAttribute('aria-label', 'Go to the enemy'); foe.innerHTML = ico('military', 30); nav.append(foe); }
  // Seen from far off the badges would pile on one another: a badge gives way to one already placed within its own width.
  // It stands a parcel's height over its building, so from far off it does not hang over a neighbour and take his clicks.
  const across = tiles[0] && [0, 1].map(n => renderer.screenForTile(tiles[0].id + (tiles[0].x + 1 < world.map.width ? n : -n)));
  const rise = across?.[0] && across[1] ? Math.min(70, 14 + Math.hypot(across[1].x - across[0].x, across[1].y - across[0].y)) : 70;
  if (!quick) bars = unchanged(bars, controlBoxes());
  const placed = [...bars, ...matters.boxes], taken = placed.length, far = overCountry();
  if (shiftedPin) { shiftedPin.button.classList.remove('shifted'); shiftedPin = null; }
  let enemyBox = null;
  for (const b of nav.children) {
    const enemy = b === foe, p = enemy ? renderer.screenForPoint(at.x, at.z) : renderer.screenForTile(Number(b.dataset.landmark)), box = p && footed(p.x, p.y - (enemy ? 96 : rise), 42, 42);
    const forum = !enemy && BUILDINGS[world.map.tiles[Number(b.dataset.landmark)]?.building?.type]?.role === 'forum';
    b.hidden = !box || (far || !!tool) && !enemy && !forum || !within(box, renderer.width, renderer.height) || (enemy ? bars : placed).some(q => overlaps(q, box));
    if (box) b.style.translate = `${Math.round(p.x)}px ${Math.round(box[3])}px`;
    if (!b.hidden && !enemy) placed.push(box);
    if (!b.hidden && enemy) enemyBox = box;
  }
  // Keep the ordinary placement whenever any civic marker fits. Otherwise
  // try one nearby position, in the same order of precedence as the pins.
  if (!tool && !far && placed.length === taken) {
    const reserved = enemyBox ? [...placed, enemyBox] : placed;
    for (const button of nav.children) {
      if (!button.dataset.landmark) continue;
      const point = renderer.screenForTile(Number(button.dataset.landmark));
      const shift = spareLandmark(point, rise, renderer.width, renderer.height, reserved);
      if (!shift) continue;
      shiftedPin = { button, ...shift };
      button.hidden = false;
      button.classList.add('shifted');
      button.style.setProperty('--pin-angle', shift.angle + 'rad');
      button.style.setProperty('--pin-stem', shift.stem + 'px');
      button.style.translate = `${Math.round(point.x + shift.dx)}px ${Math.round(shift.box[3])}px`;
      placed.push(shift.box);
      break;
    }
  }
  badges = unchanged(badges, placed.slice(taken));
  landmarkRise = rise;
}
/** Moves the badges that are shown along with the picture. Which are shown, and how high they stand, is settled by `updateLandmarks` now and then. */
let landmarkRise = 70, shiftedPin = null;
function moveLandmarks() {
  for (const b of $('#city-landmarks').children) {
    if (b.hidden || !b.dataset.landmark) continue;
    const p = renderer.screenForTile(Number(b.dataset.landmark)), shift = shiftedPin?.button === b ? shiftedPin : null;
    if (p) b.style.translate = `${Math.round(p.x + (shift?.dx ?? 0))}px ${Math.round(p.y - landmarkRise + (shift?.dy ?? 0))}px`;
  }
}
/** Everything that is pinned to the town moves when the town does, in the same picture and no oftener. */
function pinLabels() {
  if (news.layer.hidden || panel) return;
  news.draw(world, renderer, BUILDINGS, performance.now(), !!tool, paused, settings.reducedMotion, [...bars, ...matters.boxes, ...badges]); moveLandmarks(); signalFrame = performance.now();
}
if (renderer.mode === 'webgl') { renderer.onPicture = pinLabels; $('.vignette').remove(); document.body.classList.add('gl'); } // the 3D town draws its own rim

// ── Hover card (map) ────────────────────────────────────────────────────────
function hideHoverCard() { $('#hover-card').hidden = true; }
renderer.setPlacementTest?.(id => siteCheck(world, tool, id).ok);
const OWNER_WORDS = { public: 'Public land: the town may build here', private: 'Private land: its owner decides', sacred: 'Sacred ground: nobody builds here' };
/** Whose the ground is and, where something stands on it, what it does there. */
function hoverLine(t, def, status) {
  if (t.building?.progress < 100) return 'Being built';
  if (status?.blocker) return status.blocker;
  if (def) return t.owner === 'private' ? def.role === 'housing' ? 'Private home' : governed(world) && shopAt(world, t.id) ? `Kept by ${shopAt(world, t.id).name}` : 'Private holding' : t.owner === 'sacred' ? 'Sacred ground' : 'Public work';
  return t.road ? 'Open to all' : WAYSIDE[renderer.waysideAt?.(t.id)] ?? OWNER_WORDS[t.owner] ?? '';
}
/** At the pointer, while a work is being placed: whether it may stand here, and what is in the way. Nothing is ever pulled down. */
function showVerdict(id, check, text) {
  const card = $('#hover-card'); card.classList.toggle('verdict-card-ok', !!check?.ok); card.classList.toggle('verdict-card-no', !!check && !check.ok);
  if (!settings.hoverCards || id === null || !check || panel) { card.hidden = true; return; }
  card.innerHTML = `${ico(check.ok ? 'check' : 'cross', 24)}<strong>${e(text)}</strong>`; card.hidden = false;
  card.style.left = `${Math.min(innerWidth - 260, pointer.x + 18)}px`; card.style.top = `${Math.max(70, pointer.y - 12)}px`;
}
function showHoverCard(id) {
  const card = $('#hover-card'), t = world.map.tiles[id];
  if (!settings.hoverCards || !started || tool || id === null || id === selected || !t || viewLevel !== 'city' || panel || battleLive()) { card.hidden = true; return; }
  card.classList.remove('verdict-card-ok', 'verdict-card-no');
  const def = t.building ? BUILDINGS[t.building.type] : null, status = def ? parcelStatus(world, id) : null;
  const ownerIcon = t.owner === 'public' ? 'ownership' : t.owner === 'sacred' ? 'temple' : 'coin';
  const state = status ? (status.blocker ? 'warning' : t.building.progress < 100 ? 'clepsydra' : 'check') : null;
  const offer = renderer.hoverOffer;
  card.innerHTML = offer ? `${ico(offer.icon, 28)}<strong>${e(offer.title)}</strong><small>Public commission · Select stall</small>` : `${ico(parcelIcon(world, t), 28)}<strong>${e(parcelName(world, t))}</strong><span class="hc-tags">${ico(ownerIcon, 18)}${state ? ico(state, 18) : ''}${t.building && t.building.progress < 100 ? `<b>${t.building.progress}%</b>` : ''}</span>${t.terrain === 'water' ? '' : `<small>${e(hoverLine(t, def, status))}</small>`}`;
  card.hidden = false;
  card.style.left = `${Math.min(innerWidth - 220, pointer.x + 18)}px`;
  card.style.top = `${Math.max(70, pointer.y - 12)}px`;
}
renderer.canvas.addEventListener('pointermove', ev => { pointer = { x: ev.clientX, y: ev.clientY }; if (!$('#hover-card').hidden) { $('#hover-card').style.left = `${Math.min(innerWidth - 220, pointer.x + 18)}px`; $('#hover-card').style.top = `${Math.max(70, pointer.y - 12)}px`; } });
renderer.canvas.addEventListener('pointerleave', hideHoverCard);
renderer.canvas.addEventListener('pointerdown', hideHoverCard);
// A click on the map, or anywhere outside it, puts an open stat card away.
document.addEventListener('pointerdown', ev => { if (flowOpen && !ev.target.closest?.('#flow-pop, [data-flow]')) closeFlow(); });

// ── Parcel inspector ────────────────────────────────────────────────────────
const OWNER = { public: ['ownership', 'Public land'], private: ['coin', 'Private holding'], sacred: ['temple', 'Sacred ground'] };

function factsCard(id) {
  const f = parcelFacts(world, id, renderer.waysideAt?.(id));
  return f ? `<div class="facts"><p class="lead">${e(f.lead)}</p><ul>${[...f.lines, ...groundFacts(world, id)].map(l => `<li class="${l.tone}">${ico(l.icon, 18)}<span>${e(l.text)}</span></li>`).join('')}</ul></div>` : '';
}

/** The way to a trade under seal, on the card of a market and in the street before one. */
function privateTrade(look = 'class="act wide"', size = 26) {
  const phase = sealPhase(world)?.phase;
  return phase ? `<button ${look} data-action="under-seal">${ico('amphora', size)}<span>${phase === 'offer' ? 'Hear a private offer' : 'Under your seal'}</span></button>` : '';
}
/** Who has been greeted: a word is said once, not at every step of the way. */
let greeted = null;
function showUnit(info) {
  if (!info) { updateInspector(); return; }
  letGo(); foldLenses();
  if (info.said && greeted !== renderer.unit) { sound.greet(info.voice); greeted = renderer.unit; }
  renderUnit(info);
}

// The setting of each figure on the map, painted.
const UNIT_PLATES = { boat: 'barge', cart: 'caravan', builder: 'road', seller: 'market', customer: 'market', shopper: 'market', patrol: 'firewatch', petitioner: 'curia', candidate: 'comitium', herd: 'pasture', traveller: 'road', soldier: 'barracks', enemy: 'tower' };
function renderUnit(info) {
  const box = $('#inspector'); box.hidden = false; box.dataset.tile = 'unit';
  box.innerHTML = `<button class="x" data-action="deselect" aria-label="Close inspector" data-ico-btn="close"></button>
   <div class="portrait unit"><img class="painted" src="${PLATES[UNIT_PLATES[info.kind] ?? 'forum']}" alt=""></div>
   <div class="ins-head"><h3>${e(info.title)}</h3><span class="owner">${ico(info.kind === 'boat' ? 'landing' : info.icon, 20)}</span></div>
   ${info.progress !== undefined ? `<div class="journey" title="${Math.round(info.progress * 100)}% of the way"><i style="width:${(info.progress * 100).toFixed(1)}%"></i></div>` : ''}
   ${info.said ? `<blockquote class="said">${saying(info.said)}</blockquote>` : ''}
   <div class="facts"><p class="lead">${e(info.text)}</p><ul>${info.rows.map(([k, v, icon]) => `<li>${ico(icon, 18)}<span><b>${e(k)}</b> ${e(v)}</span></li>`).join('')}</ul></div>
   ${info.said?`<button class="act wide" data-action="unit-talk">${ico('people',26)}<span>Talk some more</span></button>`:''}
   ${info.house?`<button class="act wide" data-action="open-home" data-home="${info.house}">${ico('chronicle',26)}<span>Household record</span></button>`:''}
   ${info.fairSlot!==undefined&&!remote.view&&!lessonOf(world)?`<button class="act wide" data-action="counter-offer" data-slot="${info.fairSlot}">${ico('market',26)}<span>See public commission</span></button>`:''}
   ${info.fairSlot!==undefined && ruled() && !lessonOf(world) ? privateTrade() : ''}
   ${info.audience?`<button class="act wide" data-panel="${info.audience}">${ico(info.audience==='council'?'petition':'laurel',26)}<span>${info.audience==='council'?'Hear the petition':'See the candidates'}</span></button>`:''}
   ${info.grain?renderer.tracking?`<button class="act wide" data-action="deselect">${ico('close',26)}<span>Stop following</span></button>`:`<button class="act wide" data-action="grain-cart">${ico('cart',26)}<span>Follow the grain cart</span></button>`:''}
   ${info.tile !== undefined ? `<div class="ins-actions"><button class="act wide" data-action="unit-place" data-tile="${info.tile}">${ico('landscape', 26)}<span>Show where it works</span></button></div>` : ''}`;
  paintIcons(box);
}

function updateInspector() {
  updateGuide();
  if (viewLevel !== 'city') { $('#inspector').hidden = true; return; }
  const unit = renderer.unitInfo?.();
  if (unit && selected === null) { renderUnit(unit); return; }
  const box = $('#inspector'), t = world.map.tiles[selected];
  box.hidden = !started || !t || !!worksPlacement.pending;
  if (!t || worksPlacement.pending) return;
  if (box.contains(document.activeElement) && document.activeElement.matches('input,select')) return;
  const def = t.building ? BUILDINGS[t.building.type] : null, h = historyFor(t.building?.type || 'property'), status = parcelStatus(world, t.id);
  // Reserved construction crews are not counted in free labor. The project
  // control below reports the real allocation, not the legacy 12-hand warning.
  if (newContracts(world) && t.building?.progress < 100 && status) status.blocker = '';
  const construction = tool ? siteCheck(world, tool, t.id) : null;
  const openDetails = box.dataset.tile === String(t.id) ? openFolds(box) : [];
  box.dataset.tile = String(t.id);
  const title = parcelName(world, t);
  const [ownIco, ownTip] = OWNER[t.owner] || ['land', t.owner];
  const building = t.building && t.building.progress < 100;
  const level = building ? t.building.progress : t.building?.condition;
  const ring = level !== undefined ? `<span class="cond ${building ? 'build' : level < 25 ? 'poor' : level < 60 ? 'fair' : 'good'}" title="${building ? 'Construction' : 'Condition'} ${level}%"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="ring-track"/><circle cx="18" cy="18" r="15" class="ring-fill" style="stroke-dasharray:${(level * 0.9425).toFixed(1)} 94.25"/></svg><b>${level}<small>%</small></b></span>` : '';
  const blocked = status?.blocker && !building;
  const verdict = status ? `<span class="verdict ${blocked ? 'bad' : building ? 'build' : 'ok'}" title="${e(status.blocker || status.state)}">${ico(blocked ? 'warning' : building ? 'clepsydra' : 'check', 18)}${e(status.state)}</span>` : '';

  // What takes a work away stands last, under everything that uses it.
  let actions = '', clearing = '';
  if (t.estateId !== undefined && world.settlement && !lessonOf(world) && !remote.view) actions += `<button class="act wide" data-action="estate-gate" data-estate="${t.estateId}">${ico('hinterland',26)}<span>Visit the estate</span></button>`;
  if (tool && !t.building) actions += construction.ok ? `<button class="act primary wide" data-action="build-selected">${ico(roleIcon(tool), 26)}<span>Build ${e(nameOf(tool))}</span></button>` : `<p class="why">${ico('cross', 18)}${e(construction.message)}</p>`;
  if (t.owner === 'private' && !t.building && t.terrain !== 'field') {
    const buy = { type: 'purchase', tile: t.id }, why = refusal(world, buy);
    actions += `<button class="act wide" data-action="purchase" ${shut(world, buy, why)}>${ico('coin', 26)}<span>Buy parcel</span><span class="chips"><span class="chip">${ico('coin', 16)}120</span></span></button>${why ? `<p class="why">${e(why)}</p>${askInstead(world, buy)}` : ''}`;
  }
  if (building) actions += `<p class="hint">${ico(paused ? 'play' : 'clepsydra', 18)}${paused ? 'Resume time to build' : 'Builders at work'}</p>`;
  if (building && validateCommand(world, { type: 'construction.cancel', tile: t.id }).ok) { const d = BUILDINGS[t.building.type], share = (100 - t.building.progress) / 100, back = q => Math.floor((q ?? 0) * share); actions += `<button class="act wide" data-action="cancel-project" data-tile="${t.id}">${ico('undo', 26)}<span>Cancel project</span><span class="chips"><span class="chip">${ico('coin', 16)}+${back(d.cost)}</span>${d.timber ? `<span class="chip">${ico('timber', 16)}+${back(d.timber)}</span>` : ''}${d.stone ? `<span class="chip">${ico('stone', 16)}+${back(d.stone)}</span>` : ''}</span></button>`; }
  if (!tool && !lessonOf(world) && !learning() && !remote.view) {
    const name = removableWork(world,t);
    if (clearance && clearance.world === world) {
      const {tile,move,key} = clearance;
      const cmd = move ? {type:'relocate',tile,to:t.id} : {type:'demolish',tile};
      const check = validateCommand(world,cmd), d = BUILDINGS[key];
      const explain = move && t.id===tile ? 'Select the new parcel on the map.' : check.ok ?
        (move ? 'Rebuild here for '+d.cost+' coins, '+d.timber+' timber and '+d.stone+' stone in '+d.days+' days.' : 'Remove this work permanently?') : check.message;
      const warning = removalWarning(world, tile);
      actions = `<div class="clearance"><b>${move?'Move':'Remove'} ${e(d?.name??key)} · ${whereabouts(world.map, world.map.tiles[tile])}</b>
        <p>${e(explain)}</p>${warning?`<p class="why">${ico('cross',18)}${e(warning)}</p>`:''}<p>Clearing the old site ends service immediately and may cut road access. No refund.</p>
        ${check.ok?'<button class="act" data-action="clear-confirm">Confirm '+(move?'move':'removal')+'</button>':''}
        <button class="act" data-action="clear-cancel">Cancel</button></div>`;
    } else if (name && validateCommand(world,{type:'demolish',tile:t.id}).ok) {
      clearing = `<div class="act-row clearing"><button class="act" data-action="clear-move">${ico('caravan', 20)}<span>Move</span></button><button class="act danger" data-action="clear-start">${ico('cross', 20)}<span>Demolish</span></button></div>`;
    }
  }
  if (!tool && !remote.view && !lessonOf(world) && !clearance) {
    if (renderer.trackGrain && ['granary','farm','market','bakery'].includes(t.building?.type)) actions+='<button class="act wide" data-action="grain-cart">'+ico('cart',26)+'<span>Follow the grain cart</span></button>';
    if(t.building?.type==='housing'&&world.civic?.roll){
      const homes=world.civic.roll.homes.filter(h=>h.tile===t.id),meals=new Map(world.civic.roll.market.map(m=>[m.id,m]));
      if(homes.length)actions+=`<details class="homes"><summary>${ico('people',20)}${tally(homes.length,'households')} · ${tally(homes.reduce((n,h)=>n+h.people.length,0),'residents')}</summary>${homes.map(h=>{const meal=meals.get(h.id);return `<button class="act wide" data-action="open-home" data-home="${h.id}"><span>House ${h.id} · ${tally(h.people.length, 'residents')}${meal?' · '+meal.fed+'/'+meal.need+' grain':''}</span></button>`;}).join('')}</details>`;
    }
    if (t.building?.type==='market') actions+=brokerPanel(world);
    if (world.civic && t.road) {
      // Where crews are posted from the watch's own page, a route is begun there too (watch-ui.js).
      if (patrolStart?.world!==world) { if (!watchAvailable(world)) actions+=`<button class="act wide" data-action="patrol-start" data-station="${t.id}">${ico('firewatch',26)}<span>Start a fire patrol here</span></button>`; }
      else {
        const order=patrolOrder(t.id),{tile}=order,check=validateCommand(world,order),why=check.ok?'':check.message;
        actions+=`<div class="clearance">Fire patrol from the street ${whereabouts(world.map, world.map.tiles[tile])} · 48 coins · 60 days<p>${why||patrolPath(world.map,tile,t.id).length+' parcels.'+(world.constitution?' It is one of the two night crews.':' Replaces the current route.')}</p>
        ${why?'':'<button class="act" data-action="post-patrol">Post patrol</button>'}<button class="act" data-action="end-patrol">Cancel</button></div>`;
      }
    }
  }
  const blaze = world.fires?.find(f => f.tile === t.id);
  if (blaze) { const fight = validateCommand(world, { type: 'fire.fight', tile: t.id }); actions = `<p class="burning">${ico('fire', 26)}<span>On fire</span><b>${'▮'.repeat(blaze.intensity)}${'▯'.repeat(5 - blaze.intensity)}</b></p>` + (fight.ok ? `<button class="act primary wide" data-action="fight-fire">${ico('bucket', 26)}<span>Send a bucket chain</span><span class="chips"><span class="chip">${ico('coin', 16)}${BUCKET_CHAIN.coins}</span><span class="chip">${ico('people', 16)}${BUCKET_CHAIN.labor}</span></span></button>` : `<p class="why">${ico('cross', 18)}${e(fight.message)}</p>`) + actions; }
  else if (t.building?.condition === 0 && t.building.progress === 100) actions += `<p class="why">${ico('fire', 18)}Burned out</p>`;
  if(!tool&&!lessonOf(world)&&canSignal(world)&&($('#overlay').value==='signals'||t.building?.type==='tower'))actions+=`<button class="act wide" data-action="signal-site" data-station="${t.id}">${ico('tower',26)}<span>Test a signal from here</span></button>`;
  if(!tool&&!lessonOf(world)&&waterAvailable(world)&&['well','cistern','housing','fountain','aqueduct'].includes(t.building?.type))actions+=`<button class="act wide" data-panel="water">${ico('water',26)}<span>Plan the water supply</span></button>`;
  if(!tool&&!lessonOf(world)&&canFair(world)&&t.building?.type==='market')actions+=`<button class="act wide" data-panel="fair">${ico('market',26)}<span>Plan market day</span></button>`;
  if(!tool&&!lessonOf(world)&&watchAvailable(world)&&(t.building||t.road)&&($('#overlay').value==='risk'||t.road||['tower','gate','forum','walls'].includes(t.building?.type)))actions+=`<button class="act wide" data-action="night-watch" data-station="${t.id}">${ico('firewatch',26)}<span>Post a night watch here</span></button>`;
  if (renderer.enterWalk && !tool && !remote.view && !lessonOf(world) && t.terrain !== 'water') actions += `<button class="act wide" data-action="walk-here" data-tile="${t.id}">${ico('walk', 26)}<span>See it from the street</span></button>`;
  if (!tool && ruled() && !lessonOf(world) && ['market','macellum'].includes(t.building?.type)) actions += privateTrade();
  if (!tool && !remote.view && !lessonOf(world) && ['granary','warehouse'].includes(t.building?.type) && t.building.progress >= 100) {
    actions += `<button class="act wide" data-action="inquest">${ico('petition', 26)}<span>Investigate the short measure</span></button>`;
  }
  // A finished house, granary, sanctuary or tavern can be gone into (interior-plan.js).
  if (renderer.enterInterior && !tool && !remote.view && !lessonOf(world) && interiorPlan(world, BUILDINGS, t.id)) actions += `<button class="act wide" data-action="walk-inside" data-tile="${t.id}">${ico('door', 26)}<span>Go inside</span></button>`;
  actions += clearing;

  box.innerHTML = `<button class="x" data-action="deselect" aria-label="Close inspector" data-ico-btn="close"></button>
   ${def ? `<div class="portrait">${catalogueArt(t.building.type, 224)}</div>` : ''}
   <div class="ins-head${def ? '' : ' bare'}">${def ? '' : `<span class="ins-glyph">${ico(parcelIcon(world, t), 30)}</span>`}<h3>${e(title)}</h3><span class="owner" title="${e(ownTip)}">${ico(ownIco, 20)}</span></div>
   <div class="ins-state">${verdict}${ring}</div>
   ${factsCard(t.id)}${houseComfort(world, t.id)}${shopCard(world, t.id)}${drainButton(world, t)}
   ${actions ? `<div class="ins-actions">${actions}</div>` : ''}${publicProjectInspector(world, t.id)}`;

  const compendium = `<button class="text-button" data-history="${e(h.id)}" data-quote="${e(h.id)}">${ico('history', 18)} Compendium</button>`;
  if (!def) box.insertAdjacentHTML('beforeend', `<p class="more">${compendium}</p>`);
  else {
    // Under its heading stands only what the card has not said.
    const facts = [...(status?.workers != null ? [['Crew', `${status.workers} / ${world.labor} free hands`]] : []), ...(status?.inputs ?? []), ...(status?.outputs ?? []).map(([k, v]) => [`Output · ${k}`, v])];
    const more = Object.assign(document.createElement('details'), { className: 'more', innerHTML: `<summary>${ico('chronicle', 18)}Details</summary><div class="more-body"><p>${e(def.description)}</p>
   ${dl(facts)}${status?.blocker ? `<p class="danger">${e(status.blocker)}</p>` : ''}${status?.stock.length ? `<p>Waiting stock: ${status.stock.map(s => `${n(s.quantity)} ${e(s.commodity)}`).join(' · ')}</p>` : ''}${status?.workers != null && t.building.progress === 100 ? `<form data-logistics-command="extract"><input type="hidden" name="tile" value="${t.id}"><label>Crew <input name="workers" type="number" min="1" max="24" required value="${status.workers}"></label><button class="secondary" type="submit">Assign</button></form>` : ''}${status?.panel === 'economy' ? '<button class="text-button" data-panel="economy">Maintenance accounts</button>' : status && (status.workers !== null || status.stock.length) ? '<button class="text-button" data-panel="resources">Works & trades</button>' : ''}
   ${compendium}${t.owner === 'public' && def.placeable ? `<button class="text-button" data-action="export-object">${ico('download', 18)} Export blueprint</button>` : ''}</div>` });
    if (def.asset) {
      const asset = getContent(world).assets[def.asset], url = assetImageURL(asset), body = more.lastElementChild;
      if (url) body.append(Object.assign(document.createElement('img'), { src: url, alt: asset.name, className: 'content-asset' }));
      body.append(Object.assign(document.createElement('p'), { className: 'fine-print', textContent: `Content asset: ${asset?.name || def.asset}. ${asset?.license || ''}` }));
    }
    box.append(more);
  }
  paintIcons(box);
  reopenFolds(box, openDetails);
}

function selectTile(id) { if (id != null && battleLive()) { const t = world.map.tiles[id]; battleLive().press(t.x * 100 + 50, t.y * 100 + 50); return; }
  if (!started || viewLevel !== 'city') return;
  if (world.map.tiles[id]?.building?.type === 'annex') id = world.map.tiles[id].building.of; // a large work's other parcels
  if (!clearance?.move || id===null) clearance=null;
  // A building newly chosen answers with its own material; the same one again, bare ground and a site for a new work do not.
  if (id !== null && id !== selected && !tool && !blueprint && clipAt(world.map.tiles[id]) !== undefined) sound.select(clipAt(world.map.tiles[id]));
  selected = id; renderer.setSelected(id); hideHoverCard(); if (id !== null) foldLenses();
  if (id !== null && ruralSelection) { ruralSelection = rural.selection = cameFrom = null; updateRuralInspector(); markScale(); }
  if (blueprint && id !== null) {
    if (!blueprintContext || !localContextCurrent(blueprintContext)) { clearTool(); notify('Blueprint cancelled: the campaign changed.', true); return; }
    commandRevision++; roadUndo = null;
    const { x, y } = world.map.tiles[id], blocked = blueprint.items.map(i => x + i.dx < world.map.width && y + i.dy < world.map.height ? siteCheck(world, i.type, (y + i.dy) * world.map.width + x + i.dx) : null).find(c => c?.code === 'STREET');
    const result = blocked ?? undoable('blueprint', () => placeObject(world, blueprint, id));
    if (result.ok) { updateHUD(true); notify(benefaction(world) ? 'Commissioned at your family’s cost. The town will remember it.' : 'Blueprint commissioned.', false, 'tools'); clearTool(); }
    else notify(result.message, true);
    updateInspector(); return;
  }
  if (!tool) { const b = id === null ? null : world.map.tiles[id]?.building; showReach(b ? id : null, b?.type, true); }
  if (tool && id !== null) {
    const intent = worksPlacement.select({ key: tool, tile: id, touch: ['touch', 'pen'].includes(placementPointer), service: isServiceWork(world, tool), context: worksContext() });
    if (intent === 'preview') { hoverTile(id); updateInspector(); return; }
    commissionWork(id);
  }
  updateInspector();
}

function worksContext() {
  return `${campaignGeneration}/${remote.generation}`;
}
/** The same click, for somebody who does not build: the place goes into a proposal, and the page opens on it. */
function askForWork(building, tile) { const t = asks.terms(world, building, tile); clearTool(); Object.assign(polityState, { purpose: t.purpose, place: t.place ?? null, budget: t.budget }); openPanel('government'); $('#modal-body .pl-form.stacked')?.scrollIntoView({ block: 'start' }); }
function commissionWork(id) {
  if (!tool || !started || viewLevel !== 'city') return { ok: false };
  if (remote.joining || remote.token && !remote.view) { notify('Wait for the shared city to reconnect before commissioning.', true); return { ok: false }; }
  const built = tool, check = siteCheck(world, built, id);
  if (!check.ok) { hoverTile(id); notify(check.message, true); return check; }
  if (asks.role(world, built) === 'ask') { askForWork(built, id); return { ok: true }; }
  const result = undoable(nameOf(built), () => issue({ type: 'build', building: built, tile: id }));
  if (result.ok) {
    lastProject = { tile: id, campaign: campaignGeneration };
    notify(`${nameOf(built)} commissioned${paused ? ' — resume time to build' : ''}`, false, roleIcon(built));
  }
  return result;
}
// The new work's card opens where the placement card stood: a second tap meant for Confirm must not land on its Cancel.
let confirmedAt = -Infinity;
function confirmWorkPlacement() {
  const p = worksPlacement.take(worksContext());
  if (!p || p.key !== tool) return;
  const result = commissionWork(p.tile);
  // Consume before dispatch and disarm after a shared-server request as well:
  // a pending response must never let a second tap issue the same order.
  if (result.ok || result.pending) { clearTool(); confirmedAt = Date.now(); }
  else { worksPlacement.select({ ...p, touch: true, service: true }); hoverTile(p.tile); updateInspector(); }
}

let reachShown = false;
/** Use the shared read-only rules; never replace an active map overlay. */
function showReach(id, key, existing = false) {
  const overlay = $('#overlay').value, p = key ? worksImpact(world, key, id, { overlay, existing }) : null;
  if (overlay === 'none') {
    const cells = [...guidePaint, ...p?.cells ?? []];
    if (cells.length) { renderer.setCustomOverlay?.(cells); reachShown = true; }
    else if (reachShown) { renderer.setCustomOverlay?.(null); reachShown = false; }
  }
  return p;
}
/** Lets go of the parcel that was chosen, and of the colours of its reach. */
function letGo() {
  selected = null; showReach(null); renderer.setSelected(null);
}
function workDetails(p) {
  if (!p) return '';
  const label = p.basis === 'inactive' ? 'Inactive work — no service' : p.basis === 'nominal' ? 'Reach while supplied' : p.basis === 'fire' ? 'Protects from fire' : 'Reach';
  const swatch = (kind, text) => `<span><i style="background:${WORKS_COLORS[kind]}" aria-hidden="true"></i>${text}</span>`;
  const summary = p.radius ? `<span class="works-legend"><span data-works-home-counts>${e(label)} · ${tally(p.radius, 'parcels')}</span>${swatch('new', `${tally(p.newHomes.length, 'homes')} newly reached`)}${swatch('covered', `${p.coveredHomes.length} already served`)}${p.overlaps.length ? swatch('overlap', `${p.overlaps.length} overlapping`) : ''}${swatch('edge', 'edge of reach')}</span>` : '';
  const overlap = p.overlaps.length ? `<small>Overlap with: ${[...new Set(p.overlaps.map(o => nameOf(o.type)))].map(e).join(' · ')}.</small>` : '';
  const limits = p.radius ? `${!p.cells.length && p.basis !== 'inactive' ? '<small class="works-limit">Active map overlay: reach colours are hidden.</small>' : ''}` : '';
  const caveat = p.radius ? '<small class="works-limit">Reach after completion, not a health or growth forecast.</small>' : '';
  return `${summary}${caveat}${limits}<details class="works-details"><summary>More</summary>${overlap}${p.notes.map(note => `<small>${e(note)}</small>`).join('')}</details>`;
}
/** Why a parcel is refused, naming what is in the way. */
const siteRefusal = (check, site) => check.code !== 'OCCUPIED' || !site ? check.message : site.terrain === 'water' ? 'Water here: choose dry land.' : site.building ? `${nameOf(site.building.type)} already stands here. Nothing is pulled down for a new work.` : 'A street already runs here.';
function hoverTile(id) {
  if (!started) return;
  if (!tool) { showHoverCard(id); return; }
  if (roadMode) {
    if (!roadPlan) renderRoadPlacement();
    const t = world.map.tiles[id], check = !t ? null : t.road ? { ok: true } : siteCheck(world, tool, id);
    showVerdict(id, check, !check ? '' : t.road ? 'Street: start or end here' : check.ok ? 'A street may run here' : siteRefusal(check, t));
    return;
  }
  if (worksPlacement.pending && (worksPlacement.pending.context !== worksContext() || worksPlacement.pending.key !== tool)) worksPlacement.cancel();
  if (worksPlacement.pending) id = worksPlacement.pending.tile;
  const p = showReach(id, tool), def = BUILDINGS[tool], check = p?.check, pending = !!worksPlacement.pending;
  if (!p) return;
  const { timber, stone, ...materials } = p.cost.materials;
  const chips = costChips({ cost: p.cost.coins, timber, stone, materials }, { own: p.cost.purse === 'family' });
  // The rules give one message for three different obstacles; the card names the one under the pointer.
  const site = id === null ? null : world.map.tiles[id];
  const refusal = check && !check.ok ? siteRefusal(check, site) : '';
  showVerdict(id, check, check?.ok ? `${nameOf(tool)} may stand here` : refusal);
  const asking = asks.role(world, tool) === 'ask', hint = asking && check?.ok ? pending ? 'Ask for it here, or tap another parcel.' : 'Click to ask for it here' : check ? check.ok ? pending ? 'Site selected — confirm below, or tap another parcel.' : 'Click to build' : refusal : 'Choose public land';
  const box = $('#placement');
  const route = def.role === 'road' || def.role === 'bridge';
  const benefit = check && !check.ok ? '' : route && check ? roadBenefit(world, [id])
    : p.radius ? '' : placementBenefit(world, tool, id);
  const detailsOpen = !!box.querySelector?.('.works-details[open]');
  box.classList.toggle('works-preview', true);
  // Authored names, validation messages and notes are escaped; color tokens and
  // numeric counts come only from the read-only model, never raw content HTML.
  const markup = `<span class="pl-ico"><img src="${paintingURL(tool)}" alt=""></span><span class="pl-main"><strong>${e(nameOf(tool))}${pending ? ` · ${whereabouts(world.map, world.map.tiles[id])}` : ''}</strong>${chips}${benefit ? `<small class="pl-benefit">${e(benefit)}</small>` : ''}<small>${asking ? 'Paid by the town, if it is decreed, or by you' : p.cost.purse === 'family' ? 'Paid from the family purse' : 'Paid from the treasury'} · upkeep ${p.monthlyUpkeep} a month · about ${tally(def.days, 'days')} for six men</small>${governed(world) ? `<small>${e(thanks(world, tool))}</small>` : ''}${route || p.roadAccess === null ? '' : p.roadAccess ? '' : '<small class="warn">No street joins this parcel to the forum yet</small>'}<small class="${check ? check.ok ? 'ok' : 'bad' : ''}">${e(hint)}</small>${id === null ? '' : workDetails(p)}${def.role === 'road' && remote.view ? '<small>Shared city: one tile at a time.</small>' : ''}</span><span class="works-actions">${pending ? `<button class="pl-go works-confirm" data-action="confirm-work" ${check?.ok ? '' : 'disabled'}>${asking ? 'Ask for it' : 'Confirm'}</button>` : ''}<button class="pl-x works-cancel" data-action="cancel-tool" aria-label="Cancel placement">${ico('close', 22)}<span>Cancel</span></button></span>`;
  // A HUD refresh between pointer-down and pointer-up must not detach Confirm.
  if (box.workMarkup === markup) return;
  const scroll = box.querySelector?.('.pl-main')?.scrollTop || 0;
  box.workMarkup = markup;
  box.innerHTML = markup;
  if (detailsOpen) box.querySelector('.works-details')?.setAttribute('open', '');
  if (scroll && pending) box.querySelector('.pl-main').scrollTop = scroll;
}

function chooseTool(key) { patrolStart=null; clearance=null;
  if (!BUILDINGS[key]?.placeable) return;
  if (viewLevel !== 'city') setViewLevel('city');
  foldLenses();
  cancelRoadPlan(); worksPlacement.cancel(); showReach(null); $('#placement').classList.remove('works-preview');
  $('#placement').workMarkup = null;
  roadMode = ['road', 'bridge'].includes(BUILDINGS[key].role) && !remote.view && !remote.joining && !remote.token;
  blueprint = null; blueprintContext = null;
  if (panel) closePanel();
  tool = key;
  if (tipTouch && isServiceWork(world, key)) letGo();
  category = null;
  renderBuildTray();
  renderer.setTool(key);
  $('#placement').hidden = false;
  hoverTile(null); hideHoverCard();
  $$('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === key));
  updateInspector(); updateLandmarks();
  renderer.canvas.focus({ preventScroll: true });
  if (!started) notify('Begin a campaign first.', true);
}
function clearTool() { patrolStart=null; clearance=null;
  worksPlacement.cancel(); $('#placement').classList.remove('works-preview');
  cancelRoadPlan(); roadMode = false; tool = null; blueprint = null; blueprintContext = null;
  showReach(null);
  renderer.setTool(null);
  $('#placement').hidden = true;
  $$('[data-tool]').forEach(b => b.classList.remove('active'));
  hideHoverCard(); updateInspector();
}

const LEGENDS = {
  ownership: [['#5ea9af', 'Public'], ['#dc995c', 'Private'], ['#ac8fcb', 'Sacred']],
  food: [['#2a7fba', 'Fed'], ['#80705d', 'Strained'], ['#d55e00', 'Hungry']],
  access: [['#61b29a', 'On a street'], ['#e1c16b', 'Near'], ['#be7864', 'Far']],
  resources: [['#429560', 'Timber'], ['#a292c5', 'Stone & ore'], ['#e7c55d', 'Fields'], ['#529fb4', 'Water']],
  density: [['#df8353', 'Housing'], ['#e3bb67', 'Works'], ['#67a597', 'Open']],
  risk: [['#ff5a14', 'Burning'], ['#c2321c', 'High'], ['#e9d27a', 'Low']],
  thirsty: [['#c03927','No water'],['#d2ac47','Carried'],['#227f93','Local source']],
  needs: [['#c03927','Service lost'],['#d2ac47','Needs a service'],['#4f9f62','Ready'],['#2f6f9a','Finest']],
  comfort: COMFORT_LEGEND,
  ground: GROUND_LEGEND,
  wetness: wetColors.map((c,i)=>[c,['Parched','Dry','Balanced','Damp','Saturated'][i]]),
  signals: [['#ff8b21','Post or forum'],['#27bfa7','In sight'],['#df4c34','Exposed estate'],['#dabe6e','Relay site']],
};
// Fire risk is drawn through the renderers' custom-overlay channel from the shared model.
const riskHex = r => { const k = Math.min(1, r / 30), mix = (a, b) => Math.round(a + (b - a) * k).toString(16).padStart(2, '0'); return `#${mix(0xe9, 0xc2)}${mix(0xd2, 0x32)}${mix(0x7a, 0x1c)}`; };
function riskCells() { const roleOf = k => BUILDINGS[k]?.role || k, burning = new Set((world.fires || []).map(f => f.tile)), sites = guardSites(world, roleOf); return world.map.tiles.flatMap(t => burning.has(t.id) ? [{ id: t.id, color: '#ff5a14' }] : (r => r ? [{ id: t.id, color: riskHex(r) }] : [])(fireRisk(world, t, roleOf, sites))); }
let riskKey = '';
// Fire risk and comfort share the renderers' custom-overlay channel.
function refreshRiskOverlay(force = false) { const value = $('#overlay').value; if (!['risk', 'comfort', 'ground', 'signals','wetness','thirsty','needs'].includes(value)) return; const key = `${value}/${world.day}/${world.weather}/${commandRevision}/${(world.fires || []).map(f => f.tile).join(',')}`; if (!force && key === riskKey) return; riskKey = key; renderer.setCustomOverlay?.(['thirsty','needs'].includes(value)?housingLens(world,value):value === 'risk' ? riskCells() : value === 'comfort' ? comfortCells(world) : value==='signals'?signalCells(world):value==='wetness'?wetCells(world):groundCells(world)); }
function setOverlay(value) {
  if (value !== 'none') noteSight('overlay', value);
  reachShown = false;
  if (value.startsWith('extension:')) { extensions.selectOverlay(value.slice(10)); syncLenses(); return; }
  extensions.clear(); traceMarks.show(value === 'traces'); traceMarks.refresh(commandRevision);
  renderer.setOverlay(value === 'traces' ? 'none' : value);
  $('#overlay').value = value;
  if (['risk', 'comfort', 'ground', 'signals','wetness','thirsty','needs'].includes(value)) refreshRiskOverlay(true);
  const legend = $('#overlay-legend');
  legend.hidden = value === 'none';
  const explanation = value === 'food' ? 'Settlement-wide food access shown on housing; blue = fed, brown = strained, orange = hungry. Open Households to see who goes short.' : '';
  if (explanation) { legend.setAttribute('aria-label', explanation); legend.title = explanation; }
  else { legend.removeAttribute('aria-label'); legend.removeAttribute('title'); }
  const lens = $$('#lens-list [data-overlay]').find(b => b.dataset.overlay === value);
  legend.innerHTML = value === 'none' ? '' : `${ico(lens?.dataset.icoBtn || 'eye', 22)}<strong>${e(lens?.dataset.label || value)}</strong>${(LEGENDS[value] || []).map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('')}`;
  syncLenses();
}
/** The list of lenses gives way to whatever else wants the right of the map. The lens itself stays on. */
function foldLenses() { if (!$('#lens-list').hidden) action('lenses'); }
function syncLenses() {
  const list = $('#lens-list'), current = $('#overlay').value;
  const options = $$('#overlay [data-extension-option]');
  for (const button of $$('#lens-list [data-overlay^="extension:"]')) {
    if (!options.some(opt => opt.value === button.dataset.overlay)) button.remove();
  }
  for (const opt of options) {
    if (list.querySelector(`[data-overlay="${CSS.escape(opt.value)}"]`)) continue;
    const button = document.createElement('button');
    const label = opt.textContent.replace(/^Extension:\s*/i, '').replace(/^./, c => c.toUpperCase());
    Object.assign(button.dataset, { overlay: opt.value, label, note: 'From an extension', tip: opt.textContent, icoBtn: 'puzzle' });
    button.setAttribute('aria-label', label);
    button.innerHTML = ico('puzzle', 28);
    list.append(button);
  }
  for (const b of $$('#lens-list [data-overlay]')) {
    const active = b.dataset.overlay === current;
    b.setAttribute('aria-pressed', String(active));
    if (active) {
      const label = `Map lenses · ${b.dataset.label}`;
      $('#lens-toggle').setAttribute('aria-label', label);
      $('#lens-toggle').dataset.tip = label;
    }
  }
  $('#lens-toggle').classList.toggle('on', current !== 'none');
  if (worksPlacement.pending) hoverTile(null);
}

// A personal visit is ordered only after reaching its address. Letters and
// delegates, appointments on a later day, and the flat map use the register.
function routeCase(cmd) {
  if (cmd.type === 'polity.case' && cmd.way === 'go' && ruled() && !learning() &&
      renderer.enterWalk && !rounds.here(cmd.case) && !visit.at) {
    const cost = deskOrders[cmd.type].parts(world, cmd);
    if (firstFree(world, polity.you(world), cost) === world.day) {
      if (indoors()) { notify('Step outside before walking to another meeting.', true); return; }
      const step = world.desk.cases.find(c => c.id === cmd.case)?.step;
      if (makeRounds(cmd.case, () => {
        if (!rounds.here(cmd.case) || !world.desk.cases.some(c => c.id === cmd.case && c.step === step && c.state !== 'settled')) {
          notify('That matter has changed. Check the desk.', true); return;
        }
        if (firstFree(world, polity.you(world), cost) !== world.day) {
          notify('There is too little of today left. Choose another day.', true); return;
        }
        issue(cmd);
      })) return;
      notify('There is no way through. Read their account at the desk or send someone.', true);
      return;
    }
  }
  return issue(cmd);
}
function issue(cmd, inPerson = false) {
  if (!started) { notify('Begin a campaign first.', true); return { ok: false }; }
  if (remote.view) {
    remote.request('/command', cmd).then(() => refreshRemote()).then(() => notify('Accepted by the shared server.', false, 'network')).catch(err => notify(err.message, true));
    return { ok: false, pending: true };
  }
  markElapsed();
  commandRevision++; roadUndo = null; cancelRoadPlan();
  const heard = spoken, label = pressed?.innerText?.split('\n')[0].replace(/\s+/g, ' ').trim().replace(/[.:]$/, '') ?? '';
  // Business at a distance goes by messenger and is done when he arrives.
  const present = inPerson === true && cmd.type === 'realm.people' && !world.peers?.visit && !!$('.stage.on-visit');
  const carried = !present && ERRANDS.includes(cmd.type) && world.options.settlementRevision === SETTLEMENT_REVISION;
  const decision = cmd.type === 'decide' ? world.decisions.find(d => d.id === cmd.id) : null;
  const before = { ...moveSnapshot(world), event: world.events[0]?.id ?? -1 }, was = told() ? snapshot(world) : null, result = command(world, carried ? { type: 'errand', command: cmd } : cmd);
  if (result.ok && carried) notify(`${errandName(world, cmd)} · ${errandsOf(world).find(x => x.sent === world.day && x.command.type === cmd.type).due - world.day} days`, false, 'route');
  renderer.feedback?.({ type: cmd.type, tile: cmd.tile, ok: result.ok });
  if (!result.ok) notify(result.message || result.code, true);
  else {
    sound.cue(ORDER_CUES[cmd.type] ?? 'order');
    const moves = moved(before, moveSnapshot(world), world), effects = [];
    if (!carried && world.options.information !== 'strict') {
      const change = moves.filter(([, , k]) => k === 'treasury' || k === 'grain' || k === 'family')
        .map(([label, value]) => label + ' ' + signed(value)).join(' · ');
      if (cmd.type === 'release') effects.push({role:'granary', icon:'grain', label:cmd.quantity + ' grain distributed'});
      else if (cmd.type === 'tax') effects.push({role:'forum', icon:'coin', label:'Tax set at ' + world.taxRate + '%'});
      else if (change) effects.push({tile:cmd.tile, role:cmd.type === 'festival' ? 'temple' : 'forum', icon:'coin', label:change});
    }
    if (decision) {
      const change = moves.filter(([, , key]) => key.startsWith('f:')).map(([label, value]) => label + ' ' + signed(value));
      effects.push({role:'forum', label: change.join(' · ') || decision.title, icon:'council'});
    }
    updateHUD(true, effects);
    if ((decision && panel === 'council' && !world.decisions.length) ||
        (panel && (carried || ['release','festival','realm.voyage','visit.go'].includes(cmd.type)) && !lessonOf(world))) {
      closePanel();
    }
    else if (panel) renderPanel();
    // In a governed town the report of what was done says who does it; the figures follow.
    const told = ruled() && !QUIET.has(cmd.type) && world.events[0]?.id > before.event ? world.events[0] : null;
    if (told) result.said = `${told.title}. ${told.text}`;
    // The next leaf of a hearing carries its own account. A second answer card
    // under the native dialog would intercept the first click back in town.
    // Whoever is heard at the door leads on to a scene of his own.
    if (cmd.type === 'visit.go' && renderer.enterWalk && !occupied() && visitDestination(world)) {
      // The journey is booked first. Looking at the road cannot advance
      // time, move the magistrate again or charge another fare.
      const departure = world.peers.visit, campaign = world;
      queueMicrotask(() => {
        if (world===campaign && world.peers.visit===departure && !$('.stage,dialog[open]')) openJourney();
      });
    }
    const scene = sceneAfter(world, cmd);
    if (scene) leadOn(scene, cmd.case);
    else if (!present && !['polity.hearing', 'polity.inquest'].includes(cmd.type) && !answer(cmd, before.event, was ? changedHTML(world, since(world, was)) : '')) showMoves(cmd, moves, result.said);
    // Whoever gave the order may say it better: only when nobody has spoken is it confirmed here.
    setTimeout(() => { if (spoken === heard && !$('#answer-card,.stage,dialog[open]') && !visit.at && !(cmd.way === 'go' && rounds.hearing === cmd.case)) notify(doneWords(world, cmd, label)); });
    if (panel && ['import','convoy'].includes(cmd.type) && news.trips.length) {
      const trip = news.trips.find(t => t.id === 'grain-' + world.shipments.at(-1)?.id);
      if (trip) {
        const follow = document.createElement('button');
        follow.dataset.trip = trip.id;
        follow.className = 'secondary';
        follow.textContent = 'Follow cargo · ' + trip.left + ' days';
        modalNotice.append(' ', follow); modalNotice.hidden = false;
      }
    }
  }
  return result;
}
const ORDER_CUES = { build: 'build', road: 'build', demolish: 'build', purchase: 'coins', import: 'coins', convoy:'coins', field:'coins', tax: 'coins', release: 'coins', 'settlement.exports': 'coins', 'realm.dedicate': 'omen', festival: 'feast' };
// After an answer or an order, say which numbers it moved and flash them where they live in the header.
const QUIET = new Set(['build', 'road', 'demolish', 'construction.set', 'construction.cancel', 'purchase', 'tax', 'ration', 'conserve']);
const STAT_OF = { treasury: '[data-flow="treasury"]', grain: '[data-flow="grain"]', population: '[data-flow="population"]', family: '#purse' };
function showMoves(cmd, moves, said) {
  if (!moves.length && !said || QUIET.has(cmd.type)) return;
  notify([said, moves.slice(0, 4).map(([label, d]) => `${label} ${d > 0 ? '+' : '−'}${n(Math.abs(d))}`).join(' · ')].filter(Boolean).join(' '), false, cmd.type === 'decide' ? 'petition' : 'check', 'moves');
  for (const [, d, key] of moves) { const el = STAT_OF[key] && $(STAT_OF[key]); if (!el) continue; el.classList.remove('moved-up', 'moved-down'); void el.offsetWidth; el.classList.add(d > 0 ? 'moved-up' : 'moved-down'); }
}

// ── What people say ──
let answered = 0;
const voteUntold = () => ruled() && !remote.view && answersSince(world, answered).some(a => a.vote);
/** Shows whatever has been said to you since the last time, over the page or the street you are in; `cmd` is the order that led to it, `event` the last report before it, and `moved` what it changed, as signs. */
function answer(cmd = null, event = 0, moved = '') {
  if (!ruled()) return false;
  // Whoever stands before you says it himself.
  if (coramLive()) { answered = world.constitution.nextAnswer; return true; }
  // A finding or a signature is shown immediately on the open tablet.
  if (cmd?.type === 'polity.seal' && $('dialog.seal-scene[open]')) return true;
  if (cmd?.type === 'polity.case' && cmd.way === 'go') {
    const c = world.desk.cases.find(x => x.id === cmd.case);
    if (c?.seen) {
      // The next day must not play an immediate visit again as an appointment.
      watched?.seen.add(`${c.id}:${c.step}`);
      if (rounds.hearing === c.id) rounds.track(renderer.walkInfo(), commandRevision);
      else goAndSee(c);
      return true;
    }
  }
  let list = answersSince(world, answered); answered = world.constitution.nextAnswer;
  // An order that nobody has answered is still told in the words of its report, and not in figures.
  if (!list.length && cmd?.type.startsWith('polity.')) { const ev = world.events[0]; if (ev && ev.id > event) list = [{ title: ev.title, did: '', said: bare(ev.text).text, name: '', heard: '', price: '', vote: null }]; }
  if (!list.length) return false;
  const card = $('#answer-card') ?? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'answer-card' }));
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'What was said'); card.innerHTML = answersHTML(world, list.slice(-4).reverse(), moved, moved && !walking() ? traces(world).find(t => t.day === world.day && (cmd?.case ? t.id === cmd.case : false))?.id : null); paintPeople(card); card.querySelector('.cta').focus({ preventScroll: true }); return true;
}
function closeAnswer() {
  $('#answer-card')?.remove(); matters.check();
  if (matters.talking) return;
  if (visit.at) { const c = world.desk.cases.find(x => x.id === visit.at); if (!c || c.state === 'settled') visit.leave(); else visit.show(); }
  // On foot the days go on where they were stopped, also for whoever plays with the keys.
  else (panel ? $('#modal') : $('#rounds [data-clock="next"]') ?? $('#rounds button'))?.focus({ preventScroll: true });
}
const visit = createVisit({
  world: () => world, paint: el => { paintPeople(el); updateBusinessClock(); },
});
/** Pages and tools make room for whoever speaks in the town itself. */
function makeRoom(open) {
  document.body.classList.toggle('talking', open);
  if (open) {
    if (panel) closePanel(); if (tool) clearTool(); if (viewLevel !== 'city') setViewLevel('city');
    letGo(); $('#inspector').hidden = true;
  }
  updateHUD(true);
}
const outdoors = { renderer, world: () => world, definitions: () => BUILDINGS, still: () => settings.reducedMotion, paint: el => { paintPeople(el); updateBusinessClock(); } };
/** What waits for you, over the places it is about. */
const matters = new WorldMatters($('#matter-marks'), { ...outdoors, hear, say: makeRoom });
const traceMarks = new TraceMarks($('#trace-marks'), outdoors);
/** A district of the books, on the land: its hamlet, or the whole country if it lies beyond the edge. */
function showDistrict(id) { const h = hinterlandModel(world).hamlets.find(h => h.district === id); if (h) showRural({ kind: 'hamlet', id: h.id }); else goScale('hinterland'); }
/** Goes to where something was done: the town with its signs, or the country round it. */
function showTrace(id) {
  const t = traceOf(world, id); if (!t) return; if (panel) closePanel(); closeAnswer(); matters.close(true); if (walking()) toggleWalk(false);
  if (t.at.district !== undefined) { showDistrict(t.at.district); return; }
  const at = traceSpot(world, BUILDINGS, t); if (!at) return; if (viewLevel !== 'city') setViewLevel('city'); setOverlay('traces'); renderer.focusPoint?.(at.x, at.z, 16);
  setTimeout(() => { const mark = document.querySelector(`#trace-marks [data-about="trace:${CSS.escape(id)}"]:not([hidden])`); if (mark && !panel) cards.show(mark); }, settings.reducedMotion ? 80 : 900);
}
const walkabout = createWalkabout({ ...outdoors, issue: cmd => issue(cmd), busy(open) { if (open) { matters.close(true); halt(); } makeRoom(open); } });
/** A completed appointment brings a report to the player wherever they are. The page it was asked from opens again afterwards. */
function goAndSee(c) {
  rounds.close(); matters.close(true);
  if (!walking() && faceToFace(c.id)) return;
  const from = panel, line = $('#modal-body').scrollTop; if (panel) closePanel();
  visit.go(c, () => { if (!from) return; openPanel(from); $('#modal-body').scrollTop = line; });
}

/** Whether matters are heard as scenes here: in a governed town of one's own, where the player has not chosen the page instead. */
const inPerson = () => ruled() && settings.coram !== false && !remote.view && !lessonOf(world);
/**
 * Has somebody before you. The calendar waits; when the last of them has gone, the days run on if they were running, and a page that was open opens again.
 */
function faceToFace(id, resume = null) {
  const c = started && inPerson() ? world.desk.cases.find(x => x.id === id && x.state !== 'settled') : null;
  if (!c || !coramScene(world, c) || coramLive() || battleLive()) return false;
  const from = panel, line = $('#modal-body').scrollTop; if (panel) closePanel(); $('#answer-card')?.remove(); matters.close(true); markElapsed(false); halt(); renderer.setVisible?.(false); updateHUD();
  const back = () => renderer.setVisible?.(viewLevel === 'city' && !pendingScene);
  runCoram({ world: () => world, first: id, issue, settings, sound, onDone({ reason, heard }) {
    back(); watched = marksOf(world); updateHUD(true);
    if (reason === 'scene') return;
    if (from) { openPanel(from); $('#modal-body').scrollTop = line; } else if (resume && reason === 'done' && heard && !world.fate.town && !world.fate.house) { ({ quiet } = resume); paused = false; updateHUD(); }
    else $('#world')?.focus({ preventScroll: true });
  } }).catch(err => { recovery.error('coram', err); back(); });
  return true;
}
/** Somebody with a matter is heard: as a scene where the player wants it so, else over his own place in the town, else on the page of the desk. */
function hear(id) {
  if (!faceToFace(id) && !(oneWorld() && matters.open(id))) deskAt(id);
}
/** The desk, opened at one matter: the folds about it open, and its card at the top. */
function deskAt(id) {
  polityState.open = id; polityState.all = true; openPanel('desk');
  const card = document.getElementById(id); if (!card) return;
  for (let d = card.closest('details'); d; d = d.parentElement?.closest('details')) d.open = true;
  card.tabIndex = -1; card.focus({ preventScroll: true }); card.scrollIntoView();
}
/** Somebody at the door while his face cannot be seen in the town: who it is and what he comes about. */
let knocked = '';
function paintKnock() {
  const el = $('#knock'), list = started && ruled() && !remote.view && !coramLive() && !matters.talking ? callersWaiting(world) : [], s = list[0] && !matters.inSight(list[0].id) && coramScene(world, list[0]), key = s ? `${s.id}/${s.step}/${list.length}/${s.due - world.day}` : '';
  if (el.hidden === !!s) { el.hidden = !s; atlas.dirty = true; } if (key === knocked) return; knocked = key; if (!s) { el.replaceChildren(); return; }
  const left = s.due - world.day; el.dataset.case = s.id; el.classList.toggle('pressing', left <= 3 || s.grave); el.innerHTML = `${faceHTML(s.speaker.id, s.plate.name, 'small')}<span><b>${e(s.title)}</b><small>${e(s.place)} · ${left <= 0 ? 'today' : left === 1 ? 'until tomorrow' : `${left} days`}${list.length > 1 ? ` · ${list.length - 1} more` : ''}</small></span>`; paintFaces(el, world);
}

/** What a campaign needs before its town can be drawn: the materials and models, and the measured country round it. */
const countryRelief = w => loadRelief(placeForWorld(w)?.id).catch(err => { recovery.error('relief', err); });
function furnished(w, priority) {
  return Promise.all([renderer.prepare?.(priority), w && countryRelief(w), w?.map && loadLandform(w.geography).catch(err => { recovery.error('landform', err); })]);
}
/** Starts a campaign once everything it needs is here; false when another was begun, or the server left, while it was fetched. */
async function begin(candidate, before = () => {}, generation) {
  const intent = generation === undefined ? beginCampaignIntent() : campaignGeneration;
  document.body.classList.add('fetching');
  warmOpening = null;
  const earlyScene = generation === undefined && !started && !!renderer.stage;
  try {
    // The survey feeds the country map, which can be opened immediately.
    // Models and textures belong to the city and can arrive during play.
    if (earlyScene) await countryRelief(candidate);
    else await furnished(candidate);
    if (intent !== campaignGeneration) return false;
    if (!earlyScene) await renderer.stage?.(candidate, getBuildings(candidate));
  } catch (err) { throw new Error(`The town could not be fetched. Look to the connection, and try again. (${err.message})`); } finally { document.body.classList.remove('fetching'); }
  if (intent !== campaignGeneration) return false;
  before(); startGame(candidate, generation, earlyScene); return true;
}
// The campaign painting stays behind the live controls while the GPU
// finishes the very first town picture. Never show an old campaign's frame.
let vista, pendingScene;
function whenCityReady(run) {
  // A second explicit destination replaces the first. The arrival page and
  // all registers are live during preparation. Do not steal focus from them.
  pendingScene.action = run;
}
function mountScene() {
  renderer.setWorld(world);
  renderer.arrive();
}
function startGame(candidate, generation, earlyScene) {
  visit.leave(true); walkabout.close(); matters.close(true); matters.key = ''; $('#answer-card')?.remove(); raidSeen = candidate.constitution ? raidStage(candidate) : ''; answered = candidate.constitution?.nextAnswer ?? 0;
  if (generation === undefined) remote.disconnect();
  else if (generation !== remote.generation || !remote.view || !remote.token) return;
  if (walking()) toggleWalk(false);
  beginCampaignIntent();
  BUILDINGS = getBuildings(candidate);
  renderer.setDefinitions(BUILDINGS, { defer: true });
  editor.draft = null; editor.undo = []; blueprint = null;
  world = candidate; sealDawn = null; contactSeen=null; renderer.military=null;
  inquest.reset();
  news.reset(world); renderer.distribution = null; renderer.dayFraction = 0;
  $('#toasts').replaceChildren();
  $$('[data-view-level]').forEach(b=>{b.disabled=false;});
  uiSeen.clear(); goalsHTML = ''; flowHistory = [flowSnapshot(candidate)]; flowOpen = null; $('#flow-pop').hidden = true; lessonCelebrated = !!lessonOf(candidate) && !!progress.lessons[lessonOf(candidate).id]; termReviewed = candidate.day >= campaignGoals(candidate)?.years * 360 && !!progress.campaigns[campaignKey(candidate)]?.reviewed;
  started = true; drawn(applyLessonGates); drawn(renderBuildTray);
  ruralSelection = null; rural.selection = rural.model = rural.cameraKey = undefined;
  // Do not lay out the farm plots or paint the atlas during the city handoff.
  // If the player zooms out immediately, the identical survey can run inline.
  setTimeout(() => {
    prepareCountry(candidate, () => started && world === candidate && viewLevel === 'city' && !rural.model)
      .catch(error => recovery.error('countryside', error));
  }, 50);
  paused = true; letGo(); tool = null;
  trend = { day: -1, samples: [] }; series = keptSeries(candidate);
  seenYears = candidate.living?.years.length || 0; dismissedTips.clear();
  lastEvent = world.events[0]?.id ?? -1; feastDay = world.day; comitiaSeen = lastPoll(world)?.day ?? 0;
  speed = 1; budget = phaseAt(booked(candidate)); renderer.civicPhase = solarPhase(budget); diary = new FestivalDiary();
  if (renderer.mode === 'webgl') {
    vista?.image.remove();
    vista = openingVista(renderer, world, settingPicture(world) || sceneArtURL('market-day'), id => {
      clearTool(); renderer.focusTile(id); renderer.setSelected(id); selectTile(id);
    });
  }
  document.body.classList.add('playing');
  $('#welcome').hidden = true; $('#placement').hidden = true;
  drawn(() => { renderer.setTool(null); renderer.setSelected(null); });
  pendingScene = null;
  if (earlyScene) {
    const job = pendingScene = {};
    const current = () => pendingScene === job && world === candidate && started;
    const prepare = async () => {
      if (!current()) return;
      try { await renderer.stage(candidate, BUILDINGS); }
      catch (err) {
        if (!current()) return;
        recovery.error('scene', err); console.error(err);
        // A dropped request must never send an empty model pack into a
        // synchronous rebuild or discard orders made during the download.
        const retry = document.createElement('button');
        retry.type = 'button'; retry.className = 'cta';
        retry.textContent = 'The town view could not load. Try again';
        retry.onclick = () => { retry.remove(); prepare(); };
        vista.image.append(retry);
        return;
      }
      if (!current()) return;
      pendingScene = null;
      drawn(mountScene);
      renderer.setVisible?.(viewLevel === 'city' && !stageUp);
      drawn(updateLandmarks);
      if (job.action && viewLevel === 'city' && !panel && !$('dialog[open]')) drawn(job.action);
    };
    prepare();
  } else drawn(mountScene);
  lastSave = performance.now();
  stationAt.key = wasAt = hint = null; waited = ending = false; hintDay = world.day - 4;
  for (const show of [() => setViewLevel('city'), lead, paintGuide]) drawn(show);
  if (!remote.view && backgroundReady()) recovery.ready(world, w => inBackground('save', w));
  if (settings.audio) sound.setEnabled(true).catch(() => notify('Sound could not start. Enable it in Settings.', true));
  watched = ruled() ? marksOf(world) : null; quiet = false; Object.assign(polityState, { open: null, all: false, find: '', kind: 'near', face: null, purpose: null, place: null, budget: 0 });
  if (!vista && !lessonOf(world) && !world.day) notify(governed(world) ? 'The first morning.' : 'Your year of office begins.', false, 'laurel');
}

// Persistence/dev-tool boundary. All local client command/time publication is journaled.
// A browser may refuse its storage altogether: then nothing is kept, and every save says so.
const browserStorage = (() => { try { return localStorage; } catch (err) { return { getItem: () => null, removeItem() {}, setItem() { throw err; } }; } })();
const recovery = new LocalRecovery(shelf(browserStorage, STORAGE, mirror), STORAGE);
const developmentInspection = new URLSearchParams(location.search).get('dev') === '1';
// The inspector shows what the last action changed; days joined into one entry would show it a month at once.
recovery.joining = !developmentInspection;
/** Puts another state of the same campaign in the place of the one on screen: after an undo, or after a fault. */
function resume(restored) {
  beginCampaignIntent(); world = restored; budget = phaseAt(booked(world)); letGo();
  news.reset(world); renderer.distribution = null; lastEvent = world.events[0]?.id ?? -1; comitiaSeen = lastPoll(world)?.day ?? 0;
  $('#toasts').replaceChildren(); stationAt.key = null;
  renderer.setWorld(world); updateHUD(); paintGuide();
}
/** Everything that changes a local campaign. A fault half way through leaves the town half changed: it is taken up again as the journal has it. */
function journaled(w, op) {
  try {
    if(op.kind==='advance')return withOwnedParcels(w,()=>recovery.execute(w,op));
    touchBuilt(w);
    return recovery.execute(w,op);
  } catch (err) {
    if (!err.recover) throw err;
    console.error(err); const { world: whole } = recovery.recover(); paused = true; quiet = false; budget = 0; drawn(() => resume(whole));
    throw new Error(`A fault stopped this halfway (${err.message}). The town stands again as it was before, on ${fullDate(world, whole.day)}, and nothing else is lost.`, { cause: err });
  }
}
function placeObject(w,object,tile){if(remote.view)throw new Error('Local blueprints disabled in multiplayer');return journaled(w,{kind:'blueprint',object,tile});}
function commissionRoad(w,plan,context){
 if(remote.view||context.connected)return {ok:false,message:'Local road batches disabled in multiplayer'};
 if(!plan?.ok||plan.hash!==stateHash(w))return {ok:false,message:'Review a fresh road plan'};
 return journaled(w,{kind:'road',start:plan.start,end:plan.end,type:plan.type,context});
}
function command(w,cmd) { if(remote.view)throw new Error('Local commands disabled in multiplayer');return journaled(w,{kind:'command',command:cmd}); }
function advance(w,days) { if(remote.view)throw new Error('Local clock disabled in multiplayer');return journaled(w,{kind:'advance',days}); }
function saveLocal(silent = false) {
 if(remote.view){if(!silent)notify('Use the host’s server snapshot for multiplayer.',true);return false;}
 if(!started)return false;
 // Leaving the page re-saves only when something changed since the last checkpoint.
 if(silent&&recovery.unchanged(world))return true;
 try{recovery.checkpoint(world);saveStatus=`Saved locally at ${fullDate(world, world.day)}.`;if(!silent)notify('Saved.',false,'save');return true;}
 catch(err){saveStatus=`This browser did not keep the save (${err.name}). Use Download to keep your game.`;if(!silent)notify(saveStatus,true);return false;}
}
/** The save one asks for: by the background script where there is one, so that the page does not stand still, and it says when it is done. */
async function saveNow() {
  if (remote.view || !started || !backgroundReady() || !recovery.active) return saveLocal();
  const day = world.day;
  try { if (!recovery.unchanged(world) && !await recovery.checkpointAway(world, w => inBackground('save', w))) return saveLocal(); } catch { return saveLocal(); }
  saveStatus = `Saved locally at ${fullDate(world, day)}.`; notify('Saved.', false, 'save'); return true;
}
/** The save of the clock: proved, hashed and packed by the background script, so that the town does not stand still for it. */
function autosave(){
 if(remote.view||!backgroundReady())return saveLocal(true);
 if(recovery.unchanged(world))return true;
 const day=world.day;return recovery.checkpointAway(world,w=>inBackground('save',w)).then(done=>{if(done)saveStatus=`Saved locally at ${fullDate(world, day)}.`;},()=>saveLocal(true));
}
/** While a raid stands before the town, the coming day is fought beforehand, so that the page does not stop for it (combat.js). */
function rehearseRaid(){
 if(!started||remote.view||!raidStage(world).endsWith('here')||!backgroundReady())return;
 const token=`${campaignGeneration}/${world.day}/${world.journal.length}`;if(token===rehearsedAt)return;rehearsedAt=token;
 inBackground('rehearse',world).then(result=>{if(token===rehearsedAt)rehearse(result);},()=>{});
}
let rehearsedAt='';
function recoveryControls(){
 const error=recovery.errors.at(-1);
 return `<p>${e(saveStatus||'Every action is written to this browser before it takes effect.')}</p>${error?`<p role="status">${e(error.stage+': '+error.code+': '+error.message)}</p>`:''}<button class="secondary" data-action="diagnostic-export" ${remote.view?'disabled':''}>Download a diagnostic file</button><p class="fine-print">The file is saved to this device only and holds no credentials.</p>`;
}
function inspectionControls(){
 if(!developmentInspection)return '';
 if(remote.view)return '<p>Development inspection disabled in multiplayer.</p>';
 const queue=inspectQueue(world),mutation=recovery.lastMutation;
 return `<details><summary>Development event inspector</summary><p>Read-only sorted queue: ${queue.length} events. ${inspectionPending(world)?'Day in progress: commands and snapshots locked until all phases finish.':'Day complete.'}</p><button data-action="inspect-event">Step one event</button><button data-action="inspect-finish">Finish current day</button><pre>${e(JSON.stringify(queue,null,2))}</pre><label>Explain stock/entity path <input id="mutation-path" value="grain" placeholder="grain or estates.0"></label><button data-action="inspect-explain">Explain last action</button><pre id="mutation-explanation">${e(mutation?JSON.stringify({action:mutation.action,from:mutation.from,to:mutation.to,notice:'Last accepted action, at most 200 changed paths.'},null,2):'No captured mutation this session.')}</pre></details>`;
}

function download(text, name) {
  downloadBlob(new Blob([text], { type: 'application/json' }), name); notify(`Downloaded: ${name}`, false, 'download');
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ── Panels ──────────────────────────────────────────────────────────────────
function setHeader(icon, title, kicker = '') {
  $('#panel-emblem').innerHTML = ico(icon, 44);
  $('#modal-title').textContent = readable(title);
  $('#modal-kicker').textContent = readable(kicker);
}
const toggle = (id, label, icon, checked, tipText = '', disabled = false, state = '') => `<label class="opt" ${tipText ? `data-tip="${e(tipText)}"` : ''}>${ico(icon, 30)}<span>${label}</span>${state}<input type="checkbox" id="${id}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}><i class="switch"></i></label>`;

/** A large button with its picture: what is done with the campaign, and the ways to the back office. `does` is the attribute that says what it does. */
const tile = (icon, label, does, hint = '') => `<button class="tile-btn" ${does}${hint ? ` data-tip="${hint}"` : ''}>${ico(icon, 40)}<span>${label}</span></button>`;
/** Soundtrack menu: the music goes with the place, or a piece is chosen and played to its end. */
const byPlace = () => { const key = sound.score?.key; return key && !sound.score.asked ? `By the place · ${SOUNDS[key].title}` : 'By the place'; };
function soundtrackChoice() {
  const key = sound.score?.asked ? sound.score.key : '';
  return `<label class="opt soundtrack-choice">${ico('music', 30)}<span>Soundtrack</span><select id="score-choice" aria-label="Play a soundtrack piece" ${sound.enabled ? '' : 'disabled'}><option value="">${e(byPlace())}</option>${MUSIC.map(k => `<option translate="no" value="${k}" ${k === key ? 'selected' : ''}>${e(SOUNDS[k].title)}</option>`).join('')}</select></label>`;
}
function simpleSettings() {
  const q = ['ultra', 'low', 'canvas'].includes(settings.graphicsQuality) ? settings.graphicsQuality : 'auto';
  const mix = Object.entries({ master: ['sound', 'Volume'], music: ['music', 'Music'], effects: ['tools', 'Effects'], ambience: ['rain', 'Ambience'] })
    .map(([k, [i, l]]) => `<label class="opt slider">${ico(i, 30)}<span>${l}</span><input type="range" min="0" max="1" step="0.01" value="${sound.mix[k]}" data-audio-mix="${k}" aria-label="${l}"><output>${Math.round(sound.mix[k] * 100)}</output></label>`).join('');
  return `<div class="tiles">${[
    started && tile('save', 'Save', 'data-action="save"', 'Save in this browser'), started && tile('download', 'Download', 'data-action="download-save"', 'Download the save as a file'),
    tile('upload', 'Load', 'data-action="import"', 'Load a save, replay or world file'), started && tile('camera', 'Picture mode', 'data-action="photo"'),
    started && !remote.view && !lessonOf(world) && !learning() && tile('forum', 'Town tour', 'data-action="tour"'), document.fullscreenEnabled && tile('fullscreen', 'Full screen', 'data-action="fullscreen"'),
    started && tile('wall', 'Title page', 'data-action="menu"', 'Save and return to the title screen')].filter(Boolean).join('')}</div>
  ${started ? `<p class="fine-print">${e(saveStatus || 'Autosaves every 30 seconds in this browser.')}</p>` : ''}
  <div class="opts play-opts"><label class="opt">${ico('world', 30)}<span>Language</span><select id="language-setting">${languageOptions(currentLanguage())}</select></label></div>
  <section class="mix-section" aria-labelledby="mix-name">
   <h3 id="mix-name">Sound &amp; music</h3>
   <div class="opts">
   ${toggle('audio-setting', 'Sound', 'sound', settings.audio)}
   ${started ? '' : toggle('menu-effects-setting','Menu effects','music',settings.menuEffects,'The sounds of the title screen’s own buttons. Music and the town’s sounds are not touched')}
   ${mix}
   ${soundtrackChoice()}
   </div>
   <p class="mix-hint" id="mix-hint" aria-live="polite">${mixHint()}</p>
  </section>
  <h3>Play &amp; display</h3>
  <div class="opts play-opts">
   <label class="opt">${ico('clepsydra',30)}<span>Slowest speed</span><select id="day-seconds">${paces.map(v=>`<option value="${v}" ${v===1/dayRate(1,settings.daySeconds)?'selected':''}>${v} s per day</option>`).join('')}</select></label>
   ${toggle('feast-cards','Festival cards','festival',settings.feastCards!==false,'A picture card for each rite, once a year. The whole calendar is under Feasts & vows and in the Farmer’s year.')}
   ${toggle('coram-setting','People come to you','petition',settings.coram!==false,'Those with something to ask stand before you. Off: their matters lie on the page of the desk')}
   ${toggle('comitia-setting','Election day','sella',settings.comitia!==false,'Stop on the day of the vote and hear the count read out')}
   <label class="opt" data-tip="On foot, with a mouse button or a finger held">${ico('walk', 30)}<span>Looking on foot</span><select id="look-setting"><option value="turn">Turn the head</option><option value="drag" ${settings.look === 'drag' ? 'selected' : ''}>Drag the scene</option></select></label>
   <label class="opt" data-tip="Adaptive measures how long this device needs for a picture and draws as finely as it can keep up with. Full asks for everything, whatever it costs.">${ico('landscape', 30)}<span>Detail</span><select id="graphics-setting" aria-label="Landscape detail"><option value="auto" ${q === 'auto' ? 'selected' : ''}>Adaptive${q === 'auto' && renderer.pace ? ` · now ${['full', 'high', 'medium', 'light', 'lightest'][renderer.pace.level]}` : ''}</option><option value="ultra" ${q === 'ultra' ? 'selected' : ''}>Full (any GPU)</option><option value="low" ${q === 'low' ? 'selected' : ''}>Light</option><option value="canvas" ${q === 'canvas' ? 'selected' : ''}>Illustrated 2D</option></select></label>
   <label class="opt" data-tip="For a dim screen, or one in the sun">${ico('eye', 30)}<span>Brightness of the map</span><select id="brightness-setting">${[[1, 'Natural'], [1.35, 'Brighter'], [1.8, 'Brightest']].map(([v, name]) => `<option value="${v}" ${v === (settings.brightness ?? 1) ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
   ${toggle('light-setting', 'The Roman day', 'fair', settings.livingLight !== false, 'The sun crosses the sky through the twelve hours; lamps are lit at night. Off keeps a fixed afternoon')}
   ${toggle('motion-setting', 'Calm motion', 'eye', settings.reducedMotion, 'Still water and fewer moving figures')}
   <label class="opt" data-tip="How much is explained: in the first days at every step, later only when something new comes up">${ico('howto', 30)}<span>Hints</span><select id="hints-setting" aria-label="Hints">${Object.entries(LEVELS).map(([id, l]) => `<option value="${id}" ${id === levelOf(settings) ? 'selected' : ''}>${l.name}</option>`).join('')}</select></label>
   ${toggle('guide-setting', 'Your steward’s advice', 'domus', settings.guide !== false, 'A word on the map as things change. Turn on to bring back what you have put away')}
   ${toggle('hover-setting', 'Hover cards', 'info', settings.hoverCards !== false, 'A small card naming whatever the pointer rests on')}
   ${toggle('voices-setting', 'Talk in the street', 'people', settings.streetVoices !== false, 'What passers-by say stands over their heads')}
   ${toggle('sources-setting', 'Marks of certainty', 'history', settings.sources !== false, 'The small discs that tell whether something is attested, inferred or invented')}
   ${toggle('latin-setting', 'Latin names', 'rome', latinNames(), 'Works, goods and crops in Latin', currentLanguage() === 'la')}
   <label class="opt">${ico('chronicle', 30)}<span>Text size</span><select id="text-setting" aria-label="Text size"><option value="15" ${settings.fontSize !== 17 ? 'selected' : ''}>Standard</option><option value="17" ${settings.fontSize === 17 ? 'selected' : ''}>Larger</option></select></label>
   ${canKeep() ? toggle('keep-setting', 'Play without a network', 'offline', keeps(), 'Keeps the whole game on this device. An installed game does so by itself', false, `<small id="keep-state">${keptShare}</small>`) : ''}
  </div>
  ${renderer.software ? `<p class="slow-hint">${ico('info', 22)}<span>${UNAIDED}</span></p>` : ''}
  <div class="tiles">${tile('keyboard', 'Keys', 'data-action="keys"', 'Keyboard controls')}${tile('key', 'Advanced', 'data-panel="advanced"', 'Replays, content packs, multiplayer, authoring, diagnostics')}${tile('laurel', 'Credits', 'data-panel="credits"', 'Credits and licences')}${installOffer ? tile('install', 'Install', 'data-action="install-app"', 'Put the game among the apps of this device') : ''}</div>`;
}
function advancedSettings() {
  return `${inspectionControls()}
  <div class="tiles">
   ${tile('chronicle', 'Replay', 'data-action="download-replay"', 'Download the replay as a file')}${tile('world', 'Export world', 'data-action="export-world"')}${tile('network', 'Multiplayer', 'data-action="network-panel"')}${tile('puzzle', 'Content packs', 'data-panel="content"')}
   ${tile('layers', 'Extensions', 'data-panel="extensions"')}${tile('brush', 'Author a world', `data-panel="editor"${remote.view ? ' disabled' : ''}`)}${tile('land', 'Land register', 'data-panel="land"')}
  </div>
  <details class="legacy"><summary>${ico('settings', 20)} Diagnostics</summary>${campaignEvidence(world)}${panelContent(world, 'diagnostics', { hash: stateHash(world) })}${recoveryControls()}</details>`;
}

/** One page offers the same way round, and gives the same refusal, only once: the first stands. */
function sayOnce() {
  const seen = new Set(), of = el => el.textContent.replace(/\s+/g, ' ').trim().replace(/ Ask [^.]+ to bring it\.$/, '');
  for (const el of $$('#modal-body :is(.ask-instead, .pl-others p, p.refused)')) { const words = of(el); if (seen.has(words)) el.remove(); else seen.add(words); }
}
/** The registers' forms are weighed as they are filled in: shut where the deed is somebody else's, and otherwise saying beneath what still stands in the way. */
const FORM_ORDERS = { societyCommand: commandFromFields, logisticsCommand: logisticsCommandFromFields }, NOT_YOURS = new Set(['NO_OFFICE', 'NO_DECREE', 'ENVOYS', 'AUTHORITY']);
function weighForm(form) {
  const kind = Object.keys(FORM_ORDERS).find(k => form.dataset[k]), button = form.querySelector('button[type="submit"]'); if (!kind || !button || button.disabled && !form.dataset.weighed) return;
  let why = '', closed = false;
  try { const r = validateCommand(world, FORM_ORDERS[kind](form.dataset[kind], Object.fromEntries(new FormData(form)))); if (!r.ok) { why = r.message ?? r.code; closed = NOT_YOURS.has(r.code); } } catch (error) { why = error.message; }
  form.dataset.weighed = '1'; button.disabled = closed; button.title = closed ? why : '';
  let note = form.querySelector('.form-why'); if (!note) form.append(note = Object.assign(document.createElement('small'), { className: 'form-why' })); note.textContent = why;
}
const weighForms = () => { if (started && !remote.view) $$('#modal-body form:is([data-society-command], [data-logistics-command])').forEach(weighForm); };
document.addEventListener('input', ev => { const form = ev.target.closest?.('#modal-body form:is([data-society-command], [data-logistics-command])'); if (form && started && !remote.view) weighForm(form); });
let redrawing = false, redrawn = false;
/**
 * Draws the open page anew. A field that is being filled in tells of its change when the page around it is taken away, and
 * that may ask for the page once more: it is then drawn again after this time, not in the middle of it.
 */
function renderPanel() {
  if (redrawing) { redrawn = true; return; }
  redrawing = true; redrawn = false;
  try { paintPanel(); } finally { redrawing = false; }
  if (redrawn) renderPanel();
}
function paintPanel() {
  const body = $('#modal-body'), page = `${panelKey()}/${historyKey ?? ''}`, again = body.dataset.page === page, line = body.scrollTop, folds = again ? [...body.querySelectorAll('details')].map(d => d.open) : [];
  drawn(renderPanelBody);
  // A page drawn anew, after an order or a day, is read on where it was: the same notes open, at the same line.
  if (again) { const now = body.querySelectorAll('details'); if (now.length === folds.length) folds.forEach((open, i) => { now[i].open = open; }); body.scrollTop = line; }
  body.dataset.page = page;
  const top = body.scrollTop;
  // The compendium is the place to read of sources; everywhere else they stand behind the disc.
  if (panel !== 'history') tuckPassages(body);
  for (const part of [() => signHeadings(body), weighForms, sayOnce, renderHubTabs, renderOfficeNote]) drawn(part);
  $('#modal-clock').hidden = !livePanel();
  if (livePanel()) {
    updateBusinessClock();
    for (const button of body.querySelectorAll('[data-order]')) {
      const order = JSON.parse(button.dataset.order);
      if (order.type !== 'polity.case' || button.hasAttribute('aria-disabled')) continue;
      const parts = deskOrders[order.type].parts(world, order);
      const day = parts ? firstFree(world, polity.you(world), parts) : world.day;
      const route = order.way === 'go' && renderer.enterWalk && !indoors() && !rounds.here(order.case);
      if (day > world.day) {
        const c = world.desk.cases.find(x => x.id === order.case);
        button.append(' · ' + dateLabel(day));
        if (c && c.due <= day) button.after(' This may be settled before you can act.');
      } else if (route) button.prepend('Walk · ');
    }
  }
  // What is written beneath the forms makes the page longer: it stays where it was open.
  body.scrollTop = top; paintStock(); cards.check();
}
// Out of office: who holds the magistracy and when the town votes again, with what the house keeps folded beneath.
function renderOfficeNote() {
  const note = $('#office-note'), seat = started && seatOf(world);
  note.hidden = !seat || governed(world) || !outOfOffice(world) || !['economy', 'council', 'region', 'resources', 'realm', 'tenants', 'land', 'people', 'estate'].includes(panel);
  if (note.hidden) return;
  const holder = world.society.actors.find(a => a.id === seat.holder)?.name, colleague = colleagueOf(world)?.name, days = Math.max(0, seat.nextElection - world.day);
  const open = note.querySelector('details')?.open ? ' open' : '', key = `${holder}|${colleague}|${days}|${open}`;
  if (note.dataset.key === key) return;
  note.dataset.key = key;
  if(appointed(world)){
    note.innerHTML=`<div class="office-copy"><strong>Recalled</strong><span>${e(holder)} holds command. Review in ${tally(days, 'days')}.</span></div><button class="office-cta" data-panel="society">Accounts</button>`;return;
  }
  note.innerHTML = `<span class="office-seal">${ico('laurel', 30)}</span><div class="office-copy"><strong>Out of office</strong><span>${e(holder)}${colleague ? ` and ${e(colleague)} hold` : ' holds'} the magistracy. The town votes again on ${e(calendarDate(seat.nextElection, world.startYearBCE))}, in ${tally(days, 'days')}.</span><details${open}><summary>What your house keeps</summary><p>Your seat in the council, your estates and clients, your vote on petitions that cost the town nothing, and the right to build for the town from your own purse. Any man of your house may stand at the vote (People, then Your house); coming first or second puts him in office.</p></details></div><button class="office-cta" data-panel="society" aria-label="Campaign">${ico('council', 20)}<span>Campaign</span></button>`;
}
function renderPanelBody() {
  sourceHints.hide();
  const body = $('#modal-body');
  if (panel === 'history') { body.innerHTML = civilopediaPanel(historyKey, world) + '<p class="fine-print">A name underlined in the game is a person the sources record, and opens a reference. A plain name is an invented person of a kind the sources attest.</p>'; paintIcons(body); return; }
  if (panel === 'editor') { body.innerHTML = editor.html(); return; }
  if (panel === 'comitia') { setHeader('sella', 'Election day', `The comitia at ${upper(townName())}`); body.innerHTML = governed(world) ? pollPanel(world, comitiaStep) : comitiaPanel(world, comitiaStep, { dateLabel, town: townName() }); return; }
  if (panel === 'settings') { body.innerHTML = simpleSettings(); return; }
  if (panel === 'advanced') { body.innerHTML = advancedSettings(); return; }
  if (panel === 'goals') {
    const lesson = lessonOf(world);
    setHeader('milestone', lesson ? lesson.title : 'Goals',
      lesson ? 'Lesson ' + (LESSONS.indexOf(lesson) + 1) : campaignGoals(world) ? 'Your years in public life' : 'Your standing');
    const honours = lesson ? '' : `<p><button class="text-button" data-panel="timeline">Timeline</button></p>
      ${governed(world) ? rememberedPanel(world) : ''}<details class="honours-book"><summary><h3 class="goals-honours">${governed(world) ? 'The history of the real town' : 'Honours and deeds'}</h3></summary>
      ${panelHero(world, 'honours')}${storyPanel(world)}</details>`;
    body.innerHTML = (remote.view || learning() ? '' : storyLink(world)) + goalsPanel(world, { seen: uiSeen, shared: !!remote.view }, progress) + honours;
    paintPeople(body);
    return;
  }
  if(panel==='weather'&&canTend(world)){
    openWeather(body,world,weatherState,issue,townName());
    return;
  }
  if (panel === 'stage' && hasGames(world)) {
    body.innerHTML = `<div class="register">${contioCard(world)}${gamesCard(world)}</div>`;
    paintPeople(body); return;
  }
  if(panel==='signals'&&canSignal(world)){
    openSignals(body,world,signalState,issue,townName());
    return;
  }
  if (panel === 'realm') {
    const tab = realmTab();
    body.innerHTML = realmPanel(world) + (tab === 'house' && !appointed(world) && !governed(world) ? rivalsHTML(world, colleagueOf(world)) : tab === 'arms' ? defenceWatch(world) : '');
    paintPeople(body); return;
  }
  if (panel === 'tenants') { body.innerHTML = tenantsPanel(world); paintPeople(body); return; }
  if (panel === 'land') { openLand(body, world, landState); return; }
  if(panel==='water'&&waterAvailable(world)){
    openWater(body,world,waterState,issue,townName());
    return;
  }
  if(panel==='fair'&&canFair(world)){
    openFair(body,world,fairState,issue,townName());
    return;
  }
  if(panel==='quarter'){
    openWatch(body,world,watchState,issue,townName());
    return;
  }
  if(panel==='fields'){
    openFields(body,world,fieldState,issue,id=>{
      closePanel();showRural({kind:'estate',id});
    });
    return;
  }
  if (panel === 'almanac') { body.innerHTML = `<p class="panel-lead-action"><button class="secondary with-ico" data-action="survey-fields">${ico('farm', 20)} Field survey</button></p>${panelHero(world, panel)}`; return; }
  if (panel === 'year') { setHeader('laurel', 'Census', `The farmer’s year closes · ${dateLabel(world.day)}`); body.innerHTML = yearShown ? yearReport(world, yearShown) + `<div class="yr-go"><button class="cta" data-action="close">${ico('play', 22)}Continue</button><label class="opt mini"><span>Show each year</span><input type="checkbox" id="year-setting" ${settings.yearCards !== false ? 'checked' : ''}><i class="switch"></i></label></div>` : ''; return; }
  if (panel === 'society') {
    const same = Boolean(body.querySelector('[data-society-command]')), open = new Set([...body.querySelectorAll('details[open]>summary')].map(x => x.textContent));
    const active = document.activeElement, restore = same && body.contains(active), form = active.closest('form[data-society-command]');
    const identity = form ? { command: form.dataset.societyCommand, hidden: [...form.querySelectorAll('input[type="hidden"]')].map(el => [el.name, el.value]), index: [...body.querySelectorAll('form')].filter(el => el.dataset.societyCommand === form.dataset.societyCommand).indexOf(form), control: [...form.elements].indexOf(active) } : null;
    const sections = [];
    for (let detail = active.closest('details'); detail && body.contains(detail); detail = detail.parentElement.closest('details')) sections.push(detail.querySelector(':scope>summary')?.textContent);
    body.innerHTML = provincialBriefing(world) + societyPanel(world, { roll: rollPanel(world) });
    if (world.options.scenario === SICILY_ID && !world.content.scenarioContracts?.[SICILY_ID]
      && (world.content.packs.some(p => p.id !== SICILY_PACK.manifest.id)
        || world.content.packs.find(p => p.id === SICILY_PACK.manifest.id)?.contentHash !== canonicalHash(SICILY_PACK.content)
        || canonicalHash(world.content.scenarios[SICILY_ID]) !== canonicalHash(SICILY_PACK.content.scenarios[SICILY_ID]))) {
      const coverage = body.querySelector('.scenario-coverage');
      if (coverage) {
        // Persisted mod definitions remain authoritative. Do not present the
        // released inventory's absence as validation of extra mechanics.
        const gap = document.createElement('p'); gap.className = 'danger';
        gap.textContent = 'Mod coverage gap: active pack definitions are preserved, but this campaign has no validated mechanic-by-mechanic coverage inventory for them. The source notes below do not attest the added or patched mechanics.';
        coverage.querySelector('summary').after(gap);
      }
    }
    if (same) {
      for (const details of body.querySelectorAll('details')) details.open = open.has(details.querySelector(':scope>summary')?.textContent);
      if (restore) {
        const forms = identity ? [...body.querySelectorAll('form')].filter(el => el.dataset.societyCommand === identity.command) : [];
        const equivalent = identity?.hidden.length ? forms.find(el => identity.hidden.every(([name, value]) => [...el.querySelectorAll('input[type="hidden"]')].some(input => input.name === name && input.value === value))) : forms[identity?.index];
        let target = equivalent?.elements[identity.control];
        // A register has its name on its tab, which takes the place of the heading of the fold.
        const ledgers = [...body.querySelectorAll('.ledger-nav ~ details')], tabs = body.querySelectorAll('.ledger-nav button');
        if (!target) for (const title of sections) { const heading = [...body.querySelectorAll('details>summary')].find(el => el.textContent === title); target = tabs[ledgers.indexOf(heading?.parentElement)] ?? heading; if (target) break; }
        (target || $('#modal')).focus({ preventScroll: true });
      }
    }
    paintPeople(body); return;
  }
  if (panel === 'timeline') { body.innerHTML = chapterHTML(world) + timelineHTML(world) + inscriptionsHTML(world, BUILDINGS) + `<h3>${ico('coin', 22)}Month by month</h3>` + trendStrip(series, governed(world)); paintPeople(body); body.querySelector('.timeline-strip')?.lastElementChild?.scrollIntoView({ inline: 'end', block: 'nearest' }); return; }
  if (panel === 'content') { body.innerHTML = contentUI.html(world); return; }
  if (panel === 'extensions') { body.innerHTML = extensions.html(); return; }
  if (panel === 'multiplayer') {
    const values = [...body.querySelectorAll('input,select')].map(el => [el.id, el.value]);
    const active = document.activeElement?.id;
    body.innerHTML = networkPanel(remote, undefined, { world, immersive: getContent(world).hash === bundledContent().hash, expanded: getContent(world).hash === expandedContent(frontierContent(bundledContent())).hash });
    for (const [id, value] of values) { const el = document.getElementById(id); if (el) el.value = value; }
    if (active) document.getElementById(active)?.focus();
    return;
  }
  if (!panel) return;
  if (ruled() && (POLITY_PANELS.includes(panel) || ['journeys', 'phase', 'fate'].includes(panel))) { renderPolity(body); return; }
  body.innerHTML = panel === 'provisions' ? `<div class="register">${economyPanel(world)}</div>` : panelHero(world, panel) + `<div class="register">${panelContent(world, panel, { started, pageTitle, course: { learnt: progress.learnt, practised: progress.lessons, shown: hintable() }, historyKey, logFilter, settings, saveStatus, anchors: news.anchors, pictureOf })}</div>`;
  if (panel === 'chronicle' && started && !remote.view) body.querySelector('.register').insertAdjacentHTML('afterbegin', news.underway(world, BUILDINGS));
  if (panel === 'people') { const r = body.querySelector('.register'); r.insertAdjacentHTML('afterbegin', householdPanel(world)); (r.querySelector('.settlers') ?? r.lastElementChild).insertAdjacentHTML('afterend', healthPanel(world)); }
  if (panel === 'economy') body.querySelector('.register').insertAdjacentHTML('afterbegin', publicProjectsPanel(world));
  if (panel === 'resources') body.querySelector('.register').insertAdjacentHTML('afterbegin', (ruled() ? publicProjectsPanel(world) : '') + shopsPanel(world) + tradesPanel(world) + animalsPanel(world));
  if (panel === 'region') {
    const register = body.querySelector('.register');
    if (world.logistics) register.insertAdjacentHTML('afterbegin', (world.civic?.roll && !remote.view ? brokerPanel(world) : '') + `<p class="ledger-link"><button class="secondary with-ico" data-panel="society" data-goto-ledger="letters">${ico('sella', 20)} Letters & agreements</button>${renderer.trackGrain && !remote.view && !lessonOf(world) ? `<button class="secondary with-ico" data-action="grain-cart">${ico('cart', 20)} Follow grain from farm to oven</button>` : ''}</p>`);
    if (!world.settlement?.realm) register.insertAdjacentHTML('afterbegin', defenceWatch(world));
    if (world.logistics) {
      const desk = document.createElement('section'); desk.className = 'itinerary'; register.prepend(desk);
      mountDispatch(desk, world, (cmd, origin) => { dispatchTown = origin; issue(cmd); }, dispatchTown);
      if (!remote.view) register.insertAdjacentHTML('afterbegin', neighboursPanel(world));
    }
  }
  if (panel === 'council' && !remote.view) body.querySelector('.register').insertAdjacentHTML('afterbegin',(hearing(world)?hearingPanel(world):'')+docketPanel(world));
  if (panel === 'council' && !remote.view) body.querySelector('.register').insertAdjacentHTML('beforeend', inquestBanner);
  if (panel === 'council') body.querySelector('.register').insertAdjacentHTML('beforeend', standingHTML(settings.standing, institutionalProfile(world)));
  if (panel === 'advisors') {
    // What needs an answer goes above the advisers' notes; the trend lines sit under the town's four figures.
    const asks = needsNow(world);
    // The four figures of the town each carry their own trend line; the works' figures follow in one smaller row.
    (body.querySelector('.glance-works') ?? body.querySelector('.register')).insertAdjacentHTML('beforebegin', trendStrip(series, governed(world)));
    if (asks.length) (body.querySelector('.vnotes-title') ?? body.querySelector('.register')).insertAdjacentHTML('beforebegin', `<h3 class="vnotes-title">Waiting for you</h3>${needsHTML(asks)}`);
  }
  const ledger = { people: 'Household registers', council: appointed(world)?'Command review':'Offices & votes' }[panel];
  // Each of these opens the Civic registers at its own ledger, and says so: one page under four names read as four pages.
  const ledgerAt = { people: 'households', council: 'office' }[panel];
  if (ledger) body.querySelector('.register').insertAdjacentHTML(panel === 'council' ? 'beforeend' : 'afterbegin', `<p class="ledger-link"><button class="secondary with-ico" data-panel="society" data-goto-ledger="${ledgerAt}" data-tip="Open this ledger in the Civic registers">${ico('sella', 20)} ${ledger}</button></p>`);
  if (BACK_OFFICE.has(panel) || panel === 'howto') paintIcons(body); else paintPeople(body);
}

/** A screen of the governed town, redrawn in place: the focus stays where it was. */
function renderPolity(body) {
  const at = document.activeElement, field = body.contains(at) && at.name, caret = field && at.selectionStart;
  body.innerHTML = panel === 'journeys' ? (world.peers?.visit ? `<div class="peers">${journey(world)}</div>` : leavingPanel(world, placesToGo(world))) : panel === 'phase' ? phasePanel(world) : panel === 'fate' ? fatePanel(world) : polityPanel(world, panel, { ...polityState, pageTitle }) + (panel === 'desk' && !remote.view ? inquestBanner : '');
  if (panel === 'day' && !remote.view && !lessonOf(world)) {
    const rounds = renderer.enterWalk && partOpen('rounds') ? `<button type="button" class="rounds-link" data-action="rounds"><img alt="" src="${sceneArtURL('market-day')}">${ico('walk', 28)}<span><strong>Make the rounds</strong><small>Meet people in the streets</small></span>${ico('forward', 18)}</button>` : '', hearing = hearingLink(world);
    if (rounds || hearing) body.querySelector('.pl-parts').insertAdjacentHTML('afterend', `<div class="day-scenes">${hearing}${rounds}</div>`);
  }
  if (field) { const el = body.querySelector(`[name="${CSS.escape(field)}"]`); el?.focus({ preventScroll: true }); if (caret !== null && el?.type === 'search') el.setSelectionRange(caret, caret); }
  paintPeople(body);
}
/** The town as the cards read it: only a governed one, and not while others share it. */
const told = () => started && ruled() ? world : null;
/** Names and terms open their cards wherever they stand in a sentence, once it is in the player's language. */
const linkIn = el => queueMicrotask(() => linkWords(el, world));
/** Pictures, faces, and what each answer asks of you. */
function paintPeople(el) { paintIcons(el); paintFaces(el, world); fillTerms(el, told, linkIn); if (told()) linkIn(el); }
/** The back office: pages about the game, not about the town. */
const BACK_OFFICE = new Set(['settings', 'advanced', 'credits', 'editor', 'content', 'extensions', 'multiplayer']);
/** What you have, at the head of an open page of the town. A figure that has moved since it was last shown says so. */
let stockWas = null;
function paintStock() {
  const el = $('#modal-stock'), html = told() && !BACK_OFFICE.has(panel) ? stockHTML(world) : ''; el.hidden = !html; if (el.dataset.now === html) return; el.dataset.now = html; el.innerHTML = html;
  const now = html ? { of: world, day: world.day, ...Object.fromEntries([...el.querySelectorAll('[data-stock]')].map(b => [b.dataset.stock, Number(b.textContent.replace(/\D/g, ''))])) } : null;
  if (now && stockWas?.of === world && stockWas.day === world.day) for (const b of el.querySelectorAll('[data-stock]')) { const by = now[b.dataset.stock] - stockWas[b.dataset.stock]; if (by) b.classList.add(by > 0 ? 'moved-up' : 'moved-down'); }
  stockWas = now;
}
const cards = createCards({ world: told, paint: paintPeople });
// What was folded away is worked out when it is unfolded.
document.addEventListener('toggle', ev => { if (ev.target.open && ev.target.querySelector?.('.pl-terms')) fillTerms(ev.target, told, linkIn); }, true);
/** What stops the clock under a constitution: a new matter for you, an ending, a change of government, a vote just taken in which your house stood. */
let watched = null;
/** How many disputes have been brought before you. */
const heardSoFar = w => w.constitution.hearings?.length ?? 0;
const marksOf = w => ({ heard: heardSoFar(w), cases: new Set(w.desk.cases.filter(c => c.owner === polity.you(w)).map(c => `${c.id}:${c.step}`)), changes: w.constitution.changes.length, polls: w.constitution.polls.at(-1)?.day ?? -1, turned: w.constitution.turned?.day ?? -1, seen: new Set(w.desk.cases.filter(c => c.seen).map(c => `${c.id}:${c.step}`)), end: !!(w.fate.town || w.fate.house), year: w.living?.years.length ?? 0 });
function watchPolity() {
  if (!ruled()) { watched = null; return; }
  const now = marksOf(world), before = watched; watched = now; if (!before) return;
  const halt = () => {
    paused = true; wasPaused = true; quiet = false; budget = phaseAt(booked(world));
    for (const dialog of $$(businessDialogs)) dialog.close();
  };
  // Something was set down for today, and somebody has answered; or you had meant to go and see, and have arrived.
  const gone = world.desk.cases.find(c => c.seen && !before.seen.has(`${c.id}:${c.step}`)); if (gone) {
    if (quiet === true && !reading()) { halt(); goAndSee(gone); return; }
    notify('Your appointment is over. The account is at your desk.', false, 'petition');
  }
  // You had put off two households until today, and they have come.
  if (now.heard > before.heard) {
    if (quiet === true && !reading()) { halt(); openHearing(); return; }
    notify('Two households are waiting to be heard. Find the hearing at your desk.', false, 'petition');
  }
  // The vote on what you brought stops the days, and somebody says how it went. Other answers wait for a quiet moment.
  if (world.constitution.nextAnswer > answered && !reading() && !panel && (!walking() || quiet === true)) {
    if (quiet !== 'hearing' && voteUntold()) halt();
    if (!quiet) answer();
  }
  if (now.end && !before.end) { halt(); openPanel('fate'); return; }
  if (now.changes > before.changes) { halt(); openPanel('phase'); return; }
  const poll = world.constitution.polls.at(-1), fresh = [...now.cases].filter(k => !before.cases.has(k));
  if (now.polls > before.polls && poll.order.some(o => polity.personOf(world, o.person)?.household === polity.HOUSE)) { halt(); if (settings.comitia === false || !poll.read?.length) openPanel('government'); else { comitiaStep = 0; openPanel('comitia'); } return; }
  if (seeRaid()) return;
  if (now.turned > before.turned) { halt(); openPanel('position'); return; }
  // During a hearing we can leave routine arrivals on the desk. Stop a day
  // before a caller would leave unanswered, including matters already open.
  if (quiet === 'hearing' && stopForCaller()) return;
  if (fresh.length) {
    const c = world.desk.cases.find(x => fresh.includes(x.id + ':' + x.step) && (quiet === true || x.due - world.day <= 5));
    if (c && quiet === true) {
      halt();
      if (panel || tool || walking() || !faceToFace(c.id, { quiet: true })) deskAt(c.id);
    }
    else if (c) notify('A caller is waiting at your desk.', false, 'petition');
  }
}
function stopForCaller() {
  const c = world.desk.cases.find(x => x.state !== 'settled' && x.owner === polity.you(world) && x.due <= world.day + 1);
  if (!c) return false;
  paused = true; quiet = false;
  deskAt(c.id);
  return true;
}
let quiet = false;
const panelKey = () => panel === 'realm' ? `realm:${realmTab()}` : panel;
/** The tabs of a hub the player may open now: realm tabs need the realm ruleset, lessons show only what they teach. */
function hubTabs(hub) {
  const lesson = started ? lessonOf(world) : null;
  return hubs()[hub][1].filter(([key]) => { const base = key.split(':')[0]; return (base !== 'realm' || world?.settlement?.realm) && (key !== 'weather' || canTend(world)) && (key !== 'signals' || canSignal(world)) && (key !== 'stage' || hasGames(world) && !remote.view) && (key !== 'quarter' || watchAvailable(world)) && (key !== 'water' || waterAvailable(world)) && (key !== 'fair' || canFair(world)) && (key !== 'provisions' || world?.economy) && (key !== 'realm:peoples' || world.settlement.realm.peoples.length) && (!lesson || base === 'history' || lesson.panels.includes(key) || lesson.panels.includes(base)); });
}
function openHub(hub) { const tabs = hubTabs(hub); if (tabs.length) openPanel(tabs.some(([k]) => k === lastTab[hub]) ? lastTab[hub] : tabs[0][0]); }
/** The name of a page, as its tab and its heading give it. */
const pageTitle = key => titleOf(key, ruled());
function renderHubTabs() {
  const nav = $('#hub-tabs'), key = panelKey(), office = Object.keys(hubs()).find(h => hubs()[h][1].some(([k]) => k === key)), hub = started && office, tabs = hub ? hubTabs(hub) : [];
  // Every page of an office stands under the office's name with the name and the sign of its own tab, and its tabs keep one place on the screen from page to page.
  if (office) { const [, label, icon] = hubs()[office][1].find(([k]) => k === key); setHeader(icon, label, hub ? hubs()[hub][0] : 'Ager Romanus'); } else if (LOOSE_PAGES[key]) setHeader(...LOOSE_PAGES[key]);
  // Keep the individual registers available to Find, lessons and adviser links.
  const row = $('#farm-switch'); row.hidden = true;
  for (const { label, icon, keys } of TAB_GROUPS[ruled() ? 'ruled' : 'civic'][hub] ?? []) {
    const pages = tabs.filter(([k]) => keys.includes(k)); if (pages.length < 2) continue;
    const at = pages.find(([k]) => k === key);
    tabs.splice(tabs.indexOf(pages[0]), pages.length, [(at || pages[0])[0], label, icon]);
    if (at) { row.hidden = false; row.innerHTML = pages.map(([k, name, picture]) => `<button type="button" data-panel="${k}" aria-pressed="${k === key}">${ico(picture, 20)}<span>${name}</span></button>`).join(''); }
  }
  nav.hidden = tabs.length < 2; if (hub) lastTab[hub] = key;
  const pick = $('#hub-pick'); pick.hidden = nav.hidden || !ruled(); if (!pick.hidden) renderPick(pick, hub, key);
  $('#modal-backdrop').classList.toggle('office', !nav.hidden);
  const body = $('#modal-body');
  if (nav.hidden) {
    body.removeAttribute('role'); body.removeAttribute('aria-labelledby');
  } else {
    body.setAttribute('role', 'tabpanel'); body.setAttribute('aria-labelledby', 'modal-title');
  }
  nav.innerHTML = nav.hidden ? '' : tabs.map(([k, label, icon]) => `<button role="tab" aria-controls="modal-body" tabindex="${k === key ? 0 : -1}" data-panel="${k}" aria-selected="${k === key}" aria-label="${e(label)}" title="${e(label)}">${ico(icon, 24)}<span>${label}</span>${k === 'council' && world.decisions.length ? `<i class="badge">${world.decisions.length}</i>` : ''}</button>`).join('');
}
/** What is waiting on a page, for the list of pages on a phone. */
function waitingOn(key) {
  const w = world, g = w.constitution;
  return { desk: w.desk.cases.filter(c => c.state !== 'settled' && c.owner === polity.you(w)).length, government: g.motions.length, 'realm:arms': w.settlement.world.threats.length, region: g.leaders.filter(l => l.owed).length, estate: g.estate.loans.filter(l => l.due - w.day < 60).length + g.estate.shops.filter(s => s.due > 20).length, 'realm:gods': w.settlement.realm.vow ? 1 : 0, tenants: w.society.disputes.filter(d => d.status === 'open').length }[key] ?? 0;
}
/** On a phone the pages of an office are a list with names and counts, not a strip that runs off the edge. */
function renderPick(box, hub, key) {
  const pages = hubTabs(hub), groups = TAB_GROUPS.ruled[hub] ?? [], line = ([k, label]) => { const n = waitingOn(k); return `<option value="${k}"${k === key ? ' selected' : ''}>${label}${n ? ` (${n})` : ''}</option>`; }, done = new Set(), all = pages.reduce((n, [k]) => n + waitingOn(k), 0);
  const body = pages.map(p => { if (done.has(p[0])) return ''; const g = groups.find(x => x.keys.includes(p[0])), own = g && pages.filter(([k]) => g.keys.includes(k)); if (!own || own.length < 2) return line(p); for (const [k] of own) done.add(k); return `<optgroup label="${g.label}">${own.map(line).join('')}</optgroup>`; }).join('');
  box.innerHTML = `<label><span>Page</span><select data-hub-pick>${body}</select></label><small>${all ? `${all} waiting` : `${pages.length} pages`}</small>`;
}
// The palette: type a few letters to jump to any register, view or building group.
function paletteEntries() {
  const out = Object.keys(hubs()).flatMap(h => hubTabs(h).map(([k, label, icon]) => ({ label, hint: hubs()[h][0], icon, run: () => openPanel(k) })));
  out.push({ label: 'Goals', hint: 'What you might aim at', icon: 'milestone', run: () => openPanel('goals') }, { label: 'Settings', hint: 'Game', icon: 'settings', run: () => openPanel('settings') });
  const views = {city:'Town map', hinterland:'Countryside map', world:'Regional map'};
  for (const button of $$('.scales [data-view-level], .scales [data-action="scale-world"]')) {
    if (button.hidden || button.classList.contains('lesson-hidden')) continue;
    out.push({ label: views[button.dataset.viewLevel] || 'Mediterranean map', hint: 'View',
      icon: button.dataset.icoBtn, run: () => button.click() });
  }
  if (!walking() && !$('.lenses').classList.contains('lesson-hidden')) {
    for (const lens of $$('#lens-list [data-overlay]:not([hidden]):not(.lesson-hidden)')) {
      out.push({ label: lens.dataset.label, hint: 'Town lens', icon: lens.dataset.icoBtn || 'eye',
        run: () => { setViewLevel('city'); lens.click(); } });
    }
  }
  if (started && ruled()) out.push({ label: 'Play a board game with a friend', alias: 'latrunculi soldiers scripta dice lapilli pebbles tabula', hint: 'People', icon: 'tabula', run: () => openPanel('faces') });
  if (started && hubTabs('council').some(([k]) => k === 'stage')) out.push({ label: 'Give the games', alias: 'race chariot circus play ludi', hint: 'Council', icon: 'quadriga', run: () => action('games') }, { label: 'Speak in the forum', alias: 'contio speech rostra', hint: 'Council', icon: 'rostra', run: () => action('contio') });
  if (ruled() && !lessonOf(world) && sealPhase(world)) out.push({ label: 'Under your seal', hint: 'The day', alias: 'private offer bargain merchant market trade', icon: 'amphora', run: openSeal });
  if (ruled() && hubTabs('people').some(([k]) => k === 'faces')) for (const p of world.people) if (p.where !== 'dead') out.push({ label: p.name, hint: 'Faces', alias: 'person', icon: 'people', run: () => { polityState.face = p.id; openPanel('faces'); } });
  for (const h of HISTORY) out.push({ label: h.title, hint: 'Compendium', icon: 'history', run: () => showHistory(h.id) });
  out.push({ label: 'Picture mode', alias: 'save png photo', hint: 'View', icon: 'camera', run: () => togglePhoto(true) });
  if (renderer.enterWalk && !lessonOf(world)) out.push({ label: 'Walk the streets', hint: 'View', icon: 'walk', run: () => toggleWalk(true) });
  if (!walking()) for (const g of availableWorks(lessonOf(world))) {
    out.push({ label: `Build: ${g.label}`, hint: 'Construction', icon: CATEGORY_ICON[g.id] || 'works', run: () => {
      setViewLevel('city');
      if (matchMedia(SHEETS).matches && document.body.dataset.sheet !== 'build') {
        $('[data-mobile-tray] [data-sheet="build"]').click();
      }
      category = null; showCategory(g.id);
    } });
    for (const key of g.items) out.push({
      label: nameOf(key), hint: `Build · ${CATEGORY_LABEL[g.id] || g.label}`, alias: BUILDINGS[key].name,
      icon: roleIcon(key), run: () => chooseTool(key)
    });
  }
  return out;
}
let paletteHits = [], paletteFocus;
function selectResult(index) {
  const input = $('#palette-input');
  input.removeAttribute('aria-activedescendant');
  for (const option of $$('#palette-list [data-palette]')) {
    const active = Number(option.dataset.palette) === index;
    option.classList.toggle('on', active);
    option.setAttribute('aria-selected', String(active));
    if (active) {
      input.setAttribute('aria-activedescendant', option.id);
      option.scrollIntoView({ block: 'nearest' });
    }
  }
}
function renderPalette() {
  const q = $('#palette-input').value.trim().toLowerCase();
  const words = q.split(/\s+/);
  const matches = paletteEntries().filter(item => {
    const text = `${item.label} ${item.hint} ${item.alias || ''} ${translate(item.label)} ${translate(item.hint)}`.toLowerCase();
    return words.every(word => text.includes(word));
  });
  // Put the named work ahead of groups with the same word in their descriptions.
  const rank = item => {
    const label = translate(item.label).toLowerCase();
    return label === q ? 0 : label.startsWith(q) ? 1 : 2;
  };
  paletteHits = matches.sort((a,b) => rank(a) - rank(b));
  $('#palette-list').innerHTML = paletteHits.map((item, i) => `<li role="option" id="result-${i}" data-palette="${i}">${ico(item.icon, 22)}<span>${e(item.label)}</span><small>${e(item.hint)}</small></li>`).join('') || '<li class="none">Nothing by that name.</li>';
  selectResult(0);
}
function togglePalette(open = $('#palette').hidden) {
  if (!started && open) return;
  if (open) paletteFocus = document.activeElement;
  $('#palette').hidden = !open;
  if (open) { hideTip(); $('#palette-input').value = ''; renderPalette(); $('#palette-input').focus(); }
  else {
    // A hidden field keeps the focus until the browser next lays the page out, and Ctrl+K is not taken from a field:
    // on a busy machine the second search in a row did not open. Give the focus up at once.
    $('#palette-input').blur();
    if (paletteFocus?.isConnected) { paletteFocus.focus({ preventScroll: true }); hideTip(); }
  }
}
function runPalette(i) { const e = paletteHits[i]; if (!e) return; togglePalette(false); if (panel) closePanel(); e.run(); }
let dispatchTown=0;
function openPanel(name) {
  rounds.close(); matters.close(true);
  if (visit.at) visit.leave(true); // a page opened from the keyboard ends the visit under it
  if (ruled()) name = REPLACED[name] ?? name;
  if (name === 'realm') name = `realm:${realmTab()}`;
  if(panel==='settings')sound.stopAudition();
  if (name === 'honours') name = 'goals'; // honours and deeds live with the goals
  if (name.startsWith('realm:')) { setRealmTab(name.slice(6)); name = 'realm'; }
  hideTip(); // a label left by the key or button that opened the panel would sit over it
  if (performance.now() - (modalNotice.at ?? 0) > 400) modalNotice.hidden = true; // but what was said a moment ago, about this very step, stays
  for (const t of $$('#toasts .over')) if (performance.now() - t.at > 400) t.classList.remove('over'); // and what was said on the map stays there
  cancelRoadPlan(); if (category !== null || !$('#build-flyout').hidden) { category = null; renderBuildTray(); } hideHoverCard(); closeFlow();
  if (!panel) { wasPaused = paused; modalFocus = document.activeElement; sound.cue('open'); }
  if (livePanel()) wasPaused = paused;
  panel = name;
  paused = livePanel() ? wasPaused : true;
  if (livePanel()) { quiet = false; markElapsed(false); }
  $('#modal').dataset.panel = panelKey();
  $('#modal-backdrop').hidden = false;
  renderPanel();
  $('#modal-body').scrollTop = 0;
  $('#modal').focus();
  noteSight('panel', panelKey());
  updateHUD();
}
function closePanel() {
  sound.stopAudition();
  if (panel) sound.cue('close');
  if (livePanel()) wasPaused = paused;
  panel = null; historyKey = null;
  $('#modal-backdrop').hidden = true;
  // What was said on the page in the moment it closed is said again where it can be seen.
  if (!modalNotice.hidden && performance.now() - modalNotice.at < 1200) { modalNotice.hidden = true; notify(modalNotice.textContent, modalNotice.classList.contains('error'), modalNotice.icon); }
  paused = started ? wasPaused : true;
  updateHUD();
  modalFocus?.focus?.();
}
function showHistory(key) { historyKey = key; openPanel('history'); }

// What the hour means for the ear: night, first light, and whether it is the warm half of the year (insects sing).
function hourOfSound() {
  const h = viewLevel === 'city' ? renderer.hourInfo?.() : null; if (!h) return null;
  const day = ((world.day % 360) + 360) % 360;
  return { night: h.night ? 1 : 0, dawn: !h.night && h.index <= 1, warm: day >= 45 && day < 225 };
}
// The Roman hour beside the sundial. It follows the light of the town view and is hidden under the fixed afternoon.
let hourShown = '', hourOf;
function updateHour(force = false) {
  // It moves with the picture and no oftener: Firefox lays the whole page out anew for each of its steps.
  const picture = started && viewLevel === 'city' && (renderer.frames ?? 0); if (!force && picture === hourOf) return; hourOf = picture;
  const el = $('#hora'), dial = $('#pause'), h = picture === false ? null : renderer.hourInfo?.();
  if (el.hidden !== !h) el.hidden = !h;
  dial.classList.toggle('hour', !!h);
  if (!h) { hourShown = ''; return; }
  el.style.setProperty('--at', h.phase.toFixed(3));
  // The sun rides round the dial: up over the top from sunrise (left) to sunset (right), and quickly back underneath at night.
  dial.style.setProperty('--sun', `${(h.phase < DAY_SHARE ? h.phase / DAY_SHARE * 180 - 90 : (h.phase - DAY_SHARE) / (1 - DAY_SHARE) * 180 + 90).toFixed(1)}deg`);
  dial.classList.toggle('night', !!h.night);
  // By night the chip carries the moon of the date, in its true phase.
  const moon = h.night ? moonOf(world) : null, shown = h.label + (moon ? '/' + Math.round(moon.elongation / 6) : '');
  if (!force && hourShown === shown) return;
  hourShown = shown; el.classList.toggle('night', h.night);
  if (moon) el.firstElementChild.innerHTML = `${moonIcon(moon.elongation, 16)}${e(h.label)}`; else el.firstElementChild.textContent = h.label;
  el.dataset.tip = moon ? `${h.note}. ${moon.note}` : h.note;
  const out = $('#photo-hour output'); if (out) out.textContent = h.label;
}
let leaveTour;
function openTour(start) {
  if (pendingScene) return whenCityReady(() => openTour(start));
  if (!mayStage(occupied())) return;
  if (panel) closePanel();
  if (walking()) toggleWalk(false);
  const beforeTour = paused;
  paused = true;
  setViewLevel('city');
  togglePhoto(true);
  $('#photo-hour').hidden=true;
  leaveTour=beginTour(world,renderer,$('#town-tour'),start,()=>{
    togglePhoto(false);
    if (start !== undefined) { paused = beforeTour; openStory(); }
  },
    settings.reducedMotion || matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!leaveTour) togglePhoto(false);
}
function togglePhoto(on = !document.body.classList.contains('photo')) {
  if (!on && leaveTour) {
    leaveTour(); leaveTour=null;
    renderer.canvas.focus({preventScroll:true});
  }
  if (on) {
    keyboardTile = null;
    closeFlow(); clearTool();
    category = null; renderBuildTray();
    activeMap().canvas.focus({ preventScroll: true });
  }
  $('#photo-status').textContent = '';
  document.body.classList.toggle('photo', on);
  renderer.setPhotoMode(on);
  rural.photoMode = atlas.photoMode = on;
  // In photo mode the hour can be chosen; leaving it lets the day turn again.
  const slider = $('#photo-hour'), webgl = !!renderer.hourInfo;
  slider.hidden = !on || !webgl || viewLevel !== 'city';
  if (webgl) { if (on && !slider.hidden) { const now = renderer.lightPhase(); slider.querySelector('input').value = Math.round((now ?? .57) * 1000); if (now === null) renderer.setHour(.57); } else renderer.setHour(null); updateHour(true); }
  hideTip(); hideHoverCard(); updateLandmarks();
}
async function savePicture() {
  const map = activeMap(), button = $('#photo-save'), status = $('#photo-status');
  const name = `${fileStem()}-${scaleNow()}-day-${world.day}.png`;
  button.disabled = true;
  status.textContent = 'Preparing picture…';
  try {
    // WebGL discards its buffer after presentation. Copy in the same task as the draw.
    if (map === renderer) renderer.drawPicture();
    const blob = await new Promise(resolve => (map.picture?.() ?? map.canvas).toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Empty picture');
    downloadBlob(blob, name);
    status.textContent = 'PNG download started';
  } catch {
    status.textContent = 'Could not save this view. Try again.';
  } finally { button.disabled = false; }
}
// On foot: looking leaves the record alone. An audience or a stop on the rounds
// gives orders through issue(), just as the corresponding register does.
const rounds = createRounds({ renderer, world: () => world, definitions: () => BUILDINGS,
  reduced: () => settings.reducedMotion, notify, cue: () => sound.cue('open'),
  privateHearing: () => openHearing(), clock: () => updateBusinessClock() });
function makeRounds(id, onArrival) {
  if (!started || remote.view || lessonOf(world) || visit.at) return false;
  if (!renderer.enterWalk) { if (!id) openPanel(ruled() ? 'desk' : 'council'); return false; }
  if (indoors()) { notify('Step outside to start a walk.', false, 'walk'); return false; }
  if (panel) closePanel();
  if (pendingScene) { whenCityReady(() => makeRounds(id, onArrival)); return true; }
  if (!walking()) toggleWalk(true);
  return walking() && rounds.begin(id, commandRevision, onArrival);
}
// A selected parcel is a destination, never a new starting point.
function walkToParcel(tile, inside = false) {
  const t = world.map.tiles[tile];
  if (!t || !renderer.enterWalk || inside && !renderer.enterInterior) return false;
  if (inside && indoors()?.tile === tile) return true;
  const title = BUILDINGS[t.building?.type]?.name ?? 'Your destination';
  return makeRounds({ tile, parcel: true, title, place: inside ? 'To the door' : 'Through the streets' }, () => {
    if (inside && !indoors() && walking()) toggleIndoors(tile);
  });
}
const WALK_KEYS = { ArrowUp: 'forward', w: 'forward', ArrowDown: 'back', s: 'back', a: 'left', d: 'right', ArrowLeft: 'turn-left', q: 'turn-left', ArrowRight: 'turn-right', e: 'turn-right', Shift: 'run' };
const walking = () => document.body.classList.contains('walk');
const WALK_HELP = '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: walk</span><span>Hold right or left mouse: look</span><span>Both buttons: walk</span><span>Click: go there, or go with a cart</span><span>Wheel: climb</span><span><kbd>Shift</kbd> run · <kbd>Enter</kbd> go in at a door</span>';
const releaseStick = bindWalkStick($('#walk-stick'),(key,down) => renderer.walkKey?.(key,down));
const streetPositions = new WeakMap();
let walkShown = '';
function toggleWalk(on = !walking()) {
  if (on && pendingScene) return whenCityReady(() => toggleWalk(true));
  if (on === walking()) return;
  if (on) {
    if (!started || remote.view) return;
    noteSight('view', 'walk');
    if (!renderer.enterWalk) { notify('The street view needs the 3D town. Choose a 3D quality under Settings → Detail.', true); return; }
    if (document.body.classList.contains('photo')) togglePhoto(false);
    if (panel) closePanel();
    if (tool) clearTool();
    if (viewLevel !== 'city') setViewLevel('city');
    if (!renderer.enterWalk(streetPositions.get(world))) { notify('There is no ground to stand on here yet.', true); return; }
    $('#walk-keys').open = !uiSeen.has('walk'); uiSeen.add('walk'); // the controls are told once, and fold away at the first step
  } else {
    if (renderer.walker) streetPositions.set(world, renderer.walker.info());
    rounds.close(); releaseStick(); renderer.leaveWalk?.();
  }
  document.body.classList.toggle('walk', on); document.body.classList.remove('indoors'); houseShown = '';
  $('#walk-bar').hidden = !on;
  $('.scales [data-action="walk"]').setAttribute('aria-pressed', String(on)); markScale();
  letGo(); if (!on) updateInspector();
  hideTip(); hideHoverCard(); updateLandmarks(); walkShown = ''; updateWalk();
  if (on) renderer.canvas.focus();
}
// Within doors (interior-plan.js, scene-interior.js): from the street, Enter goes in at the door one stands before and
// comes out again.
let houseShown = '', housePlan = null, audienceShown = '', houseFolded = null;
/** The interior of a parcel as it stands at this hour: who is at home follows the Roman day. */
// Motion preferences and the photo dial change the picture alone.
const householdHour = () => romanHour(latitudeOf(world), world.day, solarPhase(Math.min(.99999, budget)));
const planOf = tile => interiorPlan(world, BUILDINGS, tile, { hour: householdHour(), visitors: ruled() && !remote.view ? atDoor(world) : [], petitions: petitionsToYou(world) });
const indoors = () => walking() ? renderer.interiorInfo?.() ?? null : null;
function toggleIndoors(tile = null) {
  if (!walking()) return;
  rounds.close();
  releaseStick();
  if (indoors()) { renderer.leaveInterior(); sound.cue('gate'); }
  else {
    const at = renderer.walkInfo?.(), door = Number.isInteger(tile) ? { tile } : at && !at.raised ? doorBefore(world, BUILDINGS, at.x, at.z, at.heading) : null;
    if (!door) { notify('Stand before the door of a house, a granary, a sanctuary or a tavern to go in.', false, 'walk'); return; }
    const plan = planOf(door.tile);
    if (!plan || !renderer.enterInterior?.(plan)) return;
    housePlan = plan; uiSeen.add('indoors'); sound.cue('gate');
  }
  document.body.classList.toggle('indoors', !!indoors()); walkShown = houseShown = audienceShown = ''; updateWalk(); renderer.canvas.focus();
}
/** The card of the house one is in: who lives there and how they fare today, and what the householder says. */
function updateHouse(inside) {
  const card = $('#walk-house');
  if (!inside) { if (!card.hidden) { card.hidden = true; card.innerHTML = ''; } houseShown = ''; return; }
  const key = `${inside.tile}/${world.day}/${hourNumber(householdHour())}/${commandRevision}/${world.decisions.map(d => d.id).join()}`; if (key === houseShown) return; houseShown = key;
  // The rooms stay as they were found; the account of the household is read again each day, and who is at home
  // each hour. A petitioner who has had his answer is no longer in the list, and walks out.
  const now = planOf(inside.tile);
  if (!now) { renderer.leaveInterior(); document.body.classList.remove('indoors'); card.hidden = true; walkShown = ''; return; }
  housePlan = now; renderer.interiorPeople?.(now.people, now.wayOut);
  const waiting = now.people.filter(p => p.petition !== undefined || p.matter).length, also = [now.quiet, waiting ? `${waiting === 1 ? 'Somebody waits' : `${waiting} people wait`} in the atrium for your answer.` : '', now.household?.own && !waiting && petitionsToYou(world).length && !now.people.length ? 'Those with petitions will be back at first light.' : ''].filter(Boolean);
  const says = now.voice ? `<blockquote><i lang="la">${e(now.voice.latin)}</i> ${e(now.voice.text)}</blockquote>` : '';
  // The card folds to its heading so that it does not stand between the player and the room: folded at first on a
  // narrow screen, open on a wide one, and after that as the player last left it.
  houseFolded ??= innerWidth <= 560; card.classList.toggle('folded', houseFolded);
  card.innerHTML = `<header><button type="button" class="walk-fold" data-action="house-fold" aria-expanded="${!houseFolded}" aria-label="${houseFolded ? 'Show' : 'Hide'} the account of this house"><small lang="la">${e(now.latin)}</small><b>${e(now.title)}</b><span>${e(now.lead)}</span></button>${basis(now.source, 'inferred')}</header>${now.facts.length ? `<dl>${now.facts.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>` : ''}${says}${also.map(x => `<p class="walk-quiet">${e(x)}</p>`).join('')}`;
  if (ruled() && !remote.view && partOpen('rounds')) card.querySelector('header').insertAdjacentHTML('afterend', rounds.interiorLinks(inside, now.people.map(p => p.matter)));
  if (now.type === 'horreum') card.insertAdjacentHTML('beforeend', inquestBanner);
  card.hidden = false;
}
/**
 * What the person one stands before has to say. A petitioner states his petition and the answers that can be
 * given. A registered matter goes through the desk order. An older campaign uses its council decision.
 */
function updateAudience(inside) {
  const card = $('#walk-audience'), who = inside?.near ? housePlan?.people.find(p => p.id === inside.near) : null;
  const d = who?.petition !== undefined ? world.decisions.find(x => x.id === who.petition) : null, voice = who?.speaks ? housePlan.voice : null, caller = who?.matter ? coramScene(world, world.desk.cases.find(c => c.id === who.matter)) : null;
  const key = d ? `p/${d.id}/${world.day}/${commandRevision}` : caller ? `c/${caller.id}/${caller.step}/${world.day}` : voice ? `v/${who.id}/${voice.text}` : '';
  if (key === audienceShown) return;
  const same = d && audienceShown.startsWith(`p/${d.id}/`), top = same ? card.scrollTop : 0;
  const focus = same && card.contains(document.activeElement) && document.activeElement.dataset.clock;
  audienceShown = key;
  if (!key) { card.hidden = true; card.innerHTML = ''; return; }
  if (d) card.innerHTML = `<div data-business-clock></div><header><small>${daysOf(Math.max(0, d.expires - world.day))} to reply</small><b>${e(d.title)}</b></header><p>${e(d.text)}</p>${petitionChoices(world,d)}<p class="walk-quiet">Your answer here is your answer in council.</p>`;
  else if (caller) card.innerHTML = `<header><small>${e(caller.plate.name)} · ${e(caller.plate.role)}</small><b>${e(caller.title)}</b></header><button type="button" class="cta" data-action="coram" data-case="${e(caller.id)}">Hear ${caller.speaker.girl ? 'her' : 'him'}</button>`;
  else card.innerHTML = `<header><small lang="la">${e(who.label)}</small><b>${e(housePlan.title)}</b></header><blockquote><i lang="la">${e(voice.latin)}</i> ${e(voice.text)}</blockquote>${voice.also.map(x => `<p>${e(x)}</p>`).join('')}`;
  tuckPassages(card); card.hidden = false;
  if (d) updateBusinessClock();
  if (focus) card.querySelector(`[data-clock="${focus}"]`)?.focus({ preventScroll: true });
  card.scrollTop = top;
}
/** Walk to the household's door before entering for the audience. */
function holdAudience() {
  const id = started && !remote.view && !lessonOf(world) ? ownHouse(world, BUILDINGS) : null, t = id === null ? null : world.map.tiles[id];
  if (!t || !renderer.enterInterior) { notify('Your house has no atrium to receive them in. Answer in council.', false, 'council'); return; }
  if (indoors()?.tile === id) return;
  if (householdHour().night) { notify('It is night, and your door is shut. They come again at daybreak.', false, 'council'); return; }
  walkToParcel(id, true);
}
document.addEventListener('click', ev => { const b = ev.target.closest?.('[data-goto-ledger]'); if (b) requestAnimationFrame(() => $(`#modal-body .ledger-nav [data-ledger="${b.dataset.gotoLedger}"]`)?.click()); });
renderer.onIndoor = () => { document.body.classList.remove('indoors'); walkShown = houseShown = audienceShown = ''; updateAudience(null); updateWalk(); };
// A footfall for every pace walked: the ground under the walker decides how it sounds.
let stepAt = null, stepRun = 0;
function footsteps(at) {
  const here = at.indoors ? [at.indoors.x / 10, at.indoors.z / 10] : [at.x, at.z];
  if (stepAt && at.walking && !at.raised) {
    stepRun += Math.hypot(here[0] - stepAt[0], here[1] - stepAt[1]);
    // A pace is about three quarters of a metre: a parcel is some ten metres across.
    if (stepRun > .075) {
      stepRun = 0;
      const t = at.indoors ? null : world.map.tiles[Math.floor(at.z) * world.map.width + Math.floor(at.x)];
      const surface = at.indoors ? ({ signinum: 'stone', slabs: 'stone', planks: 'boards', garden: 'grass' }[housePlan?.rooms.find(r => r.id === at.indoors.room)?.floor] ?? 'earth') : !t ? 'earth' : t.building?.type === 'bridge' ? 'boards' : (t.road || t.building?.type === 'road') ? (pavedStreets(world) ? 'stone' : 'earth') : t.terrain === 'field' || t.terrain === 'grass' || t.terrain === 'forest' ? 'grass' : 'earth';
      sound.footfall(surface, at.indoors?.roofed ? 1.15 : 1);
    }
  } else if (!at.walking) stepRun = .05;
  stepAt = here;
}
/** The strip of the street view: where one stands, which way one faces, the hour and the moon. */
const inquest = createInquest({
  world: () => world, issue, paint: el => { paintIcons(el); if (told()) paintPeople(el); },
  clock: updateBusinessClock,
  cue: (action, n) => action === 'pour' ? sound.pour(n) : sound.cue(action === 'judge' ? 'build' : 'order'),
  visit() {
    if (indoors()?.type === 'horreum') return true;
    if (!renderer.enterInterior || remote.view) return false;
    const eligible = t => ['granary','warehouse'].includes(t?.building?.type) && t.building.progress >= 100 && planOf(t.id)?.type === 'horreum';
    const target = world.map.tiles[selected];
    const store = eligible(target) ? target : world.map.tiles.find(eligible);
    return !!store && walkToParcel(store.id, true);
  }
});
renderer.onInspect = inquest.inspect;

let walkRead = 0;
function updateWalk() {
  const at = walking() ? renderer.walkInfo?.() : null; inquest.track(at); if (!at) { stepAt = null; return; }
  if (rounds.active) {
    rounds.track(at, commandRevision);
    if (!walking() || !!at.indoors !== !!indoors()) return;
  }
  footsteps(at);
  if(at.indoors) $('#street-business').hidden=true;
  if (at.indoors) {
    updateHouse(at.indoors); updateAudience(at.indoors);
    const key = `in/${at.indoors.tile}/${at.indoors.room}/${at.seen?.title ?? ''}/${at.seen?.text ?? ''}/${paused}/${houseShown}`; if (key === walkShown) return; walkShown = key;
    const seen = $('#walk-seen'), told = at.seen; seen.hidden = !told; if (told) seen.innerHTML = `<b lang="la">${e(told.title)}</b>${e(told.text ?? '')}`;
    $('#walk-stone').hidden = true; $('#walk-door').hidden = true; $('#walk-call').hidden = true;
    $('#walk-place').textContent = at.place; $('#walk-sky').innerHTML = `<span lang="la">${e(at.indoors.latin ? at.indoors.latin[0].toUpperCase() + at.indoors.latin.slice(1) : housePlan?.latin ?? '')}</span> · ${e(housePlan?.title ?? '')}`;
    $('#walk-keys p').innerHTML = `<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: walk</span><span>Hold right or left mouse: look</span><span>Point at a thing to learn what it is</span><span><kbd>Enter</kbd> or the door: leave</span>`;
    $('.walk-leave').innerHTML = `Back to the street<kbd>Enter</kbd>`; $('.walk-leave').dataset.action = 'walk-enter';
    const time = $('#walk-time'); time.classList.toggle('running', !paused); time.setAttribute('aria-label', paused ? 'Resume the calendar' : 'Pause the calendar');
    return;
  }
  updateHouse(null); updateAudience(null);
  // What stands about is looked for a few times a second, not for every picture.
  const now = performance.now(); if (walkShown && now - walkRead < 120) return; walkRead = now;
  const door = at.raised ? null : doorBefore(world, BUILDINGS, at.x, at.z, at.heading);
  const hour = renderer.hourInfo?.(), moon = moonOf(world), night = !!hour?.night;
  // Standing before a public work built in this campaign, its inscription can be read, as on the stone.
  const before = at.raised ? null : workBefore(world, BUILDINGS, at.x, at.z, 1.6, id => !!dedicationAt(world, id)), cut = before === null ? null : dedicationAt(world, before), by = at.raised ? null : happeningNear(world, BUILDINGS, at.x, at.z), told = at.following ?? at.seen ?? by;
  const site=at.raised?null:workBefore(world,BUILDINGS,at.x,at.z,1.9),mine=at.raised||!ruled()||remote.view||lessonOf(world)?null:traceMarks.near(at.x,at.z,commandRevision);
  const key = `${mine?.id}/${by?.id}/${site}/${world.day}/${told?.text}/${at.place}/${at.facing}/${hour?.label ?? ''}/${Math.round(moon.elongation / 6)}/${at.raised}/${paused}/${told?.title ?? ''}/${!!at.following}/${cut ? before : ''}/${door?.tile ?? ''}/${world.decisions.length}`; if (key === walkShown) return; walkShown = key;
  const business=$('#street-business'),kind=world.map.tiles[site]?.building?.type;
  const lines=[lessonOf(world) || remote.view ? '' : gateButtons(world, by)].filter(Boolean);
  if (!lessonOf(world) && !remote.view && partOpen('rounds')) lines.unshift(`<button type="button" data-action="rounds">${ico('walk', 20)}Make the rounds</button>`);
  if (at.following?.fairSlot!==undefined&&!remote.view&&!night&&!lessonOf(world)) lines.push(`<button data-action="counter-offer" data-slot="${at.following.fairSlot}">${ico('market', 20)}See public commission</button>`);
  if (!night && !lessonOf(world) && ruled() && (at.following?.fairSlot !== undefined || kind === 'market' || kind === 'macellum')) lines.push(privateTrade('', 20));
  if (kind && !lessonOf(world) && partOpen('hearing')) {
    lines.push(`<button data-action="street-inspect" data-site="${site}">${ico(roleIcon(kind), 20)}Inspect the ${e(lower(BUILDINGS[kind]?.name??kind))}</button>`);
    if (!night && kind==='market') lines.push(brokerPanel(world));
    if (!night && kind==='forum') {
      if (hasGames(world) && !remote.view) lines.push(`<button data-action="contio">${ico('rostra', 20)}Mount the platform and speak</button>`);
      const other = world.decisions.find(d => d.id !== by?.petition); // whoever stands here already has a button of his own
      if (other) lines.push(`<button ${petitionWay(world, other.id)}>${ico('petition', 20)}${e(other.title ?? 'A petition')}</button>`);
      const rival=canvasser(world);
      if (rival && world.civic) lines.push(`<button data-panel="society" data-canvass>${ico('sella', 20)}${e(rival.name)} is canvassing · See the race</button>`);
    }
  }
  if (mine) lines.push(`<button type="button" class="street-trace" data-about="trace:${e(mine.id)}">${ico(traceIcon(mine), 22)}<span>Your doing here</span></button>`);
  business.hidden=!lines.length;business.innerHTML=lines.join(' ');
  // Those with petitions wait at the magistrate's house by day, but for those who stand here: the street says so, and takes him there.
  const call = $('#walk-call'), waiting = !night && !at.raised && !lessonOf(world) && !remote.view && ownHouse(world, BUILDINGS) !== null ? petitionsToYou(world).filter(d => d.id !== by?.petition).length : 0; call.hidden = !waiting;
  if (waiting) call.innerHTML = ico('petition', 20) + (waiting === 1 ? 'A petitioner waits at your house' : `${waiting} petitioners wait at your house`);
  const way = $('#walk-door'); way.hidden = !door;
  if (door) { const kind = door.kind === 'house' ? 'this house' : door.kind === 'horreum' ? 'the granary' : door.kind === 'templum' ? 'the sanctuary' : 'the tavern'; way.innerHTML = `${ico('door', 20)}Go into ${kind}<kbd>Enter</kbd>`; }
  $('#walk-keys p').innerHTML = WALK_HELP; $('.walk-leave').innerHTML = 'Back to the map<kbd>Esc</kbd>'; $('.walk-leave').dataset.action = 'walk';
  const seen = $('#walk-seen'); seen.hidden = !told; if (told) seen.innerHTML = `<b>${at.following?.fairSlot!==undefined ? 'At the stall · ' : at.following ? 'Walking with: ' : ''}${e(told.title)}</b>${told.said ? `<q>${e(told.said.text)}</q>` : e(told.text ?? '')}`;
  const stone = $('#walk-stone'); stone.hidden = !cut;
  if (cut) stone.innerHTML = `<div class="titulus" role="img" aria-label="An inscription: ${e(cut.meaning)}">${cut.latin.map((l, i) => `<span class="${i ? '' : 'first'}">${e(l)}</span>`).join('')}</div><figcaption>${e(nameOf(world.map.tiles[before].building.type))}, ${e(dayLabel(world, cut.day))}: ${e(cut.meaning)}</figcaption>`;
  $('#walk-place').textContent = at.raised ? `Above the town · ${at.place.replace(/^./, c => c.toLowerCase())}` : at.place;
  $('#walk-sky').innerHTML = `<span>Facing ${e(at.facing)}${hour ? `<span class="walk-hour"> · ${e(hour.label)}</span>` : ''}</span>${night ? `${moonIcon(moon.elongation, 16)}<span data-tip="${e(moon.note)}">${e(moon.latin)}</span>` : ''}`;
  const time = $('#walk-time'); time.classList.toggle('running', !paused); time.setAttribute('aria-label', paused ? 'Resume the calendar' : 'Pause the calendar');
}
function toggleKeys(on = $('#keys').hidden) {
  const box = $('#keys');
  if (!on) { box.hidden = true; rebinding = null; keysFocus?.focus?.(); return; }
  if (box.hidden) keysFocus = document.activeElement;
  box.hidden = false; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label','Keyboard controls');
  const group = (title, ids) => `<section><h3>${title}</h3>${ids.map(id => `<div><button data-rebind="${id}" aria-label="Rebind ${e(KEY_COMMANDS[id][0])}"><kbd>${e(keyLabel(keyBindings[id]))}</kbd></button><span>${e(KEY_COMMANDS[id][0])}</span></div>`).join('')}</section>`;
  const fixed = [['Esc', 'Back, cancel'], ['Tab', 'Next control'], ['Q', 'Turn the town left'], ['E', 'Turn the town right'], ['Arrows', 'Move the map'], ['Enter', 'Inspect or place'], ['/', 'Find']];
  box.innerHTML = `<div class="keys-card"><header><h2>Keyboard</h2><p id="key-status" role="status" aria-live="polite">Select a key to change it.</p></header><div class="keys-grid">${group('Time', ['pause', 'speed-1', 'speed-2', 'speed-3', 'speed-4', 'speed-5'])}${group('Map', ['works', 'lenses', 'walk', 'region', 'photo', 'zoom-in', 'zoom-out', 'home', 'select-tile'])}${group('Pages', ['day', 'council', 'people', 'realm', 'chronicle', 'goals', 'almanac', 'history', 'alert', 'keys'])}<section><h3>Fixed</h3>${fixed.map(([key, label]) => `<div><kbd>${key}</kbd><span>${label}</span></div>`).join('')}</section></div><button class="act" data-action="reset-keys">${ico('undo', 20)}<span>Reset to defaults</span></button><button class="x" data-action="keys" aria-label="Close" data-ico-btn="close"></button></div>`;
  paintIcons(box); box.querySelector('button')?.focus();
}

// ── Welcome screen: scenario cards built from the content-driven select ──────
const SCENARIO_ICON = { 'generated-colony': 'landscape', colony: 'forum', harbor: 'amphora', 'wartime-218': 'military', 'cosa-218': 'fish', 'fregellae-209': 'road', 'sicily-agyrium': 'grain', ...Object.fromEntries(Object.entries(TOWNS).filter(([, t]) => t.icon).map(([id, t]) => [id, t.icon])) };
// The generated-map campaign belongs to Towns & trades; it joins the list while that option is on.
function syncGeneratedCampaign(select) {
  const want = $('#towns-trades')?.checked !== false && $('#rules-mode')?.value === 'living' && $('#contract-revision')?.value !== 'legacy', option = select.querySelector(`option[value="${GENERATED_SCENARIO.id}"]`);
  if (want && !option) select.add(new Option(`An imagined town · ${IMAGINED_SPAN}`, GENERATED_SCENARIO.id));
  if (!want && option) { if (select.value === option.value) select.value = 'colony'; option.remove(); }
  for (const id of ['difficulty', 'information']) $('#' + id).disabled = !want;
  $('#challenge-note').hidden = want;
}
/** The later opening chosen on the title card for the selected town (0: its first date). */
let chosenEra = 0, chosenFounding = null;
let warmOpening = null, warmTimer;
$('#seed').addEventListener('input', ev => { if (ev.target.value) ev.target.dataset.own = 'true'; else delete ev.target.dataset.own; });
$('#welcome').addEventListener('input', anticipateOpening);
const laterOpenings = () => $('#towns-trades').checked && $('#rules-mode').value === 'living' && $('#contract-revision').value !== 'legacy';
const hasGovernment = () => laterOpenings() && $('#civic-year').checked && !$('#civic-year').dataset.free;
function syncScenarioCards() {
  const select = $('#scenario');
  if (!select) return;
  syncGeneratedCampaign(select);
  anticipateOpening();
  const db = contentUI.content || getContent(world);
  const options = [...select.options], current = select.value, place = placeOf(current);
  if (current !== GENERATED_SCENARIO.id) chosenFounding = null;
  const choices = openings(db, [current], { later: laterOpenings(), governed: hasGovernment() });
  const preset = chosenFounding && choices.find(r => r.founding?.charter === chosenFounding.charter && r.year === chosenFounding.year);
  const label = o => {
    const s = db.scenarios?.[o.value], office = s ? db.offices?.[s.office]?.name : '';
    const [where, year] = o.textContent.split(' · ');
    if (preset && o.value === current) return { role: preset.role, year: preset.year + ' BCE', where: preset.town };
    if (o.value === GENERATED_SCENARIO.id) return { role: 'You choose the town', year, where };
    const life = hasGovernment() && s && polity.recordFor({ scenario: o.value }, s.startYearBCE, db);
    if (life) return { role: life.player.role, year: s.startYearBCE + ' BCE', where };
    return { role: (office || where).replace(/\s*\(.*\)/, '').replace(/^Latin colonial magistracy$/, 'Colonial magistrate'), year: s?.startYearBCE ? `${s.startYearBCE} BCE` : year || where, where };
  };
  const eras = TOWNS[current]?.eras ?? [];
  if (chosenEra > eras.length || !laterOpenings()) chosenEra = 0;
  const era = eras[chosenEra - 1] ?? null;
  const chip = (on, what, year, role) => `<button role="radio" class="variant ${on ? 'on' : ''}" aria-checked="${on}" ${what}><strong>${e(year)}</strong><small>${e(role)}</small></button>`;
  // A town's later openings: the same place and office at another moment of its history.
  // A town can have both a separate foundation survey and later eras
  // on another survey. Keep all its dates reachable from either card.
  // On a phone the pins are too close to tap: the same towns in a native list, above the map.
  $('#title-map').innerHTML = `<label class="place-select"><select id="place-select" aria-label="Town">${PLACES.filter(p => p.scenarios.some(v => options.some(o => o.value === v))).map(p => `<option value="${p.id}" ${p.id === place?.id ? 'selected' : ''}>${e(p.name)}</option>`).join('')}</select></label>${titleMapSVG(place?.id)}`;
  const known = new Set(PLACES.flatMap(p => p.scenarios));
  const others = options.filter(o => !known.has(o.value));
  const variants = place ? options.filter(o => place.scenarios.includes(o.value)) : options.filter(o => o.value === current);
  const eraChips = laterOpenings() ? variants.map(({ value }) => {
    const dates = TOWNS[value]?.eras;
    if (!dates) return '';
    const rows = value === current ? choices : openings(db, [value], { governed: hasGovernment() });
    return dates.map((x, i) => chip(value === current && chosenEra === i + 1, `data-era="${i + 1}" data-survey="${e(value)}"`, `${x.start} BCE`, [rows.find(r => r.era === i + 1)?.role, x.name].filter(Boolean).join(' · '))).join('');
  }).join('') : '';
  const s = db.scenarios?.[current];
  const painting = preset ? openingPicture(preset) : campaignPainting(current, place?.id, era?.start);
  const selected = label(options.find(o => o.value === current) || options[0]);
  const locator = $('#title-locator');
  locator.hidden = !place;
  if (place && locator.dataset.shown !== place.id) {
    locator.dataset.shown = place.id;
    locator.innerHTML = titleMapSVG(place.id, true).replaceAll('region-', 'locator-');
  }
  const title = preset?.town || place?.name || selected.where;
  const role = (era && hasGovernment() && choices.find(r => r.era === chosenEra)?.role) || era?.name || selected.role;
  // A town that is founded on a day of its own opens on it (`opens` in towns.js).
  const { opens } = hasGovernment() ? openingTerms(current, chosenEra) : {};
  const date = opens ? calendarDate(opens, era?.start ?? s.startYearBCE) : era ? era.start + ' BCE' : selected.year;
  const picker = variants.length > 1 || eraChips;
  const setup = $('#opening-stores');
  const modern = newCampaignRuleOptions($('#rules-mode').value, $('#evidence-profile').value, $('#contract-revision').value).contractRevision === 'contracts-v1';
  setup.innerHTML = s?.initial ? `<span>${ico('coin',20)} ${tally(n((s.initial.treasury ?? 3200)-(modern?ECONOMY_FUND:0)), 'coins')}</span> <span>${ico('grain',20)} ${n(s.initial.grain ?? 4800)} grain</span> <span>before difficulty adjustments</span>` : '';
  const welcome = $('#welcome');
  welcome.classList.toggle('dawn', current === 'colony');
  welcome.style.setProperty('--harbour', `url("${painting ?? CITY_MEDIA['ostia-harbour']}")`);
  const region = (preset?.region || place?.region || s?.geography || '').split(' · ')[0];
  const office = `${ico(hasGovernment() ? 'laurel' : SCENARIO_ICON[current] || place?.icon || 'city', 26)}${e(role)}`;
  if (!started) tuneMusic();
  $('#place-card').innerHTML = `
   <div class="province">${e(region)}<i></i>${e(date)}</div>
   <h2 class="${title.length > 10 ? 'long' : ''}">${e(title)}</h2>
   <p class="pitch">${e(preset?.text || era?.blurb || PITCH[current] || s?.geography || '')}</p>
   ${picker ? `<details class="office-picker"><summary>${office}</summary>
    <div class="variants" role="radiogroup" aria-label="Campaign">${variants.map(o => { const { year, role } = label(o); return chip(o.value === current && !chosenEra, `data-scenario="${e(o.value)}"`, year, role); }).join('')}${eraChips}</div>
   </details>` : `<div class="office-name">${office}</div>`}
   ${place?.tags ? `<div class="place-tags">${place.tags.map(([i, t]) => `<span>${ico(i, 22)}${e(t)}</span>`).join('')}</div>` : ''}`;
  $('#other-towns').innerHTML = others.length ? `<div class="variants" role="radiogroup" aria-label="Other campaigns"><h3>Other campaigns</h3>${others.map(o=>`<button class="variant" data-scenario="${e(o.value)}">${ico(SCENARIO_ICON[o.value] || 'city',24)}${e(o.textContent)}</button>`).join('')}</div>` : '';
  showTowns(options, place);
  // Kept for scripts and the browser suites that still address the old card list.
  $('#scenario-cards').innerHTML = options.map(o => `<button role="radio" class="scenario" aria-checked="${o.value === current}" data-campaign="${e(o.value)}">${e(o.textContent)}</button>`).join('');
}
function choosePlace(id) {
  const p = PLACES.find(x => x.id === id), select = $('#scenario');
  if (!p || !select) return;
  const first = p.scenarios.find(v => [...select.options].some(o => o.value === v));
  if (!first) return;
  chosenEra = 0;
  if (!p.scenarios.includes(select.value)) { select.value = first; select.dispatchEvent(new Event('change', { bubbles: true })); }
  else syncScenarioCards();
}
document.addEventListener('click', ev => { const pin = ev.target.closest?.('#title-map [data-place]'); if (pin) choosePlace(pin.dataset.place); });
document.addEventListener('change', ev => { if (ev.target.id === 'place-select') choosePlace(ev.target.value); });
document.addEventListener('click', ev => { const hit = ev.target.closest?.('[data-palette]'); if (hit) runPalette(Number(hit.dataset.palette)); else if (ev.target.id === 'palette') togglePalette(false); });
$('#palette-input').addEventListener('input', renderPalette);
document.addEventListener('change', ev => { const f = ev.target.closest?.('#realm-plan'); if (f) { setRealmPlan(Object.fromEntries(new FormData(f))); renderPanel(); } });
document.addEventListener('keydown', ev => { const pin = ev.target.closest?.('#title-map [data-place]'); if (pin && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); choosePlace(pin.dataset.place); } });
bindGallery(choosePlace);
const scenarioSelect = $('#scenario');
$('#title-locator').onclick = () => $('#town-atlas').showModal();
$('#show-years').onclick = () => {
  const rows = openings(contentUI.content || getContent(world), [...scenarioSelect.options].map(o => o.value), { later: laterOpenings(), governed: hasGovernment() });
  const at = rows.findIndex(r => r.scenario === scenarioSelect.value && r.era === chosenEra &&
    (!chosenFounding || r.founding?.charter === chosenFounding.charter && r.year === chosenFounding.year));
  browseYears(rows, at, r => {
    chosenEra = r.era; chosenFounding = r.founding;
    scenarioSelect.value = r.scenario;
    scenarioSelect.dispatchEvent(new Event('change', { bubbles: true }));
    syncScenarioCards();
    $('#welcome [data-action=new]').focus({ preventScroll: true });
    $('#place-card').scrollIntoView({ block: 'nearest' });
  });
};
$('#welcome-version').textContent = RELEASE;
// A games portal shows the page in a small frame: the button fills the screen, where the browser allows it.
$('#welcome-fullscreen').hidden = !document.fullscreenEnabled;
// The options open below the fold on a short window: bring them into view.
$('.welcome-options').addEventListener('toggle', ev => { if (ev.target.open) $('.start-options').scrollIntoView({ block: 'nearest', behavior: settings.reducedMotion ? 'auto' : 'smooth' }); });
if (scenarioSelect) new MutationObserver(syncScenarioCards).observe(scenarioSelect, { childList: true });
// The first town a new player sees: Cosa in 197, when a thousand settlers arrive.
if (scenarioSelect && [...scenarioSelect.options].some(o => o.value === 'cosa-218')) { scenarioSelect.value = 'cosa-218'; chosenEra = 1; }
for (const id of ['towns-trades', 'rules-mode', 'contract-revision', 'civic-year']) $('#' + id)?.addEventListener('change', syncScenarioCards);
drawSeed(); syncScenarioCards(); startTitle();

// ── Actions ─────────────────────────────────────────────────────────────────
/** Why the town cannot be left alone with a scene just now; empty when it can. */
const occupied = () => !started ? 'Begin a campaign first.' : remote.view ? 'A shared town cannot stop its clock for this.' : lessonOf(world) ? 'Finish the lesson first.' : '';
/** Says why a scene does not open; true when it may. */
const mayStage = (why = occupied()) => !why || (notify(why, true), false);
// The player may wait a single dawn to hear the result. Take the normal clock
// path so a hearing, raid, held lesson or the end of a term still has priority.
let sealDawn = null;
function openSeal() {
  if (!mayStage(occupied() || (!ruled() || !sealView(world) ? 'No neighbour has business here today.' : ''))) return;
  if (panel) closePanel();
  quiet = false; markElapsed(false); halt();
  updateHUD(); sound.cue('open');
  const canWait = () => !battleLive() && !raidStage(world) && !world.fate.house && !world.fate.town;
  hearOffer(world, {
    issue, canWait, sound,
    done(wait, person) {
      if (person) { polityState.face = person; openPanel('faces'); return; }
      if (wait && canWait()) { sealDawn = world.day + 1; clockControl('next'); }
      else updateHUD();
      $('#world').focus({ preventScroll: true });
    }
  });
}
function openHearing() {
  if (!mayStage() || !ruled() || !hearingView(world) || $('dialog.hearing[open]')) return;
  if (panel) closePanel();
  quiet = false; markElapsed(false);
  const here = rounds.meetingPlace('private-hearing');
  const walk = here || !renderer.enterWalk || learning() || indoors() || world.peers?.visit ? null :
    () => makeRounds('private-hearing', openHearing);
  sound.cue('open');
  showHearing(world, issue, () => {
    if (stopForCaller()) return;
    watched = marksOf(world); quiet = 'hearing'; paused = false; updateHUD();
  }, { here, walk, clock: updateBusinessClock });
  updateHUD();
}
/** The short measure, in the store or on its page. */
function openInquest(sale) {
  if (panel) closePanel();
  if (!remote.view) { quiet = false; markElapsed(false); inquest.open(sale); updateHUD(); }
}
const LEADS = Object.freeze({ 'private-hearing': openHearing, 'under-seal': openSeal, inquest: openInquest });
/** From an answer at the door to what it is about: once the page, the card or the room in which it was given has made way. */
function leadOn(scene, from) {
  answered = world.constitution.nextAnswer; if (watched) watched.heard = heardSoFar(world);
  rounds.passOn(from, scene, hearingView(world));
  setTimeout(() => { if (!started || !ruled() || $('dialog[open]')) return; matters.close(true); $('#answer-card')?.remove(); LEADS[scene](world.desk.cases.find(c => c.id === from)?.data.file); });
}
function openStory() {
  if (!mayStage(occupied() || (storyClock(world) ? '' : 'There is no embassy to hear now.'))) return;
  if (panel) closePanel();
  quiet = false;
  sound.cue('open');
  showStory(world, issue, tile => {
    if (!renderer.enterWalk) { openTour(tile); return; }
    if (!walkToParcel(tile)) { openStory(); notify('Step outside before setting out.', true); }
  }, () => {
    quiet = 'story'; paused = false; updateHUD();
  }, updateBusinessClock, !!renderer.enterWalk);
  updateHUD();
}

/** The fight is played on the map or in the street the player is standing in: the calendar waits for it. */
function openBattle(name = 'battle') {
  if (battleLive() || !mayStage()) return;
  if (panel) closePanel(); if (tool) clearTool(); if (viewLevel !== 'city') setViewLevel('city');
  halt(); updateHUD();
  if (pendingScene) return whenCityReady(() => openBattle(name));
  runBattle(world, { pursue: 'pursue', 'stand-line': 'stand' }[name] ?? 'defend', { renderer, issue, settings, sound, walking, onDone: () => { updateHUD(true); if (!seeRaid()) $('#world')?.focus({ preventScroll: true }); } });
}
/** A raid stops the clock when it is seen, when it is there and when it is over, and opens its page each time. */
let raidSeen = '';
function seeRaid() { const now = ruled() ? raidStage(world) : ''; if (now === raidSeen) return false; raidSeen = now; if (!now || battleLive()) return false; halt(); quiet = false; openPanel('raid'); return true; }
/** Face to face with a dealer or an envoy, on the same calendar. */
const stageTools = () => ({ issue, settings, sound, clock: updateBusinessClock, host: renderer.walk === undefined ? null : renderer, onDone: () => { updateHUD(true); if (panel) renderPanel(); } });
function meet(open) {
  if (!mayStage()) return;
  if (panel && !livePanel()) closePanel();
  quiet = false; sound.cue('open'); open(world); updateHUD();
}
/** Local audiences are held on the border map. Journeys to another town
 * still pass through visit.go, arrival, and the ordinary visit.home order. */
let openingVisit = false;
async function openJourney(people) {
  if (openingVisit || battleLive() || $('.stage') || !mayStage()) return;
  if (pendingScene) return whenCityReady(() => openJourney(people));
  const local = Number.isInteger(people), target = local ? null : visitDestination(world);
  const inbound = !local && !!arrived(world);
  if (local && world.peers?.visit) return notify('Return from your journey first.',true);
  if (!local && (!world.peers?.visit || world.peers.visit.home!==null)) return;
  if ((!renderer.enterWalk || !target && !local) && inbound) return openStage('abroad');
  if (!renderer.enterWalk) return notify('The street view needs the 3D town. Choose a 3D quality under Settings → Detail.',true);
  if (local && !renderer.villages?.seats.some(s=>s.id===people && s.active)) return notify('There is no settlement here today.',true);
  if (panel) closePanel();
  if (walking()) toggleWalk(false);
  if (tool) clearTool();
  if (viewLevel!=='city') setViewLevel('city');
  halt(); closeAnswer(); updateHUD(); sound.cue('open');
  const campaign=world, options=stageTools();
  openingVisit=true;
  try {
    const {visitStreet}=await import('./visit-street.js');
    if (campaign!==world || !started || $('.stage,dialog[open]')) return;
    const opened=await visitStreet(world,{
      ...options, issue:c=>issue(c,local),
      onDone:()=>{ updateHUD(true); $('#world')?.focus({preventScroll:true}); }
    },{people,target,inbound});
    if (!opened) {
      if (inbound) openStage('abroad');
      else notify('The approach is unavailable. Your campaign is still open.',true);
    }
  } catch (error) {
    console.warn('Street visit failed',error);
    if (inbound && !$('.stage')) openStage('abroad');
    else notify('The street view could not open.',true);
  } finally { openingVisit=false; }
}
/** The games and the speech take the whole window: the town rests until they are over. */
function openStage(name) {
  if (!mayStage(occupied() || (hasGames(world) ? '' : 'This town has no ground for it.'))) return;
  if (panel) closePanel();
  if (viewLevel !== 'city') setViewLevel?.('city');
  // A speech is given in the forum the walker is already standing in; the games are planned over the map.
  if (walking() && name === 'games') toggleWalk(false);
  halt(); updateHUD();
  if (pendingScene && name === 'contio') return whenCityReady(() => openStage(name));
  sound.cue('open');
  ({ games: showGames, contio: runContio, abroad: runAbroad })[name](world, { ...stageTools(), onDone: () => { updateHUD(true); $('#world')?.focus({ preventScroll: true }); } });
}

/** Every campaign has a world of its own: the seed is drawn anew until the player has written one himself. A browser that a test drives stays with the seed on the page. */
function drawSeed(asked = false) { const el = $('#seed'); if (asked || !el.dataset.own && !navigator.webdriver) el.value = Math.floor(Math.random() * 2147483647); }
/** Reserve the campaign immediately, then give the browser a paint before drawing the plan. */
// Only a single selected campaign may be held in reserve. The seed, era,
// active catalogue and every switch affecting creation are part of its key.
// A founding is never speculative. Its survey belongs to the player.
function openingKey() {
  const values = ['seed','scenario','history-mode','rules-mode','evidence-profile','contract-revision',
    'difficulty','information','local-chronicle','spatial-fire','towns-trades','civic-year','surveyed-plans','approach-streets']
    .map(id => { const el = $('#' + id); return el?.type === 'checkbox' ? el.checked : el?.value; });
  return JSON.stringify([contentUI.manager.content.hash, chosenEra, chosenFounding, $('#civic-year').dataset.free, ...values]);
}
async function planOpening(seed, intent) {
  const rules = newCampaignRuleOptions($('#rules-mode').value, $('#evidence-profile').value, $('#contract-revision').value);
  let content = contentUI.baseCatalog;
  const scenario = $('#scenario').value;
  if (rules.contractRevision === 'contracts-v1' && magistrates(scenario, content)) {
    rules.populationRevision = POPULATION_REVISION;
    rules.governanceRevision = GOVERNANCE_REVISION;
  }
  if (rules.contractRevision === 'contracts-v1') rules.economyRevision = ECONOMY_REVISION;
  if (rules.contractRevision === 'contracts-v1' && rules.rules === 'living' && $('#local-chronicle')?.checked) rules.chronicleRevision = CHRONICLE_REVISION;
  if ($('#spatial-fire')?.checked) rules.hazardRevision = HAZARD_REVISION;
  if (rules.contractRevision === 'contracts-v1' && rules.rules === 'living' && $('#towns-trades')?.checked) {
    rules.settlementRevision = SETTLEMENT_REVISION;
    rules.fiscalRevision = FISCAL_REVISION;
    if ($('#difficulty').value !== 'normal') rules.difficulty = $('#difficulty').value;
    if ($('#information').value !== 'full') rules.information = $('#information').value;
  }
  // Only NEW contracts-v1 built-in Sicily campaigns opt in. Never upgrade
  // loaded saves, remote snapshots, classic/legacy modes or custom scenarios.
  let coverageGap = '';
  if (scenario === SICILY_ID && rules.contractRevision === 'contracts-v1') {
    const origin = content.packs.find(p => p.id === SICILY_PACK.manifest.id);
    const builtin = origin?.contentHash === canonicalHash(SICILY_PACK.content)
      && canonicalHash(content.scenarios[SICILY_ID]) === canonicalHash(SICILY_PACK.content.scenarios[SICILY_ID]);
    if (builtin) {
      try { content = provincialContent(content, { revision: 'coverage-v1' }); }
      catch (error) { coverageGap = 'Mod coverage gap: ' + error.message + '. Active definitions are preserved; no validated coverage inventory is claimed.'; }
    } else coverageGap = 'Mod coverage gap: this customized Sicilian scenario does not match the built-in coverage inventory. Active definitions are preserved.';
  }
  let surveySite;
  if (scenario === GENERATED_SCENARIO.id && rules.settlementRevision) {
    const founding = await foundingCeremony(seed, chosenFounding, hasGovernment());
    if (intent !== campaignGeneration || !founding) return null;
    const {landscape,...terms}=founding;
    rules.founding=terms;
    surveySite=landscape;
  }
  const catalogue = expandedContent(content);
  if (rules.settlementRevision && !coverageGap && $('#civic-year').checked && magistrates(scenario, catalogue)) {
    rules.civicRevision = 'civic-v7';
    if (!$('#civic-year').dataset.free && (scenario === GENERATED_SCENARIO.id ||
        polity.recordFor({ scenario, founding: rules.founding }, TOWNS[scenario]?.eras?.[chosenEra - 1]?.start ??
          catalogue.scenarios[scenario].startYearBCE, catalogue))) Object.assign(rules, { constitutionRevision: CONSTITUTION_REVISION }, openingTerms(scenario, chosenEra));
  }
  if (rules.founding && rules.constitutionRevision) rules.founding.local = LAND_REVISION;
  const options = { historyMode: $('#history-mode').value, scenario, content, ...rules, ...(chosenEra && rules.settlementRevision && TOWNS[scenario]?.eras?.[chosenEra - 1] ? { era: chosenEra } : {}) };

  const ground = rules.settlementRevision && !coverageGap && { surveyed: $('#surveyed-plans').checked, approach: $('#approach-streets').checked };
  const request = { seed, options, surveySite, ground };
  let candidate;
  if (backgroundReady()) {
    try {
      candidate = await inBackground('opening', request);
      deepFreeze(candidate.content); // structured cloning thaws an immutable catalogue
    } catch { /* a worker may be blocked or out of date */ }
  }
  candidate ??= makeOpening(request);
  return {candidate, coverageGap};
}
function anticipateOpening() {
  clearTimeout(warmTimer);
  const intent = campaignGeneration;
  warmTimer = setTimeout(async () => {
    await contentUI.ready; await contentUI.pending;
    if (started || document.hidden || campaignGeneration !== intent || !backgroundReady()) return;
    const seed = Number($('#seed').value), key = openingKey();
    if (warmOpening?.key === key) return;
    renderer.cancelStage?.();
    warmOpening = null;
    if ($('#scenario').value === GENERATED_SCENARIO.id || !Number.isSafeInteger(seed) || seed < 0 || seed > 2147483647) return;
    const trial = warmOpening = { key, result: planOpening(seed, intent) };
    try {
      const { candidate } = await trial.result;
      if (warmOpening !== trial) return;
      await furnished(candidate, 'low');
      if (warmOpening === trial && !started && campaignGeneration === intent) await renderer.stage?.(candidate, getBuildings(candidate));
    } catch { if (warmOpening === trial) warmOpening = null; }
  }, 180);
}

async function openTown(button, proceed) {
  const intent = beginCampaignIntent();
  remote.disconnect();
  if (!button) return proceed(intent);
  const label = button.ariaLabel;
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  button.ariaLabel = 'Opening…';
  try {
    if (!document.hidden) await new Promise(resolve => setTimeout(resolve, 0));
    if (intent === campaignGeneration) await proceed(intent);
  } finally {
    button.disabled = false;
    button.ariaLabel = label;
    button.removeAttribute('aria-busy');
  }
}
/** Takes the chosen office. Whoever has never played is asked once how much is to be explained, and may go to the town he has chosen all the same. */
async function newCampaign(el) {
  if (newcomer() && await offerFirstDays(true) !== 'none') return;
  await openTown(el, async intent => {
    await contentUI.ready; if (intent !== campaignGeneration) return;
    await contentUI.pending; if (intent !== campaignGeneration) return;
    const seed = Number($('#seed').value);
    if (!Number.isSafeInteger(seed) || seed < 0 || seed > 2147483647) { notify('Choose a whole world seed from 0 to 2147483647.', true); return; }
    const key = openingKey();
    const plan = warmOpening?.key === key ? warmOpening.result : planOpening(seed, intent);
    warmOpening = null;
    const result = await plan;
    if (!result || intent !== campaignGeneration) return;
    const { candidate, coverageGap } = result;
    if (!await begin(candidate)) return;
    drawSeed();
    if (coverageGap) notify(coverageGap, true);
    showCampaignBriefing(world, {
      stakes: stakesLines(world), paint: el => paintFaces(el, world),
      story: storyFor(world)?.title, onStory: openStory, onTour: () => openTour(),
      onEnter: world.options.scenario === SICILY_ID && !governed(world) ? () => openPanel('society') : undefined
    });
  });
}

/** Round to a friend's for a game: the town rests meanwhile, as it does for every scene. */
function openChallenge(person) {
  if (!mayStage()) return; markElapsed(false); halt(); updateHUD(); sound.cue('open'); showChallenge(world, person, stageTools());
}

async function action(name, el = null) {
  switch (name) {
    case 'province-remit': if(world.options.scenario===SICILY_ID)issue({type:'logistics.remit',quantity:provincialDuty(world).remaining});break;
    case 'province-ritual': if(world.options.scenario===SICILY_ID)issue({type:'society.ritual',network:'civic',source:'public'});break;
    case 'atlas-city': setViewLevel('city'); break;
    case 'farm-plan': ruralSelection ??= rural.selection; setViewLevel('hinterland'); updateRuralInspector(); break;
    case 'atlas-locate': enterAtlasPlace(atlasPlace(atlas.selected)); break;
    case 'signal-site':
      signalState={tile:Number(el.dataset.station)};
      openPanel('signals');break;
    case 'night-watch':
      watchState={id:el?.dataset.station!==undefined?Number(el.dataset.station):undefined};
      openPanel('quarter');break;
    case 'survey-fields':
      fieldState={layer:'soil',id:el?.dataset.estate!==undefined?Number(el.dataset.estate):ruralSelection?.kind==='estate'?ruralSelection.id:undefined};
      openPanel('fields');break;
    case 'close-rural': ruralSelection = null; rural.selection = null; updateRuralInspector(); if (cameFrom && viewLevel === 'city') renderer.fly(cameFrom, 1.2); cameFrom = null; markScale(); break;
    case 'scale-world': if (viewLevel !== 'world') setViewLevel('world'); if (viewLevel === 'world' && atlas.level !== 'world') { setAtlasLevel('world'); $('#atlas-inspector').hidden = true; atlas.selected = null; $('#atlas-location').value = ''; } break;
    case 'close-atlas-place': $('#atlas-inspector').hidden = true; atlas.selected = null; $('#atlas-location').value = ''; atlas.dirty = true; break;
    case 'random-seed': delete $('#seed').dataset.own; drawSeed(true); break;
    case 'works': showCategory(category || constructionGroups(BUILDINGS)[0]?.id); break;
    case 'lenses': { const list = $('#lens-list'); list.hidden = !list.hidden; $('#lens-toggle').setAttribute('aria-expanded', String(!list.hidden)); syncLenses(); break; }
    case 'photo': if (panel) closePanel(); togglePhoto(true); break;
    case 'photo-save': await savePicture(); break;
    case 'photo-back': togglePhoto(false); break;
    case 'walk': toggleWalk(); break;
    case 'rounds': makeRounds(el?.dataset.case); break;
    case 'walk-enter': toggleIndoors(); break;
    case 'inquest':
      openInquest(); break;
    case 'audience': holdAudience(); break;
    case 'house-fold': { houseFolded = !houseFolded; const card = $('#walk-house'), b = card.querySelector('.walk-fold'); card.classList.toggle('folded', houseFolded); b?.setAttribute('aria-expanded', String(!houseFolded)); b?.setAttribute('aria-label', `${houseFolded ? 'Show' : 'Hide'} the account of this house`); renderer.canvas.focus(); break; }
    case 'walk-here': walkToParcel(Number(el?.dataset.tile)); break;
    case 'walk-inside': walkToParcel(Number(el?.dataset.tile), true); break;
    case 'comitia-replay': comitiaStep = 0; openPanel('comitia'); break;
    case 'comitia-next': case 'comitia-all': {
      const last = governed(world) ? pollSteps(world) : comitiaSteps(world);
      comitiaStep = name === 'comitia-all' ? last : Math.min(last, comitiaStep + 1);
      renderPanel(); sound.cue(comitiaStep === last ? 'open' : 'time');
      ($('#modal-body [data-action="comitia-next"]') ?? $('#modal-body [data-action="close"]'))?.focus();
      break;
    }
    case 'fullscreen': (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => notify('This browser would not go full screen.', true)); break;
    case 'install-app': { const offer = installOffer; offerInstall(null); await offer?.prompt(); break; } // an offer can be taken up once
    case 'keys': toggleKeys(); break;
    case 'reset-keys': keyBindings = defaultBindings(); settings.keyBindings = {...keyBindings}; persistSettings(); rebinding = null; toggleKeys(true); $('#keys [data-action="reset-keys"]').focus(); $('#key-status').textContent = 'Keyboard defaults restored.'; break;
    case 'under-seal': openSeal(); break;
    case 'game-menu': openPanel('settings'); break;
    case 'needs': openPanel('advisors'); break;
    case 'office': openPanel(ruled() ? 'position' : 'society'); break;
    case 'hud-fold': settings.hudFolded = !settings.hudFolded; persistSettings(); document.body.classList.toggle('hud-folded', settings.hudFolded); $('#hud-fold').setAttribute('aria-expanded', String(!settings.hudFolded)); break;
    case 'new': return newCampaign(el);
    case 'first-days': beginCampaignIntent(); remote.disconnect(); if (panel) closePanel(); return offerFirstDays();
    case 'lesson': beginCampaignIntent(); remote.disconnect(); if (panel) closePanel(); startLesson(el?.dataset.lesson); break;
    case 'continue': {
      beginCampaignIntent(); remote.disconnect();
      try { const found=recovery.recover();if(!await begin(found.world))return;notify(found.errors.length ? 'The last save was damaged. This is the newest one that could be read; Advanced settings hold the details.' : `Welcome back. It is ${fullDate(world, world.day)}.`, found.errors.length > 0); }
      catch(err){notify(err.message,true);}
      break;
    }
    case 'pause':
      if (remote.view) { await remote.request('/clock', { paused: !remote.view.region.paused, speed: remote.view.region.speed }); await refreshRemote(); }
      else if (started) clockControl('toggle');
      break;
    case 'continue-town':
      if (!remote.view && panel === 'goals' && world.day >= closingDay(world)) {
        wasPaused = false; budget = 0; closePanel();
      }
      break;
    // Time runs by itself to the next thing that needs you.
    case 'quiet-days': watched = marksOf(world); closePanel(); quiet = true; paused = false; updateHUD(); break;
    case 'close': closePanel(); if (voteUntold()) answer(); break;
    case 'cancel-tool': clearTool(); break;
    case 'deselect': if (greeted) { greeted.asked = (greeted.asked ?? 0) + 1; greeted = null; } patrolStart=null; clearance=null; letGo(); if (renderer.unit) renderer.selectUnit(null); else updateInspector(); break;
    case 'unit-talk': if (renderer.unit) { renderer.unit.asked = (renderer.unit.asked ?? 0) + 1; const info = renderer.unitInfo(); renderUnit(info); sound.greet(info?.voice); $('#inspector [data-action="unit-talk"]')?.focus({ preventScroll: true }); } break;
    case 'unit-place': { const tile = Number(el.dataset.tile); renderer.selectUnit(null); selectTile(tile); break; }
    case 'confirm-work': confirmWorkPlacement(); break;
    case 'build-selected': if (worksPlacement.pending) confirmWorkPlacement(); else if (tool && selected !== null) commissionWork(selected); break;
    case 'purchase': if (selected !== null) issue({ type: 'purchase', tile: selected }); break;
    case 'zoom-in': activeMap().zoomBy(1.2); break;
    case 'zoom-out': activeMap().zoomBy(1 / 1.2); break;
    case 'home': activeMap().resetCamera(); break;
    case 'civic': if (viewLevel === 'city') renderer.focusCivic(); else activeMap().resetCamera(); updateLandmarks(); break;
    case 'close-catalogue': category = null; renderBuildTray(); $('#construction-categories button')?.focus(); break;
    case 'single-road': cancelRoadPlan(); roadMode = false; hoverTile(null); break;
    case 'commission-road': {
      const result = commissionRoad(world, roadPlan, roadContext());
      if (!result.ok) { notify(result.message, true); break; }
      roadUndo = { ...result.undo, label: 'road' }; clearTool(); updateHUD(true); paintGuide();
      notify('Road commissioned — undo available', false, 'road');
      break;
    }
    case 'undo-road': {
      const undo = undoAction();
      if (!undo) { roadUndo = null; updateHUD(); notify('Nothing to undo: the city has moved on.', true); break; }
      if (undo.kind === 'cancel') { const tile = lastProject.tile; lastProject = null; if (issue({ type: 'construction.cancel', tile }).ok) notify('Project cancelled; the unspent share returns.', false, 'undo'); break; }
      const restored = loadWorld(roadUndo.before), label = roadUndo.label;
      try { recovery.checkpoint(restored); } catch (err) { notify('Undo rejected: ' + err.message, true); break; }
      resume(restored);
      notify(`${label[0].toUpperCase()}${label.slice(1)} undone.`, false, 'undo');
      break;
    }
    case 'close-flow': closeFlow(); break;
    case 'country-relief': {
      try{
        const on=rural.toggleRelief();settings.relief=on;persistSettings();
        el.textContent=on?'Illustrated':'3D relief';el.setAttribute('aria-pressed',String(on));
      }catch(error){
        if(rural.relief)rural.toggleRelief();
        settings.relief=false;persistSettings();
        console.warn(error);notify('3D relief needs WebGL. The illustrated map is available.',true);
      }
      break;
    }
    case 'tour': openTour(); break;
    case 'on-site': {
      const id = el.dataset.case;
      if (!ruled() || !rounds.here(id)) { notify('They are no longer here. Look at your desk.', true); break; }
      deskAt(id);
      break;
    }
    case 'private-hearing': openHearing(); break;
    case 'story': openStory(); break;
    case 'walk-village': await openJourney(Number(el.dataset.people)); break;
    case 'visit-road': case 'abroad': await openJourney(); break;
    case 'games': case 'contio': openStage(name); break;
    case 'battle': case 'pursue': case 'stand-line': openBattle(name); break;
    case 'mend-gate': case 'ransom': battleOrder(name, el, issue); updateHUD(true); break;
    case 'turn-home': issue({ type: 'visit.home' }); renderPanel(); break;
    // Nobody needs the games of the title page before he asks for them.
    case 'pastimes': await import('./pastimes-ui.js').then(({ showPastimes }) => showPastimes({ settings, sound }), () => notify('The games could not be fetched. Try again when there is a network.', true)); break;
    case 'board-with': openChallenge(el.dataset.person); break;
    case 'case-order': issue({type:'civic.case',site:el.dataset.site,stage:Number(el.dataset.stage),choice:Number(el.dataset.choice)});break;
    case 'gate-watch': issue({type:'civic.gates',barred:el.dataset.watch==='true'});break;
    case 'open-home': {
      openPanel('society');
      const row=$('#modal-body [data-record="'+Number(el.dataset.home)+'"]');
      if(row){
        for(const fold of $$('#modal-body details'))if(fold.contains(row))fold.open=true;else if(fold.matches('.ledger-nav ~ details'))fold.open=false;
        row.focus({preventScroll:true});row.scrollIntoView({block:'center'});
      }else notify('This household has since left or joined another.', false, 'info');
      break;
    }
    case 'roll-ration': issue({type:'ration',enabled:!world.ration});break;
    case 'forecast': {
      const output=el.closest('.grain-roll')?.querySelector('.grain-outlook'); if(output){output.innerHTML=grainForecast(world);output.scrollIntoView({block:'nearest'});}
      break;
    }
    case 'contract': {
      if(issue({type:'civic.contract',neighbor:Number(el.dataset.seller),quantity:Number(el.dataset.size),terms:el.dataset.term}).ok)notify('The seller accepts. Grain is on its way.',false,'grain');
      walkShown='';break;
    }
    case 'bid': {
      const before=world.shipments.length;
      if(issue({type:'civic.bid',neighbor:Number(el.dataset.seller),discount:Number(el.dataset.off)}).ok){const agreed=world.shipments.length>before;notify(agreed?'Your price is agreed. The grain is on its way.':'The broker declines. Try tomorrow.',false,agreed?'grain':'info');}
      walkShown='';break;
    }
    case 'street-inspect': toggleWalk(false); selectTile(Number(el.dataset.site)); break;
    case 'counter-offer':
      if(walking())toggleWalk(false);
      fairState.slot=Number(el.dataset.slot);
      openPanel('fair');
      break;
    case 'grain-cart':
      if (panel)closePanel();
      if(viewLevel!=='city')setViewLevel('city');
      if(walking())toggleWalk(false);
      if(!renderer.trackGrain?.()) notify('Connect the granary and a home or bakery by road.',true);
      else if(paused)notify('Resume the calendar to see the cart move.',false,'clepsydra');
      break;
    case 'patrol-start': {
      const tile=Number(el.dataset.station);
      if(panel){closePanel();setViewLevel('city');renderer.focusTile?.(tile);}
      patrolStart={world,tile}; selectTile(tile); notify('Choose the street where the patrol turns back.',false,'firewatch'); break;
    }
    case 'post-patrol':
      if(patrolStart?.world===world&&issue(patrolOrder(selected)).ok)patrolStart=null;
      updateInspector();break;
    case 'end-patrol': patrolStart=null; updateInspector();break;
    case 'clear-start': case 'clear-move': {
      const key=removableWork(world,world.map.tiles[selected]);
      if(key){clearance={world,tile:selected,key,move:el.dataset.action==='clear-move'};updateInspector();$('#inspector .clearance')?.scrollIntoView({block:'nearest'});}
      break;
    }
    case 'clear-cancel': clearance=null; updateInspector(); break;
    case 'clear-confirm': {
      const plan=clearance;
      if(!plan || plan.world!==world || plan.key!==removableWork(world,world.map.tiles[plan.tile])){clearance=null;updateInspector();notify('The site has changed meanwhile. Choose it again.',true);break;}
      const cmd=plan.move?{type:'relocate',tile:plan.tile,to:selected}:{type:'demolish',tile:plan.tile};
      clearance=null;
      if(issue(cmd).ok)notify(plan.move?'Site cleared and rebuilding commissioned.':'Site cleared.',false,'tools');
      showReach(null);updateInspector();break;
    }
    case 'cancel-project': { const tile = Number(el.dataset.tile); if (Date.now() - confirmedAt < 800) break; if (issue({ type: 'construction.cancel', tile }).ok) notify('Project cancelled; the unspent share returns.', false, 'undo'); break; }
    case 'hint-show': { const chapter = chapterOf(el?.dataset.hint); if (chapter && hintable().includes(chapter.id)) { if (panel) closePanel(); if (!hintsOn()) { settings.hints = 'full'; persistSettings(); } for (const s of chapter.steps) uiSeen.delete(`step:${s.id}`); delete lastTab[hubOf('howto')]; hint = { chapter, open: true }; updateHUD(); } break; }
    case 'answer-close': closeAnswer(); break;
    case 'visit-leave': visit.leave(); break;
    case 'talk-leave': matters.close(); break;
    case 'walk-forum': walkabout.open(); break;
    case 'talk-next': matters.next(); break;
    case 'coram': hear(el.dataset.case); break;
    case 'fault-close': $('#fault-note')?.remove(); break;
    case 'dismiss-tip': dismissedTips.add(el?.dataset.key); $('#guide').dataset.step = ''; updateGuide(); break;
    case 'release': {
      const input = $('#release-quantity');
      if (!input || input.reportValidity()) issue({ type: 'release', quantity: input ? input.valueAsNumber : Math.min(200, world.grain) });
      break;
    }
    case 'tax': if ($('#tax-rate').reportValidity()) issue({ type: 'tax', rate: $('#tax-rate').valueAsNumber }); break;
    case 'festival': issue({ type: 'festival' }); break;
    case 'diagnostic-export':
      if(remote.view)throw new Error('Disconnect before local diagnostic export.');
      download(JSON.stringify(recovery.diagnostic(world),null,2),'ager-local-diagnostic.json');break;
    case 'inspect-event':
    case 'inspect-finish':
      if(!developmentInspection||remote.view||!started)throw new Error('Local development campaign required.');
      paused=true;
      journaled(world,name==='inspect-event'?{kind:'event'}:{kind:'advance',days:0});
      updateHUD(true);renderPanel();break;
    case 'inspect-explain': {
      if(!developmentInspection||remote.view)throw new Error('Local development campaign required.');
      const path=$('#mutation-path').value, m=recovery.lastMutation;
      $('#mutation-explanation').textContent=JSON.stringify(m?{action:m.action,changes:m.changes.filter(c=>c.path===path||c.path.startsWith(path+'.')),notice:'Last action only; 200-path cap. Empty does not prove no earlier mutation.'}:{notice:'No captured action.'},null,2);break;
    }
    case 'save': await saveNow(); if (panel) renderPanel(); break;
    case 'load-again': if (started && !remote.view) await saveNow(); location.reload(); break;
    case 'download-save':
      if (remote.view) throw new Error('Use the host server snapshot to preserve shared trades.');
      if (started) download(saveWorld(world), `${fileStem()}-day-${world.day}.rsave`);
      break;
    case 'download-replay':
      if (remote.view) throw new Error('Use the host regional replay for shared contracts.');
      if (started) download(exportReplay(world), `${fileStem()}-day-${world.day}.rreplay`);
      break;
    case 'export-world':
      if (remote.view) throw new Error('Export the host region from multiplayer.');
      download(exportWorld(world), `${fileStem()}.rworld`);
      break;
    case 'export-object':
      if (selected !== null) download(exportObject(world, [selected], BUILDINGS[world.map.tiles[selected].building.type].name), 'Public-work.robject');
      break;
    case 'import': $('#import-file').click(); break;
    case 'all-history': historyKey = null; renderPanel(); break;
    case 'menu':
      setViewLevel('city'); beginCampaignIntent(); pendingScene = null; renderer.cancelStage?.();
      if (!remote.view && started) saveLocal(true);
      remote.disconnect();
      if (panel) closePanel();
      paused = true; started = false; clearTool(); togglePhoto(false); renderer.setVisible?.(false);
      document.body.classList.remove('playing');
      $('#welcome').hidden = false; anticipateOpening(); $('#guide').hidden = true; $('#inspector').hidden = true; $('#goals-card').hidden = true;
      applyLessonGates(); renderLadder();
      $('#continue').hidden = ![STORAGE, STORAGE+'.pending', STORAGE+'.backup'].some(stored);
      updateHUD();
      break;
    case 'step':
      if (remote.view) throw new Error('Only the server advances the shared clock.');
      if (started) { clockControl('next'); if (panel && !livePanel()) renderPanel(); }
      break;
    case 'fight-fire': if (selected !== null) { issue({ type: 'fire.fight', tile: selected }); } break;
    case 'drain-marsh': if (selected !== null) issue({ type: 'settlement.drain', tile: selected }); break;
    case 'trade-exports': issue({ type: 'settlement.exports', enabled: el?.dataset.enabled === 'true' }); break;
    case 'realm': issue(JSON.parse(el.dataset.cmd)); renderPanel(); break;
    case 'realm-garrison': issue({ type: 'realm.garrison', size: Number($('#realm-garrison').value) }); renderPanel(); break;
    case 'realm-sally': issue({ type: 'settlement.sally', men: Number($('#realm-sally').value) }); renderPanel(); break;
    case 'realm-dedicate': issue({ type: 'realm.dedicate', tile: Number($('#realm-temple').value), god: el.dataset.god }); renderPanel(); break;
    case 'palette': togglePalette(); break;
    case 'realm-market': setRealmPlan({ market: el.dataset.market }); renderPanel(); $('#modal-body .rl-plan')?.scrollIntoView({ block: 'nearest', behavior: settings.reducedMotion ? 'auto' : 'smooth' }); break;
    case 'realm-voyage': issue(realmPlanCommand(world)); renderPanel(); break;
    case 'buy-mules': issue({ type: 'settlement.mules', count: 5 }); break;
    case 'transhumance': issue({ type: 'settlement.transhumance', enabled: el?.dataset.enabled === 'true' }); break;
    case 'estate-gate': {
      showRural({kind:'estate',id:Number(el.dataset.estate)}); break;
    }
    case 'war-alert': {
      if (ruled() && world.constitution.raid && !world.constitution.raid.over) { openPanel('raid'); break; }
      const t=world.settlement?.world?.threats[0];
      if(t&&!cityEncounter(t,world.day)){
        ruralSelection=null;rural.selection=null;setViewLevel('hinterland');rural.focusThreat(t.id);
      }else{
        const at = renderer.military?.band?.phase==='fight'?renderer.military.band.meet:enemyPlace();
        if(at){setViewLevel('city');renderer.focusPoint?.(at.x,at.z,4.2);}
      }
      break;
    }
    case 'alert': {
      const waiting = [world.fires?.length && 'fire-alert', (enemyPlace() || world.settlement?.world?.threats.length) && 'war-alert', mattersWaiting() && 'council'].filter(Boolean);
      if (!waiting.length) { notify('Nothing needs you now.', false, 'check'); break; }
      const next = waiting[alertTurn++ % waiting.length];
      if (next === 'council') openHub('council'); else await action(next);
      break;
    }
    case 'fire-alert': { const f = world.fires?.[0]; if (f) { setViewLevel('city'); renderer.focusTile?.(f.tile); selectTile(f.tile); } break; }
    case 'network-panel': openPanel('multiplayer'); break;
    case 'network-connect': {
      if (started && !remote.view) saveLocal(true);
      remote.setCompatibilityFromWorld(world);
      const intent = beginCampaignIntent(), pending = remote.join($('#network-url').value, $('#network-name').value), generation = remote.generation;
      const view = await pending;
      if (intent !== campaignGeneration || generation !== remote.generation || remote.view !== view || !remote.token) break;
      if (!await begin(view.own.city, undefined, generation)) break;
      const active = campaignGeneration; await refreshRemote();
      if (active === campaignGeneration && generation === remote.generation) renderPanel();
      break;
    }
    case 'network-reconnect': {
      remote.setCompatibilityFromWorld(world);
      const intent = beginCampaignIntent(), pending = remote.reconnect(), generation = remote.generation;
      const view = await pending;
      if (intent !== campaignGeneration || generation !== remote.generation || remote.view !== view || !remote.token) break;
      if (!await begin(view.own.city, undefined, generation)) break;
      const active = campaignGeneration; await refreshRemote();
      if (active === campaignGeneration && generation === remote.generation) renderPanel();
      break;
    }
    case 'network-refresh': await refreshRemote(); renderPanel(); break;
    case 'network-disconnect': await action('menu'); break;
    case 'network-clock': await remote.request('/clock', { paused: !remote.view.region.paused, speed: remote.view.region.speed }); await refreshRemote(); break;
    case 'network-advance': await remote.request('/advance', { days: 6 }); await refreshRemote(); break;
    case 'network-save': { const result = await remote.request('/save'); download(result.save, 'Roman-region.rregion'); notify('Private server snapshot downloaded. Keep it outside any web root.'); break; }
    case 'network-propose': {
      const buyer = Number($('#trade-buyer').value), route = remote.view.region.routes.find(r => r.endpoints.includes(buyer) && r.endpoints.includes(remote.view.own.slot));
      await remote.propose({ buyer, commodity: $('#trade-commodity').value, quantity: Number($('#trade-quantity').value), unitPrice: Number($('#trade-price').value), transitDays: Number($('#trade-days').value), route: route?.id, window: Number($('#trade-window').value), transport: $('#trade-transport').value });
      await refreshRemote(); notify('Offer made. Cargo is reserved until accepted or cancelled.');
      break;
    }
    case 'network-routine': await remote.setRoutine($('#routine-ration').value === 'true', $('#routine-conserve').value === 'true'); await refreshRemote(); notify('Standing routine saved.'); break;
    case 'network-replay': { const result = await remote.replay(); download(result.replay, 'Roman-region.rregion-replay'); notify('Private regional replay downloaded.'); break; }
    case 'network-route-policy':
      await remote.request('/route-policy', { route: Number($('#network-route').value), closedUntil: remote.view.region.day + Number($('#network-closed-days').value), seasonStart: Number($('#network-season-start').value), seasonEnd: Number($('#network-season-end').value) });
      await refreshRemote(); notify('Shared route access updated.');
      break;
  }
}

document.addEventListener('change', ev => { if (!ev.target.matches?.('[data-hub-pick]')) return; openPanel(ev.target.value); $('#hub-pick select')?.focus({ preventScroll: true }); });
/** Forms of the governed town become orders: the fields by name, whole numbers as numbers. */
document.addEventListener('submit', ev => {
  const form = ev.target.closest?.('[data-order-form],[data-face-find]'); if (!form) return;
  ev.preventDefault(); if (form.hasAttribute('data-face-find')) return;
  routeCase(orderOf(form));
});
function orderOf(form) {
  const number = el => el.type === 'number' || el.dataset?.number !== undefined, c = { type: form.dataset.orderForm, ...Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, number(form.elements[k]) ? Math.trunc(Number(v)) : v])) };
  for (const k of ['decree', 'contract']) if (form.dataset[k]) c[k] = Number(form.dataset[k]);
  if (form.dataset.place) c.place = JSON.parse(form.dataset.place);
  if (form.dataset.case) Object.assign(c, { case: form.dataset.case, way: form.dataset.way });
  return c;
}
// What a form would order is told while it is filled in.
document.addEventListener('input', ev => {
  const form = ev.target.closest?.('form[data-order-form]'), button = form?.querySelector('[data-command]'); if (!button) return;
  const command = JSON.stringify(orderOf(form)); if (button.dataset.command === command) return; button.dataset.command = command; const spot = button.parentElement.querySelector('.pl-terms'); spot.replaceChildren(); clearTimeout(spot.timer); spot.timer = setTimeout(() => fillTerms(form, told, linkIn), 160);
});
// A link to a part of the page that is folded away unfolds it first.
document.addEventListener('click', ev => { const a = ev.target.closest?.('#modal-body a[href^="#"]'), to = a && document.getElementById(a.getAttribute('href').slice(1)); if (!to) return; ev.preventDefault(); for (let d = to; d; d = d.parentElement?.closest('details')) if (d.tagName === 'DETAILS') d.open = true; to.scrollIntoView({ block: 'start' }); });
document.addEventListener('input', ev => { if (ev.target.closest?.('[data-face-find]') && ev.target.name === 'find') { polityState.find = ev.target.value; polityState.face = null; renderPanel(); } });
/** The button of the last press: an order confirms itself by the words that stood on it. */
let pressed = null;
document.addEventListener('click', ev => { pressed = ev.target.closest?.('button,summary,a,label'); }, true);
document.addEventListener('keydown', () => { pressed = null; }, true);
document.addEventListener('click', ev => {
  const b = ev.target.closest('button');
  if (!b || b.disabled) return;
  try {
    if (b.dataset.walkabout) walkabout.press(b);
    else if (b.dataset.order) { if (b.getAttribute('aria-disabled') === 'true') notify(b.dataset.refused, true); else routeCase(JSON.parse(b.dataset.order)); }
    else if (b.hasAttribute('data-annal')) { polityState.annal = b.dataset.annal || null; renderPanel(); }
    else if (b.hasAttribute('data-desk-all')) { polityState.all = true; renderPanel(); }
    else if (b.dataset.trace) showTrace(b.dataset.trace);
    else if (b.dataset.district) { closePanel(); showDistrict(Number(b.dataset.district)); }
    else if (b.dataset.purposeGo) { polityState.purpose = b.dataset.purposeGo; polityState.place = null; openPanel('government'); }
    else if (b.dataset.rebind) {
      rebinding = b.dataset.rebind;
      $('#key-status').textContent = `Press a key for ${KEY_COMMANDS[rebinding][0]}; Escape cancels.`;
    }
    else if (b.dataset.kin) {
      const card = document.getElementById('kin-' + b.dataset.kin);
      card?.focus({preventScroll:true});
      card?.scrollIntoView({block:'center'});
    }
    else if (b.hasAttribute('data-back-pledge')) {
      if(!remote.view && world.promise && !world.promise.values){
        const order=pledgeOrder(world,world.promise.pledge);
        if(order)issue(order);
      }
    }
    else if (b.dataset.caller) meet(w => bargain(w, Number(b.dataset.caller), stageTools()));
    else if (b.dataset.envoy) meet(w => receive(w, b.dataset.envoy, { ...stageTools(), council() { const { panel, openCase } = petitionData(world, b.dataset.envoy); if (openCase) deskAt(openCase); else openPanel(panel); } }));
    else if (b.dataset.go !== undefined && b.closest('.peers')) issue({ type: 'visit.go', to: Number(b.dataset.go) });
    else if (b.dataset.hearing) issue({type:'civic.answer',stage:Number(b.dataset.hearing),choice:Number(b.dataset.choice)});
    else if (b.dataset.formation) issue({type:'civic.watch',formation:b.dataset.formation});
    else if (b.dataset.pledge) {
      const choice = Number(b.dataset.pledge), plan = campaignGoals(world);
      if (plan && mandates[world.options.scenario] && issue({type:'promise',choice}).ok) {
        updateGoals(); renderPanel();
        news.flash(world.map.tiles.find(t => BUILDINGS[t.building?.type]?.role === 'forum')?.id, pledgeStatus(world,choice).name, 'laurel');
      }
    }
    else if (b.dataset.era) {
      const pick = $('#scenario');
      if (b.dataset.survey && pick.value !== b.dataset.survey) {
        pick.value = b.dataset.survey;
        pick.dispatchEvent(new Event('change', { bubbles: true }));
      }
      chosenEra = Number(b.dataset.era); syncScenarioCards();
    }
    else if (b.dataset.scenario) { chosenEra = 0; chosenFounding = null; $('#scenario').value = b.dataset.scenario; $('#scenario').dispatchEvent(new Event('change', { bubbles: true })); syncScenarioCards(); }
    else if (b.dataset.category) showCategory(b.dataset.category);
    else if (b.dataset.diagnostic) {
      const d = cityDiagnostics(world).find(d2 => d2.key === b.dataset.diagnostic);
      if (d) {
        clearTool(); closePanel(); setViewLevel('city'); setOverlay(d.overlay);
        renderer.setCustomOverlay?.(d.tiles.map(id => ({ id, color: '#d37b45' })));
        const legend = $('#overlay-legend'); legend.hidden = false;
        legend.innerHTML = `${ico('warning', 22)}<span><i style="background:#d37b45"></i>${e(d.label)} · ${d.tiles.length}</span>`;
        renderer.focusTile?.(d.tiles[0]); selectTile(d.tiles[0]);
        $('#inspector').focus({ preventScroll: true });
      } else notify('That has been put right already.');
    } else if (b.dataset.viewLevel) { if (panel && b.closest('#panel, .panel, #modal')) closePanel(); goScale(b.dataset.viewLevel); }
    else if (b.dataset.action) Promise.resolve(action(b.dataset.action, b)).catch(err => notify(err.message, true));
    else if (b.dataset.flow) { if (started) openFlow(b.dataset.flow, b); else openPanel(b.dataset.open); }
    else if (b.dataset.hub) openHub(b.dataset.hub);
    else if (b.dataset.openCase) deskAt(b.dataset.openCase);
    else if (b.dataset.panel) {
      dispatchTown = Number(b.dataset.origin || 0); historyKey = null;
      if (b.closest('#flow-pop')) closeFlow();
      const tab = b.closest('#hub-tabs');
      if (b.dataset.report) logFilter = 'all';
      if (b.dataset.facePage) Object.assign(polityState, { face: b.dataset.facePage, find: '' });
      openPanel(b.dataset.panel);
      if (tab) $('#hub-tabs [aria-selected="true"]')?.focus({ preventScroll: true });
      if (b.dataset.report) {
        const entry = $$('.log-entry[data-reports]').find(row => row.dataset.reports.split(' ').includes(b.dataset.report));
        if (entry) {
          const older = entry.closest('details');
          if (older) older.open = true;
          entry.tabIndex = -1; entry.focus({ preventScroll: true }); entry.scrollIntoView({ block: 'center' });
        }
      }
    }
    else if (b.dataset.tool) { if (tool === b.dataset.tool) clearTool(); else chooseTool(b.dataset.tool); }
    else if (b.dataset.history) showHistory(b.dataset.history);
    else if (b.dataset.speed) { speed = Number(b.dataset.speed); if (paused && started && !remote.view) paused = false; sound.cue('time'); updateHUD(); }
    else if (b.dataset.import !== undefined) issue(quickPurchase(world, Number(b.dataset.import), Number($(`#buy-${b.dataset.import}`).value)));
    else if (b.dataset.diplomacy) issue({ type: 'diplomacy', neighbor: Number(b.dataset.neighbor), action: b.dataset.diplomacy });
    else if (b.dataset.decision !== undefined) issue(petitionOrder(world, b.dataset.decision, b.dataset.choice));
    else if (b.dataset.trip || b.dataset.ship) {
      const id = b.dataset.trip || b.dataset.ship;
      if (panel) closePanel();
      clearTool();
      const actor = renderer.activity?.trafficActors.find(a => a.visible !== false && a.matrix && (b.dataset.ship ? String(a.tripId) === id : (String(a.trav?.id) === id || a.tripId === id || a.tripId === 'ship-' + id)));
      if (actor) {
        const v = actor.matrix.elements;
        renderer.focusPoint(v[12], v[14], 14);
        renderer.selectUnit(actor);
      } else {
        const trip = news.trips.find(t => String(t.id) === id);
        if (trip) { const outside=territoryTravellers(world).some(t=>t.id===trip.id); setViewLevel(outside?'hinterland':'city'); if(outside)rural.focusTraveller?.(trip.id); notify(trip.label + ' · ' + trip.left + ' days', false, 'route'); }
        else notify('This journey has ended.',false,'info');
      }
    }
    else if (b.dataset.landmark !== undefined) { clearTool(); selectTile(Number(b.dataset.landmark)); }
    else if (b.dataset.tile !== undefined) { clearTool(); if (panel) closePanel(); setViewLevel('city'); renderer.focusTile?.(Number(b.dataset.tile)); selectTile(Number(b.dataset.tile)); }
    else if (b.dataset.overlay) {
      clearTool(); if (panel) closePanel(); setOverlay(b.dataset.overlay);
      // On a phone the list lies over half the town that the lens is to show.
      if (matchMedia(`${PHONE},${LYING}`).matches) foldLenses();
    }
    else if (b.dataset.networkAccept) remote.request('/trade/accept', { id: b.dataset.networkAccept }).then(() => refreshRemote()).catch(err => notify(err.message, true));
    else if (b.dataset.networkCancel) remote.request('/trade/cancel', { id: b.dataset.networkCancel }).then(() => refreshRemote()).catch(err => notify(err.message, true));
  } catch (err) { notify(err.message, true); }
});
bindSocietyForms(issue, notify);
bindLogisticsForms(issue, notify);
bindEconomyForms(issue, notify);
bindConstructionForms(issue);
document.addEventListener('input', ev => {
  const el = ev.target;
  if (el.id === 'tax-rate' && $('#tax-forecast')) {
    const rate = el.valueAsNumber;
    const check = validateCommand(world,{type:'tax',rate});
    $('#tax-forecast').textContent = check.ok ? budgetLine(world,rate) :
      el.validity.valid ? check.message : 'Enter a whole number from 0 to 20.';
    return;
  }
  if (el.closest?.('#photo-hour')) { renderer.setHour?.(Number(el.value) / 1000); updateHour(true); return; }
  if (el.dataset.audioMix) {
    sound.setMix({ [el.dataset.audioMix]: Number(el.value) }); titleState();
    const output = el.parentElement.querySelector('output');
    if (output) output.textContent = Math.round(Number(el.value) * 100);
  }
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.id === 'language-setting') { switchLanguage(el.value, true); }
  else if (el.id === 'rules-mode') {
    // New-campaign controls never write to the running world.
    $('#evidence-profile').disabled = el.value === 'classic';
    $('#contract-revision').disabled = el.value === 'classic';
  } else if (el.id === 'rural-location') {
    const [kind, id] = el.value.split(':');
    if (id !== undefined) showRural({ kind, id: kind === 'hamlet' ? id : Number(id) });
  } else if (el.id === 'scenario') syncScenarioCards();
  else if (el.id === 'overlay') setOverlay(el.value);
  else if (el.id === 'atlas-location') {
    const place = atlasPlace(el.value);
    if (place) { atlas.selected = place.id; atlas.dirty = true; showAtlasPlace(place); }
  } else if (el.hasAttribute('data-purpose')) { polityState.purpose = el.value; polityState.place = null; renderPanel(); }
  else if (el.hasAttribute('data-face-kind')) { polityState.kind = el.value; polityState.find = ''; renderPanel(); }
  else if (el.dataset.policy) { if (!issue({ type: el.dataset.policy, enabled: el.checked }).ok && panel) renderPanel(); }
  else if (el.id === 'day-seconds') { settings.daySeconds=Number(el.value); persistSettings(); updateHUD(); }
  else if (el.id === 'feast-cards') { settings.feastCards=el.checked; persistSettings(); if(!el.checked) $('#feast-card')?.remove(); }
  else if (el.dataset.standingKind) { settings.standing = { ...settings.standing, [el.dataset.standingKind]: el.value || undefined }; persistSettings(); updateHUD(true); if (panel) renderPanel(); }
  else if (el.id === 'menu-effects-setting') { setMenuEffects(el.checked); persistSettings(); }
  else if (el.id === 'audio-setting') { settings.audio = el.checked; persistSettings(); sound.setEnabled(el.checked).then(titleState).catch(() => notify('Audio is unavailable in this browser.', true)); }
  else if (el.id === 'score-choice') sound.chooseScore(el.value);
  else if (el.id === 'graphics-setting') { settings.graphicsQuality = el.value; delete settings.graphicsLevel; persistSettings(); notify('Detail applies the next time the game opens.', false, 'landscape'); }
  else if (el.dataset.audioMix) {
    const bus = el.dataset.audioMix; sound.setMix({ [bus]: Number(el.value) }); titleState(); settings.audioMix = { ...sound.mix }; persistSettings();
    if (bus === 'effects' || bus === 'ambience') sound.audition(bus); // woodwork or birdsong at the new volume
  }
  else if (el.id === 'look-setting') { settings.look = el.value; renderer.lookSense = el.value === 'drag' ? 1 : -1; persistSettings(); }
  else if (el.id === 'coram-setting') { settings.coram = el.checked; persistSettings(); updateHUD(); }
  else if (el.id === 'comitia-setting') { settings.comitia = el.checked; persistSettings(); }
  else if (el.id === 'brightness-setting') { settings.brightness = Number(el.value); renderer.setBrightness?.(settings.brightness); persistSettings(); }
  else if (el.id === 'light-setting') { settings.livingLight = el.checked; renderer.setLivingLight?.(el.checked); persistSettings(); updateHour(true); }
  else if (el.id === 'motion-setting') {
    settings.reducedMotion = el.checked;
    renderer.setReducedMotion(el.checked); atlas.setReducedMotion(el.checked); rural.setReducedMotion(el.checked);
    document.body.classList.toggle('reduced-motion', el.checked); persistSettings(); updateHour(true);
  } else if (el.id === 'latin-setting' || el.id === 'latin-names') {
    settings.latin = el.checked; $('#latin-names').checked = el.checked; persistSettings(); setLatinNames(el.checked); updateHUD(true); updateInspector(); if (panel) renderPanel();
  } else if (el.id === 'sources-setting') { settings.sources = el.checked; persistSettings(); document.body.classList.toggle('unmarked', !el.checked);
  } else if (el.id === 'hints-setting') { settings.hints = el.value; persistSettings(); applyGuideGates(); renderBuildTray(); updateHUD(); paintGuide(); }
  else if (el.id === 'guide-setting') { settings.guide = el.checked; if (el.checked) dismissedTips.clear(); persistSettings(); $('#guide').dataset.step = ''; applyLessonGates(); renderBuildTray(); paintGuide(); updateHUD(); }
  else if (el.id === 'year-setting') { settings.yearCards = el.checked; persistSettings(); }
  else if (el.id === 'voices-setting') { settings.streetVoices = el.checked; persistSettings(); voices.hush(1); }
  else if (el.id === 'hover-setting') { settings.hoverCards = el.checked; persistSettings(); hideHoverCard(); }
  else if (el.id === 'text-setting') { settings.fontSize = Number(el.value); document.documentElement.style.setProperty('--font', `${settings.fontSize}px`); document.documentElement.style.setProperty('--ts', settings.fontSize === 17 ? String(17 / 15) : '1'); persistSettings(); }
  else if (el.id === 'keep-setting') { settings.keep = el.checked; persistSettings(); if (el.checked) keepWhole(); else dropGame().then(() => showKept(UNKEPT)); }
  else if (el.id === 'log-filter') { logFilter = el.value; renderPanel(); }
});

$('#import-file').addEventListener('change', async ev => {
  const file = ev.target.files?.[0];
  if (!file) return;
  const token = ++importGeneration;
  let context;
  const current = () => token === importGeneration && context && localContextCurrent(context);
  try {
    if (remote.view || remote.joining || remote.token) throw new Error('Disconnect before loading single-player files. Multiplayer snapshots are restored by the server operator.');
    beginCampaignIntent();
    context = { campaign: campaignGeneration, remote: remote.generation, world };
    if (file.size > 16e6) throw new Error('Save is too large (16 MB limit).');
    const text = await file.text();
    if (!current()) return;
    if (file.name.endsWith('.robject')) {
      if (!started) throw new Error('Begin a campaign before importing a blueprint.');
      const object = loadObject(text, world);
      if (!current()) return;
      if (panel) closePanel();
      chooseTool(object.items[0].type);
      cancelRoadPlan(); roadMode = false;
      blueprint = object; blueprintContext = context;
      hoverTile(null);
      notify(`Choose public land for ${object.title}.`, false, 'tools');
      return;
    }
    const candidate = file.name.endsWith('.rreplay') ? playReplay(text) : file.name.endsWith('.rworld') ? loadWorldPackage(text) : loadWorld(text);
    if (!current() || !await begin(candidate, () => { if (panel) closePanel(); })) return;
    notify('Campaign restored and validated.', false, 'save');
  } catch (err) {
    if (!context || current()) notify('Could not load file: ' + err.message, true);
  } finally {
    if (token === importGeneration) ev.target.value = '';
  }
});

function workPointerDown(ev) {
  placementPointer = ev.pointerType || 'mouse';
  if (ev.button === 2 && tool) workRightStart = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
}
function workPointerMove(ev) {
  const start = workRightStart;
  if (start?.id === ev.pointerId && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 5) start.dragged = true;
}
function workPointerUp(ev) {
  const start = workRightStart;
  if (!start || start.id !== ev.pointerId) return;
  workRightStart = null;
  if (tool && !start.dragged && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) <= 5) clearTool();
}
renderer.canvas.addEventListener('pointerdown', workPointerDown, true);
renderer.canvas.addEventListener('pointermove', workPointerMove, true);
renderer.canvas.addEventListener('pointerup', workPointerUp);
renderer.canvas.addEventListener('pointercancel', () => { workRightStart = null; });
renderer.canvas.addEventListener('contextmenu', ev => { ev.preventDefault(); });
// The card of the work in hand grows upwards while parcels are pointed at, and may come to lie under the pointer.
$('#placement').addEventListener('pointerdown', ev => { if (ev.button === 2) clearTool(); });
$('#placement').addEventListener('contextmenu', ev => ev.preventDefault());
$('#modal-backdrop').addEventListener('click', ev => { if (ev.target === $('#modal-backdrop')) action('close'); });

/** Takes away what lies on top and says whether there was anything: for Escape, and for the Back button of a phone. */
function stepBack() {
  const fold = started ? null : $$('#welcome details[open]').at(-1), sheet = $('[data-mobile-tray] [aria-expanded="true"]');
  if (!$('#keys').hidden) toggleKeys(false);
  else if (!$('#palette').hidden) togglePalette(false);
  else if ($('#answer-card')) closeAnswer();
  else if (visit.at) visit.leave();
  else if (walkabout.active) walkabout.close();
  else if (matters.talking) matters.close();
  else if (flowOpen) closeFlow();
  else if (document.body.classList.contains('photo')) togglePhoto(false);
  else if (panel) action('close');
  else if (fold) fold.open = false;
  else if (rounds.active) rounds.close();
  else if (indoors()) toggleIndoors();
  else if (walking()) toggleWalk(false);
  else if ($('#feast-card')) $('#feast-card').remove();
  else if (keyboardTile !== null) { keyboardTile = null; renderer.canvas.focus(); }
  else if (tool) { clearTool(); $('#construction-categories button')?.focus(); }
  else if (category) { category = null; renderBuildTray(); }
  else if (!$('#lens-list').hidden) action('lenses');
  else if (sheet) sheet.click();
  else if (ruralSelection) action('close-rural');
  else if (viewLevel === 'world' && !$('#atlas-inspector').hidden) action('close-atlas-place');
  else if (!$('#inspector').hidden) action('deselect');
  else return false;
  return true;
}
// From the wider maps Back leads to the town.
guardBack(() => leaveScene() || stepBack() || started && scaleNow() !== 'city' && (goScale('city'), true), () => notify('Press Back once more to leave the game.', false, 'door'));

document.addEventListener('keydown', ev => {
  if (ev.code === 'Space' && !ev.repeat && ev.target.closest?.('[data-business-clock],dialog,#modal,#rounds,#visit-card,#answer-card') &&
      !ev.target.closest('button,input,textarea,select,summary,[contenteditable]') && reading()) {
    ev.preventDefault(); clockControl('toggle'); return;
  }
  if ($('#inquest').open) { ev.stopImmediatePropagation(); return; }
  if (battleLive()?.key(ev.key)) { ev.preventDefault(); return; }
  const picture = document.body.classList.contains('photo');
  if (picture && (ev.ctrlKey || ev.metaKey)) return;
  if (started && (ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k' && !ev.altKey && !ev.shiftKey &&
      $('#keys').hidden && $('#palette').hidden && !ev.target.closest('input,textarea,select,[contenteditable],dialog')) {
    ev.preventDefault(); togglePalette(true); return;
  }
  if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 'z' && started && !panel && !ev.target.closest?.('input,textarea,[contenteditable]')) { ev.preventDefault(); action('undo-road'); return; }
  if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing) return;
  if (ev.target.closest?.('dialog[open]')) return; // a dialog in front keeps the keyboard to itself
  const keysOpen = !$('#keys').hidden;
  const dialog = keysOpen ? $('#keys') : panel ? $('#modal') : null;
  // A field keeps every key. A focused button keeps only the keys that work it, so that a click on the HUD does
  // not leave the speeds, the lenses and the rest of the shortcuts dead until the map is clicked again.
  const nativeControl = ev.target.closest?.('input,select,textarea,[contenteditable]:not([contenteditable="false"])') ||
    (ev.code === 'Space' || ['Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','Tab'].includes(ev.key)) && ev.target.closest?.('button,a,summary,[role="button"],[role="link"]');
  if (!$('#palette').hidden && ev.key === 'Tab') { ev.preventDefault(); $('#palette-input').focus(); return; }
  if (dialog && ev.key === 'Tab') {
    const items = [...dialog.querySelectorAll('button:not(:disabled):not([tabindex="-1"]),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')].filter(el => el.getClientRects().length), first = items[0], last = items.at(-1);
    if (ev.shiftKey && (document.activeElement === dialog || document.activeElement === first || !dialog.contains(document.activeElement))) { ev.preventDefault(); last?.focus(); }
    else if (!ev.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { ev.preventDefault(); first?.focus(); }
    return;
  }
  if (keysOpen && rebinding) {
    if (ev.key === 'Escape') { ev.preventDefault(); rebinding = null; $('#key-status').textContent = 'Rebinding cancelled.'; return; }
    if (['Shift','Control','Alt','Meta'].includes(ev.key)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const key = keyToken(ev), collision = Object.keys(keyBindings).find(id => id !== rebinding && keyBindings[id] === key);
    if (!allowedKey(key) || ev.repeat) { $('#key-status').textContent = 'Reserved key. Choose a letter, digit, Space, Home, ?, + or -; no modifiers.'; return; }
    if (collision) { $('#key-status').textContent = `Already assigned to ${KEY_COMMANDS[collision][0]}. Choose another key.`; return; }
    keyBindings[rebinding] = key; settings.keyBindings = {...keyBindings}; persistSettings();
    const button = $(`#keys [data-rebind="${rebinding}"]`); button.textContent = keyLabel(key);
    $('#key-status').textContent = `${KEY_COMMANDS[rebinding][0]} bound to ${keyLabel(key)}.`; rebinding = null; button.focus(); return;
  }
  if (ev.key === 'Escape') { stepBack(); ev.preventDefault(); ev.stopImmediatePropagation(); return; }
  if (!$('#palette').hidden) {
    const on = $('#palette-list .on'), i = Number(on?.dataset.palette ?? 0);
    if (ev.key === 'Enter') { ev.preventDefault(); runPalette(i); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); const n = (i + (ev.key === 'ArrowDown' ? 1 : paletteHits.length - 1)) % Math.max(1, paletteHits.length); selectResult(n); }
    return;
  }
  if (started && !picture && !keysOpen && ev.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) { ev.preventDefault(); togglePalette(true); return; }
  // Capture before map listeners: an underlying focused canvas must not move
  // while either dialog is visible. Native controls keep Enter/Space/arrows.
  if (dialog === $('#modal') && ev.target.matches('#hub-tabs button') && ['ArrowLeft','ArrowRight','Home','End'].includes(ev.key)) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    const tabs = [...$$('#hub-tabs button')], i = tabs.indexOf(ev.target);
    const next = ev.key === 'Home' ? 0 : ev.key === 'End' ? tabs.length - 1 : (i + (ev.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
    tabs[next].click(); return;
  }
  if (dialog) { if (!dialog.contains(ev.target)) ev.stopImmediatePropagation(); return; }
  if (picture && ev.target.closest('.picture-tools, #photo-hour') && keyToken(ev) === keyBindings.photo) {
    ev.preventDefault(); if (!ev.repeat) togglePhoto(false); return;
  }
  if (nativeControl || !started) return;
  // On foot the movement keys belong to the walker; only the clock, the camera and the way back keep their shortcuts.
  if (walking()) {
    if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !document.body.classList.contains('photo')) { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) toggleIndoors(); return; }
    const move = WALK_KEYS[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key];
    if (move && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); ev.stopImmediatePropagation(); $('#walk-keys').open = false; renderer.walkKey(move, true); return; }
    const bound = Object.keys(keyBindings).find(id => keyBindings[id] === keyToken(ev));
    if (bound !== 'walk' && bound !== 'pause' && bound !== 'photo' && bound !== 'keys' && !bound?.startsWith('speed-')) { if (bound) { ev.preventDefault(); ev.stopImmediatePropagation(); } return; }
  }
  if (keyboardTile !== null && viewLevel === 'city' && (ev.key.startsWith('Arrow') || ev.key === 'Enter')) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    const {width,height} = world.map;
    let x = keyboardTile % width, y = Math.floor(keyboardTile / width);
    x = Math.max(0,Math.min(width-1,x+(ev.key==='ArrowLeft'?-1:ev.key==='ArrowRight'?1:0)));
    y = Math.max(0,Math.min(height-1,y+(ev.key==='ArrowUp'?-1:ev.key==='ArrowDown'?1:0)));
    keyboardTile = y*width+x;
    if (ev.key === 'Enter') { placementPointer = 'keyboard'; selectTile(keyboardTile); if (!tool) $('#inspector button')?.focus(); }
    else { renderer.setSelected(keyboardTile); renderer.focusTile?.(keyboardTile); if (tool) hoverTile(keyboardTile); notify(`Tile ${x+1}, ${y+1}. ${tool ? `Enter builds here: ${nameOf(tool)}` : 'Enter to inspect'}.`,false,'target'); }
    return;
  }
  if (ev.target === activeMap().canvas && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(ev.key)) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    const dx = ev.key === 'ArrowLeft' ? 70 : ev.key === 'ArrowRight' ? -70 : 0;
    const dy = ev.key === 'ArrowUp' ? 70 : ev.key === 'ArrowDown' ? -70 : 0;
    if (viewLevel === 'hinterland') {
      rural.center.x -= dx / rural.scale; rural.center.y -= dy / (.72*rural.scale); rural.draw();
    } else if (viewLevel === 'world') { atlas.camera.x += dx; atlas.camera.y += dy; atlas.invalidate(); }
    else if (renderer.pan) { renderer.pan(dx,dy); renderer.updateCamera?.(); }
    else { renderer.camera.x += dx; renderer.camera.y += dy; renderer.dirty = true; }
    return;
  }
  const key = keyToken(ev), id = Object.keys(keyBindings).find(id => keyBindings[id] === key);
  if (!id || ev.repeat) return;
  if (picture && !['photo', 'zoom-in', 'zoom-out', 'home'].includes(id)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
  if ((id === 'works' || id === 'lenses' || id === 'select-tile') && viewLevel !== 'city') return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  if (id === 'keys') toggleKeys();
  else if (id === 'select-tile') {
    keyboardTile = selected ?? Math.floor(world.map.height/2)*world.map.width+Math.floor(world.map.width/2);
    renderer.canvas.focus(); renderer.setSelected(keyboardTile); renderer.focusTile?.(keyboardTile);
    notify('Tile selection: arrows choose; Enter inspects or places; Escape cancels.',false,'target');
  }
  else if (id.startsWith('speed-')) { speed = SPEEDS[Number(id.slice(-1))-1]; updateHUD(); }
  else if (id === 'realm') openHub('trade');
  else if (['day','region','people','council','chronicle','history','almanac','goals'].includes(id)) openPanel(ruled() ? { people: 'faces', chronicle: 'books' }[id] ?? id : id === 'day' ? 'advisors' : id);
  else if (id === 'photo') togglePhoto();
  else if (id === 'walk') toggleWalk();
  else action(id).catch(err => notify(err.message,true));
}, true);

document.addEventListener('keyup', ev => { if (!walking()) return; const move = WALK_KEYS[ev.key.length === 1 ? ev.key.toLowerCase() : ev.key]; if (move) renderer.walkKey(move, false); }, true);
// A key held when the window loses focus never sends its release.
window.addEventListener('blur', () => { if (walking()) for (const move of new Set(Object.values(WALK_KEYS))) renderer.walkKey(move, false); });

/** Whoever stands together near by is overheard: on foot, or with the view brought down to the street. */
function overhear(now) {
  const on = started && !vista && !panel && !tool && viewLevel === 'city' && oneWorld() && (walking() || !paused) && settings.streetVoices !== false && !document.hidden && !remote.view && !indoors() && !visit.at && !rounds.active && !walkabout.active && !lessonOf(world) && !firstDaysStill(world) && !battleLive() && !document.body.classList.contains('photo');
  if (!on && !voices.now) return;
  const foot = on && walking() ? renderer.walkInfo?.() : null, view = foot ? null : on ? renderer.getViewContext?.() : null;
  voices.tick(now, world, renderer, { on: on && !isUp() && !stages.length && !foot?.raised, afoot: !!foot, at: foot ?? view?.center, span: view?.span ?? 0, night: (renderer.hourInfo?.()?.night ?? 0) > .6, sky: skyOf(world) });
}
/** The works within earshot of the camera, as the soundscape wants them: nearer and closer-in is louder; far out, nothing. */
// Whether the town's water is the sea (it reaches the edge of the map on a broad front) or a river; kept per map.
const COASTS = new WeakMap();
function seaCoast(map) {
  if (!COASTS.has(map)) { const right = map.width - 1, bottom = map.height - 1; let wet = 0; for (const t of map.tiles) if (t.terrain === 'water' && (t.x === 0 || t.y === 0 || t.x === right || t.y === bottom)) wet++; COASTS.set(map, wet > (map.width + map.height) * .3); }
  return COASTS.get(map);
}
function districtSounds(context) {
  const { clientWidth: width, clientHeight: height } = renderer.canvas, coastal = !!world.map && seaCoast(world.map);
  return earshot(world.map, context, t => t.building ? clipAt(t) : countryClip(t.terrain, coastal), id => { const p = renderer.screenForTile(id); return !!p && p.x >= 0 && p.y >= 0 && p.x <= width && p.y <= height; });
}
/** The clip the trade of a building gives the street: null for one with none, undefined where nothing stands. */
function clipAt({ building: b }) { return b ? districtClip(b.type, BUILDINGS[b.type]?.visual) : undefined; }
/** Whether the player is asking for votes now: with the race before him, at a voter's door, or beside the rival in the forum. */
function canvassing() {
  if (walkabout.active) return true;
  if (panel === 'society') return !!$('#modal-body .canvass')?.offsetParent;
  if (panel === 'faces') { const poll = governed(world) && nextPoll(world); return !!poll && poll.day - world.day <= 60 && !!$('#modal-body [data-order*="polity.canvass"]:not([aria-disabled])'); }
  return walking() && !panel && !indoors() && !!$('#street-business:not([hidden]) [data-canvass]');
}
/** What the town is in the middle of, for the music. */
function soundSituations() {
  if (!started || remote.view) return {};
  const h = viewLevel === 'city' ? renderer.hourInfo?.() : null, band = world.battles ? null : renderer.military?.band;
  return situationsOf(world, {
    view: viewLevel, panel, matter: panel === 'desk' ? world.desk?.cases.find(c => c.id === polityState.open)?.kind ?? null : null, night: h?.night ? (1 - h.phase) * DAY_SECONDS : null,
    rate: paused ? 0 : calendarRate(), combat: band?.phase === 'fight' ? band.days : null, canvassing: canvassing()
  });
}

// ── Main loop ───────────────────────────────────────────────────────────────
let stageUp = false, fought = null, lastTime = performance.now(), budget = 0, lastDistrict = 0;
function loop(time) { drawn(() => frame(time)); requestAnimationFrame(loop); }
// A manual day step, reading through a deadline and waiting for a return
// all run this path. No separate day advance inside any conversation.
function passDays(time) {
  const term = closingDay(world);
  const threat=world.settlement?.world?.threats[0];
  // Stop at the delegation's return even at maximum speed. Resuming after
  // closing the chapter must let the player work on a blocked option.
  const story = world.day < STORY_LIMIT && budget >= 1 ? storyClock(world) : null;
  const storyStop = story && !story.done && story.ready > world.day ? story.ready : Infinity;
  const due = ruled() && budget >= 1 ? hearingDue(world) : null;
  const hearingStop = due > world.day ? due : Infinity;
  const days = contactStep(threat,world.day,Math.min(hearingStop-world.day, storyStop-world.day, sealDawn === null ? Infinity : 1, quiet || learning() || hint?.open ? 1 : 32, Math.floor(budget), term > world.day ? term - world.day : Infinity));
  if (days) {
    const requested = quiet;
    budget -= days; let passed = false;
    try { advance(world, days); passed = true; } catch (err) { paused = true; notify(err.cause ? err.message : 'Simulation paused: ' + err.message, true); }
    if (passed) {
      budget = Math.max(budget, phaseAt(booked(world)));
      watchPolity();
      if (world.day === storyStop) {
        if (requested === 'story' && quiet === requested) {
          quiet = false; paused = true; budget = phaseAt(booked(world));
          if (!panel && !document.querySelector('dialog[open]') && !walking()) openStory();
        } else notify(story.story.title + ' · The delegation is waiting in Goals.', false, 'petition');
      }
      const foe = ruled() ? null : atTheWall(world); if (foe && fought !== foe.id) { fought = foe.id; halt(); if (!document.querySelector('dialog[open]') && !document.body.classList.contains('photo')) openBattle(); }
      if (world.day === hearingStop) {
        if (requested === 'hearing' && quiet === requested) {
          quiet = false; paused = true; budget = phaseAt(booked(world));
          if (!panel && !$('#answer-card,dialog[open]') && !battleLive()) openHearing();
          else notify('Both parties have returned. Find the hearing at your desk.', false, 'petition');
        } else notify('Both parties have returned. Find the hearing at your desk.', false, 'petition');
      }
      if (sealDawn !== null && world.day >= sealDawn) {
        sealDawn = null; halt();
        if (!panel && !$('#answer-card,dialog[open],#visit-card,.stage') && !battleLive()) openSeal();
        else notify('Your bargain has been settled. Read the reckoning in The day.', false, 'amphora');
      }
      refreshBusiness();
      lead();
      updateHUD(!!threat || time - lastRender > 200);
      if (time - lastRender > 200) lastRender = time;
    }
  }
}
function frame(time) {
  spotlight.update(time, settings.reducedMotion);
  // Nothing of the town is seen or heard while a great scene fills the window.
  if (document.body.classList.contains('staged')) { lastTime = time; if (!stageUp) { stageUp = true; renderer.setVisible(false); sound.setAmbience({ paused: true, fighting: false }); sound.setSituations({}); } return; }
  if (stageUp) { stageUp = false; renderer.setVisible(viewLevel === 'city' && !pendingScene); }
  const elapsed = Math.min(0.2, (time - lastTime) / 1e3);
  lastTime = time;
  if (started && !remote.view && !paused && !document.hidden) {
    const previous = budget, rate = calendarRate();
    budget += elapsed * rate;
    if (budget >= 1) passDays(time);
    else if (completed(budget) > completed(previous) && reading()) {
      markElapsed();
      updateBusinessClock();
    }
  } else if (!started || remote.view) budget = 0;
  if (started && !remote.view) showHour(paused ? 0 : calendarRate());
  if(started&&viewLevel==='world'){
    const fraction=settings.reducedMotion||remote.view?0:Math.floor(budget*12)/12;
    if(atlas.dayFraction!==fraction){atlas.dayFraction=fraction;atlas.dirty=true;}
  }
  if(started&&viewLevel==='hinterland')rural.setPresentationTime({dayFraction:budget,paused:paused||document.hidden||!!remote.view,reducedMotion:settings.reducedMotion});
  if (viewLevel === 'hinterland' && !document.hidden) rural.present(time);
  if (vista && renderer.frames > vista.frames) {
    vista.image.remove(); vista = null;
    renderer.canvas.removeAttribute('aria-busy');
    updateLandmarks();
  } else if (vista && started && !panel && !$('dialog[open]')) vista.update();
  updateHour(); updateWalk(); placePins();
  if (started && !document.hidden) {
    // Whatever is written over the country moves with it, in the same picture: first the faces, then the badges and the names that leave them room.
    const town = viewLevel === 'city', one = oneWorld(), { rig, camera } = renderer, plain = town && !panel && !tool && !document.body.classList.contains('photo');
    const at = `${one ? `${rig.x.toFixed(3)}/${rig.z.toFixed(3)}/${rig.span.toFixed(3)}/${rig.yaw.toFixed(4)}/${rig.pitch.toFixed(4)}` : `${camera.x.toFixed(1)}/${camera.y.toFixed(1)}/${camera.zoom.toFixed(3)}`}/${renderer.width}/${renderer.height}`;
    if (town && at !== viewSeen && overCountry() !== document.body.classList.contains('over-country')) markScale();
    matters.place(plain && !walking() && !visit.at && !walkabout.active, at, bars); traceMarks.place(plain && !walking() && !visit.at && !walkabout.active, at, bars);
    if (town && at !== viewSeen) { viewSeen = at; updateLandmarks(true); }
    if (one) { landNames.setWorld(world); landNames.place(plain && !indoors() && (!walking() || !!renderer.walkInfo?.()?.raised), [bars, matters.boxes, badges, news.boxes]); }
  }
  // In the 3D town rain falls in the picture itself; over the drawn town, on a sheet of its own.
  weatherVeil($('#precipitation'), world, time, settings.reducedMotion || paused, renderer.mode !== 'webgl' && started && canTend(world) && viewLevel === 'city' && !document.hidden);
  const signalsVisible = started && !remote.view && viewLevel === 'city' && !document.hidden && !document.body.classList.contains('photo') && !walking();
  if (news.layer.hidden === signalsVisible) news.layer.hidden = !signalsVisible;
  // A resting picture calls for no labels; a grain cart or a fresh report still wants its own.
  if (signalsVisible && !panel && time - signalFrame > (renderer.onPicture ? 250 : 48)) pinLabels();
  overhear(time / 1000);
  if (started && !document.hidden && time - lastDistrict > 400) {
    const context = renderer.getViewContext?.(), roofed = !!indoors()?.roofed, scale = scaleNow(), inCity = scale === 'city', { district, works } = inCity ? districtSounds(context) : { district: overCountry() ? countryHeard() : scale === 'hinterland' ? ruralSounds(rural) : [], works: [] };
    minimap.draw(context, selected);
    updateLandmarks(); matters.refresh(commandRevision, !!visit.at || walkabout.active || viewLevel !== 'city'); matters.check(); traceMarks.refresh(commandRevision); paintKnock();
    const nearby = inCity && !indoors() && !remote.view ? streetSources(world.map, context, renderer.activity?.actors) : [];
    sound.setAmbience({ nearby, paused: paused || !!panel || !!remote.view?.region.paused, weather: skyOf(world), district: roofed ? district.map(d => ({ ...d, near: d.near * .4 })) : district, hour: hourOfSound(), inTown: inCity && !remote.view, fighting: !!battleLive(), roofed, camera: indoors() ? null : context, works });
    sound.setSituations(soundSituations()); tuneMusic();
    lastDistrict = time;
  }
  if (started && time - lastSave > 3e4) { autosave(); lastSave = time; }
}
requestAnimationFrame(loop);

async function refreshRemote() {
  if (remoteBusy || !remote.token) return;
  remoteBusy = true;
  const generation = remote.generation;
  try {
    const view = await remote.refresh();
    if (generation !== remote.generation || remote.view !== view || !remote.token) return;
    cancelRoadPlan(); roadUndo = null;
    world = view.own.city; paused = view.region.paused;
    updateHUD(true);
    const signature = JSON.stringify({ region: view.region, routine: view.own.routine });
    if (panel === 'multiplayer' && signature !== remoteSignature) renderPanel();
    remoteSignature = signature;
  } finally { remoteBusy = false; }
}
setInterval(() => { if (remote.view && !document.hidden) refreshRemote().catch(err => notify('Server connection: ' + err.message, true)); }, 1e3);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelRoadPlan(); compactJournal(); if (sound.enabled) sound.ctx?.suspend(); }
  else if (settings.audio && sound.enabled) sound.ctx?.resume().catch(() => {});
});
// Accepted actions are already journaled. A full snapshot while the page hides or unloads is heavy and
// can be cut short, so it is only taken when replaying the journal would be long.
function compactJournal() { if ((recovery.active?.entries.length ?? 0) >= 500) saveLocal(true); }
window.addEventListener('pagehide', compactJournal);
renderLadder();
// For checks and for whoever is at work on the game: only from the sources, never in a build.
if (typeof AGER_RELEASE === 'undefined') Object.assign(window, { __RENDERER__: renderer, __PLAY__: { start: startGame, issue, get world() { return world; }, talk: id => matters.open(id), walkabout } });
Object.defineProperty(window, '__AGER__', { value: Object.freeze({ open: name => openPanel(name), audio: () => ({ enabled: sound.enabled, state: sound.ctx?.state || 'idle', track: sound.score?.key, scene: sound.score?.scene, theme: sound.score?.town, status: sound.score?.status, cues: [...sound.lastCue.keys()], weather: sound.weather, raining: !!sound.rain, street: sound.district.map(d => d.clip), town: sound.town.key, townLevel: sound.town.aim, situation: sound.situations.playing, closeLook: sound.closeLook.at?.clip ?? null }), clock: () => ({ day: world.day, fraction: budget, part: partName(budget), phase: renderer.civicPhase, paused, rate: paused ? 0 : calendarRate() }), snapshot: () => JSON.parse(JSON.stringify(world)), hash: () => stateHash(world), screenForTile: id => renderer.screenForTile(id), show: w => renderer.setWorld(w), focus: (x, z, span) => renderer.focusPoint?.(x, z, span), orbit: (yaw, pitch) => renderer.orbitTo?.(yaw, pitch), military: () => renderer.military, unitScreens: kind => renderer.unitScreens?.(kind) || [], landmarkExtents: () => renderer.landmarkExtents?.() || [], view: scaleNow, countryside:()=>rural.getViewContext(), graphics: () => renderer.diagnostics?.(), screenForPlace: id => atlas.screenForPlace(id), regional: () => atlas.getViewContext(), walk: pose => pose ? renderer.walkPose?.(pose) ?? null : renderer.walkInfo?.() ?? null, interior: () => { const i = indoors(); return i ? { tile: i.tile, type: i.type, room: i.room, x: i.x, z: i.z, near: i.near, people: housePlan?.people.map(p => ({ id: p.id, x: p.x, z: p.z, petition: p.petition ?? null, speaks: !!p.speaks })) ?? [], figures: i.people, title: housePlan?.title ?? '', facts: housePlan?.facts ?? [], voice: housePlan?.voice ?? null, props: i.plan.props.length, rooms: i.plan.rooms.map(r => r.id) } : null; }, enterDoor: tile => { toggleIndoors(tile); return !!indoors(); }, interiorOf: id => { const p = interiorPlan(world, BUILDINGS, id); return p ? { type: p.type, title: p.title, facts: p.facts, voice: p.voice, rooms: p.rooms.length, props: p.props.length } : null; }, rural: () => rural.getViewContext(), screenForRural: s => rural.screenForEntity(s) }), writable: false });
updateHUD();
syncLenses();
// Everything behind the title card is drawn: let it go.
function revealTitle() {
  const boot = $('#boot');
  boot.classList.add('done');
  setTimeout(() => boot.remove(), 450);
}
if (settings.language && settings.language !== 'en') switchLanguage(settings.language).finally(revealTitle);
else revealTitle();
// The town is made ready while the title page is idle and its own pictures are in. “Begin” finds it done, or waits for the rest.
{
  const idle = globalThis.requestIdleCallback ?? (run => setTimeout(run, 200)), ahead = () => idle(async () => { if (!started) await furnished(null, 'low').catch(() => {}); keepWhole(); }, { timeout: 3000 });
  if (document.readyState === 'complete') ahead(); else addEventListener('load', ahead, { once: true });
}
// A bar that scrolls sideways says so: its cut edge fades while more lies beyond it.
{
  const mark = bar => {
    const more = bar.scrollWidth - bar.clientWidth;
    bar.classList.toggle('more-left', bar.scrollLeft > 4);
    bar.classList.toggle('more-right', more - bar.scrollLeft > 4);
    bar.classList.toggle('more-down', bar.scrollHeight - bar.clientHeight - bar.scrollTop > 4);
  };
  const sized = new ResizeObserver(all => all.forEach(({ target }) => mark(target))); // a bar that was hidden has no edge until it is shown
  for (const bar of $$('.rail, #construction-categories, #hub-tabs, .ledger, #build-tray, #street-business')) {
    sized.observe(bar);
    bar.addEventListener('scroll', () => mark(bar), { passive: true });
    bar.addEventListener('wheel', ev => { // a plain mouse wheel moves a strip that only runs sideways
      if (ev.shiftKey || Math.abs(ev.deltaX) >= Math.abs(ev.deltaY) || bar.scrollHeight > bar.clientHeight || bar.scrollWidth <= bar.clientWidth) return;
      ev.preventDefault();
      bar.scrollLeft += ev.deltaY * (ev.deltaMode === 1 ? 16 : 1);
    }, { passive: false });
    // Measured in the next frame, when the new words stand there in the reader’s language.
    new MutationObserver(() => requestAnimationFrame(() => { mark(bar); bar.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); })).observe(bar, { childList: true });
  }
}
