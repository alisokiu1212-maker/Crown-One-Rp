import * as THREE from 'three';

export class VehicleSystem {
  constructor(scene, player) {
    this.scene = scene; this.player = player; this.vehicle = null; this.speed = 0; this.braking = false; this.sirenOn = false;
  }
  spawn(type = 'sport') {
    if (this.vehicle) this.scene.remove(this.vehicle.group);
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: type === 'police' ? 0x182b3d : type === 'army' ? 0x536348 : type === 'ambulance' ? 0xe8e9e6 : 0x9c2632, metalness: 0.45, roughness: 0.32 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 4.3), bodyMat);
    body.position.y = 0.85; body.castShadow = true; group.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 2.0), new THREE.MeshStandardMaterial({ color: 0x294b5d, metalness: 0.5, roughness: 0.18 }));
    cabin.position.set(0, 1.48, -0.2); group.add(cabin);
    const wheels = [];
    for (const x of [-1, 1]) for (const z of [-1.35, 1.35]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.25, 20), new THREE.MeshStandardMaterial({ color: 0x111315, roughness: 0.9 }));
      wheel.rotation.z = Math.PI / 2; wheel.position.set(x * 1.05, 0.43, z); group.add(wheel); wheels.push(wheel);
    }
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xff2929 });
    const siren = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.25), lightMat);
    siren.position.set(0, 1.9, -0.2); group.add(siren);
    group.position.copy(this.player.position).add(new THREE.Vector3(3, 0, 0));
    this.scene.add(group);
    this.vehicle = { group, wheels, siren, type };
    this.speed = 0;
  }
  setBrake(value) { this.braking = value; }
  toggleSiren() { if (this.vehicle && ['police', 'ambulance'].includes(this.vehicle.type)) this.sirenOn = !this.sirenOn; }
  toggleEnterExit() {
    if (!this.vehicle) { this.spawn('sport'); return; }
    this.vehicle.group.visible = !this.vehicle.group.visible;
    this.player.body.visible = !this.vehicle.group.visible;
  }
  update(dt) {
    if (!this.vehicle) return;
    const target = this.braking ? 0 : 10;
    this.speed = THREE.MathUtils.damp(this.speed, target, this.braking ? 7 : 1.2, dt);
    this.vehicle.group.position.z -= this.speed * dt * 0.12;
    for (const wheel of this.vehicle.wheels) wheel.rotation.x += this.speed * dt * 0.8;
    this.vehicle.siren.visible = this.sirenOn && Math.floor(performance.now() / 250) % 2 === 0;
  }
}
