import * as THREE from 'three';

/**
 * Generates procedural aerospace Earth surface textures (Albedo, Roughness, Bump)
 * so the simulation works deterministically offline with zero external texture latency.
 */
function createProceduralEarthTextures() {
  const width = 1024;
  const height = 512;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const ctx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d');

  // Deep ocean base
  ctx.fillStyle = '#07111E';
  ctx.fillRect(0, 0, width, height);

  // Ocean specular roughness (smooth water = darker roughness value ~0.35)
  rCtx.fillStyle = '#585858';
  rCtx.fillRect(0, 0, width, height);

  // Deterministic pseudo-noise helper for realistic continental silhouettes
  const hash2 = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };

  const valueNoise = (x, y) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  };

  const fbm = (x, y) => {
    let v = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < 5; i++) {
      v += amp * valueNoise(x * freq, y * freq);
      freq *= 2.05;
      amp *= 0.5;
    }
    return v;
  };

  const imgData = ctx.getImageData(0, 0, width, height);
  const rData = rCtx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const rd = rData.data;

  for (let py = 0; py < height; py++) {
    const lat = ((py / height) - 0.5) * Math.PI; // -PI/2 to PI/2
    const polarFactor = Math.abs(lat) / (Math.PI * 0.5);

    for (let px = 0; px < width; px++) {
      const nx = (px / width) * 6.0;
      const ny = (py / height) * 3.0;
      const n = fbm(nx + 1.7, ny + 0.9);
      const idx = (py * width + px) * 4;

      // Polar ice caps
      if (polarFactor > 0.86 - n * 0.08) {
        data[idx] = 185;
        data[idx + 1] = 200;
        data[idx + 2] = 215;
        data[idx + 3] = 255;
        rd[idx] = rd[idx + 1] = rd[idx + 2] = 200;
        continue;
      }

      // Continental landmass threshold
      if (n > 0.51) {
        const elev = (n - 0.51) / 0.49;
        // Tactical aerospace dark terrain palette
        const r = Math.floor(18 + elev * 34);
        const g = Math.floor(34 + elev * 46);
        const b = Math.floor(38 + elev * 36);
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;

        // Coastline phosphor contour highlight
        if (n < 0.525) {
          data[idx] = 16;
          data[idx + 1] = 110;
          data[idx + 2] = 88;
        }

        // Matte terrain roughness
        rd[idx] = rd[idx + 1] = rd[idx + 2] = 225;
      } else {
        // Bathymetry variation in oceans
        const depth = n / 0.51;
        data[idx] = Math.floor(5 + depth * 8);
        data[idx + 1] = Math.floor(12 + depth * 18);
        data[idx + 2] = Math.floor(22 + depth * 28);
        data[idx + 3] = 255;
        rd[idx] = rd[idx + 1] = rd[idx + 2] = 85;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  rCtx.putImageData(rData, 0, 0);

  // Subtle lat/lon raster lines baked into the albedo texture
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 12; i++) {
    const y = (height / 12) * i;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  for (let i = 1; i < 24; i++) {
    const x = (width / 24) * i;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;

  return { albedoMap, roughnessMap };
}

/**
 * Builds 3D spherical latitude/longitude graticule lines for tactical visualization.
 */
function createSphericalGraticule(radius = 1.003) {
  const points = [];
  const segments = 96;

  // Latitude parallels every 30 degrees
  const latDegs = [-60, -30, 0, 30, 60];
  for (const lat of latDegs) {
    const phi = (lat * Math.PI) / 180;
    const rRing = radius * Math.cos(phi);
    const y = radius * Math.sin(phi);
    for (let i = 0; i < segments; i++) {
      const t1 = (i / segments) * Math.PI * 2;
      const t2 = ((i + 1) / segments) * Math.PI * 2;
      points.push(
        new THREE.Vector3(rRing * Math.cos(t1), y, rRing * Math.sin(t1)),
        new THREE.Vector3(rRing * Math.cos(t2), y, rRing * Math.sin(t2))
      );
    }
  }

  // Longitude meridians every 30 degrees
  for (let lon = 0; lon < 180; lon += 30) {
    const theta = (lon * Math.PI) / 180;
    for (let i = 0; i < segments; i++) {
      const a1 = (i / segments) * Math.PI * 2;
      const a2 = ((i + 1) / segments) * Math.PI * 2;
      points.push(
        new THREE.Vector3(
          radius * Math.cos(a1) * Math.cos(theta),
          radius * Math.sin(a1),
          radius * Math.cos(a1) * Math.sin(theta)
        ),
        new THREE.Vector3(
          radius * Math.cos(a2) * Math.cos(theta),
          radius * Math.sin(a2),
          radius * Math.cos(a2) * Math.sin(theta)
        )
      );
    }
  }

  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.14
  });

  return new THREE.LineSegments(geometry, material);
}

/**
 * Creates the central planetary body (Earth / Terra) with PBR and Tactical Wireframe support.
 */
export function createPlanetSystem() {
  const root = new THREE.Group();
  root.name = 'PlanetSystem';

  const { albedoMap, roughnessMap } = createProceduralEarthTextures();

  // Core Planet Sphere (Radius = 1.0 R⊕)
  const sphereGeo = new THREE.SphereGeometry(1.0, 64, 48);
  const pbrMaterial = new THREE.MeshStandardMaterial({
    map: albedoMap,
    roughnessMap,
    bumpMap: roughnessMap,
    bumpScale: 0.015,
    roughness: 0.75,
    metalness: 0.12
  });

  // Dark occlusion core used inside wireframe mode so back-facing lines are cleanly readable
  const wireframeCoreMaterial = new THREE.MeshBasicMaterial({
    color: 0x050508,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1
  });

  const planetMesh = new THREE.Mesh(sphereGeo, pbrMaterial);
  planetMesh.castShadow = true;
  planetMesh.receiveShadow = true;
  root.add(planetMesh);

  // Dense geodesic wireframe shell (visible in Tactical Wireframe mode)
  const wireGeo = new THREE.WireframeGeometry(new THREE.SphereGeometry(1.001, 24, 16));
  const wireMat = new THREE.LineBasicMaterial({
    color: 0x1a2639,
    transparent: true,
    opacity: 0.75
  });
  const wireframeShell = new THREE.LineSegments(wireGeo, wireMat);
  wireframeShell.visible = false;
  planetMesh.add(wireframeShell);

  // Spherical Lat/Lon Tactical Graticule (rotates with planet)
  const graticule = createSphericalGraticule(1.003);
  planetMesh.add(graticule);

  // Atmospheric Fresnel Limb Shell (PBR Mode)
  const atmoGeo = new THREE.SphereGeometry(1.038, 48, 32);
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(0x10b981) },
      uIntensity: { value: 0.38 }
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewPosition;
      void main() {
        vec3 viewDir = normalize(vViewPosition);
        float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 2.8);
        gl_FragColor = vec4(uColor, fresnel * uIntensity);
      }
    `
  });
  const atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
  root.add(atmosphereMesh);

  // Inertial Equatorial Reference Ring (Fixed in ECI frame so inclination angle is visually clear)
  const eqRingPoints = [];
  const eqRadius = 1.25;
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    eqRingPoints.push(new THREE.Vector3(Math.cos(a) * eqRadius, 0, Math.sin(a) * eqRadius));
  }
  const eqRingGeo = new THREE.BufferGeometry().setFromPoints(eqRingPoints);
  const eqRingMat = new THREE.LineDashedMaterial({
    color: 0x2a3548,
    dashSize: 0.05,
    gapSize: 0.04,
    transparent: true,
    opacity: 0.75
  });
  const equatorialRing = new THREE.Line(eqRingGeo, eqRingMat);
  equatorialRing.computeLineDistances();
  root.add(equatorialRing);

  // North-South Polar Axis Spindle
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -1.45, 0),
    new THREE.Vector3(0, 1.45, 0)
  ]);
  const axisMat = new THREE.LineBasicMaterial({
    color: 0x263246,
    transparent: true,
    opacity: 0.65
  });
  const polarAxisLine = new THREE.Line(axisGeo, axisMat);
  root.add(polarAxisLine);

  /**
   * Toggle between Default PBR and Tactical Wireframe modes
   * @param {'pbr' | 'wireframe'} mode
   */
  function setVisualizationMode(mode) {
    const isWire = mode === 'wireframe';
    planetMesh.material = isWire ? wireframeCoreMaterial : pbrMaterial;
    wireframeShell.visible = isWire;
    atmosphereMesh.visible = !isWire;

    graticule.material.opacity = isWire ? 0.52 : 0.14;
    graticule.material.color.setHex(isWire ? 0x10b981 : 0x10b981);
    eqRingMat.color.setHex(isWire ? 0x10b981 : 0x2a3548);
    eqRingMat.opacity = isWire ? 0.45 : 0.75;
    axisMat.color.setHex(isWire ? 0x10b981 : 0x263246);
  }

  return {
    root,
    planetMesh,
    setVisualizationMode
  };
}
