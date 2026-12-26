---
name: auto-qa-runner
description: Launch local HTTP server, run ESLint across /src/, and execute headless Playwright browser verification testing all 10 characters, Petrus 4-arm rigging, HUD non-blocking input, 5+5 slot evolution/fusion liberation, mobile touch controls, and all 11 Debug Panel (P / DEV) buttons with zero console errors.
---

# Auto QA Runner

Automated end-to-end quality assurance runner for **Team Habey: Macetando Infinitamente**.

## Workflow

1. **Static Analysis**:
   - Run `npx eslint src/` and confirm `0` errors and `0` warnings.
2. **Balance & Combinatorics Check**:
   - Run `node tools/validate_balance.mjs` and confirm all catalog and simulation assertions pass.
3. **Playwright Live Browser Verification (`node tools/qa_runner.mjs`)**:
   - Start Vite / local HTTP server and open the game in Chromium via Playwright.
   - Attach listeners to `page.on('pageerror')` and `page.on('console')` to fail on any uncaught exception or console error.
   - Verify all 10 characters appear in the selection screen and start a run with **Petrus, o Elfo de Pedra de 4 Braços**.
   - Confirm Petrus spawns with 4 independent articulated stone arms and `Barragem de Rocha`, and that `AssetManager` textures have transparent alpha (`alpha === 0` at corner pixel `(0,0)`).
   - Verify HUD overlay does not block canvas clicks and mobile touch mode displays the Virtual Joystick + Dash button.
   - Open the Debug Panel via `P` / `⚙️ DEV`, verify `scene.physics.world.isPaused === true`, and click every one of the 11 developer buttons, validating its effect in game state.
   - Verify 5 Active + 5 Passive slot caps and confirm both Active+Passive Evolution and Active+Active Fusion liberate 1 secondary slot cleanly.

## Completion Criteria

- `npx eslint src/` passes with `0` errors.
- `node tools/validate_balance.mjs` passes all checks.
- `node tools/qa_runner.mjs` passes all E2E assertions with `0` console/page errors.
