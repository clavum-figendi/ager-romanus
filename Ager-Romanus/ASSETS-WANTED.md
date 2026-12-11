# Assets still wanted

What the game lacks or makes do with, as of 1.57.1. Drawn from the code: every entry names where the
gap shows. Formats are those the build already takes.

## Pictures

**Town views** (627×627 WebP, `assets/plates/<place>.webp`, then `node tools/build-plates.mjs`).
Seven towns have a view rendered from the game's own 3D town and painted in code. They are stand-ins:
the eleven older views are paintings with people and work in the foreground. Wanted, in that manner:

| Place | What the view should show |
|---|---|
| Carteia | The bay and the Rock of Calpe; fish-salting vats, tunny boats, Punic and Iberian townsfolk |
| Narbo Martius | Lagoons and the Atax; the Domitian road, wine amphorae on carts, Volcae traders |
| Corinth | Acrocorinth over the ruins of the Greek city; freedmen settlers, the two harbours |
| Carthage | The Byrsa and the round harbour in ruin, the horned mountain across the gulf, surveyors' stones |
| Palma | The bay under the Tramuntana; Balearic slingers, olive terraces |
| Sinope | The isthmus with a harbour on either side, the Greek city wall, tunny and timber |
| Lugdunum | The hill above the meeting of Arar and Rhodanus, the Alps far off, veterans pitching camp |

**Later openings.** Thirteen later openings reuse their town's view although the moment differs:
Cosa 197, Fregellae 177, Alba Fucens 209, 167 and 91, Paestum 216, Placentia 190, Brundisium 200,
Aquileia 169, Tarraco 197, Puteoli 105, Narbo 45, Carthage 44. Ostia's three campaigns share one view.
The seeded colony and the seven lessons have none.

**Occasion cards** (wide scenes, 720×400, `assets/city/art/scene-<key>.webp`). Thirteen exist
(office, festival procession and eleven works). These occasions show a square plate cut down, or none:
- No picture at all: earthquake, flood, gale, locusts, fire, pestilence and late-summer fever, a death
  in a leading house, a patron's death and his heir, the census, a levy or declaration of war, a raid.
- Square plate only: harvest, market day, envoys setting out, the senate's answer, treaties and border
  fairs, omens and vows.
- Works finished without a wide scene: all but eleven of the 57 buildings.

**Compendium.** One of sixteen topic tiles has a painting (Herds & grazing); the rest are line icons.

**People.** There are no portraits. The patron, the rival, the priest, the merchant, the heads of the
six houses, your own kin and the envoys of border peoples are names and seals only.

**Title.** One painting (a harbour street) serves every town chosen.

## 3D town

- **Building sets.** Every town is built from 0 A.D.'s Roman houses, storehouse and workshop. Corinth,
  Sinope, Paestum and Agyrium want Greek houses; Carthage and Carteia Punic; Lugdunum, Narbo and
  Placentia's neighbours Gallic; Tarraco and Palma Iberian. 0 A.D. has all four sets under the licence
  already in use (`hele`, `kart`, `gaul`/`celt`, `iber` in `art/meshes/structural`); they go through
  `tools/import-0ad-art.py`.
- **Shared models.** The Capitolium uses the temple's model, the dyeworks the tannery's, the foundry
  the armoury's.
- **Ground.** One grass, one earth and one farmland texture, tinted by place. 0 A.D.'s biome sets
  (`aegean_anatolia`, `african_savanna`, `alpine_arctic`) would give Carthage sand and
  Lugdunum meadow their own grain. The terrain shader takes one grass map; it needs a second sampler.
- **Trees.** Pine, cypress, oak and olive. No palm (Carthage, Palma, Carteia), no fir or beech
  (Lugdunum, Aquileia, the Apennine towns).
- **Subject villages and native peoples** have no buildings of their own in the countryside view.

## Sound

- **From the playlist, still missing:** the Seikilos epitaph sung (Marcus Harvey) and its melody as
  recorded (Chinasaur), the First Delphic Hymn (Rnabet, rev. Codell), the carnyx (Kabuto 7). All are on
  Wikimedia Commons. The Seikilos melody in the game is synthesised from the notation.
- **Music by country.** Ostia, Cosa, Fregellae and Alba Fucens hear only the common pieces: nothing is
  particular to Latium, Etruria or the Apennines.
- **Works with no sound when the camera is near** (`districtClip` in `src/city-sounds.js`): temple and
  Capitolium, clinic, fire watch, tower, barracks, armoury, clay pit, wine press, oil press, weaver,
  tannery, dyeworks, garum works, necropolis, crossroads shrine, comitium.
- **Synthesised where a recording would serve better:** the assembly's crowd, the alarm, the horn of
  the levy, the dirge, the feast's drum, rain. 0 A.D.'s rain loop is 4.8 MB and was left out for size.
- **No voices** anywhere: no herald, no crier at the vote, no Latin.

## Build

- The WebAssembly core (`npm run build:rust`) has not been rebuilt since before 1.55.
