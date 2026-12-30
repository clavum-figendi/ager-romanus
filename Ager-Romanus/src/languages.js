import { latinize } from './latin-names.js';

// Read when a language is chosen: the hosted build gives each dictionary an
// address of its own, the offline page a packed block.
export const languages = {
  en: ['English'],
  fr: ['Français', () => import('./locales/fr.js')],
  es: ['Español', () => import('./locales/es.js')],
  it: ['Italiano', () => import('./locales/it.js')],
  de: ['Deutsch', () => import('./locales/de.js')],
  la: ['Latina', () => import('./locales/la.js')],
  el: ['Ελληνικά', () => import('./locales/el.js')]
};

/** What says the texts of the game: given whether things have their Latin names, a function from the English text to the one shown. */
export const english = latin => latin ? latinize : s => s;
/** The same for any language, fetched together with its dictionary. */
export async function speakerOf(code) {
  if (code === 'en') return english;
  const [{ default: words }, { translator }] = await Promise.all([languages[code][1](), import('./translator.js')]);
  return latin => translator(code, words, latin);
}

export function languageOptions(selected) {
  return Object.entries(languages).map(([code, [name]]) =>
    `<option value="${code}" lang="${code}" translate="no" ${code === selected ? 'selected' : ''}>${name}</option>`).join('');
}
