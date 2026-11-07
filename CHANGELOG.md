# Changelog

All notable changes to **`satlab`** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-11-05

### Added
- **3D WebGL2 Orbital Engine (`Three.js` + `Vite`):**
  - Multi-component `SATLAB-01` spacecraft model with gold MLI thermal bus, articulated photovoltaic solar arrays, high-gain parabolic dish antenna, ion thruster nozzle, and navigation strobe beacon ([`src/scene/createSatellite.js`](./src/scene/createSatellite.js)).
  - Procedural Earth/Terra planetary body with continental albedo/roughness maps, custom GLSL Fresnel atmospheric limb shader, $15^\circ$ spherical coordinate graticule, and inertial equatorial reference ring ([`src/scene/createPlanet.js`](./src/scene/createPlanet.js)).
  - Glowing $135^\circ$ orbital trajectory trail, degree tick markers, Ascending/Descending Line of Nodes, and live Nadir surface tether ([`src/scene/createOrbitSystem.js`](./src/scene/createOrbitSystem.js)).
  - Dual visualization pipeline: **Default PBR Mode** and **Tactical Wireframe Mode** (NORAD / NASA JPL vector aesthetic).
  - 360° damped `OrbitControls` with camera reset and `EARTH` / `SAT-01` target lock.
- **Aerospace Telemetry HUD (Precision Aerospace Instrumentation):**
  - Precision corner telemetry panels with `Space Mono` / `JetBrains Mono` tabular numerals (`tabular-nums`) in Deep Void (`#050508`), Stark White (`#F8FAFC`), Hairline Borders (`#1A1F2C`), Phosphor Green (`#10B981`), and Amber (`#F59E0B`).
  - Real-time Keplerian astrodynamics solver ([`src/physics/orbitalMechanics.js`](./src/physics/orbitalMechanics.js)) computing `Altitude`, `Orbital Velocity`, `Inclination`, `Orbital Period`, `True Anomaly`, `J2000 ECI Position`, and `Sub-Satellite Lat/Lon`.
  - Real-time 60 Hz frame pacing oscilloscope and 2D Mercator ground-track radar canvas.
  - Interactive command panel for `Orbit Speed`, `Inclination Angle`, and `Orbital Radius`.
- **CI/CD & Documentation:**
  - Automated GitHub Pages deployment workflow ([`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)).
  - Technical datasheet [`README.md`](./README.md) with Mermaid architecture diagram and mathematical specifications.

### Changed
- Renamed repository from `Satelit` to `satlab`.
- Preserved original C++ OpenGL/GLUT source code in [`legacy/opengl-cpp/main.cpp`](./legacy/opengl-cpp/main.cpp) via `git mv`.

---

## [1.0.0] - Legacy Heritage (`Satelit`)

### Added
- Original C++ fixed-function OpenGL/GLUT orbital simulation (`main.cpp`) featuring `glutSolidSphere` planet and satellite bodies, `GL_LINE_LOOP` circular orbit path, and 60 FPS `glutTimerFunc` propagation loop.
