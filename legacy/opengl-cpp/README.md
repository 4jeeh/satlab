# Legacy OpenGL / GLUT C++ Kernel (`Satelit` v1.0)

This directory preserves the original C++ OpenGL/GLUT source code ([`main.cpp`](./main.cpp)) that inspired **`satlab`**.

## Heritage Overview

- **File:** [`main.cpp`](./main.cpp)
- **Graphics API:** OpenGL 1.x Fixed-Function Pipeline (`GL/glut.h`, `gluLookAt`, `gluPerspective`, `glutSolidSphere`, `GL_LINE_LOOP`)
- **Frame Loop:** `glutTimerFunc(16, update, 0)` (60 FPS timer callback)

## Compiling & Running the Legacy C++ Simulation

### Linux (Ubuntu / Debian)
```bash
sudo apt-get install freeglut3-dev
g++ main.cpp -o satelit -lGL -lGLU -lglut -lm
./satelit
```

### Windows (MSYS2 / MinGW-w64)
```powershell
pacman -S mingw-w64-x86_64-freeglut
g++ main.cpp -o satelit.exe -lfreeglut -lopengl32 -lglu32
./satelit.exe
```

> **Note on Windows `freeglut.dll`:** When running the compiled C++ `.exe` on Windows, ensure `freeglut.dll` from your MinGW `bin/` directory is on your system `PATH` or placed alongside `satelit.exe`. For zero-setup cross-platform 3D execution, use the modern WebGL2 application in the repository root (`npm run dev`).
