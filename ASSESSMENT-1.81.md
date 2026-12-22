# Playing the lean season

## What changed for a player

The opening vote offers a real risk now. The bigger surprise came later. A player who answered petitions and opened the grain reserve attracted settlers so quickly that ten towns fell below 90% food access at least once. Only four unattended towns did. In Cosa the active town finished above its target at 616 people, after a month at 46% food access. Growth can mask a bad year for the families already there.

### Standard difficulty, seed 240

| Measure | 1.80 idle | 1.80 active | 1.81 idle | 1.81 active |
| --- | ---: | ---: | ---: | ---: |
| Towns at or above the population target at the deadline, out of 19 | 0 | 4 | 3 | 14 |
| Lost the first local election, out of 20 | 0 | 0 | 7 | 0 |
| Median of each campaign’s lowest monthly food reading | 100% | 100% | 94% | 90% |
| Towns below 90% at least once, out of 21 | 2 | 1 | 4 | 10 |
| Towns ending at 99% or better, out of 21 | 21 | 21 | 17 | 18 |

**The five active shortfalls** were Corinth (644 of 650), Narbo (612 of 620), Junonia (583 of 600), Brundisium (631 of 650) and Paestum (586 of 650). Puteoli reached 606 of 600 while falling to 44% food access at its worst. Paestum and Puteoli are the first places I would test with a player who plans imports a season ahead.

**A second check on Hard** with seed 77 produced 13 first election losses in 20 contests for the idle player. All 21 towns ended at 99% food access or better, and none dropped below 90%. A different seed changes the landscape and events too. This run shows why a single seed cannot establish the difficulty curve.

### Reproducing the comparison

Run these commands from the game project. To reproduce the baseline, copy the same audit script into the tools directory of revision `4c12b4c`.

```sh
node tools/season-audit.mjs idle normal 240
node tools/season-audit.mjs active normal 240
node tools/season-audit.mjs idle hard 77
```

The runs use the title screen’s default openings and the full term for each set of goals, or four years for a generated colony. The active player requests standing rations and a tax rate of 6 where authorised. Each month it attempts to import 400 grain if public stocks are below twice the population and the treasury exceeds 850, then takes the first permitted answer to each petition. It commissions no construction. Idle issues no orders.

Food is the population-weighted average of the cohorts’ food scores, rounded at each monthly reading. The population comparison uses the deadline value. A town can have reached its objective earlier or failed another objective. Wartime Ostia and the generated colony lack a resident target. Tarraco uses appointment. The poll measure counts a seat for either of the first two places in the primary election. These are scripted comparisons, with no estimate of a human win rate.

## What the map represents

* Livy 10.1 puts 6,000 colonists at Alba Fucens. Livy 40.34 distinguishes the 3,000 infantry at Aquileia from other allotments. Polybius 3.40 gives 6,000 settlers apiece for Placentia and Cremona. Counts of settlers, military categories and the total inhabitants of a town answer different questions. The game follows a district of 480 people. At Placentia its 128 opening housing parcels now hold 640 people, down from 3,584. The parcel scale is a simulation choice.
* The corrected shore passes seaward of Fregenae. Its mapped location stays fixed. The exact extent of the ancient strand and lagoon remains uncertain.
* The 122 BCE camp at Carthage takes account of the destruction in 146 BCE and the Gracchan settlement attempt (Appian, *Punic Wars* 135–136 and *Civil Wars* 1.24). The arrangement of tents, reused stone, and the transition after ten years or housing improvements are illustrative. A surviving Junonia is one possible outcome of play.

## What I would tackle next

1. **Make the next shortage visible.** Show who cannot afford grain, how long the public store can cover the ration, and which shipment will arrive before the next market. Compare an early import, paid local employment and targeted relief against permanent rations across several seeds. The active script kept every first seat on Standard despite some very poor food outcomes.
2. **Give petitioners a memory.** The alternating feasts and checks for existing policies reduce repetition. A family that lost its holding could return as a tenant in a later hearing. Show the previous ruling and its consequences next to the new request.
3. **Make streets identifiable without the town label.** In Chromium, Corinth’s colonnade and the walls of the courtyard houses read clearly. The same roof repeated down each block, the broad empty space in front of the stoa and soft ground up close still weaken the street view. Prioritise a second complete courtyard house, occupied stalls and people tied to the market day. Check performance on physical phones and GPUs before adding more geometry.
4. **Trace the evidence for each opening.** Separate features attested for a given date from plausible reconstructions in the town plan and briefing. Review the remaining paintings for equipment and architecture by period. The eight new paintings cover two Ostia scenes, Alba Fucens in 209, 167 and 91 BCE, Brundisium in 200 BCE, Placentia in 190 BCE and Junonia in 122 BCE. A complete art and source audit is still needed.
