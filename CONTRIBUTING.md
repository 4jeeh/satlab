# Contributing to `SATLAB`

Thank you for your interest in contributing to **`satlab`** — the 3D WebGL2 Orbital Mechanics & Aerospace Telemetry Instrumentation project.

---

## 1.0 Design & Engineering Standards (Aerospace Precision Standards)

All contributions must strictly adhere to our aerospace instrumentation aesthetic (inspired by **NASA JPL** and **SpaceX Mission Control**):

1. **Color Palette Discipline:**
   - Background Void: `#050508`
   - Instrument Panels: `#080A10` / `#0C1018` (Solid opaque housing — **no blurry glassmorphism**)
   - Hairline Borders: `1px solid #1A1F2C`
   - Primary Readouts: `#F8FAFC` (Stark White)
   - Telemetry Accents: `#10B981` (Phosphor Green) and `#F59E0B` (Tactical Amber)
   - **Forbidden:** Generic purple-cyan gradients, neon glow shadows, or marketing copy.
2. **Typography:**
   - All numeric readouts must use monospace fonts (`Space Mono` or `JetBrains Mono`) with `font-variant-numeric: tabular-nums` to prevent layout shift during 60 Hz updates.
3. **Performance Budget:**
   - Render loop must maintain a locked **60 FPS (`16.67 ms` frame budget)** with zero memory allocations or geometry rebuilds on static frames.
4. **Heritage Preservation:**
   - Do not delete or overwrite [`legacy/opengl-cpp/main.cpp`](./legacy/opengl-cpp/main.cpp). It serves as the historical foundation of this repository.

---

## 2.0 Development Workflow

```bash
# 1. Clone the repository
git clone https://github.com/4jeeh/satlab.git
cd satlab

# 2. Install dependencies
npm install

# 3. Start local development server
npm run dev

# 4. Verify production build before opening a Pull Request
npm run build
```

---

## 3.0 Pull Request Checklist

- [ ] `npm run build` succeeds with zero warnings or errors.
- [ ] Local dev server runs at 60 FPS with `0` console errors in both **Default PBR** and **Tactical Wireframe** modes.
- [ ] UI changes strictly follow the `#050508` / `#F8FAFC` / `#1A1F2C` / `#10B981` / `#F59E0B` aerospace telemetry spec.
- [ ] Commit messages follow Conventional Commits (`feat:`, `fix:`, `docs:`, `perf:`, `refactor:`).
