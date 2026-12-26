// Latin names for concrete things: works, goods and crops (dates are written the Roman way in view.js).
// Presentation only: a setting, never part of a save. Names are matched whole and case-sensitively as the interface
// writes them, so a capitalised name ("Public granary") changes and an ordinary word in prose ("the granary") does not.
// Roman institutions (comitia, dilectus, nundinae, pontifices, ager publicus) are written in Latin in every mode.

export const LATIN_NAMES = Object.freeze({
  // Works. Terms after Vitruvius, Varro, Cato and Pliny; macellum, fornix and lacus as Republican Rome used them.
  'Gravel road': 'Via glarea strata', 'Public well': 'Puteus publicus', 'Public granary': 'Horreum publicum',
  'Market colonnade': 'Tabernae', 'Civic sanctuary': 'Aedes sacra', Sanctuary: 'Aedes', 'Stone quarry': 'Lapicidinae',
  'Woodcutters’ lodge': 'Casa lignatorum', 'Iron working': 'Ferrariae', 'Smith’s workshop': 'Fabrica ferraria',
  'Managed pasture': 'Pascua', 'River landing': 'Portus fluvialis', 'Landing': 'Statio navium', 'Care house': 'Taberna medica', 'Healer’s house': 'Taberna medica', 'Council house': 'Curia', 'Night watch': 'Vigiliae', 'Watch house': 'Statio vigilum',
  'Private courtyard house': 'Domus', Farmstead: 'Villa rustica', 'Stone quay': 'Crepido', Shipyard: 'Navalia',
  'Fish-salting works': 'Cetariae', Watchtower: 'Specula', 'Drill ground': 'Campus', 'Clay pit': 'Cretifodina',
  'Potter’s kiln': 'Figlinae', 'Wine press': 'Torcular', 'Olive press': 'Trapetum', 'Weavers and fullers': 'Fullonica',
  'Salt pans': 'Salinae', Cistern: 'Cisterna', 'Mill-bakery': 'Pistrinum', Tavern: 'Caupona', 'Public baths': 'Balneae',
  Theatre: 'Theatrum', Warehouse: 'Horrea', 'Honorific statue': 'Statua', 'Burial ground': 'Sepulcretum',
  'Crossroads shrine': 'Compitum', 'Provisions market': 'Macellum', Tannery: 'Officina coriaria',
  'Armourer’s workshop': 'Fabrica armorum', 'Garum vats': 'Officina gari', 'Bronze foundry': 'Officina aeraria',
  'Dyers’ yard': 'Officina infectoria', Amphitheatre: 'Amphitheatrum', 'Street fountain': 'Lacus', Arch: 'Fornix',
  Schoolroom: 'Ludus litterarius', 'Inn and stable': 'Stabulum', Bridge: 'Pons', Aqueduct: 'Aquae ductus',
  'Wall and gate': 'Murus et porta',
  // Goods and crops.
  Grain: 'Frumentum', Timber: 'Materia', Stone: 'Lapis', Iron: 'Ferrum', Ore: 'Metallum', Tools: 'Ferramenta', Wool: 'Lana',
  Meat: 'Caro', Clay: 'Argilla', 'Roof tiles': 'Tegulae', Grapes: 'Uvae', Olives: 'Olivae', Wine: 'Vinum', 'Olive oil': 'Oleum',
  'Woollen cloth': 'Pannus', Salt: 'Sal', Fish: 'Pisces', 'Fish sauce': 'Garum', Leather: 'Corium', 'Arms and armour': 'Arma',
  Copper: 'Aes Cyprium', Tin: 'Plumbum album', Dyestuffs: 'Pigmenta', Amber: 'Sucinum', 'Bronze ware': 'Vasa aenea',
  'Dyed cloth': 'Pannus tinctus', 'Barley (bulk grain)': 'Hordeum', Barley: 'Hordeum', Vineyard: 'Vinea', 'Olive grove': 'Olivetum',
  Emmer: 'Far', 'Emmer (hulled)': 'Far', 'Emmer (clean)': 'Far purgatum', 'Fresh fish': 'Pisces recentes', Beans: 'Faba', Hay: 'Faenum', Milk: 'Lac', Cheese: 'Caseus', 'Salted fish': 'Salsamenta', Flour: 'Farina',
  Bread: 'Panis', Manure: 'Stercus',
});

const ATTRS = ['title', 'data-tip', 'data-label', 'aria-label', 'placeholder'];
const SKIP = 'script,style,textarea,code,pre,[translate="no"]';
const NAME = new RegExp(`(?<![\\p{L}’-])(?:${Object.keys(LATIN_NAMES).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}’-])`, 'gu');
/** A string with every English name replaced by its Latin one. */
export const latinize = text => text.replace(NAME, m => LATIN_NAMES[m]);

let on = false, observer = null;
export const latinNames = () => on;

// Each changed text node or attribute keeps its English in an expando, so switching back restores it exactly;
// text the interface rewrites afterwards is English again and simply translated anew.
const ORIGINAL = Symbol('english');
function text(node) {
  if (node.parentElement?.closest(SKIP)) return;
  const latin = latinize(node.data);
  if (latin !== node.data) { node[ORIGINAL] = node.data; node.data = latin; }
}
function attrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const latin = latinize(v);
    if (latin !== v) { (el[ORIGINAL] ??= {})[a] = v; el.setAttribute(a, latin); }
  }
}
function subtree(root) {
  if (root.nodeType === Node.TEXT_NODE) return text(root);
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP)) return;
  attrs(root);
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) n.nodeType === Node.TEXT_NODE ? text(n) : attrs(n);
}
function restore(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = root; n; n = walk.nextNode()) {
    const en = n[ORIGINAL];
    if (!en) continue;
    if (n.nodeType === Node.TEXT_NODE) { if (n.data === latinize(en)) n.data = en; }
    else for (const [a, v] of Object.entries(en)) if (n.getAttribute(a) === latinize(v)) n.setAttribute(a, v);
    delete n[ORIGINAL];
  }
}

/** Switch the interface's names between English and Latin, now and for everything drawn afterwards. */
export function setLatinNames(value, root = document.body) {
  if (on === Boolean(value)) return;
  on = Boolean(value);
  observer?.disconnect();
  if (!on) { observer = null; restore(root); return; }
  subtree(root);
  observer = new MutationObserver(records => {
    for (const r of records) {
      if (r.type === 'childList') r.addedNodes.forEach(subtree);
      else if (r.type === 'characterData') text(r.target);
      else attrs(r.target);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
