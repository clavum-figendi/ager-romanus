import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {pixelDensity, printSize} from '../src/scene-scale.js';
import {treeShapes} from '../src/greenery.js';
import {TERRAIN} from '../src/terrain-media.js';

test('photographs respect aspect ratio and the texture limit on landscape, portrait and square screens', () => {
  assert.deepEqual(printSize(1920,1080,8192,false), {w:4096,h:2304});
  assert.deepEqual(printSize(360,640,4096,true), {w:1215,h:2160});
  for (const compact of [true,false]) for (const [width,height] of [[8192,8192],[1680,1050],[390,844],[3440,1440]]) {
    for (const max of [1024,8192]) {
      const {w,h} = printSize(width,height,max,compact);
      assert.ok(Math.max(w,h) <= Math.min(max,compact?2160:4096));
      assert.ok(Math.abs(w*height-h*width) <= (width+height)/2);
      assert.ok((w-.5)*(h-.5) <= (compact?3200000:9600000));
    }
  }
  assert.equal(pixelDensity(1280,720,1,'ultra'),2);
  assert.ok(pixelDensity(5120,2880,3,'ultra')**2 * 5120*2880 <= 9600001);
});

test('the source terrain sheets and opening illustration are shipped at their original resolution', () => {
  const records=JSON.parse(readFileSync(new URL('../ASSET-MANIFEST.json',import.meta.url))).assets;
  for(const file of [...Object.values(TERRAIN),'assets/landscape/ostia.webp']) {
    assert.ok(records.some(a=>a.originalLocation===file && a.redistributionPermission),file);
    const bytes=readFileSync(new URL('../'+file,import.meta.url));
    assert.equal(bytes.toString('ascii',8,16),'WEBPVP8 ');
    assert.ok((bytes.readUInt16LE(26)&16383)>=1200,file);
    assert.ok((bytes.readUInt16LE(28)&16383)>=900,file);
  }
});

test('near palms have arching paired leaflets, and roots and branches keep their untinted bark', () => {
  const shapes=treeShapes(8);
  try {
    for(const name of ['palm','pine','olive','cypress','oak','beech','fir']){
      const {position,color}=shapes[name].attributes;
      let bark=0,leaves=0,reach=0;
      for(let i=0;i<position.count;i++) {
        if(color.getW(i)===0) bark++;
        else {
          leaves++;
          reach=Math.max(reach,Math.hypot(position.getX(i),position.getZ(i)));
        }
      }
      assert.ok(bark>60 && leaves>300,name);
      if(name==='palm')assert.ok(reach>.43 && leaves>=1800);
    }
  } finally { for(const shape of Object.values(shapes))shape.dispose(); }
});
