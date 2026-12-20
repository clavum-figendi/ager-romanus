import {readFile,writeFile} from 'node:fs/promises';

export async function syncHinterlandStyles() {
  const css = await readFile(new URL('../src/hinterland.css',import.meta.url),'utf8');
  const target = new URL('../src/hinterland-styles.js',import.meta.url);
  const body = css.replace(/^\/\*[^]*?\*\//,'').trim();
  const module = `// Generated from hinterland.css by tools/hinterland-styles.mjs during build.
export const hinterlandCSS = ${JSON.stringify(body)};
function installHinterlandStyles(){if(typeof document==='undefined'||document.getElementById('hinterland-rich-styles'))return;const style=document.createElement('style');style.id='hinterland-rich-styles';style.textContent=hinterlandCSS;document.head.append(style);}
installHinterlandStyles();
`;
  const current = await readFile(target,'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (module !== current) await writeFile(target,module);
}
