import * as THREE from 'three';

/**
 * Creates the glowing orbital path, orbital plane degree ticks, ascending/descending
 * node markers, dynamic glowing plasma trail behind the satellite, and nadir ground-track beam.
 */
export function createOrbitSystem() {
  const root = new THREE.Group();
  root.name = 'OrbitSystem';

  // Plane group tilted by inclination angle around X-axis (Line of Nodes = X-axis)
  const orbitalPlaneGroup = new THREE.Group();
  root.add(orbitalPlaneGroup);

  const ORBIT_SEGMENTS = 256;

  // 1. Primary Full 360° Orbital Path Line
  const orbitPositions = new Float32Array((ORBIT_SEGMENTS + 1) * 3);
  const orbitGeo = new THREE.BufferGeometry();
  orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPositions, 3));

  const orbitMat = new THREE.LineBasicMaterial({
    color: 0x26354a,
    transparent: true,
    opacity: 0.75
  });
  const orbitRing = new THREE.Line(orbitGeo, orbitMat);
  orbitalPlaneGroup.add(orbitRing);

  // 2. Orbital Plane Radial Degree Ticks (every 15 degrees) & Node Axis
  const tickCount = 24;
  const tickPositions = new Float32Array(tickCount * 2 * 3);
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.BufferAttribute(tickPositions, 3));
  const tickMat = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.45
  });
  const tickLines = new THREE.LineSegments(tickGeo, tickMat);
  orbitalPlaneGroup.add(tickLines);

  // Ascending / Descending Line of Nodes (along X-axis)
  const nodeAxisPositions = new Float32Array(6);
  const nodeAxisGeo = new THREE.BufferGeometry();
  nodeAxisGeo.setAttribute('position', new THREE.BufferAttribute(nodeAxisPositions, 3));
  const nodeAxisMat = new THREE.LineDashedMaterial({
    color: 0xf59e0b,
    dashSize: 0.08,
    gapSize: 0.06,
    transparent: true,
    opacity: 0.55
  });
  const nodeAxisLine = new THREE.Line(nodeAxisGeo, nodeAxisMat);
  orbitalPlaneGroup.add(nodeAxisLine);

  // 3. Glowing Orbital Trail ("Lintasan Orbit Bercahaya") trailing behind the satellite
  // Covers a 125-degree arc behind the current true anomaly with vertex-color phosphor alpha gradient
  const TRAIL_POINTS = 96;
  const trailPositions = new Float32Array(TRAIL_POINTS * 3);
  const trailColors = new Float32Array(TRAIL_POINTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));

  const trailMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending
  });
  const glowingTrail = new THREE.Line(trailGeo, trailMat);
  orbitalPlaneGroup.add(glowingTrail);

  // Secondary wider halo tube / ribbon along the active trail for rich WebGL glow without AI-slop blur
  const haloPositions = new Float32Array(TRAIL_POINTS * 3);
  const haloColors = new Float32Array(TRAIL_POINTS * 3);
  const haloGeo = new THREE.BufferGeometry();
  haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPositions, 3));
  haloGeo.setAttribute('color', new THREE.BufferAttribute(haloColors, 3));
  const haloMat = new THREE.PointsMaterial({
    size: 0.045,
    vertexColors: true,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const trailParticles = new THREE.Points(haloGeo, haloMat);
  orbitalPlaneGroup.add(trailParticles);

  // 4. Nadir Laser Beam (connects Satellite in 3D space to Sub-Satellite Point on Earth surface)
  const nadirPositions = new Float32Array(6);
  const nadirGeo = new THREE.BufferGeometry();
  nadirGeo.setAttribute('position', new THREE.BufferAttribute(nadirPositions, 3));
  const nadirMat = new THREE.LineDashedMaterial({
    color: 0x10b981,
    dashSize: 0.05,
    gapSize: 0.04,
    transparent: true,
    opacity: 0.65
  });
  const nadirLine = new THREE.Line(nadirGeo, nadirMat);
  root.add(nadirLine);

  // Sub-satellite surface target ring on planet surface (radius = 1.004)
  const subSatMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.025, 0.042, 24),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    })
  );
  root.add(subSatMarker);

  let cachedRadiusRe = -1;
  let cachedInclinationDeg = -999;

  /**
   * Recompute orbital ring geometry when orbitRadiusRe or inclinationDeg changes,
   * and update the glowing orbital trail every frame.
   */
  function updateOrbitGeometry(orbitRadiusRe, inclinationDeg, anomalyDeg) {
    if (orbitRadiusRe !== cachedRadiusRe || inclinationDeg !== cachedInclinationDeg) {
      cachedRadiusRe = orbitRadiusRe;
      cachedInclinationDeg = inclinationDeg;

      // Tilt the orbital plane around +X axis so that at nu=90 deg, y = R * sin(inc), z = -R * cos(inc)
      const incRad = (inclinationDeg * Math.PI) / 180;
      orbitalPlaneGroup.rotation.x = incRad;

      // Update full 360° ring in local XZ plane (where y_local = 0, x = R*cos(nu), z = -R*sin(nu))
      const posArr = orbitGeo.attributes.position.array;
      for (let i = 0; i <= ORBIT_SEGMENTS; i++) {
        const theta = (i / ORBIT_SEGMENTS) * Math.PI * 2;
        const idx = i * 3;
        posArr[idx] = orbitRadiusRe * Math.cos(theta);
        posArr[idx + 1] = 0;
        posArr[idx + 2] = -orbitRadiusRe * Math.sin(theta);
      }
      orbitGeo.attributes.position.needsUpdate = true;

      // Update degree ticks
      const tickArr = tickGeo.attributes.position.array;
      for (let i = 0; i < tickCount; i++) {
        const theta = (i / tickCount) * Math.PI * 2;
        const isMajor = i % 6 === 0;
        const innerR = orbitRadiusRe - (isMajor ? 0.075 : 0.035);
        const outerR = orbitRadiusRe + (isMajor ? 0.075 : 0.035);
        const idx = i * 6;
        tickArr[idx] = innerR * Math.cos(theta);
        tickArr[idx + 1] = 0;
        tickArr[idx + 2] = -innerR * Math.sin(theta);
        tickArr[idx + 3] = outerR * Math.cos(theta);
        tickArr[idx + 4] = 0;
        tickArr[idx + 5] = -outerR * Math.sin(theta);
      }
      tickGeo.attributes.position.needsUpdate = true;

      // Update Line of Nodes (-R to +R along X)
      const na = nodeAxisGeo.attributes.position.array;
      na[0] = -orbitRadiusRe;
      na[1] = 0;
      na[2] = 0;
      na[3] = orbitRadiusRe;
      na[4] = 0;
      na[5] = 0;
      nodeAxisGeo.attributes.position.needsUpdate = true;
      nodeAxisLine.computeLineDistances();
    }

    // Update Glowing Orbit Trail behind current anomalyDeg (135° arc)
    const trailArcDeg = 135;
    const tPos = trailGeo.attributes.position.array;
    const tCol = trailGeo.attributes.color.array;
    const hPos = haloGeo.attributes.position.array;
    const hCol = haloGeo.attributes.color.array;

    for (let i = 0; i < TRAIL_POINTS; i++) {
      const frac = i / (TRAIL_POINTS - 1); // 0 = tail, 1 = satellite head
      const deg = anomalyDeg - (1 - frac) * trailArcDeg;
      const rad = (deg * Math.PI) / 180;

      const x = orbitRadiusRe * Math.cos(rad);
      const z = -orbitRadiusRe * Math.sin(rad);

      const idx = i * 3;
      tPos[idx] = x;
      tPos[idx + 1] = 0;
      tPos[idx + 2] = z;

      hPos[idx] = x;
      hPos[idx + 1] = 0;
      hPos[idx + 2] = z;

      // Phosphor green (#10B981) fading smoothly from deep void tail to stark white/green head
      const intensity = Math.pow(frac, 2.1);
      tCol[idx] = 0.06 * intensity + (frac > 0.92 ? 0.55 : 0);
      tCol[idx + 1] = 0.725 * intensity + (frac > 0.92 ? 0.25 : 0);
      tCol[idx + 2] = 0.506 * intensity + (frac > 0.92 ? 0.45 : 0);

      hCol[idx] = 0.06 * intensity;
      hCol[idx + 1] = 0.725 * intensity;
      hCol[idx + 2] = 0.506 * intensity;
    }

    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;
    haloGeo.attributes.position.needsUpdate = true;
    haloGeo.attributes.color.needsUpdate = true;
  }

  /**
   * Update the 3D Nadir vector line and surface marker from satellite world position.
   */
  function updateNadirLink(satPosVec3) {
    const surfaceDir = satPosVec3.clone().normalize();
    const surfacePoint = surfaceDir.clone().multiplyScalar(1.004);

    const nArr = nadirGeo.attributes.position.array;
    nArr[0] = surfacePoint.x;
    nArr[1] = surfacePoint.y;
    nArr[2] = surfacePoint.z;
    nArr[3] = satPosVec3.x;
    nArr[4] = satPosVec3.y;
    nArr[5] = satPosVec3.z;
    nadirGeo.attributes.position.needsUpdate = true;
    nadirLine.computeLineDistances();

    subSatMarker.position.copy(surfacePoint);
    subSatMarker.lookAt(satPosVec3);
  }

  function setVisualizationMode(mode) {
    const isWire = mode === 'wireframe';
    orbitMat.color.setHex(isWire ? 0x10b981 : 0x26354a);
    orbitMat.opacity = isWire ? 0.55 : 0.75;
    tickMat.opacity = isWire ? 0.85 : 0.45;
  }

  return {
    root,
    updateOrbitGeometry,
    updateNadirLink,
    setVisualizationMode
  };
}
