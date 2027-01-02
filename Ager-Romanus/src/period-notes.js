// Scope notes for the current sheets, keyed to the opening rather than modern names.
const plans={
 ostia:'The early tufa fort stands south of the Tiber, west of the lagoon. The salt beds suggest the work of the delta. Their divisions and the angle of the town grid are schematic.',
 agyrium:'Sicel and Greek Agyrium rises above the Chrysas valley. The hill and grain country matter here. The regular blocks and civic offices simplify an existing Sicilian city.',
 cosa:'The arx and the boundary follow the promontory. The changing port works and drainage of the lagoon cannot all be assigned to one year.',
 fregellae:'The Via Latina crosses the Liris above the confluence. The colony predates the destruction of 125 BCE. Individual house plots and bridges are conjectural.',
 'alba-fucens':'The Valeria crosses a saddle above the undrained Fucine basin. The dressed stone, terraces and gate forms may belong to different phases.',
 paestum:'The colony inherits the Greek sanctuaries. Athena stands north of the forum, the two great temples south. Their column counts follow the buildings, their footprints shrink to fit the survey.',
 placentia:'The colony stands south of the Po. The straight streets suggest the survey. The stages of rebuilding after the war and the river channels remain uncertain.',
 brundisium:'Two arms of the harbour shelter the town. Later paved quays and monumental approaches cannot be assumed for this period.',
 aquileia:'The colony lies inland beside a river leading towards the lagoon. Timber landings suggest early traffic before the great masonry port.',
 tarraco:'The military position lies above the port and the Iberian settlement. The earth and timber defences are a hypothesis. The surviving stone circuit has several later phases.',
 puteoli:'The headland faces a sheltered bay. The harbour expanded over generations. The early colony would have had less masonry than the mature port.',
 carteia:'The Latin colony occupies an older Punic site above the bay. The shore and fish trade are reconstructed more securely than the division of Roman plots.',
 narbo:'The road and river connect the town to inland trade and a shifting lagoon. The channel, shore facilities and cadastral lines are approximate.',
 corinth:'The refoundation reuses a terrace beneath Acrocorinth. The Doric sanctuary predates the colony. Its roof and the rebuilt market are conjectural.',
 carthage:'The colony occupies ruins above the old Punic basins. Shelters and reused blocks represent a tentative settlement. The outline of the harbours does not imply a working Punic fleet.',
 palma:'The town faces the bay. Republican occupation beneath later Palma is difficult to map. Streets and allotments are especially uncertain.',
 sinope:'The colony inherits a Greek port on the neck of a peninsula. The two shores constrain movement. Interior streets simplify a much older city.',
 lugdunum:'The colony occupies the height above the Saône. River courses have shifted. The settlement begins before the great imperial monuments on Fourvière.',
 luna:'The shore lay about two kilometres further in than today, and the harbour lies under silt. The forum, theatre and amphitheatre at the site belong to later generations. The camp here is a hypothesis.',
 copia:'The colony used part of the great Greek plan of Thurii. How much of it was inhabited in the first years is uncertain. The theatre and the baths at the site are later.',
 turris:'No building of the first colony has been identified for certain. The bridge, the baths, the aqueduct and the wall came long after. The stone towers in the country are more than a thousand years older.',
 buthrotum:'The theatre, the stoas and the sanctuary of Asclepius are older than the colony. The Roman forum and the aqueduct came later. The long bridge over the channel is dated to the colony’s first decades; here it stands from the start, in timber. Where the first settlers lived is uncertain.',
 aleria:'The wall along the south side is older than the colony. How much of it stood in 81 BCE, and what closed the other sides, is uncertain. The forum with its arcades, the two temples, the baths and the amphitheatre belong to later generations.',
 equestris:'The streets are drawn on the grid of the town that followed a generation later. What the first settlers built has hardly been found, and no town wall is known. The forum hall, the market, the baths, the aqueduct and the amphitheatre belong to the empire.',
 muranum:'Where on the rock the village stood is not known, and the lanes are only an arrangement. The castle at the top is Norman, with older walls under it. The houses that climb the whole cone today are of the Middle Ages and after.'
};
/** How people got over the water at the places that have some to cross, and how we know. */
const crossings={
 fregellae:'The townspeople broke the bridge down in 211 to hold Hannibal up (Livy 26.9). That it stood again by 177 is inferred.',
 paestum:'A bridge older than the colony crosses the stream before the south gate. The Silarus had none that we know of.',
 placentia:'The Trebia was waded in 218 (Livy 21.54), so the map has no bridge there.',
 aquileia:'Two Roman bridges have been found on the east side, without a date. The map has one from the years after 178, when an army went out that way (Livy 41.1).',
 tarraco:'No bridge over the Tulcis is known from this time. The road goes through the ford.',
 carteia:'No bridge is known over either of the two rivers.',
 narbo:'The road to Spain had a Roman bridge here, whose date is uncertain. The map has a ford when the colony is founded, and the bridge in Caesar’s time.',
 palma:'The little bridge over the torrent is plausible, and no more.',
 luna:'The little bridge on the road to Pisae is plausible. How one got over the Macra is not known.',
 copia:'The bridge over the Sybaris is plausible, for the Greek city had a road that way. Nothing is known of one over the Crathis.',
 turris:'The road waits at the river for a ford.',
 buthrotum:'A wooden bridge over the channel in the first year is plausible, and no more. So is the little one in the plain beyond.',
 aleria:'How the road to Mariana got over the river is not known. The little bridge in the south is plausible.',
 equestris:'The road along the lake is older than the colony. That it had wooden bridges over the streams is inferred, and those on the lanes are plausible.',
 muranum:'The stone at Polla says that its author built all the bridges of the road. The one over the stream here is taken from that. Those of the two village lanes are plausible.'
};
export function planNote(w,painting=true){
 const site=w.geography?.placeId;
 if(w.options?.scenario==='fregellae-328')return 'On the high left bank above the confluence, the first builders set mudbrick on tile courses. The axes borrow from the excavated town. The crossing is left open and the house plots are conjectural.'+(painting?' The painting imagines the survey.':'');
 if(w.options?.scenario==='tarracina-329')return 'The Roman lots lie around an older Volscian hill town. Polygonal walling survives, but its phases and the lines of the first allotments are uncertain. The approach over the heights precedes the Appian Way.'+(painting?' The painting looks west towards Circeii.':'');
 if(w.options?.scenario==='generated-colony')return 'This is an imagined Republican foundation. The survey follows the chosen terrain and charter.';
 if(!Object.hasOwn(plans,site))return '';
 const note=[plans[site],crossings[site]].filter(Boolean).join(' ');
 if(!painting)return note;
 if(site==='fregellae')return note+' The painting evokes the later colony.';
 return note+' The painting evokes the setting. Distances are compressed and the plan is shared across starting dates.';
}
