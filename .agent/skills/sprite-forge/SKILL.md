---
name: nano-banana-sprite-forge
description: Generate and post-process Top-Down 3/4 Dark-Fantasy Stylized HD 4-frame sprite sheets (IDLE, WALK_1, WALK_2, CAST_ATTACK) on solid Chroma Magenta (#FF00FF) backgrounds, strip chroma into true alpha with 1px outline, and emit PNG + JSON metadata into /assets/sprites/ with WebGL zero-crash procedural fallback in AssetManager.js.
---

# Nano Banana Sprite Forge

Generate, chroma-key, outline, and register 4-frame animated sprite sheets and icons for **Team Habey: Macetando Infinitamente**.

## Workflow

1. **Generate raw sprite sheets** in Top-Down 3/4 Dark-Fantasy Stylized HD perspective arranged as a 4-frame horizontal strip (`IDLE`, `WALK_1`, `WALK_2`, `CAST_ATTACK`) over solid `#FF00FF` Chroma Magenta.
2. **Run `/tools/process_sprites.mjs`** (`node tools/process_sprites.mjs`):
   - Converts all pixels within Chroma Magenta tolerance (`#FF00FF`, Euclidean RGB distance `< 65`) to transparent alpha (`alpha = 0`).
   - Applies a `1px` dark/luminous contour around opaque silhouettes for combat readability.
   - Normalizes bounding boxes and exports `.png` textures plus `.json` frame descriptors (`frameWidth`, `frameHeight`, `frames: 4`, `hitbox`) to `/assets/sprites/`.
3. **Register WebGL Zero-Crash Fallback** in `/src/systems/AssetManager.js`:
   - Verify each texture key after preload.
   - Whenever a texture key is missing or fails to load, synthesize a multi-layered animated 4-frame sprite sheet directly in Canvas/WebGL memory so no entity ever renders as a missing texture or black square.

## Completion Criteria

- `/tools/process_sprites.mjs` executes with exit code `0`.
- All 10 characters (plus Petrus's independent floating stone arm sprite), 6 pets (5 rescuable + Spirit Wolf), enemies, bosses, chests, cages, gems, and tilesets exist in `/assets/sprites/` with transparent alpha channels and matching `.json` metadata.
- `AssetManager.js` provides instant procedural multi-frame fallback for every entity key.
