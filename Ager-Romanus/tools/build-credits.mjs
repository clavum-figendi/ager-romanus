// node tools/build-credits.mjs — writes CREDITS.md from the list the game itself shows (src/credits.js).
import {writeFile} from 'node:fs/promises';
import {creditsMarkdown} from '../src/credits.js';
await writeFile(new URL('../CREDITS.md',import.meta.url),creditsMarkdown());
