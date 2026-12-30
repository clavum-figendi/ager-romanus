// The sign of each section. One table, so that a section carries the same picture wherever it stands, and no page mixes
// headings with a picture and headings without one. A heading that writes its own sign keeps it.
import { ico } from './icons.js';

const SIGNS = Object.freeze({
  // The day and your position
  'Where do you go?': 'walk', 'What the town owes': 'debt', 'Your next three steps': 'target', 'How you stand': 'laurel', 'What you can do': 'key', 'What you cannot do': 'cross',
  'Ways to more': 'road', 'What can cost you': 'warning', 'Your offices': 'sella', 'If you fall': 'door', 'How this town is governed': 'curia', 'What changed on': 'fasti',
  'What you might aim at': 'target', 'Goals': 'target', 'Milestones': 'milestone', 'What there is to say of you': 'face', 'The history of the real town': 'history', 'Honours and deeds': 'laurel',
  'Deeds of': 'laurel', 'Recorded history still to come': 'fasti', 'Waiting for you': 'petition', 'Advisors’ notes': 'advisors', 'Needs attention': 'warning',
  // The desk, the council and the votes
  'For you': 'petition', 'For others': 'people', 'People who act for you': 'messenger', 'Your people at work': 'messenger', 'What others have settled': 'check', 'Settled lately': 'check', 'Your rules': 'tabula', 'Decreed, and yours to carry out': 'tabula',
  'Under discussion': 'council', 'What you may bring': 'rostra', 'Bring something else': 'plus', 'How the town is governed': 'curia', 'What is said of the town': 'laurel', 'In force': 'tabula',
  'Works let by contract': 'tools', 'Letters on the road': 'letter', 'Offices': 'sella', 'Standing for office': 'comitium', 'Before the vote for': 'comitium', 'How the votes went': 'album', 'The ten groups': 'people',
  'Who settles what': 'council', 'Who decides': 'council', 'Bodies': 'curia', 'Speak in the forum': 'rostra', 'The games': 'quadriga', 'Command review': 'military',
  // The raid and its reckoning
  'What is said': 'people', 'Your part': 'laurel', 'Who fell': 'urn', 'What they took': 'amphora', 'Over the town': 'fire', 'How it came to this': 'chronicle',
  // Rome and your kin
  'What Rome thinks of the town': 'rome', 'Friends at Rome': 'face', 'Asking the senate': 'letter', 'Requests': 'petition', 'Influence at Rome': 'rome', 'Obligations to Rome': 'rome', 'The leading houses': 'domus', 'How they live': 'bread',
  // Households, land and trade
  'Household grain': 'grain', 'What brings settlers': 'caravan', 'How the town grows': 'housing', 'Your fields': 'farm', 'Your farms on the map': 'land', 'What is done with the crop': 'winepress', 'In barn and cellar': 'granary',
  'What comes next': 'clepsydra', 'The family’s money': 'coin', 'Shops run by your freed people': 'market', 'In your hands': 'lease', 'Your ship, or your mules': 'ship', 'A share in somebody’s cargo': 'amphora',
  'Work to be had': 'tools', 'Closed': 'check', 'Vineyards and olive groves': 'grapes', 'Animals': 'pasture', 'Worksites, stores, crops & trade': 'mine', 'Herds & pasture': 'pasture',
  // The books
  'Who eats': 'bread', 'What can be done about it': 'tools', 'What you have left behind': 'milestone', 'Town chest': 'coin', 'What it was spent on': 'economy', 'Town store': 'granary', 'Since the beginning': 'chronicle', 'Your family': 'domus', 'On the way': 'caravan', 'Merchants': 'emporium',
  'What grain has cost': 'market', 'Journeys and works': 'route', 'Reports': 'album', 'Cargoes remembered': 'album', 'Promised already': 'tabula', 'The coming harvest': 'grain', 'Keep food within reach': 'bread', 'Next month’s public works': 'tools', 'Accounts to date': 'economy',
  'Governing': 'curia', 'People': 'people', 'Land and bread': 'grain', 'The town': 'city', 'The world outside': 'world', 'About this game': 'dice', 'Claim register': 'album',
  // The game itself
  'Learning the game': 'ludus', 'The signs': 'eye', 'Everything explained': 'howto', 'How it works': 'howto', 'The first months': 'spring', 'Bread and land': 'grain', 'Reading the page': 'search', 'Those who decide': 'curia', 'Affairs': 'council', 'What can be decreed': 'tabula', 'Figures': 'economy', 'What happens around you': 'city', 'When you are refused': 'cross', 'How it can end': 'urn', 'Marks': 'ring', 'Words': 'chronicle', 'Sound & music': 'sound', 'Play & display': 'eye', 'The game': 'laurel', 'Illustrations': 'brush', 'Typefaces': 'chronicle', 'Music and sound': 'music', 'Field recordings and Foley': 'sound', 'Maps and geographic data': 'region',
  'Ancient texts': 'history', 'Software': 'code', 'Installed packs': 'puzzle', 'Active content catalogue': 'history', 'What belongs to the community': 'people', 'Extension map lenses': 'layers',
});
/** The words of a heading that do not change from day to day: up to the first figure, colon or mark within it. */
const plain = h => h.firstChild?.textContent.split(/[:\d]/)[0].trim() ?? '';
const signOf = text => SIGNS[text] ?? SIGNS[Object.keys(SIGNS).find(k => / (of|on|for)$/.test(k) && text.startsWith(`${k} `))];

/** Gives every section heading under `root` its sign; the cards of a page have pictures of their own. */
export function signHeadings(root) {
  for (const h of root.querySelectorAll('h3:not(article h3)')) { const sign = !h.querySelector('svg') && signOf(plain(h)); if (sign) h.insertAdjacentHTML('afterbegin', ico(sign, 22)); }
}
