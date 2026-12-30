import * as THREE from 'three';
import './style.css';
import { AssetLoader } from './systems/asset-loader.js';
import { WorldStreamer } from './systems/world-streamer.js';
import { PlayerController } from './systems/player-controller.js';
import { VehicleSystem } from './systems/vehicle-system.js';
import { FactionStore } from './systems/factions.js';
import { AdminConsole } from './systems/admin-console.js';

const app = document.querySelector('#app');
const loading = document.querySelector('#loading');
const status = document.querySelector('#status');
const fpsLabel = document.querySelector('#fps');
const recovery = document.querySelector('#recovery');
const recoveryMessage = document.querySelector('#recovery-message');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ab6c9);
scene.fog = new THREE.FogExp2(0x9ab6c9, 0.0018);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 900);
camera.position.set(0, 5, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
app.prepend(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xdcecff, 0x34404b, 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffedcf, 2.1);
sun.position.set(-80, 120, 45);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -90;
sun.shadow.camera.right = 90;
sun.shadow.camera.top = 90;
sun.shadow.camera.bottom = -90;
sun.shadow.bias = -0.00015;
sun.shadow.normalBias = 0.025;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(700, 700),
  new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: 0.94, metalness: 0.02 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const assets = new AssetLoader(scene, renderer);
const streamer = new WorldStreamer(scene, assets);
const factions = new FactionStore();
const player = new PlayerController(scene, camera, renderer.domElement);
const vehicles = new VehicleSystem(scene, player);
const admin = new AdminConsole(factions, vehicles, document.querySelector('#admin-log'));

let running = true;
let frameCount = 0;
let lastFpsTime = performance.now();
let cameraMode = 0;

function setStatus(value) { status.textContent = value; }

async function boot() {
  try {
    setStatus('LOADING ASSETS');
    await assets.loadManifest(`${import.meta.env.BASE_URL}assets/processed/assets.manifest.json`);
    await streamer.loadAround(player.position);
    setStatus('CITY READY');
  } catch (error) {
    console.error('Boot fallback:', error);
    setStatus('SAFE FALLBACK WORLD');
    streamer.buildFallbackDistrict();
  } finally {
    loading.style.display = 'none';
  }
}

renderer.domElement.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  running = false;
  recovery.hidden = false;
  recoveryMessage.textContent = 'Graphics context lost. Rendering paused; reload is available.';
  setStatus('GRAPHICS LOST');
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  recoveryMessage.textContent = 'Graphics context restored. Reload the scene if objects are missing.';
  setStatus('GRAPHICS RESTORED');
  running = true;
});
document.querySelector('#reload-scene').addEventListener('click', () => location.reload());

function bindControls() {
  const stick = document.querySelector('#stick');
  const knob = document.querySelector('#stick-knob');
  let activePointer = null;
  const updateStick = (event) => {
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = event.clientX - cx, dy = event.clientY - cy;
    const max = rect.width * 0.34;
    const len = Math.hypot(dx, dy) || 1;
    if (len > max) { dx = dx / len * max; dy = dy / len * max; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    player.setMoveInput(dx / max, -dy / max);
  };
  stick.addEventListener('pointerdown', (e) => { activePointer = e.pointerId; stick.setPointerCapture(e.pointerId); updateStick(e); });
  stick.addEventListener('pointermove', (e) => { if (activePointer === e.pointerId) updateStick(e); });
  const endStick = () => { activePointer = null; knob.style.transform = ''; player.setMoveInput(0, 0); };
  stick.addEventListener('pointerup', endStick);
  stick.addEventListener('pointercancel', endStick);

  let cameraPointer = null, lastX = 0, lastY = 0;
  renderer.domElement.addEventListener('pointerdown', (e) => { if (e.clientX > innerWidth * 0.35) { cameraPointer = e.pointerId; lastX = e.clientX; lastY = e.clientY; } });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (cameraPointer !== e.pointerId) return;
    player.orbitCamera((e.clientX - lastX) * 0.006, (e.clientY - lastY) * 0.004);
    lastX = e.clientX; lastY = e.clientY;
  });
  const endCamera = () => { cameraPointer = null; };
  renderer.domElement.addEventListener('pointerup', endCamera);
  renderer.domElement.addEventListener('pointercancel', endCamera);

  document.querySelectorAll('[data-action]').forEach((button) => {
    const action = button.dataset.action;
    const down = () => {
      if (action === 'run') player.setRunning(true);
      if (action === 'brake') vehicles.setBrake(true);
      if (action === 'siren') vehicles.toggleSiren();
    };
    const up = () => {
      if (action === 'run') player.setRunning(false);
      if (action === 'brake') vehicles.setBrake(false);
    };
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('click', () => {
      if (action === 'jump') player.jump();
      if (action === 'enter') vehicles.toggleEnterExit();
      if (action === 'camera') { cameraMode = (cameraMode + 1) % 2; player.setCameraMode(cameraMode); }
      if (action === 'admin') document.querySelector('#admin-panel').hidden = !document.querySelector('#admin-panel').hidden;
    });
  });
  document.querySelector('#send-command').addEventListener('click', () => admin.execute(document.querySelector('#command').value));
}

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (running) {
    player.update(dt);
    vehicles.update(dt);
    streamer.update(player.position);
    renderer.render(scene, camera);
  }
  frameCount++;
  const now = performance.now();
  if (now - lastFpsTime > 1000) {
    fpsLabel.textContent = `${Math.round(frameCount * 1000 / (now - lastFpsTime))} FPS`;
    frameCount = 0;
    lastFpsTime = now;
  }
}
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
bindControls();
boot();
animate();
