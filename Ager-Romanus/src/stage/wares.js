// Loads made in the street worker and welded into the same draw as their
// bearers. Coordinates are metres in the model's rest pose.
import * as THREE from 'three';
import { part, placed } from './sculpt.js';

const CLAY = '#bf764d', SLIP = '#85422e', REED = '#c39b61';
function vessel(at, bone, profile, handles, bands, fine) {
  const pieces = [], segments = fine ? 24 : 14;
  // Return the lip inwards. The dark throat closes the pot, so that even
  // when it is tipped the sky cannot be seen through its open mouth.
  const lathe = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), segments);
  const bowl = part(lathe, bone, [CLAY], at), { dye } = bowl.attributes;
  for (let i = 0; i < dye.count; i++) {
    const row = i % profile.length, k = row === profile.length - 1 ? .1 : row === profile.length - 2 ? .33 : .94 + .06 * Math.cos(row * 3);
    dye.setXYZ(i, dye.getX(i) * k, dye.getY(i) * k, dye.getZ(i) * k);
  }
  pieces.push(bowl);
  const line = (shape, hue) => pieces.push(part(shape, bone, [hue], at));
  for (const curve of handles) {
    const path = new THREE.CatmullRomCurve3(curve.map(p => new THREE.Vector3(...p)));
    line(new THREE.TubeGeometry(path, fine ? 12 : 7, .0095, fine ? 7 : 5), SLIP);
  }
  for (const [y, r, w] of bands) line(new THREE.TorusGeometry(r, w, 5, segments).rotateX(Math.PI / 2).translate(0, y, 0), SLIP);
  return pieces;
}

/** An amphora across a porter's shoulder, with a pointed toe and two upright handles. */
export function freightJar(fine) {
  const at = placed(-.182, 1.40, -.154, .383, 0, .10);
  return vessel(at, 1, [
    [0,0],[.014,0],[.026,.065],[.068,.165],[.108,.28],[.124,.36],[.12,.397],[.105,.43],[.056,.48],
    [.05,.49],[.049,.574],[.061,.586],[.065,.614],[.043,.615],[.042,.58],[0,.56]
  ], [-1, 1].map(s => [[s*.083,.44,0],[s*.098,.48,0],[s*.094,.548,0],[s*.081,.567,0],[s*.046,.569,0]]),
  [[.586,.061,.003]], fine);
}

/** A hydria has a foot, a pair of horizontal lifting handles and a vertical pouring handle. */
export function waterJar(fine) {
  const at = placed(0, 1.805, -.01);
  const sides = [-1,1].map(s => [[s*.096,.20,.057],[s*.139,.22,.05],[s*.154,.228,0],[s*.139,.22,-.05],[s*.096,.20,-.057]]);
  return [part(new THREE.TorusGeometry(.061,.022,6,18), 2, ['#cbbfa6'], placed(0,1.785,-.01,Math.PI/2)),
    ...vessel(at, 2, [
      [0,0],[.064,0],[.068,.008],[.054,.018],[.069,.047],[.097,.101],[.114,.155],[.119,.198],[.113,.228],
      [.094,.254],[.064,.277],[.056,.294],[.057,.331],[.074,.34],[.076,.35],[.055,.352],[.049,.318],[0,.302]
    ], [...sides, [[0,.25,-.089],[0,.292,-.113],[0,.344,-.101],[0,.344,-.065]]],
    [[.009,.067,.0025],[.155,.114,.0025],[.168,.116,.0018],[.294,.056,.003],[.344,.075,.003]], fine)];
}

/** Willow stakes show alternately over and under the lighter horizontal rods. */
export function marketBasket(fine) {
  const at = placed(.254, .844, .31), pieces = [];
  const add = (g, hue) => pieces.push(part(g, 1, [hue], at));
  const n = fine ? 18 : 12, rows = fine ? 12 : 7;
  const shell = new THREE.CylinderGeometry(.141,.101,.156,n * 2,rows,true).translate(0,.078,0);
  const { position } = shell.attributes;
  for (let i = 0; i < position.count; i++) {
    const k = i % (2 * n + 1), j = Math.floor(i / (2 * n + 1));
    const r = k % 2 ? 1 : (k / 2 + j) % 2 ? .975 : 1.025;
    position.setXYZ(i, position.getX(i)*r, position.getY(i), position.getZ(i)*r);
  }
  shell.computeVertexNormals();
  add(shell, '#966d40');
  add(new THREE.CylinderGeometry(.101,.10,.01,n), '#72482a');
  for (let j = 0; j <= rows; j++) {
    const rim = !j || j === rows, t = j/rows;
    add(new THREE.TorusGeometry(.102 + .04*t, rim ? .007 : .003, 4, n*2).rotateX(Math.PI/2).translate(0,.156*t,0), rim ? '#77512c' : REED);
  }
  for (const s of [-1,1]) add(new THREE.TorusGeometry(.14,.006,5,14,Math.PI).rotateY(Math.PI/2).translate(.004*s,.152,0), s > 0 ? REED : '#795331');
  // A few figs among orchard fruit. Give even a coarse basket a floor beneath them.
  add(new THREE.CylinderGeometry(.136,.13,.02,n).translate(0,.138,0), '#675033');
  for (const [x,y,z,r,hue] of [[-.074,.16,.039,.045,'#9fa555'],[.071,.15,-.032,.044,'#c3a14e'],[.048,.173,.055,.048,'#a55433'],[-.047,.17,-.064,.047,'#9c633d'],[.004,.191,-.017,.042,'#a9a454'],[-.024,.182,.072,.03,'#744348'],[.09,.185,.004,.028,'#694547']]) {
    add(new THREE.SphereGeometry(r,8,6).scale(1, r<.04 ? 1.16 : .92, 1).translate(x,y,z), hue);
    if (fine) add(new THREE.CylinderGeometry(.002,.004,.014,5).translate(x,y+r,z), '#53432c');
  }
  return pieces;
}
