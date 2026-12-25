---
name: elemental-balance-sim
description: Mathematically validate all 10 characters, 12 active skills, 10 passive skills, 12 active+passive evolutions, 6 active+active dual fusions, 7 elemental reactions, XP curves, and capped endless enemy scaling formulas to guarantee unique IDs, valid recipes, slot liberation, and infinite-loop-free Level Up draws.
---

# Elemental Balance Simulator

Verify the mathematical integrity and combinatorics of **Team Habey: Macetando Infinitamente** via `/tools/validate_balance.mjs`.

## Invariants Checked

1. **Catalog Completeness & Uniqueness**:
   - **10 Elemental Characters** in `src/config/charactersData.js`, starting with `petrus` unlocked and each mapped to a valid starter active skill ID (`1` of `12`).
   - **12 Active Skills**, **10 Passive Skills**, **12 Synergistic Evolutions** (`Active Lv.5 + Passive Lv.5 -> 1 Passive Slot Freed`), and **6 Dual Weapon Fusions** (`Active A Lv.5 + Active B Lv.5 -> 1 Active Slot Freed`) in `src/config/skillsData.js`, all with unique IDs.
   - **7 Elements** (`earth`, `fire`, `ice`, `lightning`, `wind`, `poison`, `arcane`) and **7 Elemental Reactions** in `src/config/elementsData.js`.
2. **Formula Verification**:
   - XP Curve: $\text{XP}(L) = \lfloor 15 \times L^{1.28} + L \times 10 \rfloor$.
   - Endless Enemy Scaling with Kill Cap (Ciclo 2+):
     $$\text{BonusKills}(T, K) = \min(K \times 0.0015, T \times 0.25)$$
     $$\text{ForceMultiplier}(T, K) = 1 + T \times 0.30 + \text{BonusKills}(T, K) + 0.14 \times \max(0, T - 6)^2$$
3. **Level-Up Monte Carlo Simulation**:
   - Simulate 100 full runs from Level 1 to Level 60+ across all 10 characters, including Reroll, Banish, Skip, Synergistic Evolution slot liberation, Dual Fusion slot liberation, `consumedSkills` exclusion, and Limit Break fallback when all 5+5 slots are maxed.

## Completion Criteria

- `node tools/validate_balance.mjs` exits with code `0` and reports zero ID collisions, zero broken evolution/fusion recipes, and zero deadlocks across 100 simulated runs.
