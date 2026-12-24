import * as THREE from 'three';
import type { Quality } from '@/lib/quality';

/**
 * Everything "lens" in a single full-screen pass: depth of field, bloom from the
 * mip chain, heat shimmer and a soft vignette. Skipped entirely on the low tier.
 */
export class Effects {
  private target: THREE.WebGLRenderTarget;
  private quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private size = new THREE.Vector2();

  constructor(q: Quality) {
    this.target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType, samples: 2, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    });
    this.target.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.target.texture }, tDepth: { value: this.target.depthTexture },
        uRes: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 100 },
        uFocus: { value: 10 }, uBlur: { value: 1 }, uHeat: { value: 0 }, uTime: { value: 0 },
      },
      defines: { TAPS: q.taps },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor, tDepth; uniform vec2 uRes; uniform float uNear, uFar, uFocus, uBlur, uHeat, uTime;
        varying vec2 vUv;
        float dist(vec2 uv) { float z = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - z * (uFar - uNear)); }
        float coc(float d) { return clamp((1.0 - uFocus / d) * uBlur * 1.9, -0.55, 1.0); }
        void main() {
          vec2 uv = vUv;
          if (uHeat > 0.001) {
            float up = smoothstep(0.1, 0.5, uv.y) * smoothstep(1.0, 0.6, uv.y);
            float w = sin(uv.y * 58.0 - uTime * 5.2 + sin(uv.x * 23.0 + uTime) * 1.7) + 0.6 * sin(uv.y * 131.0 - uTime * 8.7 + uv.x * 31.0);
            uv.x += w * 0.00085 * uHeat * up;
            uv.y += w * 0.0004 * uHeat * up;
          }
          #if TAPS == 0
          vec3 col = texture2D(tColor, uv).rgb;
          #else
          float R = uRes.y * 0.0125;
          float d0 = dist(uv);
          float c0 = abs(coc(d0));
          vec3 sum = texture2D(tColor, uv).rgb;
          float tot = 1.0;
          float ang = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283;
          for (int i = 0; i < TAPS; i++) {
            float r = sqrt((float(i) + 0.5) / float(TAPS));
            float a = float(i) * 2.39996 + ang;
            vec2 o = uv + vec2(cos(a), sin(a)) * r * R / uRes;
            float d = dist(o);
            float c = abs(coc(d));
            if (d > d0) c = min(c, c0 * 1.6);
            float w = smoothstep(r - 0.12, r + 0.12, c);
            sum += mix(sum / tot, textureLod(tColor, o, c * 1.4).rgb, w);
            tot += 1.0;
          }
          vec3 col = sum / tot;
          vec3 glow = vec3(0.0);
          for (int k = 0; k < 4; k++) {
            float lod = 3.0 + float(k);
            vec2 px = exp2(lod) * 0.5 / uRes;
            vec3 b = textureLod(tColor, uv + px, lod).rgb + textureLod(tColor, uv - px, lod).rgb
                   + textureLod(tColor, uv + vec2(px.x, -px.y), lod).rgb + textureLod(tColor, uv + vec2(-px.x, px.y), lod).rgb;
            glow += max(b * 0.25 - 0.95, 0.0);
          }
          col += glow * 0.09;
          #endif
          vec2 v = vUv - 0.5;
          col *= 1.0 - dot(v, v) * 0.34;
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, focus: number, blur: number, heat: number, t: number) {
    gl.getDrawingBufferSize(this.size);
    const w = Math.max(1, this.size.x);
    const h = Math.max(1, this.size.y);
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
    const u = this.quad.material.uniforms;
    u.uRes.value.set(w, h);
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    u.uFocus.value = focus;
    u.uBlur.value = blur;
    u.uHeat.value = heat;
    u.uTime.value = t;
    gl.setRenderTarget(this.target);
    gl.render(scene, camera);
    gl.setRenderTarget(null);
    gl.render(this.scene, this.cam);
  }

  /** Keep the pass, lose the cost. Rendering straight to screen instead would rebuild every scene shader. */
  simplify() {
    const m = this.quad.material;
    m.defines.TAPS = 0;
    m.needsUpdate = true;
    this.target.texture.generateMipmaps = false;
    this.target.texture.minFilter = THREE.LinearFilter;
    this.target.dispose();
  }

  /** Compile scene shaders for this target, not for the screen. */
  get buffer() {
    return this.target;
  }

  dispose() {
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
