// Literal imports let the offline build embed all six dictionaries. The hosted
// build gives each dictionary its own content-addressed URL.
export const languages = {
  en: ['English', () => ({ default: {} })],
  fr: ['Français', () => import('./locales/fr.js')],
  es: ['Español', () => import('./locales/es.js')],
  it: ['Italiano', () => import('./locales/it.js')],
  de: ['Deutsch', () => import('./locales/de.js')],
  la: ['Latina', () => import('./locales/la.js')],
  el: ['Ελληνικά', () => import('./locales/el.js')]
};

export function languageOptions(selected) {
  return Object.entries(languages).map(([code, [name]]) =>
    `<option value="${code}" lang="${code}" translate="no" ${code === selected ? 'selected' : ''}>${name}</option>`).join('');
}
