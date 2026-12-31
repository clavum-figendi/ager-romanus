// One light for everything that is painted rather than lit: street paving, leaves, figures. By day it is white; at night it
// is what is left of the sky, so that nothing shines beside a dark wall. Its materials share these two numbers.
import * as THREE from 'three';

export const hourTint = { value: new THREE.Color(1, 1, 1) };
/** Where the sun stands, for the surfaces that shade themselves. */
export const sunDirection = { value: new THREE.Vector3(-.93, 1.25, .32).normalize() };
const under = source => {
  const at = source.includes('#include <tonemapping_fragment>') ? '#include <tonemapping_fragment>' : '#include <colorspace_fragment>';
  return `uniform vec3 hourTint;\n${source.replace(at, `gl_FragColor.rgb*=hourTint;\n${at}`)}`;
};
/** Puts a painted material under the light of the hour. */
export function underHour(material) {
  if (material.isShaderMaterial) { material.uniforms.hourTint = hourTint; material.fragmentShader = under(material.fragmentShader); return material; }
  material.onBeforeCompile = shader => { shader.uniforms.hourTint = hourTint; shader.fragmentShader = under(shader.fragmentShader); }; return material;
}
const tint = hourTint.value.clone(), sun = sunDirection.value.clone();
/** Does `work` in the light of an afternoon, whatever the hour: miniatures are drawn once and kept. */
export function byDay(work) {
  const now = [hourTint.value.clone(), sunDirection.value.clone()]; hourTint.value.copy(tint); sunDirection.value.copy(sun);
  try { return work(); } finally { hourTint.value.copy(now[0]); sunDirection.value.copy(now[1]); }
}
