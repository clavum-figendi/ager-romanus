# Translations

The simulation, saves and replays hold English only. `src/translator.js` says a text in the chosen language at the moment it is shown, and the page fetches it together with a dictionary. The English message is the key in `src/locales/{fr,de,es,it,la,el}.js`; keys stand in code-unit order, and numbered slots such as `{0}` may move.

## How a text is said

1. A message that is there word for word, also with another first letter, without its article, or as one field of a label (“Hire guards · 40 coins”). A message that names a passage in brackets is known without the passage too, as pages show it.
2. A list of known things, or a title with its answer.
3. Templates, the most specific first, and only one whose arguments can all be said. A report of more than six sentences goes straight to the next step.
4. Sentence by sentence. Two to six sentences that have one message among them stay together.
5. Whatever still has an English piece in it stays in English whole. A sentence is said in one language.

A slot that follows a word or a stop without a space, as in `… had of your house.{1}`, may be empty. A Roman date with the Gregorian one in brackets counts as one word, so its stops end no sentence. What fills a slot is in the nominative, with its article if it has one.

[`src/inflection.js`](../src/inflection.js) puts it into the case that the word before the slot asks for, and lowers its article inside a sentence. So write the bare word:

| Language | Write | It becomes |
|---|---|---|
| French, Spanish, Italian | `à {0}`, `de {0}`, `in {0}` | “au conseil”, “d’Herennius”, “del consejo”, “nella curia” |
| German | `von {0}`, `mit {0}`, `für {0}`, `mit den {0}` | “vom Rat”, “mit dem römischen Senat”, “mit den Siedlern” |
| Greek | `ο {0}`, `του {0}`, `στον {0}`, `για {0}` | “η Valeria”, “του ταμία”, “στους αποίκους” |
| Latin | `ex {0}`, `cum {0}`, `ad {0}` | “ex Marruvio”, “cum Gaio Valerio”, “ad Marsos” |

Only article, adjectives and noun change. A name in Latin letters changes only in Latin, and what stands in quotation marks never does. Prepositions that take two cases, such as German “in” and “auf”, are left alone: word the message so that the nominative fits, for example with a colon. The same goes for two slots under one Latin preposition, because only the first follows it.

So a new message needs whole sentences with slots for names and figures. Do not glue words together in the source (`'s'`, `' was '`): write one message for each case.

## Where it stands

All six languages have every message, written as sentences of their own; `npm test` fails if one is missing, has other slots than the English, or has quotation marks of another language. A new English message therefore comes with its six translations.

These stay as they are in every language: titles of modern books and articles, a reference that stands alone (“Livy, History of Rome 27.9–10”), and the Latin names of offices, laws and days.

Tone: French says “vous”, German, Spanish, Italian and Greek say “du”, “tú”, “tu” and “εσύ”. Quotation marks are « » in French, with a no-break space inside, « » without it in Spanish, Italian, Latin and Greek, and „ “ in German.
