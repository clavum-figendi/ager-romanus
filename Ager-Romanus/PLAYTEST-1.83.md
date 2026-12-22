# Household grain · 1.83.0

## A five-minute test

Open Ostia on Standard with seed 240 and the civic year enabled. Leave the clock paused. Under **People**, choose **Forecast three markets** and expand day 90. Select a household record. Compare the people registered there with the names on its street, then run the forecast with public rations open. In **Trade**, compare two sellers and the cost of deferring payment. Zoom the town out to Country and back.

## Results

I ran both opening policies through three market days for all 21 campaign starts, with seed 240, the normal difficulty and no subsequent orders. In the project directory, run `node tools/market-comparison.mjs 240` to repeat this. Every first shortage came on day 90. Opening rations covered every gap.

| Campaign | Homes short without aid | Grain missing | Public grain used with rations | Homes borrowing on day 90 under either policy |
|---|---:|---:|---:|---:|
| 18 starts, including peaceful Ostia | 9 | 44 | 44 | 9 |
| Wartime Ostia | 9 | 80 | 80 | 9 |
| Agyrium | 13 | 97 | 97 | 15 |
| Generated colony | 4 | 26 | 26 | 19 |

The in-browser Ostia test showed 4,788 public units at day 90 while families were hungry. Rationing consumed 44 and left 4,744. Borrowing persisted because the market lends before the public distribution. The forecast uses a disposable copy of the simulation, including its random state. It is an exact projection under unchanged orders and replay conditions, not a measure of uncertainty. The strict-information setting hides it.

## What still limits play

1. **The first squeeze repeats.** The 18 identical outcomes suggest common initial group finances overwhelm local variation early on. Before changing rates, compare multiple seeds, seasons, land tenure and local purchasing power. This test covers only the first quarter.
2. **The purchasing unit is still the group.** Household consumption shares, names, births, deaths and addresses are modelled. Groups bid for food and hold money and credit. Individuals do not yet choose jobs, negotiate their own loans or keep separate purses. Merchants and customers depict the trade at the stalls. Their gestures do not transfer inventory.
3. **Scale changes still have limits.** The surveyed town and relief share coordinates and can be crossed by zooming. They use separate renderers, and the outer country has a different scale. A person cannot yet walk from a distant holding through a gate in one uninterrupted 3D landscape.
4. **Later settlements share ground.** Further reconstruction needs phase-specific evidence, particularly for Carthage, the channels at Narbo and the harbour works at Puteoli. See the [period audit](PERIOD-AUDIT.md).
