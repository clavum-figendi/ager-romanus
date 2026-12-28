# Translations

The simulation, saves and replays hold English only. `src/localization.js` says a text in the chosen language at the moment it is shown. The English message is the key in `src/locales/{fr,de,es,it,la,el}.js`; keys stand in code-unit order, and numbered slots such as `{0}` may move.

## How a text is said

1. A message that is there word for word, also with another first letter or without its article.
2. A list of known things, or a title with its answer.
3. Templates, the most specific first, and only one whose arguments can all be said.
4. Sentence by sentence.
5. Whatever still has an English piece in it stays in English whole. A sentence is said in one language.

So a new message needs whole sentences with slots for names and figures. Do not glue words together in the source (`'s'`, `' was '`): write one message for each case.

## Where it stands

| Language | State |
| --- | --- |
| French, German | Every message. The texts below are written anew. |
| Spanish | Every message. Written anew as far as `polity/local-testimony.js`; from `polity/seal-lots.js` on they are raw machine drafts. |
| Italian | Every message, but all the texts below are raw machine drafts. |
| Latin, Greek | 1,217 messages are missing, nearly all of them from the texts below. They show in English. |

The texts in question, by source: `balance-ui.js`, `board-games.js`, `board-ui.js`, `boards/lore.js`, `hearing-ui.js`, `inquest.js`, `iudicium-ui.js`, `main.js`, `pastimes-ui.js`, `polity-ui.js`, `polity/{boldness,entries,hearing-stories,hearing-trades,hearing,inquest,iudicium,local-testimony,seal-lots,seal,walkabout}.js`, `rounds-ui.js`, `scene-exchange.js`, `seal-ui.js`, `street-rounds.js`, `survey-economy.js`, `walkabout-ui.js`.

Tone: French says “vous”, German, Spanish, Italian and Greek say “du”, “tú”, “tu” and “εσύ”. Quotation marks are « » in French, with a no-break space inside, « » without it in Spanish, Italian, Latin and Greek, and „ “ in German.

## For the changelog, when this branch is merged

* Names of offices, groups, buildings and places, dates, lists and sums are put into a sentence as that language would have them. Where a piece of a sentence has no words yet, the whole sentence stays in English instead of half of it.
* French, German, Spanish and Italian have about 420 messages that were missing. The private hearings, the bargains, the board games and the round of the forum are written anew in French and German, and the hearings and the board games in Spanish.
