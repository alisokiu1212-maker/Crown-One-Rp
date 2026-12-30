import * as THREE from 'three';

export class WorldStreamer {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.loaded = new Map();
    this.chunkSize = 120;
    this.radius = 1;
    this.lastCenter = '';
  }
  key(x, z) { return `${x}:${z}`; }
  async loadAround(position) {
    const cx = Math.floor(position.x / this.chunkSize);
    const cz = Math.floor(position.z / this.chunkSize);
    const center = this.key(cx, cz);
    if (center === this.lastCenter) return;
    this.lastCenter = center;
    const wanted = new Set();
    for (let x = cx - this.radius; x <= cx + this.radius; x++) {
      for (let z = cz - this.radius; z <= cz + this.radius; z++) {
        const key = this.key(x, z); wanted.add(key);
        if (!this.loaded.has(key)) this.buildChunk(x, z);
      }
    }
    for (const [key, group] of this.loaded) {
      if (!wanted.has(key)) { this.scene.remove(group); this.loaded.delete(key); }
    }
  }
  buildChunk(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx * this.chunkSize, 0, cz * this.chunkSize);
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x252c32, roughness: 0.95 });
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x9a9b98, roughness: 0.9 });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(this.chunkSize, 18), roadMat);
    road.rotation.x = -Math.PI / 2; road.position.y = 0.025; road.receiveShadow = true; group.add(road);
    for (const side of [-1, 1]) {
      const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(this.chunkSize, 0.22, 4), sidewalkMat);
      sidewalk.position.set(0, 0.11, side * 11); sidewalk.receiveShadow = true; group.add(sidewalk);
    }
    const buildingAssets = this.assets.manifest.assets.filter((asset) => asset.category === 'building');
    for (let i = 0; i < 4; i++) {
      const position = new THREE.Vector3(-42 + i * 28, 0, (i % 2 ? -1 : 1) * 30);
      const fallback = this.assets.makeArchitecturalFallback(Math.abs(cx * 7 + cz * 11 + i));
      fallback.position.copy(position);
      group.add(fallback);
      if (buildingAssets[i]) this.replaceFallbackWhenReady(group, fallback, buildingAssets[i].id, position);
    }
    this.scene.add(group);
    this.loaded.set(this.key(cx, cz), group);
  }
  async replaceFallbackWhenReady(parent, fallback, assetId, position) {
    try {
      const model = await this.assets.load(assetId);
      if (!parent.parent) return;
      model.position.copy(position);
      model.traverse((node) => {
        if (node.isMesh) {
          node.castShadow = true;
          node.receiveShadow = true;
          if (node.material) {
            const materials = Array.isArray(node.material) ? node.material : [node.material];
            for (const material of materials) {
              if (material.isMeshStandardMaterial || material.isMeshPhysicalMaterial) {
                material.roughness = material.roughness ?? 0.8;
                material.needsUpdate = true;
              }
            }
          }
        }
      });
      parent.remove(fallback);
      parent.add(model);
    } catch (error) {
      console.warn(`Asset ${assetId} failed; architectural fallback retained.`, error);
    }
  }
  buildFallbackDistrict() { this.buildChunk(0, 0); }
  update(position) { this.loadAround(position).catch((error) => console.error('Chunk stream error', error)); }
}
