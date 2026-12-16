# Optional `.glb` 3D Car Models

Road Spotter renders all 36 BilDex cars out-of-the-box with stylized multi-part procedural Three.js meshes (`src/engine/CarMeshFactory.ts`).

To replace any car with a custom `.glb` model:
1. Place the optimized `.glb` file in `public/models/<car-id>.glb` (for example, `public/models/volvo-240-gl.glb`).
2. Set `modelPath: '/models/<car-id>.glb'` on that car's entry in `src/data/cars.ts`.
3. `CarMeshFactory` automatically normalizes scale to the car's body length, aligns tire bottoms to `y = 0`, and falls back safely to the procedural mesh if the file is missing.
