import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

export class AssetLoader {
  constructor(scene, renderer) {
    this.scene = scene;
    this.loader = new GLTFLoader();
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
    this.loader.setDRACOLoader(this.draco);
    this.ktx2 = new KTX2Loader();
    this.ktx2.setTranscoderPath(`${import.meta.env.BASE_URL}basis/`);
    this.ktx2.detectSupport(renderer);
    this.loader.setKTX2Loader(this.ktx2);
    this.cache = new Map();
    this.manifest = { assets: [] };
  }
  async loadManifest(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`Manifest HTTP ${response.status}`);
    this.manifest = await response.json();
    if (!Array.isArray(this.manifest.assets)) throw new Error('Invalid asset manifest');
  }
  async load(id) {
    if (this.cache.has(id)) return this.cache.get(id).clone(true);
    const item = this.manifest.assets.find((asset) => asset.id === id);
    if (!item) throw new Error(`Unknown asset: ${id}`);
    const model = await this.loadWithRetry(item.url, 3);
    this.cache.set(id, model.scene);
    return model.scene.clone(true);
  }
  async loadWithRetry(url, attempts) {
    let lastError;
    for (let i = 0; i < attempts; i++) {
      try {
        return await new Promise((resolve, reject) => this.loader.load(url, resolve, undefined, reject));
      } catch (error) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, 300 * (i + 1)));
      }
    }
    throw lastError;
  }
  makeArchitecturalFallback(seed = 0) {
    const group = new THREE.Group();
    const height = 13 + (seed % 5) * 3;
    const width = 10, depth = 9;
    const concrete = new THREE.MeshStandardMaterial({ color: 0x89939a, roughness: 0.82 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x24475d, metalness: 0.65, roughness: 0.22 });
    const trim = new THREE.MeshStandardMaterial({ color: 0x424d55, metalness: 0.35, roughness: 0.6 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), concrete);
    body.position.y = height / 2;
    body.castShadow = true; body.receiveShadow = true; group.add(body);
    const floorCount = Math.floor(height / 2.7);
    for (let floor = 0; floor < floorCount; floor++) {
      for (let col = 0; col < 4; col++) {
        const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 0.08), glass);
        windowMesh.position.set(-3.45 + col * 2.3, 1.7 + floor * 2.7, depth / 2 + 0.06);
        group.add(windowMesh);
      }
      const belt = new THREE.Mesh(new THREE.BoxGeometry(width + 0.15, 0.12, depth + 0.15), trim);
      belt.position.y = 0.5 + floor * 2.7;
      group.add(belt);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.5, depth + 0.5), trim);
    roof.position.y = height + 0.25; group.add(roof);
    return group;
  }
  dispose() {
    this.draco.dispose();
    this.ktx2.dispose();
  }
}
