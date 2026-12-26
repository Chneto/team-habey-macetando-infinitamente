import { CHARACTERS_DATA } from '../config/charactersData.js';
import { BIOMES } from '../config/biomesData.js';
import { COLUMNS, SHEETS, frameCount, frameSize } from '../config/spriteSheets.js';
import { ENEMY_TYPES, MINI_BOSS_TEMPLATES, MAIN_BOSS_TEMPLATES, FINAL_BOSS_TEMPLATE, PETS_DATA } from '../config/enemiesData.js';

/** Imagens soltas que o gerador de arte entrega; sem o arquivo, vale o desenho reserva daqui. */
const IMAGES = [
  'petrus_rock_arm', 'treasure_chest', 'pet_cage', 'arcane_floor', 'xp_gem', 'super_xp_gem',
  'proj_rock', 'proj_fireball', 'proj_icelance', 'proj_thorn', 'proj_chakram', 'proj_void_orb', 'proj_solar_hammer',
  'proj_temporal_needle', 'proj_acid_flask', 'proj_meteor', 'proj_totem', 'enemy_proj_bolt',
  'particle_spark', 'particle_dust', 'decal_splat', 'hazard_crystal', 'hazard_mana_geyser',
  'biome_column', 'biome_rubble', 'biome_ice', 'biome_mud',
  'hero_stone', 'hero_crack', 'hero_ember', 'hero_phoenix', 'hero_crystal', 'hero_snow', 'hero_rod', 'hero_fist', 'hero_roots',
  'hero_tornado', 'hero_slash', 'hero_eye', 'hero_portal', 'hero_beam', 'hero_shield', 'hero_grenade', 'hero_mist', 'hero_clock', 'lore_page'
];

export class AssetManager {
  static loadSheet(scene, key, spec) {
    const size = frameSize(spec);
    scene.load.spritesheet(key, `assets/sprites/${key}.png`, { frameWidth: size, frameHeight: size });
  }

  static preload(scene) {
    // Suppress default file missing crash; fallback generator handles any failed file seamlessly
    scene.load.on('loaderror', () => {});

    for (const char of CHARACTERS_DATA) {
      this.loadSheet(scene, char.spriteKey, SHEETS.mage);
    }

    for (const pet of PETS_DATA) {
      this.loadSheet(scene, pet.spriteKey, SHEETS.pet);
    }

    for (const enemy of ENEMY_TYPES) {
      this.loadSheet(scene, enemy.spriteKey, SHEETS.enemy);
    }

    const bossKeys = new Set([
      FINAL_BOSS_TEMPLATE.spriteKey,
      ...MINI_BOSS_TEMPLATES.map((b) => b.spriteKey).filter(Boolean),
      ...MAIN_BOSS_TEMPLATES.map((b) => b.spriteKey).filter(Boolean)
    ]);
    for (const bossKey of bossKeys) {
      this.loadSheet(scene, bossKey, SHEETS.boss);
    }

    for (const key of IMAGES) scene.load.image(key, `assets/sprites/${key}.png`);
    scene.load.spritesheet('biome_torch', 'assets/sprites/biome_torch.png', { frameWidth: 28, frameHeight: 52 });
    for (const biome of BIOMES) {
      scene.load.image(biome.floorKey, `assets/sprites/${biome.floorKey}.png`);
      scene.load.spritesheet(biome.decorKey, `assets/sprites/${biome.decorKey}.png`, { frameWidth: 64, frameHeight: 64 });
      scene.load.spritesheet(`landmark_${biome.id}`, `assets/sprites/landmark_${biome.id}.png`, { frameWidth: 192, frameHeight: 192 });
    }
  }

