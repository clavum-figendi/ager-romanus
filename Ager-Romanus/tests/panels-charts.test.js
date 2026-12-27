import test from 'node:test';
import assert from 'node:assert/strict';
import {chart} from '../src/panels.js';
import {renderWater} from '../src/panel-engine.js';

test('price chart clips history, handles constant prices and rounds exact ties like toFixed',()=>{
 assert.equal(chart([1]),'');
 for(const values of [[5,5],[0,3,256],Array.from({length:44},(_,i)=>(i*713)%1024)]){
  const data=values.slice(-36),lo=Math.min(...data),hi=Math.max(1,...data);
  const points=data.map((v,i)=>[
   (i*680/(data.length-1)).toFixed(1),(82-(v-lo)*64/Math.max(1,hi-lo)).toFixed(1)
  ].join(',')).join(' ');
  const html=chart(values.map((price,i)=>i%2?{price}:{value:price}));
  assert.ok(html.includes('points="'+points+'"'));
  assert.ok(html.includes('lowest '+lo/100+', highest '+hi/100+'"'));
  assert.ok(html.includes('class="hi">'+(hi/100).toFixed(2)));
 }
});

test('soil moisture polygon, line and markers share all nine coordinates',()=>{
 for(let start=0;start<=100;start++){
  const water=Array.from({length:9},(_,i)=>(i+start)%101);
  const svg=renderWater(water);
  const points=water.map((v,i)=>[i*36,68-v*.63]);
  assert.ok(svg.includes('points="0,68 '+points.join(' ')+' 288,68"'));
  assert.ok(svg.includes('points="'+points.join(' ')+'"'));
  for(const [x,y] of points)assert.ok(svg.includes('<circle cx="'+x+'" cy="'+y+'"'));
 }
});
