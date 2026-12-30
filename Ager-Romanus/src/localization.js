// The language of the page. Whatever text comes into it is said in that language, and all of it anew when another is chosen.
import { english } from './languages.js';

let language = 'en', speaker = english, latin = false, observer, revision = 0;
export const latinNames = () => latin || language === 'la';
export const currentLanguage = () => language;
export let translate = s => s;

const ATTRS = ['title', 'data-tip', 'data-label', 'aria-label', 'aria-description', 'aria-valuetext', 'placeholder', 'alt'];
const SKIP = 'script,style,textarea,code,pre,kbd,[translate="no"],[lang="la"]:not(html),[contenteditable="true"]';
const originals = new WeakMap();

// Store the last rendering alongside its source. A game update that replaces
// the value while a translation is visible becomes the new source.
function update(node, key, value) {
  const known = originals.get(node);
  const old = known?.get(key);
  const source = old?.rendered === value ? old.source : value;
  if (old?.rendered === value && old.revision === revision) return;
  const rendered = translate(source);
  if (source !== rendered) {
    if (!known) originals.set(node, new Map());
    originals.get(node).set(key, { source, rendered, revision });
  } else known?.delete(key);
  if (rendered === value) return;
  if (key) node.setAttribute(key, rendered);
  else {
    const parent = node.parentElement;
    if (parent.tagName === 'OPTION' && !parent.hasAttribute('value')) parent.setAttribute('value', parent.value);
    node.data = rendered;
  }
}

function visit(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentElement && !node.parentElement.closest(SKIP) && node.data.trim()) update(node, '', node.data);
  } else if (node.nodeType === Node.ELEMENT_NODE && !node.closest(SKIP)) {
    for (const key of ATTRS) if (node.hasAttribute(key)) update(node, key, node.getAttribute(key));
  }
}

function subtree(root) {
  visit(root);
  if (root.nodeType !== Node.ELEMENT_NODE || root.closest(SKIP)) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    node => node.matches?.(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) visit(n);
}

/** `say` comes from speakerOf (languages.js). */
export function setLanguage(code, say, latinPreference, root = document.body) {
  observer?.disconnect();
  revision++;
  const restore = language !== 'en' || latin;
  language = code;
  speaker = say;
  latin = !!latinPreference;
  document.documentElement.lang = language;
  translate = speaker(latinNames());
  if (restore || language !== 'en' || latin) subtree(root);
  if (language === 'en' && !latin) return;
  observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(subtree);
      else visit(record.target);
    }
  });
  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

export function setLatinNames(value) {
  setLanguage(language, speaker, value);
}
