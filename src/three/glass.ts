import { Matrix3, Matrix4, Mesh, ShaderMaterial, Vector3, type DataTexture } from 'three';
import { gemFrag, gemVert } from './crystal-shaders';
import type { Solid } from './gem';

/** A see-through piece of crystal that can be moved, turned, resized and faded. */
export function glass(shape: Solid, back: DataTexture) {
  const u = {
    uBack: { value: back }, uPlanes: { value: shape.uniforms }, uCount: { value: shape.count }, uRot: { value: new Matrix3() },
    uCentre: { value: new Vector3() }, uSize: { value: 1 }, uAspect: { value: 1 }, uFlash: { value: 0 }, uTime: { value: 0 }, uOpacity: { value: 1 },
  };
  const mesh = new Mesh(shape.geometry, new ShaderMaterial({
    vertexShader: gemVert,
    fragmentShader: 'uniform float uOpacity;\n' + gemFrag.replace('gl_FragColor = vec4(c, 1.0);', 'gl_FragColor = vec4(c, uOpacity);\n  #include <colorspace_fragment>'),
    defines: { BOUNCES: 5 }, uniforms: u, transparent: true,
  }));
  mesh.frustumCulled = false;
  const m4 = new Matrix4();
  /** Call after moving the mesh, so the light inside follows. */
  const sync = (size: number) => {
    mesh.scale.setScalar(size);
    u.uSize.value = size;
    u.uCentre.value.copy(mesh.position);
    u.uRot.value.setFromMatrix4(m4.makeRotationFromQuaternion(mesh.quaternion));
  };
  return { mesh, u, sync };
}