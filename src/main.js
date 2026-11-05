import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { computeOrbitalTelemetry, formatMET } from './physics/orbitalMechanics.js';
import { createPlanetSystem } from './scene/createPlanet.js';
import { createSatelliteSystem } from './scene/createSatellite.js';
import { createOrbitSystem } from './scene/createOrbitSystem.js';

// ============================================================================
// 1. MISSION SIMULATION STATE (Initialized from legacy main.cpp defaults)
// ============================================================================
const simState = {
  anomalyDeg: 42.0,         // Sudut orbit (angle in main.cpp, positioned in illuminated upper-right quadrant)
  orbitRadiusRe: 2.0,       // Radius orbit (orbitRadius = 2.0f in main.cpp)
  inclinationDeg: 28.5,     // Orbital inclination angle (deg)
  speedMultiplier: 1.0,     // Kecepatan rotasi (rotationSpeed = 1.0f in main.cpp)
  baseAngularDegPerSec: 24, // Base angular rate at 1.0x speed
  earthRotationRad: 0.0,
  elapsedMissionSec: 0.0,
  paused: false,
  vizMode: 'pbr',           // 'pbr' | 'wireframe'
  cameraLock: 'earth'       // 'earth' | 'satellite'
};

// ============================================================================
// 2. THREE.JS WEBGL2 SCENE, CAMERA, & ORBITCONTROLS SETUP
// ============================================================================
const canvas = document.getElementById('satlab-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x050508, 1.0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();

const DEFAULT_CAM_POS = new THREE.Vector3(3.15, 2.05, 4.15);
const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.05,
  200
);
camera.position.copy(DEFAULT_CAM_POS);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 1.45;
controls.maxDistance = 16.0;
controls.target.set(0, 0, 0);

// ============================================================================
// 3. LIGHTING & DEEP-VOID ASTROMETRIC STARFIELD
// ============================================================================
const ambientLight = new THREE.AmbientLight(0x94a3b8, 0.55);
scene.add(ambientLight);

// Solar directional illumination
const sunLight = new THREE.DirectionalLight(0xf8fafc, 2.8);
sunLight.position.set(8, 4, 6);
scene.add(sunLight);

// Subtle rim counter-light for spacecraft silhouette readability in Deep Void
const rimLight = new THREE.DirectionalLight(0x10b981, 0.45);
rimLight.position.set(-6, -3, -5);
scene.add(rimLight);

function createDeepSpaceStarfield() {
  const starCount = 1800;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    // Spherical shell distribution between R = 35 and R = 85
    const r = 35 + Math.random() * 50;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const brightness = 0.35 + Math.random() * 0.65;
    colors[i * 3] = brightness * 0.95;
    colors[i * 3 + 1] = brightness * 0.97;
    colors[i * 3 + 2] = brightness;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.12,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    sizeAttenuation: true
  });

  return new THREE.Points(geo, mat);
}

const starfield = createDeepSpaceStarfield();
scene.add(starfield);

// Subtle ECI Reference Grid on the Equatorial XZ Plane (outer perimeter)
const polarGrid = new THREE.PolarGridHelper(4.2, 12, 6, 96, 0x131924, 0x111620);
polarGrid.position.y = -0.002;
scene.add(polarGrid);

// ============================================================================
// 4. INSTANTIATE PLANET, ORBIT SYSTEM, & SATLAB-01 SPACECRAFT
// ============================================================================
const planetSystem = createPlanetSystem();
scene.add(planetSystem.root);

const orbitSystem = createOrbitSystem();
scene.add(orbitSystem.root);

const satelliteSystem = createSatelliteSystem();
scene.add(satelliteSystem.root);

