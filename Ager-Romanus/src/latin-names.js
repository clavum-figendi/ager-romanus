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

const NAME = new RegExp(`(?<![\\p{L}’-])(?:${Object.keys(LATIN_NAMES).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}’-])`, 'gu');
/** A string with every English name replaced by its Latin one. */
export const latinize = text => text.replace(NAME, m => LATIN_NAMES[m]);
