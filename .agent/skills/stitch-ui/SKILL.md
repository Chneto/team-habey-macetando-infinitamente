---
name: stitch-ui-architect
description: Build Arcane Dark Fantasy & Neon Trim responsive HTML5/CSS3 UI overlays and wire them to Phaser 3 via DOM CustomEvents without blocking canvas input or mobile touch controls.
---

# Stitch UI Architect

Design and bind the **Arcane Dark Fantasy & Neon Trim** DOM overlay layer (`index.html`, `css/style.css`, `src/ui/UIManager.js`, `src/ui/DebugPanel.js`) to the Phaser 3 WebGL engine.

## Workflow

1. **Non-Blocking HUD Layering**:
   - Root `#ui-layer` uses `pointer-events: none; width: 100vw; height: 100vh; touch-action: none;`.
   - Interactive modals, buttons, sliders, and cards explicitly set `pointer-events: auto`.
2. **Responsive Screens & Modals**:
   - **Main Menu & Character Select**: 10 Elemental Mages grid showing portrait, element badge, base stats, starter weapon, innate passive, and unlock button.
   - **HUD**: Top bar with HP bar, XP bar, Level badge, Wave/Timer clock (locks in red during Boss encounters with 03:00 Blood Curse sub-timer), Kill count, Gold counter, VFX Opacity slider (`20%`–`100%`), and `⚙️ DEV` button (`P`).
   - **5+5 Slot Bar**: 5 Active Skill slots and 5 Passive Skill slots with level pips (`1`–`5`) and evolution stars (`★` / `★★`).
   - **Level Up Modal**: 3 cards (4 for Chronos) with Rarity Frames (Silver Common `+1`, Blue Rare `+2`, Purple Epic `+3`, Gold Legendary `MAX Nv.5`), Synergy Hint Badges, plus `Reroll`, `Banish`, and `Skip (+50% XP)` buttons.
   - **Talent Shop, Grimoire & DPS Analytics**: Full modal overlays persisted via `SaveManager.js`, plus end-of-run DPS breakdown table per skill and pet.
   - **Mobile Controls**: Virtual Joystick (left zone) + dedicated Dash button (right zone) with stamina charges.
3. **Event Bridge**:
   - Communicate between DOM UI and Phaser scenes via `window.dispatchEvent(new CustomEvent('habey:...', { detail }))`.

## Completion Criteria

- All HUD bars allow click/touch pass-through to the Phaser canvas (`pointer-events: none` on containers).
- Mobile virtual joystick and Dash button respond to touch/pointer input.
- All modals (Character Select, Talent Shop, Grimoire, Level Up, Game Over DPS Analytics, and 11-button Debug Panel) open, update, and close cleanly without console errors.
