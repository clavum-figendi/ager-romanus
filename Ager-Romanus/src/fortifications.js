// The installation visible at the campaign date. The raid simulation has a
// coarser, fixed map and keeps its original coordinates and movement rules.
const NO_RING = new Set(['carthage', 'turris', 'equestris', 'muranum']);
export const hasCircuit = place => !NO_RING.has(place);
const POLYGONAL = new Set(['cosa', 'alba-fucens', 'buthrotum', 'tarracina']);
const BANK = new Set(['corinth', 'lugdunum']);
export const GATE_HALF = .48;
export const POST_TOP = .82;
export const RAID_DAYS = 4;

// Before the fight the watch bars the doors as the raiders approach.
export function gatesBarred(world) {
  const t = world?.settlement?.world?.threats?.[0];
  return !!(world?.battles && !world.battles.camp && t && t.prepared !== 'tribute' && t.arrives - world.day <= RAID_DAYS);
}

// Shared by the gate leaves and the first-person fenders. A door broken
// on an earlier day stays broken throughout a new fight. An intact door
// can also be opened from inside, without being destroyed.
export function gateStatus(world,fight,ids) {
  if(ids.some(id=>fight?.breaches?.includes(id)||world?.battles?.gates?.some(g=>g.gate===id)))return 'broken';
  const live=ids.map(id=>fight?.ground?.gates?.[id]).filter(Boolean);
  const shut=live.length ? !live.some(g=>g.open) : gatesBarred(world);
  return shut?'shut':'open';
}

// Only the southern run at Aléria is treated as standing masonry.
export const bankAt = (style, turn) => style.bank || style.place === 'aleria' && -Math.sin(turn) <= .45;
export const gateHeight = style => style.bank ? 2.2 : style.timber ? 3.55 : style.castrum ? 3.44 : style.massive ? 4.18 : 3.92;
export const wallWalk = style => style.bank ? .85 : style.timber ? 1.63 : style.castrum ? 3.62 :
  style.massive ? (style.stuff === 'polygon' ? 4.77 : 6) : 4.26;
export const towerAdvance = style => style.massive ? 1.45 : 0;

export function defencesOf(world) {
  const id = world?.options?.scenario, year = (world?.startYearBCE ?? 240) - Math.floor((world?.day ?? 0) / 360);
  const place = world?.geography?.placeId ?? id?.replace(/-\d+$/, '');
  const visible = hasCircuit(place) && id !== 'sicily-agyrium';
  // Dates are visual conventions, not commissioning dates. In particular
  // the scars of an earlier circuit do not warrant an intact Roman one.
  const bank = BANK.has(place);
  // A rear gate is in Livy's account of the capture of Fregellae
  // (9.12). The material of that enclosure is conjectural.
  const timber = place === 'fregellae' && (id === 'fregellae-328' || world?.startYearBCE === 328) ||
    place === 'tarraco' && year > 200 || place === 'luna' && year > 167 ||
    place === 'placentia' && year > 200 || place === 'aquileia' && year > 169;
  const castrum = place === 'ostia' && year > 63;
  const masonry = timber || bank ? 'rampart' : place === 'tarraco' ? 'cyclopean' :
    POLYGONAL.has(place) ? 'polygonal' : 'ashlar';
  // Tarragona's first circuit has cyclopean faces. Only in the
  // enlargement around 150–125 do ashlar courses rise over that base.
  const massive = masonry === 'cyclopean';
  const stuff = masonry === 'polygonal' || massive && year > 150 ? 'polygon' : 'stone';
  const spacing = {cosa: 8, 'alba-fucens': 14, paestum: 10, tarraco: 15, sinope: 10}[place] ?? 12;
  // The wall extending to Monte Sant’Angelo and its round towers are much later.
  const towers = visible && !timber && !bank && !castrum && place !== 'aleria' && place !== 'tarracina';
  const gate = castrum || timber || bank ? 'timber' : place === 'buthrotum' || place === 'alba-fucens' ? 'corbel' : 'lintel';
  const style = {place, stuff, masonry, timber, bank, castrum, gate, massive};
  return {place, visible, towers, spacing, fitted: true, style};
}
