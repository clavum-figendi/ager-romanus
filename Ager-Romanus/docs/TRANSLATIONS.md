# Translations

The simulation, saves and replays hold English only. `src/localization.js` says a text in the chosen language at the moment it is shown. The English message is the key in `src/locales/{fr,de,es,it,la,el}.js`; keys stand in code-unit order, and numbered slots such as `{0}` may move.

## How a text is said

1. A message that is there word for word, also with another first letter, without its article, or as one field of a label (“Hire guards · 40 coins”). A message that names a passage in brackets is known without the passage too, as pages show it.
2. A list of known things, or a title with its answer.
3. Templates, the most specific first, and only one whose arguments can all be said. A report of more than six sentences goes straight to the next step.
4. Sentence by sentence. Two to six sentences that have one message among them stay together.
5. Whatever still has an English piece in it stays in English whole. A sentence is said in one language.

So a new message needs whole sentences with slots for names and figures. Do not glue words together in the source (`'s'`, `' was '`): write one message for each case.

What fills a slot is said by itself and comes in the nominative, often with its article. The word before the slot joins with it where a language does that: “à” and “le marché” become “au marché”, “di” and “il foro” “del foro”, “bei” and “ein Speicher” “bei einem Speicher”, “in” and “30 Tage” “in 30 Tagen” (`articles` and `dative` in `src/localization.js`). Everything else, gender and number above all, is out of its reach: there use a form that needs neither, such as “Payer : {0}” or “Έργο: {0}”.

## Where it stands

Every message is there in all six languages, and `tests/localization.test.js` keeps it so: a new message needs its six texts, or the test fails.

| Language | State |
| --- | --- |
| French, German | Read over, the long stories written anew. |
| Spanish, Italian | The hearings, bargains, short sales and board games written anew. The rest began as machine drafts and is still being read over. |
| Latin, Greek | Complete. No native reader has gone over the Greek, and the Latin is that of a modern hand. |

A text can have words in the dictionary and still come out half in English, when it is put together from pieces. The checks in the browser are the best way to find those: they show nearly every page, and whatever a page shows can be asked of `translator(code, messages)`.

Tone: French says “vous”, German, Spanish, Italian and Greek say “du”, “tú”, “tu” and “εσύ”. Quotation marks are « » in French, with a no-break space inside and another before : ; ! and ?, « » without it in Spanish, Italian, Latin and Greek, and „ “ in German.
