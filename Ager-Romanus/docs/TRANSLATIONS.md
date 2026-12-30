# Translations

The simulation, saves and replays hold English only. `src/localization.js` says a text in the chosen language at the moment it is shown. The English message is the key in `src/locales/{fr,de,es,it,la,el}.js`; keys stand in code-unit order, and numbered slots such as `{0}` may move.

## How a text is said

1. A message that is there word for word, also with another first letter, without its article, or as one field of a label (“Hire guards · 40 coins”). A message that names a passage in brackets is known without the passage too, as pages show it.
2. A list of known things, or a title with its answer.
3. Templates, the most specific first, and only one whose arguments can all be said. A report of more than six sentences goes straight to the next step.
4. Sentence by sentence. Two to six sentences that have one message among them stay together.
5. Whatever still has an English piece in it stays in English whole. A sentence is said in one language.

What stands in a slot fits into its sentence: an article that opens it is small there (“aux mains de l’armée d’Hannibal”), and French, Spanish and Italian “à, de, a, di, da, su” before a slot run together with it. In German, Latin and Greek a slot can only hold the nominative, so say who decides after a colon: “es entscheidet: {0}”.

A Roman date with the Gregorian one in brackets is one piece: “a.d. VI Id. Apr. (5 April)” goes into a slot whole.

So a new message needs whole sentences with slots for names and figures. Do not glue words together in the source (`'s'`, `' was '`): write one message for each case.

## Where it stands

| Language | State |
| --- | --- |
| French, German | Every message. The texts below are written anew. |
| Spanish | Every message. Written anew as far as `polity/local-testimony.js`; from `polity/seal-lots.js` on they are raw machine drafts. |
| Italian | Every message, but all the texts below are raw machine drafts. |
| Latin, Greek | 1,254 and 1,185 messages are missing, most of them from the texts below, the others notes to the plays and roads. They show in English. |
| All six | The texts of Luna, Copia, Aleria, Turris Libisonis and Buthrotum, about 470 sentences, show in English. |

The texts in question, by source: `balance-ui.js`, `board-games.js`, `board-ui.js`, `boards/lore.js`, `hearing-ui.js`, `inquest.js`, `iudicium-ui.js`, `main.js`, `pastimes-ui.js`, `polity-ui.js`, `polity/{boldness,entries,hearing-stories,hearing-trades,hearing,inquest,iudicium,local-testimony,seal-lots,seal,walkabout}.js`, `rounds-ui.js`, `scene-exchange.js`, `seal-ui.js`, `street-rounds.js`, `survey-economy.js`, `walkabout-ui.js`.

Tone: French says “vous”, German, Spanish, Italian and Greek say “du”, “tú”, “tu” and “εσύ”. Quotation marks are « » in French, with a no-break space inside, « » without it in Spanish, Italian, Latin and Greek, and „ “ in German.
