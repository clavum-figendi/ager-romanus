# What made towns alike

An assessment made for 5.3.0, in answer to the complaint that everything had begun to feel the same. It says what repeated, what was
done about it, and what is still alike. What each thing rests on is in `PERIOD-AUDIT.md`.

## What repeated, and what was done

| | Before | Now |
|---|---|---|
| The world | Every campaign was drawn from the number 240 unless one threw the dice. | Every campaign draws its own number; “Seed and earlier rules” takes a typed one. |
| Your own family | Aelius Secundus, in every town. | A name that is attested for the place or the people, by campaign. |
| Names | One small stock for all of Italy. | About 770, each borne by somebody: by people, region and date. |
| Dates | Gregorian only. | Roman day and year of the city beside the Gregorian date; consuls and archon under the pointer. |
| Roads | Lines on a map. | Name, builder, year and source under the pointer. |
| The theatre | Two invented plots. | Twenty-eight real plays with a line or two of each, and eleven ways for an afternoon to end. |
| The street | Nobody spoke. | People talk to one another and to whoever stops them, by place, season, trade and news. |
| Feasts | Twelve, with two stock pictures and no scene. | Twenty-five, each with its scene, dress, music and picture. |
| Disputes | Twelve, one opening each, shared endings. | Eighteen, two openings each, endings of their own, another order in each campaign. |
| News | One wording each for fires, fevers, burials, harvests, envoys, weddings and the rest. | Two to five; a campaign begins with one of its own. |
| Pictures of news | A line of text, or one picture of a procession. | Twenty-six pictures of what stands in the street, on the cards and on the page of every report. |
| Sound | One bed for a country, music by season. | Builders, beasts, harvesters; seven pieces of music that belong to one land each; two for the stage. |
| Beasts | Pigs and geese were missing. | Pigs, geese and hens, modelled like the others. |
| Dress | The same in rain and in August. | Hooded cloaks in rain and cold, straw hats in summer. |

`node tools/measure-variety.mjs` plays twelve towns for five years and counts what is said again in the same words, names and numbers
apart. In 5.2.0 that was 29 reports in 100, and one sentence came back ten times in a town. Now it is 20 in 100, and five or six times.

## What is still alike, the most worth doing first

1. **The five newest colonies speak English.** About 350 texts of Luna, Copia, Turris Libisonis, Aleria and Buthrotum have no
   translation, and Latin and Greek lack some 1,300 older ones. In French, Spanish, Italian and German the twelve older disputes were
   translated word for word and read badly.
2. **Callers.** There are 180 stories of them, but one that comes back after two years begins with the same scene. A second opening for
   each, as the disputes have, would double them.
3. **Voices.** What people say in the street is written, and only their calls are heard. A few dozen lines spoken in Latin, Greek and
   Punic by people who can would do more than any further recording of a crowd.
4. **Faces.** Everybody in the streets has one of 14 heads, and there are 22 painted portraits: six for the houses, seven for the kin,
   five for envoys, four for the rest.
5. **Behind the counters** of the shop-houses there are only five trades: potter, smith, cobbler, carpenter, fuller.
6. **The ground.** Five colonies have no measured relief yet, so their hills are guessed (`tests/relief-contracts.test.js` says which).
7. **Scenes outside the walls** can still stand among hayricks and other wayside things, and the lots of the forum keep their benches
   when an altar is put up there.
