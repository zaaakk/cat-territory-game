import * as THREE from 'three';

export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();

  // Gray fog for performance (hides distant geometry)
  scene.background = new THREE.Color(0x9999aa);
  scene.fog = new THREE.Fog(0x9999aa, 30, 120);

  return scene;
}

export function createRenderer(): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(1); // Force pixel ratio 1 for performance
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap; // Faster shadows

  return renderer;
}

export function createLighting(scene: THREE.Scene): void {
  // Ambient light for base illumination
  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambient);

  // Main directional light (sun) - optimized shadows
  const sun = new THREE.DirectionalLight(0xfff5e6, 1.2);
  sun.position.set(50, 100, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 512;
  sun.shadow.mapSize.height = 512;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 100;
  sun.shadow.camera.left = -40;
  sun.shadow.camera.right = 40;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -40;
  scene.add(sun);

  // Hemisphere light for sky/ground color variation
  const hemi = new THREE.HemisphereLight(0x87CEEB, 0x556b2f, 0.3);
  scene.add(hemi);
}
