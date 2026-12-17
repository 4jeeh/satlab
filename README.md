<div align="center">

<h1>satlab</h1>

<p>
  Real-time 3D WebGL2 orbital mechanics visualizer and telemetry HUD built with Three.js and Vite, preserving the original C++ OpenGL/GLUT simulation alongside its web rewrite.
</p>

<p>
  <a href="package.json"><img src="https://img.shields.io/badge/Version-2.0.0-050508?style=flat-square" alt="Version 2.0.0" /></a>
  <a href="https://4jeeh.github.io/satlab/"><img src="https://img.shields.io/badge/Live_Demo-GitHub_Pages-10B981?style=flat-square&logo=github&logoColor=white" alt="Live Demo on GitHub Pages" /></a>
  <a href="https://threejs.org/"><img src="https://img.shields.io/badge/Three.js-0.170-049EF4?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js 0.170" /></a>
  <a href="legacy/opengl-cpp/main.cpp"><img src="https://img.shields.io/badge/Legacy-OpenGL_C%2B%2B-F59E0B?style=flat-square&logo=cplusplus&logoColor=white" alt="Legacy OpenGL C++" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-15803D?style=flat-square" alt="License MIT" /></a>
</p>

<p>
  <a href="#features">Features</a> &middot;
  <a href="#architecture">Architecture</a> &middot;
  <a href="#orbital-mechanics-and-heritage-mapping">Orbital Mechanics</a> &middot;
  <a href="#controls">Controls</a> &middot;
  <a href="#tech-stack">Tech Stack</a> &middot;
  <a href="#quickstart">Quickstart</a> &middot;
  <a href="#project-structure">Project Structure</a> &middot;
  <a href="#documentation">Documentation</a> &middot;
  <a href="#license">License</a>
</p>

</div>