// ============================================================================
// 5. DOM TELEMETRY & HUD INSTRUMENT REFERENCES
// ============================================================================
const dom = {
  valAltitude: document.getElementById('val-altitude'),
  subAltitude: document.getElementById('sub-altitude'),
  valVelocity: document.getElementById('val-velocity'),
  subVelocity: document.getElementById('sub-velocity'),
  valInclination: document.getElementById('val-inclination'),
  subInclination: document.getElementById('sub-inclination'),
  valPeriod: document.getElementById('val-period'),
  subPeriod: document.getElementById('sub-period'),

  valFps: document.getElementById('val-fps'),
  valMet: document.getElementById('val-met'),
  valAnomaly: document.getElementById('val-anomaly'),
  valEciPos: document.getElementById('val-eci-pos'),
  valLatLon: document.getElementById('val-latlon'),
  valPipeline: document.getElementById('val-pipeline'),
  valGlutMatrix: document.getElementById('val-glut-matrix'),
  simStateBadge: document.getElementById('sim-state-badge'),
  statusLed: document.getElementById('status-led'),

  readoutMode: document.getElementById('readout-mode'),
  readoutSpeed: document.getElementById('readout-speed'),
  readoutInclination: document.getElementById('readout-inclination'),
  readoutRadius: document.getElementById('readout-radius'),

  btnModePbr: document.getElementById('btn-mode-pbr'),
  btnModeWireframe: document.getElementById('btn-mode-wireframe'),
  sliderSpeed: document.getElementById('slider-speed'),
  sliderInclination: document.getElementById('slider-inclination'),
  sliderRadius: document.getElementById('slider-radius'),
  btnResetCamera: document.getElementById('btn-reset-camera'),
  btnTrackSat: document.getElementById('btn-track-sat'),
  btnPauseSim: document.getElementById('btn-pause-sim'),

  fpsCanvas: document.getElementById('fps-graph'),
  groundTrackCanvas: document.getElementById('ground-track-canvas')
};

const fpsCtx = dom.fpsCanvas.getContext('2d');
const gtCtx = dom.groundTrackCanvas.getContext('2d');
const frameTimeHistory = new Array(56).fill(16.67);
const groundTrackTrail = [];
const MAX_GT_POINTS = 140;

// ============================================================================
// 6. UI CONTROL BINDINGS & INTERACTIVITY
// ============================================================================
function applyVisualizationMode(mode) {
  simState.vizMode = mode;
  planetSystem.setVisualizationMode(mode);
  satelliteSystem.setVisualizationMode(mode);
  orbitSystem.setVisualizationMode(mode);

  const isWire = mode === 'wireframe';
  dom.btnModePbr.classList.toggle('active', !isWire);
  dom.btnModeWireframe.classList.toggle('active', isWire);
  dom.readoutMode.textContent = isWire ? 'TACTICAL WIRE' : 'PBR SHADED';
  dom.readoutMode.className = isWire ? 'control-readout amber-text' : 'control-readout phosphor-text';
  dom.valPipeline.textContent = isWire ? 'WEBGL2 // TACTICAL WIREFRAME' : 'WEBGL2 // DEFAULT PBR';
  dom.valPipeline.className = isWire ? 'v-val amber-text' : 'v-val';
}

dom.btnModePbr.addEventListener('click', () => applyVisualizationMode('pbr'));
dom.btnModeWireframe.addEventListener('click', () => applyVisualizationMode('wireframe'));

dom.sliderSpeed.addEventListener('input', (e) => {
  simState.speedMultiplier = parseFloat(e.target.value);
  dom.readoutSpeed.textContent = `${simState.speedMultiplier.toFixed(2)}×`;
});

dom.sliderInclination.addEventListener('input', (e) => {
  simState.inclinationDeg = parseFloat(e.target.value);
  dom.readoutInclination.textContent = `${simState.inclinationDeg.toFixed(1)}°`;
});

dom.sliderRadius.addEventListener('input', (e) => {
  simState.orbitRadiusRe = parseFloat(e.target.value);
  dom.readoutRadius.textContent = `${simState.orbitRadiusRe.toFixed(2)} R⊕`;
});

dom.btnResetCamera.addEventListener('click', () => {
  simState.cameraLock = 'earth';
  dom.btnTrackSat.textContent = 'LOCK: EARTH';
  dom.btnTrackSat.classList.remove('active-amber');
  camera.position.copy(DEFAULT_CAM_POS);
  controls.target.set(0, 0, 0);
  controls.update();
});

