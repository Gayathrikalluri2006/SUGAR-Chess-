import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vWorld;

  vec3 spectrum(float h) {
    return 0.5 + 0.5 * cos(6.28318 * (h + vec3(0.0, 0.33, 0.67)));
  }

  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.0);
    float scan = smoothstep(0.35, 0.65, sin(vWorld.y * 42.0 - uTime * 3.0) * 0.5 + 0.5) * 0.3;
    float flicker = 0.92 + 0.08 * sin(uTime * 17.0 + vWorld.x * 3.0);
    vec3 iri = spectrum(fres * 0.9 + vWorld.y * 0.35 + uTime * 0.08);
    vec3 col = mix(uColorA, uColorB, fres);
    col = mix(col, iri, 0.4 * fres + 0.12);
    float alpha = clamp(0.28 + fres * 0.9 + scan, 0.0, 1.0);
    gl_FragColor = vec4(col * uIntensity * (0.55 + fres * 1.7 + scan) * flicker, alpha);
  }
`

export function createHoloMaterial(colorA: string, colorB: string, intensity = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uIntensity: { value: intensity },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}
