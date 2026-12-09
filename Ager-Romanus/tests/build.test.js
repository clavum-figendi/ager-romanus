import test from 'node:test';
import assert from 'node:assert/strict';
const module=await import('../tools/build.mjs').catch(()=>({}));
test('offline bundler embeds both style and script and escapes script terminators',()=>{
 assert.equal(typeof module.assembleHTML,'function');
 const html=module.assembleHTML('<link rel="stylesheet" href="styles.css"><script type="module" src="src/main.js"></script>','body{color:red}','console.log("</script>")');
 assert.ok(html.includes('<style>body{color:red}</style>'));
 assert.ok(!html.includes('src="src/main.js"'));
 assert.ok(html.includes('<\\/script>'));
});
test('offline bundler removes expanded local import maps',()=>{
 const html=module.assembleHTML('<script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script><script type="module" src="src/main.js"></script>','','void 0');
 assert.ok(!html.includes('importmap'));assert.ok(!html.includes('./vendor/'));
});
