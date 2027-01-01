// Contact shading: how much of the surroundings a point of an instrument sees, from the depth of the instruments alone.
// Only the instrument materials read it, so lines, arrows, the measuring plane and labels keep their exact colours.
import * as THREE from 'three';

export const SOLID = 1;                              // layer of everything that takes part
const quad = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const common = `uniform sampler2D depth; uniform vec2 size; uniform mat4 unproject; varying vec2 vUv;
  vec3 at(vec2 uv){ vec4 p = unproject * vec4(vec3(uv, textureLod(depth, uv, 0.).r) * 2. - 1., 1.); return p.xyz / p.w; }`;

export function createContact(renderer) {
  const shared = { contactMap: { value: null }, contactSize: { value: new THREE.Vector2(1, 1) }, contactOn: { value: 0 } };
  const solids = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType), generateMipmaps: false });
  const raw = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), smooth = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const flat = new THREE.MeshBasicMaterial({ colorWrite: false });
  const uniforms = { depth: { value: solids.depthTexture }, source: { value: raw.texture }, size: { value: new THREE.Vector2() }, unproject: { value: new THREE.Matrix4() }, scale: { value: 1 } };
  const pass = fragmentShader => new THREE.ShaderMaterial({ uniforms, vertexShader: quad, fragmentShader: common + fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
  const gather = pass(`uniform float scale;
    void main(){
      if (textureLod(depth, vUv, 0.).r >= 1.) { gl_FragColor = vec4(1.); return; }
      vec2 px = 1. / size; vec3 p = at(vUv), r = at(vUv + vec2(px.x, 0.)), l = at(vUv - vec2(px.x, 0.)), u = at(vUv + vec2(0., px.y)), d = at(vUv - vec2(0., px.y));
      vec3 dx = vUv.x < px.x || vUv.x < 1. - px.x && abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = vUv.y < px.y || vUv.y < 1. - px.y && abs(u.z - p.z) < abs(d.z - p.z) ? u - p : p - d, n = normalize(cross(dx, dy));
      float turn = fract(52.9829189 * fract(dot(floor(mod(gl_FragCoord.xy, 4.)), vec2(.06711056, .00583715) * 17.))) * 6.2832, sum = 0.;
      for (int i = 0; i < 12; i++) {
        float k = (float(i) + .5) / 12., a = turn + float(i) * 2.39996, reach = .46 * k;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * reach * scale / -p.z * vec2(size.y / size.x, 1.);
        if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) continue;      // nothing is known outside the picture: no false shadow along its edge
        vec3 v = at(uv) - p;
        float far = dot(v, v); sum += max(0., dot(v, n) - .012) / (far + .01) * max(0., 1. - far / .36) * .55;
      }
      gl_FragColor = vec4(vec3(clamp(1.09 - sum / 3.4, 0., 1.)), 1.);      // the first 9 % is rounding of the depth on a floor seen edge-on, not contact
    }`);
  const soften = pass(`uniform sampler2D source;
    void main(){ vec2 px = 1. / size; float here = at(vUv).z, sum = 0., weight = 1e-4;
      for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) { vec2 uv = vUv + (vec2(float(i), float(j)) + .5) * px; float w = max(0., 1. - abs(at(uv).z - here) * 6.); sum += textureLod(source, uv, 0.).r * w; weight += w; }
      gl_FragColor = vec4(vec3(weight < .01 ? 1. : sum / weight), 1.); }`);
  const scene = new THREE.Scene(), eye = new THREE.Camera(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), gather); sheet.frustumCulled = false; scene.add(sheet);
  shared.contactMap.value = smooth.texture;

  return {
    /** Let a lit material read the contact map. */
    apply(material) {
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, shared);
        const declare = 'uniform sampler2D contactMap; uniform vec2 contactSize; uniform float contactOn;\n';
        shader.fragmentShader = declare + (material.isShadowMaterial
          ? shader.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.a = max(gl_FragColor.a, contactOn * opacity * 2.2 * (1. - texture2D(contactMap, gl_FragCoord.xy / contactSize).r));\n#include <tonemapping_fragment>')
          : shader.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
            float contact = mix(1., texture2D(contactMap, gl_FragCoord.xy / contactSize).r, contactOn);
            reflectedLight.indirectDiffuse *= contact; reflectedLight.indirectSpecular *= mix(contact, 1., .25); reflectedLight.directDiffuse *= mix(1., contact, .45);`));
      };
      material.customProgramCacheKey = () => 'contact';
      return material;
    },
    resize(width, height, ratio, on) {
      shared.contactOn.value = on ? 1 : 0; shared.contactSize.value.set(Math.floor(width * ratio), Math.floor(height * ratio));
      if (on) { for (const target of [solids, raw, smooth]) target.setSize(width, height); uniforms.size.value.set(width, height); }
    },
    render(world, camera) {
      if (!shared.contactOn.value) return;
      const mask = camera.layers.mask, shadow = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate = false; camera.layers.set(SOLID); world.overrideMaterial = flat;
      renderer.setRenderTarget(solids); renderer.clear(); renderer.render(world, camera);
      world.overrideMaterial = null; camera.layers.mask = mask; renderer.shadowMap.needsUpdate = shadow;
      uniforms.unproject.value.copy(camera.projectionMatrixInverse); uniforms.scale.value = 0.5 / Math.tan(camera.fov * Math.PI / 360);
      sheet.material = gather; renderer.setRenderTarget(raw); renderer.render(scene, eye);
      sheet.material = soften; renderer.setRenderTarget(smooth); renderer.render(scene, eye);
      renderer.setRenderTarget(null);
    },
    dispose() { for (const x of [solids, solids.depthTexture, raw, smooth, flat, gather, soften, sheet.geometry]) x.dispose(); }
  };
}
