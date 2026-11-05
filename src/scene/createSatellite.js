import * as THREE from 'three';

/**
 * Generates a procedural photovoltaic solar panel texture with cell grid & busbars.
 */
function createSolarCellTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Silicon photovoltaic cell base
  ctx.fillStyle = '#0F2D4A';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Cell subdivisions
  const cols = 8;
  const rows = 4;
  const cw = canvas.width / cols;
  const ch = canvas.height / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#163F66' : '#113355';
      ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4);

      // Fine metallic collector fingers
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(c * cw + 2, r * ch + ch * 0.5);
      ctx.lineTo((c + 1) * cw - 2, r * ch + ch * 0.5);
      ctx.stroke();
    }
  }

  // Primary silver/amber interconnect grid lines
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    ctx.moveTo(c * cw, 0);
    ctx.lineTo(c * cw, canvas.height);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * ch);
    ctx.lineTo(canvas.width, r * ch);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates the SATLAB-01 3D spacecraft model with articulated solar arrays,
 * gold MLI bus, high-gain parabolic dish, optical nadir sensor, and attitude triad.
 */
export function createSatelliteSystem() {
  const root = new THREE.Group();
  root.name = 'SATLAB_01';

  // Inner model group scaled to appropriate orbital instrument proportion
  const craft = new THREE.Group();
  craft.scale.setScalar(0.16);
  root.add(craft);

  const solarTex = createSolarCellTexture();

  // PBR Materials
  const mliGoldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.85,
    roughness: 0.28
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xd8e0ea,
    metalness: 0.78,
    roughness: 0.32
  });

  const darkCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    metalness: 0.5,
    roughness: 0.55
  });

  const solarPanelMat = new THREE.MeshStandardMaterial({
    map: solarTex,
    metalness: 0.45,
    roughness: 0.25,
    emissive: new THREE.Color(0x0d2842),
    emissiveIntensity: 0.65
  });

  const thrusterGlowMat = new THREE.MeshBasicMaterial({
    color: 0x10b981
  });

  // Tactical Wireframe Materials
  const wireAmberMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    wireframe: true
  });

  const wirePhosphorMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    wireframe: true
  });

  const wireStarkMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    wireframe: true
  });

  const pbrRegistry = [];
  const registerMesh = (mesh, pbrMat, wireMat) => {
    mesh.material = pbrMat;
    pbrRegistry.push({ mesh, pbrMat, wireMat });
    return mesh;
  };

  // 1. Primary Octagonal / Box MLI Bus Core
  const busCore = registerMesh(
    new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 1.35, 2, 2, 2)),
    mliGoldMat,
    wireAmberMat
  );
  craft.add(busCore);

  // Structural Titanium End-Frames
  const foreRing = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 8)),
    titaniumMat,
    wireStarkMat
  );
  foreRing.rotation.x = Math.PI / 2;
  foreRing.position.z = 0.72;
  craft.add(foreRing);

  // 2. Nadir High-Gain Parabolic Dish Antenna (faces -X toward Planet Center when oriented)
  const dishGroup = new THREE.Group();
  dishGroup.position.set(-0.62, 0, 0.15);
  dishGroup.rotation.z = Math.PI / 2;

  const dishMesh = registerMesh(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.12, 0.22, 16, 1, true),
      titaniumMat
    ),
    titaniumMat,
    wireStarkMat
  );
  dishMesh.material.side = THREE.DoubleSide;
  dishGroup.add(dishMesh);

  const feedHorn = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8)),
    darkCarbonMat,
    wirePhosphorMat
  );
  feedHorn.position.y = 0.16;
  dishGroup.add(feedHorn);
  craft.add(dishGroup);

  // 3. Fore Optical Telemetry Sensor Payload
  const sensorBarrel = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.42, 12)),
    darkCarbonMat,
    wireStarkMat
  );
  sensorBarrel.rotation.x = Math.PI / 2;
  sensorBarrel.position.z = 0.92;
  craft.add(sensorBarrel);

  // 4. Aft Hall-Effect Ion Thruster & Plasma Plume
  const thrusterBell = registerMesh(
    new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.3, 12)),
    darkCarbonMat,
    wireAmberMat
  );
  thrusterBell.rotation.x = Math.PI / 2;
  thrusterBell.position.z = -0.82;
  craft.add(thrusterBell);

  const thrusterCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    thrusterGlowMat
  );
  thrusterCore.position.z = -0.96;
  craft.add(thrusterCore);

  // 5. Twin Articulated Photovoltaic Solar Array Wings (+Y and -Y)
  const solarWingsGroup = new THREE.Group();
  craft.add(solarWingsGroup);

  const createSolarWing = (sideSign) => {
    const wing = new THREE.Group();

    // Deployment boom strut
    const boom = registerMesh(
      new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.75, 8)),
      titaniumMat,
      wireStarkMat
    );
    boom.position.y = sideSign * 0.75;
    wing.add(boom);

    // 3 Hinged Solar Panel Segments per Wing
    const segLength = 0.92;
    const segWidth = 0.78;
    for (let s = 0; s < 3; s++) {
      const segCenterY = sideSign * (1.42 + s * (segLength + 0.06));

      // Titanium/Amber structural frame backing
      const frame = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.04, segLength, segWidth)),
        titaniumMat,
        wirePhosphorMat
      );
      frame.position.y = segCenterY;
      wing.add(frame);

      // Photovoltaic cell surface
      const cellPlate = registerMesh(
        new THREE.Mesh(new THREE.BoxGeometry(0.052, segLength - 0.05, segWidth - 0.05)),
        solarPanelMat,
        wirePhosphorMat
      );
      cellPlate.position.y = segCenterY;
      wing.add(cellPlate);
    }

    return wing;
  };

  const leftWing = createSolarWing(1);
  const rightWing = createSolarWing(-1);
  solarWingsGroup.add(leftWing, rightWing);
  // Cant solar wings 38° toward solar vector so photovoltaic cells catch specular light across the orbit
  solarWingsGroup.rotation.y = Math.PI * 0.22;
  solarWingsGroup.rotation.z = Math.PI * 0.12;

  // 6. Navigation Strobe Beacon & Local Attitude Vector Triad (R-T-N frame)
  const beaconMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  beaconMesh.position.set(0.58, 0, 0);
  craft.add(beaconMesh);

  // Local Attitude Axes (Nadir -X in Amber, Velocity +Z in Phosphor Green)
  const velArrowGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 1.1),
    new THREE.Vector3(0, 0, 2.6)
  ]);
  const velVectorLine = new THREE.Line(
    velArrowGeo,
    new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.85 })
  );
  craft.add(velVectorLine);

  function setVisualizationMode(mode) {
    const isWire = mode === 'wireframe';
    for (const item of pbrRegistry) {
      item.mesh.material = isWire ? item.wireMat : item.pbrMat;
    }
  }

  function updateBeacon(elapsedTime) {
    const pulse = 0.5 + 0.5 * Math.sin(elapsedTime * 8.0);
    beaconMesh.scale.setScalar(0.85 + pulse * 0.45);
  }

  return {
    root,
    craft,
    solarWingsGroup,
    setVisualizationMode,
    updateBeacon
  };
}
