// One light for everything that is painted rather than lit: street paving, leaves, smoke. By day it is white; at night it
// is what is left of the sky, so that nothing shines beside a dark wall.
import * as THREE from 'three';

export const hourTint = { value: new THREE.Color(1, 1, 1) };
const under = source => {
  const at = source.includes('#include <tonemapping_fragment>') ? '#include <tonemapping_fragment>' : '#include <colorspace_fragment>';
  return `uniform vec3 hourTint;\n${source.replace(at, `gl_FragColor.rgb*=hourTint;\n${at}`)}`;
};
/** Puts a painted material under the light of the hour. */
export function underHour(material) {
  if (material.isShaderMaterial) { material.uniforms.hourTint = hourTint; material.fragmentShader = under(material.fragmentShader); return material; }
  material.onBeforeCompile = shader => { shader.uniforms.hourTint = hourTint; shader.fragmentShader = under(shader.fragmentShader); }; return material;
}
