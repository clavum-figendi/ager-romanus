# Tarracina in 329 BCE

On the west side of Anxur a path drops to the ploughland and wet ground. Another descends south to the boats. To go east towards Fundi the traveller has to climb. The ridge still comes all the way down to the sea.

## What the accounts support

[Livy 4.59](https://www.thelatinlibrary.com/livy/liv.4.shtml) identifies Anxur with the Tarracina of his day. His account of the Roman assault describes a town sloping towards the marshes, lower defences and higher ground overlooking its walls. It supplies a useful relationship between features. Livy wrote centuries later and gives no measured perimeter.

[Livy 8.21](https://www.thelatinlibrary.com/livy/liv.8.shtml) reports that three hundred settlers went to Anxur in the year of the settlement with Privernum. Each received two *iugera*, roughly half a hectare. The conventional date is 329 BCE. [Pleiades 433143](https://pleiades.stoa.org/places/433143) and [B. Conticello, *Terracina*, Enciclopedia dell’Arte Antica (1966)](https://www.treccani.it/enciclopedia/terracina_(Enciclopedia-dell%27-Arte-Antica)/) identify a Roman citizen colony in an older Volscian centre.

The game distributes the 300 grantees between town and country, 190 and 110 respectively. The urban count of 280 also includes 90 other residents. The additional households, their residence, access to the roll and paths across private land are conjectural. The figure of 300 cannot establish how many people already lived there or which families stayed. The twenty playable holdings and the farm symbols group work and production for the simulation. They cannot be used to recover 300 individual parcels.

## The hill, the walls and the sea

Conticello associates the older settlement with the Castello height, an early enlargement with the San Francesco hill and a later circuit with Monte Sant’Angelo. The game takes the upper town as its centre. It draws a polygonal limestone curtain with simple lintelled gateways. The whole circuit, three gate locations, construction stages and the dating of individual stretches remain uncertain. The separate eastern height is outside that enclosure. The later round towers and monumental sanctuary terraces are absent.

The court, shrine, well and stalls represent needs of a small community. Their exact locations, designs and local cult are unknown. Small plastered earth or rubble houses, low tiled or perishable roofs, patched finishes, narrow yards and paths following the slope are regional analogies. Colours, weathering and frequencies serve the illustration. No house lot is presented as a surveyed fourth-century building.

[R. Righi, *Terracina*, Enciclopedia dell’Arte Antica (1997)](https://www.treccani.it/enciclopedia/terracina_res-4319fdca-66c6-11e1-b491-d5ce3506d72e_(Enciclopedia-dell%27-Arte-Antica)/) discusses the imperial forum pavement, lower town and harbour mole, and traces of land division in the valley towards Monte Leano. These do not fix a field grid in 329. The opening leaves an irregular belt of fields beside pools and brush. Its landing shows an open boat hauled up on rollers. The net, weights, creels and drying rack illustrate small-scale fishing. Neither an industrial salting plant nor a built harbour can be inferred from the evidence used here.

[Livy 9.29](https://www.thelatinlibrary.com/livy/liv.9.shtml) places the road works of Appius Claudius in the censorship conventionally dated 312 BCE. The named Via Appia first appears then on the regional map. Its earlier high route, as discussed by Conticello, informs the direction of a possible pre-existing track. The 329 survey avoids both a paved consular road and the much later coastal cutting at Pisco Montano.

## Positions and scale

The [Pleiades gazetteer](https://atlantides.org/downloads/pleiades/dumps/pleiades-places-latest.csv.gz) supplies representative WGS84 points for [Tarracina](https://pleiades.stoa.org/places/433143), [Antium](https://pleiades.stoa.org/places/422837), [Formiae](https://pleiades.stoa.org/places/432839), [Fundi](https://pleiades.stoa.org/places/432855) and [Privernum](https://pleiades.stoa.org/places/433052). Credit to Pleiades contributors under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). These give directions and approximate travel distances. Privernum in particular indicates a territory after defeat, without assuming the survival of a particular settlement plan. [Livy 8.14, 8.19–21](https://www.thelatinlibrary.com/livy/liv.8.shtml) informs the different political relationships. Antium is approached by land following Rome’s naval restrictions.

The atlas extends selected central Italian labels to the two new openings where earlier occupation is supported. Its display dates limit the game window. They carry no claim that a place was founded in 329 or that every contemporary centre is marked.

The terrain starts from modern [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), with the providers and transformations in [the geography notices](licenses/regional-geography.txt). To reproduce the two regional height grids and the 3D horizon, run the following in the project directory.

```sh
python3 tools/colony-relief.py tarracina
node tools/build-landforms.mjs tarracina
```

The coastal fit selected 38 metres per parcel near the centre with no horizontal offset. The game exaggerates relief and compresses distance, levels house lots for play, and draws the working shore and marshes schematically. The fit measures alignment with the modern terrain model. It says nothing about the precision of a shoreline in 329. The course of the Amasenus through the lowlands remains especially uncertain.

## After the opening years

The card of the town’s later history names the refusal of 207 ([Livy 27.38](https://www.thelatinlibrary.com/livy/liv.27.shtml)), the mole that the censor M. Aemilius Lepidus built in 179 beside his own estates ([Livy 40.51](https://www.thelatinlibrary.com/livy/liv.40.shtml)), the storming of the town in 69 CE (Tacitus, *Histories* 3.76–77) and the cutting of the Pisco Montano under Trajan, which took the Appian Way along the shore. An earlier draft cited Appian, *Civil Wars* 1.69 for fighting here. That passage names Antium, Aricia and Lanuvium, and Tarracina is absent from it.

The regional map draws the Ufens beside the Amasenus and the lake of Fundi east of the ridge. Their courses across the plain are schematic.

## At the gate on market day

The three visiting communities reach Anxur overland. Mountain pasture and woodland inform the wool and timber. The traders of Fundi offer wine and fish from the lake country. Privernum also brings wine. Pliny, *Natural History* 3.59 and 14.65, locates the lake of Fundi and names wines from both districts. Strabo, *Geography* 5.3.5–6, describes the pasture, woods and vines of Latium. Both writers are much later than the campaign. These passages help identify resources. They cannot identify the loads carried in 329 or the goods sought in exchange. The Antiates come by road after the naval settlement described by Livy 8.14.

The countryside shows clusters of dependants and trading households. The open courts towards Fundi, pens on the way to Privernum and workshops along a track towards Antium illustrate possible uses of the ground. They are small encounters on the route, with no claim to reproduce the plans of the three towns.
