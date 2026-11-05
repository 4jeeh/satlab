/**
 * SATLAB // KEPLERIAN ORBITAL MECHANICS & ECI TELEMETRY KERNEL
 * Bridges legacy OpenGL/GLUT normalized parameters (orbitRadius = 2.0, angle, rotationSpeed)
 * to physical J2000 Earth-Centered Inertial (ECI) astrodynamics.
 */

export const EARTH_RADIUS_KM = 6371.0;
export const EARTH_MU_KM3_S2 = 398600.4418; // Standard gravitational parameter GM

/**
 * Compute full orbital telemetry from simulation state.
 * @param {Object} state
 * @param {number} state.orbitRadiusRe - Orbital radius in Earth Radii (R⊕), default 2.00
 * @param {number} state.inclinationDeg - Orbital inclination in degrees, default 28.5
 * @param {number} state.anomalyDeg - True anomaly (angle) in degrees [0, 360)
 * @param {number} state.speedMultiplier - Simulation angular speed multiplier
 * @param {number} state.earthRotationRad - Current Earth axial rotation in radians
 */
export function computeOrbitalTelemetry({
  orbitRadiusRe,
  inclinationDeg,
  anomalyDeg,
  speedMultiplier,
  earthRotationRad
}) {
  const semiMajorAxisKm = orbitRadiusRe * EARTH_RADIUS_KM;
  const altitudeKm = Math.max(0, semiMajorAxisKm - EARTH_RADIUS_KM);

  // Vis-viva circular velocity: v = sqrt(mu / r)
  const orbitalVelocityKmS = Math.sqrt(EARTH_MU_KM3_S2 / semiMajorAxisKm);

  // Kepler's Third Law period: T = 2 * pi * sqrt(r^3 / mu)
  const periodSeconds = 2 * Math.PI * Math.sqrt(Math.pow(semiMajorAxisKm, 3) / EARTH_MU_KM3_S2);
  const periodMinutes = periodSeconds / 60;
  const periodHours = periodMinutes / 60;

  // Convert angles to radians
  const nuRad = (anomalyDeg * Math.PI) / 180;
  const incRad = (inclinationDeg * Math.PI) / 180;

  // 3D ECI Position in scene coordinates (Y-up in Three.js, Equatorial plane = XZ)
  // Ascending node along +X axis
  const xRe = orbitRadiusRe * Math.cos(nuRad);
  const yRe = orbitRadiusRe * Math.sin(nuRad) * Math.sin(incRad);
  const zRe = -orbitRadiusRe * Math.sin(nuRad) * Math.cos(incRad);

  // Unit velocity tangent vector in Three.js Y-up ECI frame
  const vxDir = -Math.sin(nuRad);
  const vyDir = Math.cos(nuRad) * Math.sin(incRad);
  const vzDir = -Math.cos(nuRad) * Math.cos(incRad);

  // Sub-satellite geodetic coordinates (Latitude / Longitude)
  const rMag = Math.sqrt(xRe * xRe + yRe * yRe + zRe * zRe) || 1;
  const latRad = Math.asin(Math.max(-1, Math.min(1, yRe / rMag)));
  const inertialLonRad = Math.atan2(-zRe, xRe);
  let geoLonRad = inertialLonRad - earthRotationRad;
  // Normalize longitude to [-PI, PI]
  geoLonRad = ((geoLonRad + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

  const latDeg = (latRad * 180) / Math.PI;
  const lonDeg = (geoLonRad * 180) / Math.PI;

  return {
    semiMajorAxisKm,
    altitudeKm,
    orbitalVelocityKmS,
    periodSeconds,
    periodMinutes,
    periodHours,
    positionRe: { x: xRe, y: yRe, z: zRe },
    velocityDir: { x: vxDir, y: vyDir, z: vzDir },
    latDeg,
    lonDeg,
    speedMultiplier
  };
}

/**
 * Format Mission Elapsed Time (seconds) into T+ HH:MM:SS.CC
 */
export function formatMET(elapsedSeconds) {
  const hrs = Math.floor(elapsedSeconds / 3600);
  const mins = Math.floor((elapsedSeconds % 3600) / 60);
  const secs = Math.floor(elapsedSeconds % 60);
  const cs = Math.floor((elapsedSeconds * 100) % 100);

  const pad2 = (n) => String(n).padStart(2, '0');
  return `T+ ${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}.${pad2(cs)}`;
}