  static ensureAllAssets(scene) {
    for (const char of CHARACTERS_DATA) {
      this.ensureSheet(scene, char.spriteKey, SHEETS.mage, char.primaryColor, char.accentColor);
    }

    for (const pet of PETS_DATA) {
      this.ensureSheet(scene, pet.spriteKey, SHEETS.pet, pet.color, 0xffffff);
    }

    for (const enemy of ENEMY_TYPES) {
      this.ensureSheet(scene, enemy.spriteKey, SHEETS.enemy, enemy.color, 0xef4444);
    }

    for (const mb of MINI_BOSS_TEMPLATES) {
      if (mb.spriteKey) {
        this.ensureSheet(scene, mb.spriteKey, SHEETS.boss, mb.tint || 0x4c1d95, 0xfbbf24);
      }
    }
    for (const b of [...MAIN_BOSS_TEMPLATES, FINAL_BOSS_TEMPLATE]) {
      if (b.spriteKey) {
        this.ensureSheet(scene, b.spriteKey, SHEETS.boss, b.tint || 0x991b1b, 0xfef08a);
      }
    }

    this.ensureSingleTexture(scene, 'petrus_rock_arm', 32, 32, (ctx) => {
      ctx.clearRect(0, 0, 32, 32);
      ctx.fillStyle = '#78716c';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(16, 16, 11, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold knuckle brace & amber magma vein
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(17, 9, 3, 14);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(20, 16, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    this.ensureSingleTexture(scene, 'treasure_chest', 48, 48, (ctx) => {
      ctx.clearRect(0, 0, 48, 48);
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.fillRect(8, 14, 32, 24);
      ctx.strokeRect(8, 14, 32, 24);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(21, 22, 6, 8);
    });

    this.ensureSingleTexture(scene, 'pet_cage', 48, 48, (ctx) => {
      ctx.clearRect(0, 0, 48, 48);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(24, 24, 18, 0, Math.PI * 2);
      ctx.stroke();
      for (let x = 14; x <= 34; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, 9);
        ctx.lineTo(x, 39);
        ctx.stroke();
      }
    });

    this.ensureSingleTexture(scene, 'arcane_floor', 128, 128, (ctx) => {
      ctx.fillStyle = '#121521';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#1a1f30';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, 60, 60);
      ctx.strokeRect(66, 2, 60, 60);
      ctx.strokeRect(2, 66, 60, 60);
      ctx.strokeRect(66, 66, 60, 60);
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.14)';
      ctx.beginPath();
      ctx.arc(64, 64, 20, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Procedural Combat & Pickup Textures
    this.ensureSingleTexture(scene, 'xp_gem', 20, 20, (ctx) => {
      ctx.clearRect(0, 0, 20, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, 2);
      ctx.lineTo(17, 10);
      ctx.lineTo(10, 18);
      ctx.lineTo(3, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    this.ensureSingleTexture(scene, 'super_xp_gem', 28, 28, (ctx) => {
      ctx.clearRect(0, 0, 28, 28);
      ctx.fillStyle = '#f43f5e';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.lineTo(25, 14);
      ctx.lineTo(14, 26);
      ctx.lineTo(3, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    this.ensureSingleTexture(scene, 'projectile_orb', 24, 24, (ctx) => {
      ctx.clearRect(0, 0, 24, 24);
      const grad = ctx.createRadialGradient(12, 12, 2, 12, 12, 11);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(12, 12, 11, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bespoke Weapon Projectile Textures
    // 1. Petrus Rock / Boulder (jagged octagonal stone with glowing amber core)
    this.ensureSingleTexture(scene, 'proj_rock', 28, 28, (ctx) => {
      ctx.clearRect(0, 0, 28, 28);
      ctx.fillStyle = '#78716c';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.lineTo(23, 6);
      ctx.lineTo(26, 14);
      ctx.lineTo(22, 23);
      ctx.lineTo(13, 26);
      ctx.lineTo(5, 22);
      ctx.lineTo(2, 13);
      ctx.lineTo(6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(14, 9);
      ctx.lineTo(19, 14);
      ctx.lineTo(14, 19);
      ctx.lineTo(9, 14);
      ctx.closePath();
      ctx.fill();
    });

    // 2. Ignis Fireball (blazing directional comet pointing right -> 0 rad)
    this.ensureSingleTexture(scene, 'proj_fireball', 32, 22, (ctx) => {
      ctx.clearRect(0, 0, 32, 22);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(2, 11);
      ctx.lineTo(14, 3);
      ctx.lineTo(28, 11);
      ctx.lineTo(14, 19);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(20, 11, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(22, 11, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Crya Ice Lance (crystalline diamond spearhead pointing right -> 0 rad)
    this.ensureSingleTexture(scene, 'proj_icelance', 34, 16, (ctx) => {
      ctx.clearRect(0, 0, 34, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 8);
      ctx.lineTo(12, 3);
      ctx.lineTo(32, 8);
      ctx.lineTo(12, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(8, 8);
      ctx.lineTo(15, 5);
      ctx.lineTo(28, 8);
      ctx.lineTo(15, 11);
      ctx.closePath();
      ctx.fill();
    });

    // 4. Sylas Poison Thorn (barbed emerald bramble spike pointing right -> 0 rad)
    this.ensureSingleTexture(scene, 'proj_thorn', 28, 16, (ctx) => {
      ctx.clearRect(0, 0, 28, 16);
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 8);
      ctx.lineTo(10, 2);
      ctx.lineTo(10, 5);
      ctx.lineTo(26, 8);
      ctx.lineTo(10, 11);
      ctx.lineTo(10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.moveTo(10, 8);
      ctx.lineTo(22, 8);
      ctx.strokeStyle = '#bbf7d0';
      ctx.stroke();
    });

    // 5. Zephyr Wind Chakram (4-bladed spinning glaive ring)
    this.ensureSingleTexture(scene, 'proj_chakram', 30, 30, (ctx) => {
      ctx.clearRect(0, 0, 30, 30);
      ctx.strokeStyle = '#ecfeff';
      ctx.fillStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(15 + Math.cos(a) * 5, 15 + Math.sin(a) * 5);
        ctx.lineTo(15 + Math.cos(a + 0.35) * 14, 15 + Math.sin(a + 0.35) * 14);
        ctx.lineTo(15 + Math.cos(a + 0.8) * 7, 15 + Math.sin(a + 0.8) * 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(15, 15, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#99f6e4';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    });

    // 6. Nyx Void Orb (dark singularity core with violet corona)
    this.ensureSingleTexture(scene, 'proj_void_orb', 28, 28, (ctx) => {
      ctx.clearRect(0, 0, 28, 28);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(14, 14, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3b0764';
      ctx.beginPath();
      ctx.arc(14, 14, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090414';
      ctx.beginPath();
      ctx.arc(14, 14, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 7. Solarius Solar Hammer (radiant golden warhammer)
    this.ensureSingleTexture(scene, 'proj_solar_hammer', 32, 32, (ctx) => {
      ctx.clearRect(0, 0, 32, 32);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      // Handle
      ctx.fillStyle = '#b45309';
      ctx.fillRect(14, 14, 4, 15);
      ctx.strokeRect(14, 14, 4, 15);
      // Hammer head
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(6, 5, 20, 10);
      ctx.strokeRect(6, 5, 20, 10);
      // Sun core
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(16, 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 8. Chronos Temporal Needle (golden clock-hand spear pointing right -> 0 rad)
    this.ensureSingleTexture(scene, 'proj_temporal_needle', 34, 16, (ctx) => {
      ctx.clearRect(0, 0, 34, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 8);
      ctx.lineTo(10, 4);
      ctx.lineTo(14, 6);
      ctx.lineTo(32, 8);
      ctx.lineTo(14, 10);
      ctx.lineTo(10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(10, 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 9. Alchemius Acid Flask (corked glass alchemical flask with bubbling neon-lime acid)
    this.ensureSingleTexture(scene, 'proj_acid_flask', 28, 28, (ctx) => {
      ctx.clearRect(0, 0, 28, 28);
      // Cork & Neck
      ctx.fillStyle = '#a16207';
      ctx.fillRect(11, 2, 6, 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(10, 5, 8, 4);
      // Bulb body
      ctx.fillStyle = '#1a2e05';
      ctx.strokeStyle = '#ecfccb';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(14, 17, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bubbling toxic liquid
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(14, 18, 7.2, 0.15, Math.PI - 0.15);
      ctx.fill();
      ctx.fillStyle = '#bef264';
      ctx.beginPath();
      ctx.arc(12, 16, 2.2, 0, Math.PI * 2);
      ctx.arc(16, 19, 1.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // 10. Meteor Rain Falling Comet (blazing volcanic meteor boulder)
    this.ensureSingleTexture(scene, 'proj_meteor', 36, 36, (ctx) => {
      ctx.clearRect(0, 0, 36, 36);
      // Flame wake
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(6, 28);
      ctx.lineTo(18, 2);
      ctx.lineTo(34, 16);
      ctx.lineTo(24, 30);
      ctx.closePath();
      ctx.fill();
      // Molten rock core
      ctx.fillStyle = '#44403c';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(16, 20, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(15, 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // 11. Spirit Totem Pillar (ancestral carved emerald & gold runic totem)
    this.ensureSingleTexture(scene, 'proj_totem', 36, 44, (ctx) => {
      ctx.clearRect(0, 0, 36, 44);
      // Totem wings
      ctx.fillStyle = '#065f46';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 14);
      ctx.lineTo(34, 14);
      ctx.lineTo(28, 22);
      ctx.lineTo(8, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Central carved pillar
      ctx.fillStyle = '#422006';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.fillRect(11, 6, 14, 32);
      ctx.strokeRect(11, 6, 14, 32);
      // Glowing spirit eyes & rune core
      ctx.fillStyle = '#6ee7b7';
      ctx.fillRect(13, 11, 3, 3);
      ctx.fillRect(20, 11, 3, 3);
      ctx.beginPath();
      ctx.arc(18, 24, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // 12. Enemy Ranged Dark-Fantasy Energy Bolt (pointing right -> 0 rad)
    this.ensureSingleTexture(scene, 'enemy_proj_bolt', 24, 16, (ctx) => {
      ctx.clearRect(0, 0, 24, 16);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, 8);
      ctx.lineTo(10, 2);
      ctx.lineTo(22, 8);
      ctx.lineTo(10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(13, 8, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    this.ensureSingleTexture(scene, 'particle_spark', 12, 12, (ctx) => {
      ctx.clearRect(0, 0, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    for (const key of ['particle_dust', 'decal_splat']) {
      this.ensureSingleTexture(scene, key, 16, 16, (ctx) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(8, 8, 6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    this.ensureSingleTexture(scene, 'hazard_crystal', 40, 40, (ctx) => {
      ctx.clearRect(0, 0, 40, 40);
      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, 3);
      ctx.lineTo(34, 20);
      ctx.lineTo(20, 37);
      ctx.lineTo(6, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    this.ensureSingleTexture(scene, 'hazard_mana_geyser', 44, 44, (ctx) => {
      ctx.clearRect(0, 0, 44, 44);
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(14, 165, 233, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(22, 22, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(22, 22, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    this.ensureSupremeProjectileTextures(scene);
  }

  static ensureSupremeProjectileTextures(scene) {
    const specs = [
      // 12 Evoluções (★)
      { id: 'evo_four_fists_cataclysm', size: 36, shape: 'boulder', c1: '#78716c', c2: '#f59e0b', core: '#fef08a' },
      { id: 'evo_inner_blazing_sun', size: 36, shape: 'star', c1: '#dc2626', c2: '#f97316', core: '#fef08a' },
      { id: 'evo_absolute_zero_icicle', size: 36, shape: 'lance', c1: '#0284c7', c2: '#38bdf8', core: '#f0f9ff' },
      { id: 'evo_infinite_thor_storm', size: 36, shape: 'star', c1: '#eab308', c2: '#38bdf8', core: '#ffffff' },
      { id: 'evo_carnivorous_forest', size: 36, shape: 'lance', c1: '#15803d', c2: '#4ade80', core: '#dcfce7' },
      { id: 'evo_blade_cyclone', size: 36, shape: 'chakram', c1: '#0d9488', c2: '#5eead4', core: '#f0fdfa' },
      { id: 'evo_event_horizon', size: 36, shape: 'vortex', c1: '#4c1d95', c2: '#c084fc', core: '#090a12' },
      { id: 'evo_sun_god_judgment', size: 36, shape: 'star', c1: '#d97706', c2: '#fde047', core: '#ffffff' },
      { id: 'evo_biochemical_deluge', size: 36, shape: 'flask', c1: '#365314', c2: '#84cc16', core: '#ecfccb' },
      { id: 'evo_spacetime_collapse', size: 36, shape: 'lance', c1: '#7e22ce', c2: '#e879f9', core: '#fdf4ff' },
      { id: 'evo_golden_stellar_apocalypse', size: 36, shape: 'boulder', c1: '#b45309', c2: '#fbbf24', core: '#fef9c3' },
      { id: 'evo_ancestors_avatar', size: 36, shape: 'vortex', c1: '#92400e', c2: '#fbbf24', core: '#fef3c7' },
      // 6 Fusões Duplas (★★)
      { id: 'fusion_volcanic_tectonic_titan', size: 42, shape: 'boulder', c1: '#991b1b', c2: '#f97316', core: '#fde047', double: true },
      { id: 'fusion_nine_winds_blizzard', size: 42, shape: 'chakram', c1: '#0369a1', c2: '#7dd3fc', core: '#ffffff', double: true },
      { id: 'fusion_corrosive_plasma_cloud', size: 42, shape: 'flask', c1: '#4d7c0f', c2: '#a3e635', core: '#facc15', double: true },
      { id: 'fusion_paradox_singularity', size: 42, shape: 'vortex', c1: '#581c87', c2: '#e879f9', core: '#38bdf8', double: true },
      { id: 'fusion_primordial_gaia_wrath', size: 42, shape: 'lance', c1: '#065f46', c2: '#34d399', core: '#fde047', double: true },
      { id: 'fusion_solar_firmament_wrath', size: 42, shape: 'star', c1: '#b45309', c2: '#fde047', core: '#ffffff', double: true }
    ];

    for (const s of specs) {
      this.ensureSingleTexture(scene, `proj_${s.id}`, s.size, s.size, (ctx) => {
        const half = s.size / 2;
        ctx.clearRect(0, 0, s.size, s.size);

        // Luminous outer aura
        const grad = ctx.createRadialGradient(half, half, 2, half, half, half - 1);
        grad.addColorStop(0, s.core);
        grad.addColorStop(0.55, s.c2);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(half, half, half - 1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = s.c1;
        ctx.strokeStyle = s.double ? '#fde047' : s.c2;
        ctx.lineWidth = s.double ? 2.4 : 1.8;

        if (s.shape === 'lance') {
          ctx.beginPath();
          ctx.moveTo(s.size - 3, half);
          ctx.lineTo(half - 2, half - 9);
          ctx.lineTo(4, half);
          ctx.lineTo(half - 2, half + 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (s.shape === 'chakram') {
          ctx.beginPath();
          ctx.arc(half, half, half - 5, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(half + Math.cos(a) * (half - 10), half + Math.sin(a) * (half - 10));
            ctx.lineTo(half + Math.cos(a + 0.35) * (half - 2), half + Math.sin(a + 0.35) * (half - 2));
            ctx.stroke();
          }
        } else if (s.shape === 'vortex') {
          ctx.beginPath();
          ctx.arc(half, half, half - 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = s.core;
          ctx.beginPath();
          ctx.arc(half, half, half - 11, 0, Math.PI * 1.6);
          ctx.stroke();
        } else if (s.shape === 'flask') {
          ctx.beginPath();
          ctx.arc(half, half + 2, half - 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = s.core;
          ctx.fillRect(half - 4, 4, 8, 6);
        } else {
          // Star / Boulder polygon
          const pts = s.shape === 'star' ? 8 : 6;
          ctx.beginPath();
          for (let i = 0; i < pts * 2; i++) {
            const r = i % 2 === 0 ? half - 3 : half - 10;
            const a = (i * Math.PI) / pts;
            const px = half + Math.cos(a) * r;
            const py = half + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Crisp inner core pip
        ctx.fillStyle = s.core;
        ctx.beginPath();
        ctx.arc(half, half, s.double ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  static isValidTexture(scene, key, minFrames = 1) {
    if (!scene.textures.exists(key) || key === '__MISSING') return false;
    const tex = scene.textures.get(key);
    if (!tex || tex.key === '__MISSING') return false;
    const source = tex.source?.[0];
    if (!source || !source.width || !source.height) return false;
    if (minFrames > 1 && tex.frameTotal < minFrames) return false;
    return true;
  }

  static ensureSingleTexture(scene, key, width, height, drawFn) {
    if (this.isValidTexture(scene, key, 1)) return;
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const canvasTex = scene.textures.createCanvas(key, width, height);
    const ctx = canvasTex.getContext();
    drawFn(ctx);
    canvasTex.refresh();
  }

  static ensureSheet(scene, key, spec, primaryHexInt, accentHexInt) {
    const frames = frameCount(spec);
    if (this.isValidTexture(scene, key, frames)) return;
    if (scene.textures.exists(key)) scene.textures.remove(key);

    const size = frameSize(spec);
    const fw = spec.box * spec.px;
    const fh = fw;
    const width = size * COLUMNS;
    const height = size * Math.ceil(frames / COLUMNS);
    const canvasTex = scene.textures.createCanvas(key, width, height);
    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, width, height);

    const primary = `#${primaryHexInt.toString(16).padStart(6, '0')}`;
    const accent = `#${accentHexInt.toString(16).padStart(6, '0')}`;

    for (let f = 0; f < frames; f++) {
      const ox = (f % COLUMNS) * size;
      const oy = Math.floor(f / COLUMNS) * size;
      const cx = ox + size / 2;
      const cy = oy + size / 2 + (f % 2 ? -2 : 0);
      const legShift = f % 2 ? 3 : -3;

      // Legs
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx - 6, cy + fh * 0.24 + legShift, fw * 0.08, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy + fh * 0.24 - legShift, fw * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Cloak & Torso
      ctx.fillStyle = primary;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, fw * 0.22, fh * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(cx, cy - fh * 0.16, fw * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Accent Rune / Cast Glow
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(cx, cy, fw * 0.06, 0, Math.PI * 2);
      ctx.fill();

      canvasTex.add(f, 0, ox, oy, size, size);
    }

    canvasTex.refresh();
  }
}

export default AssetManager;
