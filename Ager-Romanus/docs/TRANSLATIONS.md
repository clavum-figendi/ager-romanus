# Translations

The simulation, saves and replays hold English only. `src/localization.js` says a text in the chosen language at the moment it is shown. The English message is the key in `src/locales/{fr,de,es,it,la,el}.js`; keys stand in code-unit order, and numbered slots such as `{0}` may move.

## How a text is said

1. A message that is there word for word, also with another first letter, without its article, or as one field of a label (“Hire guards · 40 coins”). A message that names a passage in brackets is known without the passage too, as pages show it.
2. A list of known things, or a title with its answer.
3. Templates, the most specific first, and only one whose arguments can all be said. A report of more than six sentences goes straight to the next step.
4. Sentence by sentence. Two to six sentences that have one message among them stay together.
5. Whatever still has an English piece in it stays in English whole. A sentence is said in one language.

A slot that follows a word or a stop without a space, as in `… had of your house.{1}`, may be empty. A Roman date with the Gregorian one in brackets counts as one word, so its stops end no sentence. French, Spanish and Italian prepositions join the article of what follows: write `à {0}`, `de {0}`, `in {0}`.

What stands in a slot fits into its sentence: an article that opens it is small there (“aux mains de l’armée d’Hannibal”). In German, Latin and Greek a slot can only hold the nominative, and it may hold one man or many, so say who decides after a colon: “Zustimmung: {0}”. A Greek article before a slot gives way to the one that an office brings with it: “Ο {0}” with “οι άποικοι” is “Οι άποικοι”.

So a new message needs whole sentences with slots for names and figures. Do not glue words together in the source (`'s'`, `' was '`): write one message for each case.

What fills a slot is said by itself and comes in the nominative, often with its article. The word before the slot joins with it where a language does that: “à” and “le marché” become “au marché”, “di” and “il foro” “del foro”, “bei” and “ein Speicher” “bei einem Speicher”, “in” and “30 Tage” “in 30 Tagen” (`articles` and `dative` in `src/localization.js`). Everything else, gender and number above all, is out of its reach: there use a form that needs neither, such as “Payer : {0}” or “Έργο: {0}”.

## Where it stands

Every message is there in all six languages. `npm test` fails if one is missing, has other slots than the English, or has quotation marks of another language: a new English message comes with its six translations.

| Language | State |
| --- | --- |
| French, German | Read over, the long stories written anew. |
| Spanish, Italian | The hearings, bargains, rounds and board games written anew. The rest began as machine drafts and is still being read over. |
| Latin, Greek | Complete. No native reader has gone over the Greek, and the Latin is that of a modern hand. |

These stay as they are in every language: titles of modern books and articles, a reference that stands alone (“Livy, History of Rome 27.9–10”), and the Latin names of offices, laws and days.

A text can have words in the dictionary and still come out half in English, when it is put together from pieces. The checks in the browser are the best way to find those: they show nearly every page, and whatever a page shows can be asked of `translator(code, messages)`.

Tone: French says “vous”, German, Spanish, Italian and Greek say “du”, “tú”, “tu” and “εσύ”. Quotation marks are « » in French, with a no-break space inside and another before : ; ! and ?, « » without it in Spanish, Italian, Latin and Greek, and „ “ in German.