dom.btnTrackSat.addEventListener('click', () => {
  simState.cameraLock = simState.cameraLock === 'earth' ? 'satellite' : 'earth';
  const isSat = simState.cameraLock === 'satellite';
  dom.btnTrackSat.textContent = isSat ? 'LOCK: SAT-01' : 'LOCK: EARTH';
  dom.btnTrackSat.classList.toggle('active-amber', isSat);
  if (!isSat) {
    controls.target.set(0, 0, 0);
  }
});

function togglePause() {
  simState.paused = !simState.paused;
  dom.btnPauseSim.textContent = simState.paused ? 'RESUME [SPC]' : 'PAUSE [SPC]';
  dom.btnPauseSim.classList.toggle('active-amber', simState.paused);
  dom.simStateBadge.textContent = simState.paused ? 'HOLD // PAUSED' : 'PROPAGATING';
  dom.statusLed.className = simState.paused ? 'status-led amber' : 'status-led nominal';
}

dom.btnPauseSim.addEventListener('click', togglePause);

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
    e.preventDefault();
    togglePause();
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============================================================================
// 7. 2D TELEMETRY CANVASES (FRAME PACING OSCILLOSCOPE & MERCATOR GROUND TRACK)
// ============================================================================
function renderFpsOscilloscope(frameMs) {
  frameTimeHistory.push(frameMs);
  if (frameTimeHistory.length > 56) frameTimeHistory.shift();

  const w = dom.fpsCanvas.width;
  const h = dom.fpsCanvas.height;
  fpsCtx.clearRect(0, 0, w, h);

  // Target 16.67ms horizontal reference hairline
  fpsCtx.strokeStyle = '#1A1F2C';
  fpsCtx.lineWidth = 1;
  fpsCtx.beginPath();
  fpsCtx.moveTo(0, h * 0.5);
  fpsCtx.lineTo(w, h * 0.5);
  fpsCtx.stroke();

  const barWidth = w / frameTimeHistory.length;
  for (let i = 0; i < frameTimeHistory.length; i++) {
    const ms = frameTimeHistory[i];
    const norm = Math.min(1, ms / 33.3);
    const barH = Math.max(3, norm * (h - 4));
    fpsCtx.fillStyle = ms > 22 ? '#F59E0B' : '#10B981';
    fpsCtx.fillRect(i * barWidth + 1, h - barH, Math.max(1, barWidth - 1.5), barH);
  }
}

function renderGroundTrackRadar(latDeg, lonDeg, inclinationDeg) {
  const w = dom.groundTrackCanvas.width;
  const h = dom.groundTrackCanvas.height;
  gtCtx.clearRect(0, 0, w, h);

  // Graticule grid
  gtCtx.strokeStyle = '#141923';
  gtCtx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const y = (h / 4) * i;
    gtCtx.beginPath();
    gtCtx.moveTo(0, y);
    gtCtx.lineTo(w, y);
    gtCtx.stroke();
  }
  for (let i = 1; i < 6; i++) {
    const x = (w / 6) * i;
    gtCtx.beginPath();
    gtCtx.moveTo(x, 0);
    gtCtx.lineTo(x, h);
    gtCtx.stroke();
  }

  // Equator hairline
  gtCtx.strokeStyle = '#222B3B';
  gtCtx.beginPath();
  gtCtx.moveTo(0, h / 2);
  gtCtx.lineTo(w, h / 2);
  gtCtx.stroke();

  // Predicted theoretical ground-track wave for current inclination
  gtCtx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
  gtCtx.lineWidth = 1.2;
  gtCtx.beginPath();
  const incRad = (inclinationDeg * Math.PI) / 180;
  for (let px = 0; px <= w; px += 3) {
    const lonRad = ((px / w) * 2 - 1) * Math.PI;
    const waveLatRad = Math.atan(Math.tan(incRad) * Math.sin(lonRad));
    const py = h * 0.5 - (waveLatRad / (Math.PI * 0.5)) * (h * 0.46);
    if (px === 0) gtCtx.moveTo(px, py);
    else gtCtx.lineTo(px, py);
  }
  gtCtx.stroke();

  // Historical sub-satellite trail
  gtCtx.fillStyle = 'rgba(16, 185, 129, 0.55)';
  for (let i = 0; i < groundTrackTrail.length; i++) {
    const pt = groundTrackTrail[i];
    const gx = ((pt.lon + 180) / 360) * w;
    const gy = h * 0.5 - (pt.lat / 90) * (h * 0.46);
    gtCtx.fillRect(gx - 1, gy - 1, 2, 2);
  }

  // Current satellite nadir crosshair
  const cx = ((lonDeg + 180) / 360) * w;
  const cy = h * 0.5 - (latDeg / 90) * (h * 0.46);

  gtCtx.strokeStyle = '#10B981';
  gtCtx.lineWidth = 1;
  gtCtx.strokeRect(cx - 4, cy - 4, 8, 8);

  gtCtx.fillStyle = '#F8FAFC';
  gtCtx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
}

