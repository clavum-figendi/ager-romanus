# Paintings, sound and the calendar

Review against 6.7.0 at `e3c0a66c`. Read this with [the historical review](HISTORICAL-REVIEW.md), [people](FIGURES-REVIEW.md), [street and waterfront](WORLD-REVIEW.md) and [the existing source notes](../PERIOD-AUDIT.md). The illustrations are reconstructions for a game. An ancient description of a ceremony does not establish what a particular participant looked like or what stood behind them.

## Where the art budget went

The original 267 WebPs in `assets/city/art` were reviewed on contact sheets. The strongest weakness was the jump from detailed paintings to dark, filtered views of low-detail models for news and the ritual year. Those 51 images were replaced. Twelve more changes target architecture and production, one targets the large title screen, and two add missing landscapes. This gives 64 replacements and two additions, leaving 269 images in that directory. The square plates, portrait sheets, texture atlases and canvas sprites have different jobs. A low pixel count alone is a weak reason to replace a small wax seal.

| Use | Visual treatment and evidence | What remains uncertain |
|---|---|---|
| Cosa, 197 BCE | A family, pack animal, walled limestone headland and coastal water replace a much smaller title view. Livy 32.2.7 records the refused petition. In 33.24.8–9 the Senate orders a thousand more colonists enrolled. Compare the plans of the [Cosa excavations](https://www.cosaexcavations.org/welcome) and Brown, Richardson and Richardson, *Cosa II. The Temples of the Arx* (1960) for the relationship of high ground and successive sanctuaries. | The gate, height of the masonry, lagoon edge, path and group are composed. The picture deliberately avoids a skyline of later monumental temples. Livy gives neither an arrival procession nor the number of accompanying relatives. |
| Equestris, 45 BCE | A horse, staking out land and a view over Lake Lemannus toward high ground replace an embassy scene. Caesar, *Gallic War* 1.2 and 1.8, describes the lake, Jura and Rhône corridor. Pliny, *Natural History* 4.106, lists Equestris and Raurica. | Pliny wrote later. The scenario year, veterans, stakes, field boundaries and sight line are interpretations. The place name alone cannot identify an individual settler as a cavalryman. |
| Muranum, 132 BCE | A pack train on the inland road under a limestone ridge replaces a borrowed illustration. The Polla inscription, CIL I² 638, lists Muranum at 74 Roman miles and Consentia at 123 from the stone. | A road station and a difference of 49 miles do not date the founding of a settlement. Neither the consul's name nor a particular bend, paved surface or hilltop fort is established by this inscription. |
| Aqueduct and cistern | A covered low channel and a lined water chamber. Frontinus, *Aqueducts* 5–7, distinguishes long subterranean runs from shorter stretches on structures. Vitruvius 8.6 discusses conduits and rainwater storage. | Both authors are later than early campaigns. A cross-section of masonry, hydraulic fall or exact plaster recipe needs a site report. The square aqueduct plate retains arches. |
| Mill, bakery, oil and wine | Hand grinding, shaping bread, a timber beam bearing on press mats, grapes trodden in a collecting vat. Compare Cato, *Agriculture* 10–11, 18–26 and 74. Pliny, *Natural History* 18.107, reports a tradition about the late arrival of professional bakers at Rome. | Cato describes a particular kind of farm. The images do not establish the same equipment, occupation or scale everywhere. The press picture shows the working end, leaving its power mechanism out of frame. |
| Harbour, emporium and macellum | Low timber structures, rope, amphorae, sacks, suspended balance and a fish seller. Compare Strabo 5.3.5 on transshipment at Ostia, Livy 40.51 on work at Rome's fish market, Vitruvius 5.12 on ports, and the ceramic references in [the waterfront notes](WORLD-REVIEW.md). | These are general working scenes. Silting, sea level, rigging, scale weights and the exact wares available each year remain local questions. An isolated amphora shape is a poor way to identify its contents. |
| Temple, Capitolium and theatre | Painted fronts with deep porches, tiled roofs and timber performance space. Compare Vitruvius 4.7 and Livy 7.2. For resistance to permanent theatre construction at Rome see Livy, *Periocha* 48. | Vitruvius gives design rules. These pictures cannot date or locate a cult. Greek theatres, open performance areas and later stone venues coexisted. The temporary stage is one choice among several. |

The 1,672 × 941 Cosa image replaces a 720 × 400 scene. The two new campaign views measure 1,254 × 625. The other 63 files are separately composed **wide strips** at 762 × 335 or 336, cropped from original multi-panel paintings. They trade some vertical pixels for a wide composition. The higher detail comes primarily from the artwork. Do not treat these as high-DPI masters. Prefer a fresh single image for any of these scenes promoted to full-screen use.

## Reading the ritual paintings

The mapping runs from `FERIA_RITES` and `LOOKS` in `src/feasts.js` to the 25 `scene-feast-*.webp` files. The sources below are a guide to the depicted actions, with the individual passages also available in the game. Ovid describes the Augustan religious year. Applying a practice to a third-century colony is often an inference. Roman practice also varied locally.

| Pictures | Details used | Comparisons |
|---|---|---|
| Kalends of March, Liberalia, Quinquatrus | Laurel at a door, ivy and cakes, a loom at rest | Ovid, *Fasti* 3.135–150, 3.761–788, 3.809–834. Varro, *Latin Language* 6.14 |
| Cerialia, Parilia, Robigalia | White dress and grain, a shepherd leaping a fire, a procession by grain at risk | Ovid 4.393–416, 4.619–620, 4.721–806, 4.905–942 |
| Lemuria, Vestalia, Matralia, Little Quinquatrus | Beans dropped behind a barefoot householder, garlanded mill animal with bread, offerings and kin, pipers in masks | Ovid 5.429–444, 6.311–318, 6.395–398, 6.475–562, 6.651–692. Livy 9.30 |
| Neptunalia, Consualia, Volcanalia | Leafy shade, a resting work animal, fish at a fire | Festus on *umbrae*, Plutarch, *Roman Questions* 48, Varro 6.20 |
| Vinalia, Meditrinalia, Fontinalia, Armilustrium | First grapes, tasting wine, garlands by a well, arms gathered for cleansing | Varro 6.16, 6.20–22. Plutarch, *Romulus* 23. Timing and the relationship between the wine festivals are particularly uncertain. |
| Saturnalia, Compitalia, sowing holiday | Shared table, woollen figures and balls at a shrine, oxen at a full manger | Livy 22.1.19–20, Dionysius of Halicarnassus 4.14, Festus on *pilae*, Ovid 1.657–704. The sowing day was proclaimed, so the game fixes one for play. |
| Parentalia, Terminalia | A family offering on a tile, neighbours at a boundary stone | Ovid 2.533–570, 2.639–684 |
| Games of Heracles, homecoming of Kore, sowing feast of Demeter | Athletes, first grain, joking at sowing time | Diodorus 4.24 on Agyrium and 5.4 on Sicily. Extending these to other Greek communities and assigning days are game choices. |

The 26 `scene-event-*` pictures represent possible events, including the aftermath of war, lending, construction, schooling, maritime loss, weather and migration. The characters and compositions are invented. A cloak or facial type cannot establish origin, freedom or citizenship. A school scene should never be read as a literacy estimate. The pictures avoid modern shopfronts and legible invented inscriptions. Review fingers, knots, balances, masks, hulls, implement contact and grain species before using any crop for close study.

## Pictures on a painted wall (6.9.0)

The sheet of painted panels for the houses was reviewed against the years of the game, which end in 41 BCE. A wall of the Second Style is painted architecture at first, as in the House of the Griffins at Rome. Pictures set into that architecture belong to its last phase, from about 50 BCE. Vitruvius 7.5.2 lists what the painters of covered walks showed: harbours, headlands, shores, rivers, springs, shrines, groves, hills, flocks and herdsmen. Fruit and vessels on a ledge are painted in the villa at Oplontis in the same years.

| Panel | Decision | What remains uncertain |
|---|---|---|
| A shore with a ship and a shrine | Kept, for houses from about 50 BCE. | The deep, clear view is a modern one. The Odyssey landscapes from the Esquiline are hazier. |
| A doe and fawn by a column with a vase | Kept, as a grove with a sacred marker. | Most such scenes are a generation later. |
| A basket of grapes, a cup and fruit on a ledge | Kept. The two peaches are repainted as quinces. Pliny, *Natural History* 15.44–45, treats the peach as a newcomer to Italy in his own day. | The silver cup and the bird are illustrative. |
| Kingfishers and pomegranates on a black ground | Removed. Gardens on dark grounds are a manner of the next generation, as at Prima Porta and Boscotrecase. | |

Round the basin of an atrium the border is of white tesserae set into red mortar until about 100 BCE, as in the houses of Fregellae, and of black and white tesserae after. The date of the change is a convention. Both manners overlap in the excavated houses.

## Sound and implementation

* **Lyre at Dusk** is a new 57-second instrumental cue on the Greek house, temple and tavern rotations. Both composition and rendering are modern. Ancient string instruments provide a reference for colour. There is no claim for an ancient melody, tuning or performance.
* **Colonnade** is a 19-second ambience of footsteps and birds. A portico could trigger a harbour because the routing matched a partial word. The building has its own bed, including inland.
* **Clay counter** is a short contact sound (about 217 ms) for a playing piece. Dice and cups keep their own sound. A synthesized knock remains available before the sample loads.
* Seikilos belongs to the imperial era and the First Delphic Hymn is generally put around 128 BCE. Compare Pöhlmann and West, *Documents of Ancient Greek Music* (2001), entries on the Seikilos inscription and the Delphic hymns. The four existing realizations remain available to choose by name with date labels. The automatic playlists omit them. The rest of the soundtrack includes modern orchestration. Its regional groupings are atmospheric decisions.
* The mixer now finishes a mute at zero over 25 ms and can interrupt it. Test on physical speakers, with headphones and on browsers without native Vorbis support. The three new files use the existing Ogg Vorbis path. The separate situation bank has wider codec coverage.
* The calendar still lists public rites that fall due. In a governed town the presentation checks the council's plan and a same-day failure report for lack of money. Free towns retain their scenery. The crowded street and the annual card share the decision. The yearly reminder still has a 45-second reading interval. A quick change of budget during a multi-day feast can affect how a past date is displayed because the save has no historical ledger of each vote. This patch adds no save fields.
* When a face sheet cannot be decoded, the portrait queue releases its work and a later visit can retry. The cache distinguishes age transitions, office and regional appearance. The campaign chooser indexes the current translation alongside the source, handles diacritics and exact numerical years, and keeps the selection button visible in short windows.

## Reproduction and next work

Generated scenes and recordings are included in their final encoded form. The manifest identifies independent work made with OpenAI image generation and Sound. There are no new remote media dependencies. Existing third-party material retains its credit and licence. Running the old scene capture tool produces comparisons beside the captures. It cannot recreate the paintings. From the game directory the following commands rebuild the embedded catalogue and attribution text.

```sh
node tools/build-city-media.mjs
node tools/build-credits.mjs
node --test tests/credits.test.js tests/colony-media.test.js tests/music-plan.test.js tests/feasts.test.js tests/quiet-town.test.js tests/portrait-texture.test.js
```

With the development server running, use `node tests/campaign-gallery.browser.mjs`, `node tests/audio-pack.browser.mjs` and `node tests/soundscape-immersion.browser.mjs`. Look at the small cards as well as the wide scenes. They have independent art.

1. Reconcile the small pottery, amphitheatre, aqueduct and Capitolium cards with region and construction phase. Review the kiln flue and the scale of arches. Budget individual large versions for the remaining campaign paintings when they fill a high-density display.
2. Check the seven interpolated relief sheets against denser heights and published ancient shorelines. Give port pictures a separate phase where excavation establishes a change. The road mask establishes where the simulation permits travel, without authenticating a precise Roman alignment.
3. Extend the head sheets and household portraits, then review repeated casting across generations. Vary work by season, social setting and task. Keep clothing variation independent of legal status.
4. Ask specialists and speakers to check the revised six translated catalogues, inflection of names and pronunciation before recording regional speech. Test crowded markets and battles on physical low-end phones. Chromium software rendering cannot settle GPU or thermal budgets.
