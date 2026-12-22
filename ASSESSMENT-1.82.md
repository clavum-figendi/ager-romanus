# What a magistrate can see from the street

## A useful five-minute playtest

Open Ostia, choose Trade and follow the grain cart. Resume the calendar. The wagon travels the town’s current roads, pauses for weighing at the granary and finishes at a bakery or a household oven. Try cutting a road, then look at the route again. The wagon is an explanation of the supply chain. Only orders, production and actual consignments move food in the accounts.

Select a walker on the town map to see whose circumstances the portrait represents. The portrait uses a fictional name and draws its concerns from a real household group or current petition. Names can recur. The game tracks groups, so a walker cannot remember a conversation or become your client.

At a working market, compare delivered grain prices. With the civic year enabled, an offer for 200 units can secure a discount. A failed bid uses the day’s opportunity. At the forum, look for petitioners and for a rival as the poll approaches. In Defence, double the gate watch before contact. For a street patrol, pick one road, start a patrol and select a second road within 24 connected steps. The patrol protects properties along the route from fire for 60 days. It replaces your previous route.

## What the maps mean

- **Town** shows playable parcels. Finished public works can be cleared, subject to authority, active duties and fire. Rebuilding elsewhere costs the normal materials, money and time. Private homes, the forum and burial grounds are protected. A move interrupts service immediately. There is no salvage or undo for a confirmed demolition.
- **Cosa and Alba Fucens** have irregular circuits based on the game’s terrain and street crossings. These are approximate reconstructions. Their precise line, gates and towers should be checked against dated excavation plans before anyone uses the map as archaeological evidence.
- **Country** offers a separate 3D relief view on georeferenced maps. It uses the regional height sampler, roads, estate polygons, hamlets and current core of the town. Roof forms, plantings, field patterns and the raised footing of coastal settlements are illustrative. The scale changes at the town boundary. The illustrated map still carries the more detailed survey, travellers and threats.
- **Region and World** distinguish merchant journeys, troop movements and the positions given by dated accounts. A threat’s approach in the last month is schematic. The Bay of Naples outline is an approximation. Local subsidence, uplift, infilling and later volcanic changes make it especially risky to infer Republican shorelines from present-day relief.
- **Events** use historical news or actual scarcity to open fictional disputes about land, displaced families and grain. The second hearing depends on the first answer. The effect on a vote runs through faction support. A tent or a survey stake represents a recent decision. Floodwater marks exposed low streets after a report, without claiming parcel-level flood records.

## Where the game still falls short

1. **A full granary can coexist with hungry people.** The cart now explains the sequence of work, but the most useful next click would tell the player the price a particular group can afford, the date of the next real delivery and who receives it. The [previous playtest](ASSESSMENT-1.81.md) found ten active campaigns dipped below 90% food access. That was one strategy and seed. The new hearings and bargaining need fresh comparisons across several seeds before drawing conclusions about balance.
2. **Bargaining is too predictable.** Once trust is known, the best discount is usually obvious. A better choice would trade a smaller immediate cargo against a larger contract after harvest, with genuine storage and transport risks. The watch has a similar weakness when the treasury is full.
3. **The scale change is still visible.** In Puteoli the pattern of farms and streets carries across to the relief, but the harbour loses much of its identity. Extend the quays and water traffic first. A continuous camera from a countryside holding to a town door is still missing.
4. **The strongest scenes are still the town views.** On foot, street surfaces soften at low angles, some fronts repeat, and citizens often pass one another without interacting. A family that reappears at the second hearing would do more for immersion than more anonymous pedestrians.
5. **Historical confidence varies by feature.** Give each reconstruction an evidence note covering the date, findspot and extent of conjecture. Prioritise the hill circuits, Campanian shoreline, campaign paintings and the local adoption of public buildings. A date attested at Rome does not establish when every colony adopted the same form.

## Repeating the checks

From the game project, run `node --test tests/street-business.test.js` and `npm run validate`. The tests cover invalid moves, demolition and relocation in JavaScript and compiled WebAssembly, a market order, a patrol, the gate watch, a two-stage grain hearing, save and replay, map traces, hill circuits, house overlays, cart stops and label placement. The civic year uses the JavaScript campaign engine. The optional relief requires WebGL.

## Observed in this build

- At seed 240 all 21 default openings produced a connected cart route from a farm via a granary to an oven and passed a save and reload comparison. The shortest opening route visited 21 road parcels at Ostia, the longest 104 at Tarraco. These are simulated paths, with no claim about historical journey lengths.
- The 20 fixed openings had local relief data. The generated colony used its illustrated layout. A pointer click on the sixth holding in the Puteoli relief selected estate 5, its internal identifier. On a 390-pixel viewport the estate inspector takes much of the lower half of the screen. Close it before exploring a distant plot.
- In the seed 240 openings at Placentia and Junonia, the day 30 reports brought a dispute to the council. The second hearings opened on day 42. Both campaigns matched the original state after reload and replay. The shortage case at Ostia was playable on days 90 and 102 in the patrol and import test.
- Headless Chromium exercised town, street, country, region and world views. A click on an Ostian pedestrian opened an artisan household portrait, and the grain cart identified farm 4370, granary 3406 and household oven 3210. The numbers are the parcel labels shown in the game.
- The focused run covered 24 test files. The dated-case regression was then repeated with campaign reports in place of injected headlines. The build and content validation passed. Physical phone use, hardware GPU performance, sound and a full battle playthrough remain unverified.
