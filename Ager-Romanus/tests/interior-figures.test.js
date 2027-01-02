import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene } from 'three';
import { createFigures } from '../src/interior-figures.js';
import { headGeometry, blink } from '../src/stage/face-mesh.js';

test('a petitioner follows the same route at low frame rates and can leave without animation', () => {
  const guest = {id:'guest', x:0, z:5, turn:0, dress:'toga', act:'wait'};
  for (const step of [.05, 2, Infinity]) {
    const scene = new Scene(), people = createFigures(scene);
    people.set([guest]);
    people.set([], [[0,5],[1,5],[1,1]]);
    assert.equal(people.near(0,5),null);
    if (Number.isFinite(step)) {
      for (let i=0;i<2/step;i++) people.update(i*step,step);
      assert.equal(scene.children[0].position.x,1);
      assert.equal(scene.children[0].position.z,3.5);
    }
    people.update(4,Number.isFinite(step) ? 2 : Infinity);
    assert.equal(people.count,0);
    assert.equal(scene.children.length,0);
    people.dispose();
  }
});

test('all six heads keep UVs in their own portrait cell and reverse the blink', () => {
  for (let n=0;n<6;n++) {
    for (const close of [false,true]) {
      const g = headGeometry(n,close);
      const {uv,position,normal} = g.attributes;
      assert.ok(position.array.every(Number.isFinite));
      assert.ok(normal.array.every(Number.isFinite));
      const original=uv.array.slice();
      blink(g,1);
      if (close) assert.notDeepEqual(uv.array,original);
      for (let i=0;i<uv.count;i++) {
        assert.equal(Math.floor(uv.getX(i)*3),n%3);
        assert.equal(Math.floor((1-uv.getY(i))*2),Math.floor(n/3));
      }
      blink(g,0);
      assert.deepEqual(uv.array,original);
      g.dispose();
    }
  }
});

test('a crouching child gathers the tunic over the knees and releases it on standing',()=>{
  const scene=new Scene(), people=createFigures(scene);
  const child={id:'child',role:'child',age:5,x:0,z:0,turn:0,act:'play'};
  try {
    people.set([child,{...child,id:'other',act:'wait',x:1}]);
    const [squatting,standing]=scene.children.map(g=>g.children[0].geometry.attributes.tie.array);
    assert.notDeepEqual(squatting,standing);
    people.set([],[[0,3]]);
    assert.deepEqual(squatting,standing);
  } finally { people.dispose(); }
});