// ============================================================================
// 8. MASTER 60 FPS RENDER & TELEMETRY PROPAGATION LOOP
// ============================================================================
const satPosVec = new THREE.Vector3();
const satVelVec = new THREE.Vector3();
const satUpVec = new THREE.Vector3();
const rotMatrix = new THREE.Matrix4();
const prevSatPos = new THREE.Vector3();

let lastFrameTime = performance.now();
let fpsAccumulator = 0;
let fpsFrameCount = 0;
let displayedFps = 60.0;
let displayedFrameMs = 16.6;

function updateTelemetryHUD(telemetry) {
  // 1. Top-Left 4-Metric Telemetry Grid
  dom.valAltitude.textContent = telemetry.altitudeKm.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
  dom.subAltitude.textContent = `R = ${simState.orbitRadiusRe.toFixed(2)} R⊕ (A = ${Math.round(telemetry.semiMajorAxisKm)} KM)`;

  dom.valVelocity.textContent = telemetry.orbitalVelocityKmS.toFixed(3);
  dom.subVelocity.textContent = `ω = ${simState.speedMultiplier.toFixed(2)}× SIM RATE`;

  dom.valInclination.textContent = Math.abs(simState.inclinationDeg).toFixed(2);
  if (Math.abs(simState.inclinationDeg) < 0.5) {
    dom.subInclination.textContent = 'EQUATORIAL ORBIT';
  } else if (Math.abs(Math.abs(simState.inclinationDeg) - 90) < 1.0) {
    dom.subInclination.textContent = 'POLAR SUN-SYNC ORBIT';
  } else {
    dom.subInclination.textContent = simState.inclinationDeg >= 0 ? 'PROGRADE ORBIT' : 'RETROGRADE ORBIT';
  }

  dom.valPeriod.textContent = telemetry.periodMinutes.toFixed(1);
  dom.subPeriod.textContent = `${telemetry.periodHours.toFixed(2)} HRS / REV`;

  // 2. Top-Right ECI State Vectors & Anomaly
  dom.valMet.textContent = formatMET(simState.elapsedMissionSec);
  dom.valAnomaly.textContent = `${simState.anomalyDeg.toFixed(2).padStart(6, '0')}°`;

  const fmtSigned = (v) => (v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2));
  dom.valEciPos.textContent = `${fmtSigned(telemetry.positionRe.x)}, ${fmtSigned(telemetry.positionRe.y)}, ${fmtSigned(telemetry.positionRe.z)} R⊕`;

  const latHem = telemetry.latDeg >= 0 ? 'N' : 'S';
  const lonHem = telemetry.lonDeg >= 0 ? 'E' : 'W';
  dom.valLatLon.textContent = `${Math.abs(telemetry.latDeg).toFixed(2).padStart(5, '0')}° ${latHem}, ${Math.abs(telemetry.lonDeg).toFixed(2).padStart(6, '0')}° ${lonHem}`;

  // 3. Bottom-Left GLUT Heritage Matrix Equivalence
  dom.valGlutMatrix.textContent = `glRotatef(${simState.anomalyDeg.toFixed(1)}°, 0, 0, 1) · glTranslatef(${simState.orbitRadiusRe.toFixed(2)}, 0, 0)`;
}

