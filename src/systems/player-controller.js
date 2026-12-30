import * as THREE from 'three';

export class PlayerController {
  constructor(scene, camera, canvas) {
    this.scene = scene; this.camera = camera; this.canvas = canvas;
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3();
    this.input = new THREE.Vector2();
    this.running = false; this.grounded = true; this.cameraYaw = 0; this.cameraPitch = 0.22; this.cameraMode = 0;
    const material = new THREE.MeshStandardMaterial({ color: 0x263d50, roughness: 0.8 });
    this.body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.8, 5, 8), material);
    torso.position.y = 1.15; torso.castShadow = true; this.body.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), new THREE.MeshStandardMaterial({ color: 0xc89d7a }));
    head.position.y = 1.95; head.castShadow = true; this.body.add(head);
    scene.add(this.body);
  }
  setMoveInput(x, y) { this.input.set(x, y); }
  setRunning(value) { this.running = value; }
  jump() { if (this.grounded) { this.velocity.y = 6.2; this.grounded = false; } }
  orbitCamera(dx, dy) { this.cameraYaw -= dx; this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy, -0.1, 0.85); }
  setCameraMode(mode) { this.cameraMode = mode; }
  update(dt) {
    const speed = this.running ? 7.0 : 3.8;
    const direction = new THREE.Vector3(this.input.x, 0, -this.input.y);
    direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraYaw);
    if (direction.lengthSq() > 0.001) {
      direction.normalize();
      this.velocity.x = THREE.MathUtils.damp(this.velocity.x, direction.x * speed, 9, dt);
      this.velocity.z = THREE.MathUtils.damp(this.velocity.z, direction.z * speed, 9, dt);
      this.body.rotation.y = Math.atan2(direction.x, direction.z);
    } else {
      this.velocity.x = THREE.MathUtils.damp(this.velocity.x, 0, 8, dt);
      this.velocity.z = THREE.MathUtils.damp(this.velocity.z, 0, 8, dt);
    }
    this.velocity.y -= 16 * dt;
    this.position.addScaledVector(this.velocity, dt);
    if (this.position.y < 0) { this.position.y = 0; this.velocity.y = 0; this.grounded = true; }
    this.body.position.copy(this.position);
    const distance = this.cameraMode ? 0.25 : 7.5;
    const target = this.position.clone().add(new THREE.Vector3(0, 1.45, 0));
    const offset = new THREE.Vector3(Math.sin(this.cameraYaw) * distance, 2.4 + this.cameraPitch * 3, Math.cos(this.cameraYaw) * distance);
    const desired = target.clone().add(offset);
    const ray = new THREE.Raycaster(target, desired.clone().sub(target).normalize(), 0, distance);
    const hits = ray.intersectObjects(this.scene.children, true).filter(hit => hit.object !== this.body);
    if (hits.length) desired.copy(target).addScaledVector(desired.clone().sub(target).normalize(), Math.max(0.6, hits[0].distance - 0.35));
    this.camera.position.lerp(desired, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(target);
  }
}