`satlab` is an interactive Earth-Centered Inertial (`J2000 ECI`) satellite simulator running in the browser at 60 FPS with Three.js and WebGL2. A live deployment is hosted on GitHub Pages at [4jeeh.github.io/satlab](https://4jeeh.github.io/satlab/), and the original fixed-function C++ OpenGL/GLUT source code is preserved in [`legacy/opengl-cpp/main.cpp`](legacy/opengl-cpp/main.cpp).

## Features

- Multi-component `SATLAB-01` spacecraft model (`src/scene/createSatellite.js`) featuring a gold MLI bus, articulated solar arrays, parabolic antenna dish, ion thruster nozzle, and navigation beacon.
- Procedural Earth scene (`src/scene/createPlanet.js`) combining continental albedo/roughness maps, a custom GLSL Fresnel atmospheric limb shader, a 15-degree coordinate graticule, and an equatorial reference ring.
- Dynamic orbit visualization (`src/scene/createOrbitSystem.js`) with a tilted ECI trajectory ring, 135-degree additive trail, degree tick markers, Line of Nodes, and nadir surface tether.
- Dual rendering modes toggling between Physically Based Rendering (`DEFAULT PBR`) and monochrome vector wireframe (`TACTICAL WIREFRAME`).
- Telemetry HUD in `#050508` / `#F8FAFC` / `#10B981` / `#F59E0B` with `Space Mono` and `JetBrains Mono` (`tabular-nums`) displaying altitude, orbital velocity, inclination, period, ECI state vectors, sub-satellite latitude/longitude, a 60 Hz frame pacing oscilloscope, and a 2D Mercator ground-track canvas.

## Architecture

```mermaid
flowchart LR
  subgraph Legacy["Legacy C++ Kernel"]
    CPP["legacy/opengl-cpp/main.cpp\nglRotatef + glTranslatef\nglutSolidSphere (60 FPS timer)"]
  end

  subgraph Core["WebGL2 Core Engine"]
    PHY["Keplerian Astrodynamics\nsrc/physics/orbitalMechanics.js"]
    SCN["Render Loop & Camera\nsrc/main.js"]
    PLN["Earth System\nsrc/scene/createPlanet.js"]
    SAT["SATLAB-01 Model\nsrc/scene/createSatellite.js"]
    ORB["Orbit & Nadir System\nsrc/scene/createOrbitSystem.js"]
  end

  subgraph HUD["Telemetry HUD"]
    TL["Top-Left: Altitude, Velocity, Inclination, Period"]
    TR["Top-Right: ECI Vectors, Lat/Lon, 60 Hz Oscilloscope"]
    BL["Bottom-Left: Mercator Ground-Track & Matrix Readout"]
    BR["Bottom-Right: Render Mode, Speed, Inclination, Radius"]
  end

  CPP -. "Rewritten in WebGL2" .-> PHY
  PHY --> SCN
  SCN --> PLN
  SCN --> SAT
  SCN --> ORB
  PHY --> TL
  PHY --> TR
  PHY --> BL
  BR --> PHY
  BR --> SCN
```

## Orbital Mechanics and Heritage Mapping

### Legacy C++ GLUT to WebGL2 Mapping

| Element | Legacy OpenGL C++ (`legacy/opengl-cpp/main.cpp`) | `satlab` WebGL2 (`src/`) | Physical Reference |
| :--- | :--- | :--- | :--- |
| Central Body | `glutSolidSphere(0.5f, 20, 20)` | Procedural PBR sphere, Fresnel shader, 15-degree graticule | $R_\oplus = 6,371.0\text{ km}$ |
| Spacecraft | `glutSolidSphere(0.1f, 20, 20)` | Multi-body `SATLAB-01` (MLI bus, solar wings, dish, thruster) | Nadir-locked 3-axis bus |
| Orbit Path | `GL_LINE_LOOP` (360 vertices) | Tilted ECI ring, 135-degree glowing trail, nadir beam | $a = 1.35\,R_\oplus \text{ to } 3.20\,R_\oplus$ |
| Transforms | `glRotatef(angle, 0, 0, 1)` + `glTranslatef(2.0f, 0, 0)` | 3D ECI quaternion basis $[\hat{\mathbf{r}}, \hat{\mathbf{n}}, \hat{\mathbf{v}}]$ with variable inclination $i$ | State vectors $\mathbf{r}_{\text{ECI}}, \mathbf{v}_{\text{ECI}}$ |
| Camera | Fixed `gluLookAt(0, 0, 5, ...)` | 360-degree damped `OrbitControls` with Earth / Satellite target lock | Interactive spherical gimbal |

### Governing Keplerian Equations

Given semi-major axis $r = \text{orbitRadiusRe} \cdot R_\oplus$ and Earth's standard gravitational parameter $\mu = 398,600.4418\text{ km}^3/\text{s}^2$:

$$v_{\text{orb}} = \sqrt{\frac{\mu}{r}}, \qquad T_{\text{orb}} = 2\pi \sqrt{\frac{r^3}{\mu}}$$

In the Three.js right-handed inertial frame ($+Y$ North Pole, $XZ$ Equatorial Plane, $+X$ Ascending Node):

$$\mathbf{r}_{\text{ECI}}(\nu, i) = \begin{bmatrix} r \cos\nu \\ r \sin\nu \sin i \\ -r \sin\nu \cos i \end{bmatrix}$$

## Controls

| Input / Control | Behavior |
| :--- | :--- |
| Left Mouse Drag | Rotate orbital camera 360 degrees around the active target (`EARTH` or `SAT-01`) |
| Right Mouse Drag | Pan camera laterally |
| Scroll Wheel | Zoom between `1.45 R⊕` and `16.0 R⊕` |
| `DEFAULT PBR` / `TACTICAL WIREFRAME` | Switch between PBR shading and vector wireframe view |
| `ORBIT SPEED (ω)` | Adjust propagation speed multiplier (`0.00x` to `5.00x`) |
| `INCLINATION ANGLE (i)` | Tilt orbital plane live from `-90.0°` (retrograde) to `+90.0°` (polar) |
| `ORBITAL RADIUS (r)` | Adjust semi-major axis (`1.35 R⊕` LEO to `3.20 R⊕` MEO) with live velocity and period updates |
| `Spacebar` | Pause or resume orbital propagation |

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| 3D Rendering | Three.js `0.170.0` (WebGL2, custom GLSL Fresnel shader, `OrbitControls`) |
| Build & Deployment | Vite `6.0.0`, GitHub Actions GitHub Pages workflow (`.github/workflows/deploy.yml`) |
| Styling & Typography | Custom CSS (`src/styles/telemetry.css`), `Space Mono` / `JetBrains Mono` |
| Legacy Reference | C++ OpenGL / FreeGLUT (`legacy/opengl-cpp/main.cpp`) |

## Quickstart

```bash
# 1. Clone and install dependencies
git clone https://github.com/4jeeh/satlab.git
cd satlab
npm install

# 2. Start the local dev server (http://localhost:5173)
npm run dev

# 3. Build and preview the production bundle
npm run build
npm run preview
```

For compilation instructions for the original C++ OpenGL/GLUT binary, see [`legacy/opengl-cpp/README.md`](legacy/opengl-cpp/README.md).

## Project Structure

```text
satlab/
├── .github/
│   └── workflows/
│       └── deploy.yml                # Automated GitHub Pages build and deploy
├── legacy/
│   └── opengl-cpp/
│       ├── main.cpp                  # Preserved original C++ OpenGL/GLUT simulation
│       └── README.md                 # Legacy C++ build and freeglut setup notes
├── src/
│   ├── physics/
│   │   └── orbitalMechanics.js       # Keplerian solver, ECI vectors, geodetic Lat/Lon
│   ├── scene/
│   │   ├── createPlanet.js           # Procedural Earth textures, graticule, atmosphere shader
│   │   ├── createSatellite.js        # SATLAB-01 spacecraft bus and solar arrays
│   │   └── createOrbitSystem.js      # Orbital trail, tick markers, nadir tether
│   ├── styles/
│   │   └── telemetry.css             # Telemetry HUD layout and typography
│   └── main.js                       # 60 FPS WebGL2 render loop, camera, HUD sync
├── index.html                        # Viewport and HUD markup
├── package.json
├── vite.config.js
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE                           # MIT License
└── README.md
```

## Documentation

- [`CHANGELOG.md`](CHANGELOG.md): revision history from `v1.0.0` (C++ GLUT) to `v2.0.0` (WebGL2)
- [`CONTRIBUTING.md`](CONTRIBUTING.md): contribution workflow and coding conventions
- [`SECURITY.md`](SECURITY.md): vulnerability reporting policy
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md): community standards
- [`legacy/opengl-cpp/README.md`](legacy/opengl-cpp/README.md): legacy C++ build guide

## License

Released under the [MIT License](LICENSE).
