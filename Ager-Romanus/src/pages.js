// The pages of the game. Each has one name and one sign, the same on its tab, in its heading, in Find and on every link that
// leads to it.

// Hubs: each rail button opens one register with tabs, so every screen is one click and one tab away.
export const CIVIC_HUBS = {
  town: ['Overview', [['advisors', 'At a glance', 'advisors'], ['resources', 'Works & trades', 'tools'], ['water','Water supply','water'], ['provisions', 'Provisions', 'bread'], ['weather','Weather & soil','rain'], ['almanac', 'Farmer’s year', 'spring']]],
  people: ['People', [['people', 'Households', 'people'], ['tenants', 'Holdings & leases', 'lease'], ['realm:house', 'Your house', 'domus'], ['realm:gods', 'Feasts & vows', 'temple'], ['society', 'Civic registers', 'sella']]],
  council: ['Council', [['council', 'Petitions', 'petition'], ['economy', 'Accounts', 'economy'], ['realm:arms', 'Garrison & walls', 'defence'], ['quarter', 'Night watch', 'firewatch'], ['signals','Signal fires','tower'], ['stage','Forum & games','rostra'], ['realm:rome', 'Rome', 'rome']]],
  trade: ['Trade & neighbours', [['realm:trade', 'Markets & carriers', 'ship'], ['fair','Market day','market'], ['realm:peoples', 'Border peoples', 'shield'], ['region', 'Neighbours & supply', 'region']]],
  records: ['Records', [['chronicle', 'Town reports', 'album'], ['timeline', 'Timeline', 'fasti'], ['history', 'Compendium', 'history'], ['howto', 'How to play', 'howto']]],
};
// Under a constitution: five registers. Each page has one name and one sign, the same on its tab, in its heading and in Find.
export const TOWN_HUBS = {
  town: ['The day', [['day', 'Today', 'clepsydra'], ['position', 'Your position', 'laurel'], ['advisors', 'At a glance', 'advisors'], ['journeys', 'Leave town', 'route']]],
  council: ['The desk', [['desk', 'Matters', 'petition'], ['government', 'Who decides', 'council'], ['stage', 'Forum & games', 'rostra'], ['realm:gods', 'Feasts & vows', 'temple'], ['realm:arms', 'Garrison & walls', 'defence'], ['quarter', 'Night watch', 'firewatch'], ['signals', 'Signal fires', 'tower'], ['water', 'Water supply', 'water'], ['realm:rome', 'Rome', 'rome']]],
  people: ['People', [['faces', 'Faces', 'face'], ['groups', 'Groups', 'clasp'], ['charges', 'Your people', 'messenger'], ['familia', 'Your household', 'domus'], ['realm:house', 'Your kin', 'kin'], ['people', 'Households', 'people'], ['society', 'Civic registers', 'sella'], ['estate', 'Your estate', 'estate'], ['country', 'The country', 'hinterland'], ['almanac', 'Farmer’s year', 'spring'], ['weather', 'Weather & soil', 'rain'], ['tenants', 'Holdings & leases', 'lease'], ['land', 'Land register', 'land']]],
  trade: ['Trade & neighbours', [['region', 'Neighbours & supply', 'region'], ['realm:trade', 'Markets & carriers', 'ship'], ['fair', 'Market day', 'market'], ['business', 'Your business', 'amphora'], ['resources', 'Works & trades', 'tools'], ['realm:peoples', 'Border peoples', 'shield']]],
  records: ['Books', [['books', 'Accounts & stores', 'economy'], ['annals', 'Annals', 'chronicle'], ['chronicle', 'Town reports', 'album'], ['timeline', 'Timeline', 'fasti'], ['history', 'Compendium', 'history'], ['howto', 'How to play', 'howto']]],
};
/** Tabs that share one place in the strip: the first page opens, and a second row switches between them. */
const FARMING = { label: 'Farming', icon: 'spring', keys: ['provisions', 'weather', 'almanac'] };
export const TAB_GROUPS = { civic: { town: [FARMING] }, ruled: { council: [{ label: 'Defence & watch', icon: 'defence', keys: ['realm:arms', 'quarter', 'signals'] }], people: [{ label: 'Your house', icon: 'domus', keys: ['familia', 'realm:house'] }, { label: 'Land', icon: 'estate', keys: ['estate', 'country', 'almanac', 'weather', 'tenants', 'land'] }], records: [{ label: 'Annals', icon: 'chronicle', keys: ['annals', 'chronicle', 'timeline'] }] } };
/** Pages that were joined to another, or that a constitution replaces, and where their business is done now. */
export const REPLACED = { economy: 'books', council: 'desk', provisions: 'estate', posts: 'realm:arms', feasts: 'realm:gods' };
/** The pages that belong to no office: sign, name and the line over it. The others take theirs from their tab (renderHubTabs). */
export const LOOSE_PAGES = {
  raid: ['defence', 'The alarm', 'Who is coming, who decides, and what you can do'],
  phase: ['council', 'The government changes', 'What ended and what began'], fate: ['laurel', 'An ending', 'How it came to this'], fields: ['farm', 'The field survey', 'Holdings and labour'], land: ['land', 'Land register', 'Choose a parcel to see it on the map'],
  settings: ['settings', 'Settings', 'Your game'], advanced: ['key', 'Advanced', 'The record office: replays, packs, multiplayer'], credits: ['laurel', 'Credits', 'Who made what, and on which terms'], editor: ['brush', 'Worldmaker’s table', 'Separate from your campaign'],
  content: ['puzzle', 'Content packs', 'Local content · mod profiles'], extensions: ['layers', 'Extensions', 'Your own panels and map lenses, read-only'], multiplayer: ['network', 'A shared Roman world', 'Optional · trusted LAN'],
};
/** Pages that write their own head, since it changes with what stands on them. */
const CHANGING = { goals: 'Goals' };
/** The offices with their pages: those of a town that is governed by many, or of one that its magistrate runs alone. */
export const hubsOf = ruled => ruled ? TOWN_HUBS : CIVIC_HUBS;
/** The name of a page. */
export function titleOf(key, ruled) { const page = ruled && REPLACED[key] || key; return Object.values(hubsOf(ruled)).flatMap(([, tabs]) => tabs).find(([k]) => k === page)?.[1] ?? LOOSE_PAGES[page]?.[1] ?? CHANGING[page]; }