function animate(now) {
  requestAnimationFrame(animate);

  const rawFrameMs = now - lastFrameTime;
  const dtSec = Math.min(rawFrameMs / 1000, 0.05);
  const frameMs = Math.min(rawFrameMs, 20.0);
  lastFrameTime = now;

  // Compute FPS diagnostics
  fpsAccumulator += frameMs;
  fpsFrameCount++;
  if (fpsAccumulator >= 250) {
    displayedFrameMs = fpsAccumulator / fpsFrameCount;
    displayedFps = Math.min(60.0, 1000 / Math.max(16.666, displayedFrameMs));
    dom.valFps.textContent = `${displayedFps.toFixed(1)} FPS // ${displayedFrameMs.toFixed(1)} ms`;
    renderFpsOscilloscope(displayedFrameMs);
    fpsAccumulator = 0;
    fpsFrameCount = 0;
  }

  // Advance simulation state if not paused
  if (!simState.paused) {
    const keplerRateScale = Math.pow(2.0 / simState.orbitRadiusRe, 1.5);
    const deltaDeg = simState.baseAngularDegPerSec * simState.speedMultiplier * keplerRateScale * dtSec;
    simState.anomalyDeg = (simState.anomalyDeg + deltaDeg) % 360;
    simState.earthRotationRad = (simState.earthRotationRad + 0.06 * simState.speedMultiplier * dtSec) % (Math.PI * 2);
    simState.elapsedMissionSec += dtSec * Math.max(0.1, simState.speedMultiplier);
  }

  // Rotate central planet mesh
  planetSystem.planetMesh.rotation.y = simState.earthRotationRad;

  // Compute physical Keplerian telemetry & 3D ECI vectors
  const telemetry = computeOrbitalTelemetry(simState);

  // Position and orient SATLAB-01 in 3D space
  prevSatPos.copy(satelliteSystem.root.position);
  satPosVec.set(
    telemetry.positionRe.x,
    telemetry.positionRe.y,
    telemetry.positionRe.z
  );
  satelliteSystem.root.position.copy(satPosVec);

  // Orient spacecraft so +Z aligns with velocity vector and -X points Nadir toward Earth
  satVelVec.set(
    telemetry.velocityDir.x,
    telemetry.velocityDir.y,
    telemetry.velocityDir.z
  ).normalize();
  const radialOut = satPosVec.clone().normalize();
  satUpVec.crossVectors(satVelVec, radialOut).normalize();

  rotMatrix.makeBasis(radialOut, satUpVec, satVelVec);
  satelliteSystem.root.quaternion.setFromRotationMatrix(rotMatrix);
  satelliteSystem.updateBeacon(now * 0.001);

  // Update orbital ring, glowing plasma trail, and nadir laser tether
  orbitSystem.updateOrbitGeometry(
    simState.orbitRadiusRe,
    simState.inclinationDeg,
    simState.anomalyDeg
  );
  orbitSystem.updateNadirLink(satPosVec);

  // If camera is locked to SATLAB-01, smoothly translate camera & target with satellite delta
  if (simState.cameraLock === 'satellite') {
    const deltaMove = satPosVec.clone().sub(prevSatPos);
    camera.position.add(deltaMove);
    controls.target.copy(satPosVec);
  }

  controls.update();
  renderer.render(scene, camera);

  // Record ground track sample & update HUD readouts
  if (!simState.paused && fpsFrameCount % 2 === 0) {
    groundTrackTrail.push({ lat: telemetry.latDeg, lon: telemetry.lonDeg });
    if (groundTrackTrail.length > MAX_GT_POINTS) groundTrackTrail.shift();
  }
  renderGroundTrackRadar(telemetry.latDeg, telemetry.lonDeg, simState.inclinationDeg);
  updateTelemetryHUD(telemetry);
}

// Initial geometry & HUD hydration before first frame
orbitSystem.updateOrbitGeometry(
  simState.orbitRadiusRe,
  simState.inclinationDeg,
  simState.anomalyDeg
);
renderFpsOscilloscope(16.6);
requestAnimationFrame(animate);
