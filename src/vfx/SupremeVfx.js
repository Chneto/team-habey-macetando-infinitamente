import soundManager from '../systems/SoundManager.js';

const SUPREME_TRAIL_COLORS = {
  evo_four_fists_cataclysm: 0xf59e0b,
  evo_inner_blazing_sun: 0xf97316,
  evo_absolute_zero_icicle: 0x38bdf8,
  evo_infinite_thor_storm: 0xfacc15,
  evo_carnivorous_forest: 0x22c55e,
  evo_blade_cyclone: 0x2dd4bf,
  evo_event_horizon: 0xc084fc,
  evo_sun_god_judgment: 0xfde047,
  evo_biochemical_deluge: 0x84cc16,
  evo_spacetime_collapse: 0xe879f9,
  evo_golden_stellar_apocalypse: 0xfbbf24,
  evo_ancestors_avatar: 0xd97706,
  fusion_volcanic_tectonic_titan: 0xea580c,
  fusion_nine_winds_blizzard: 0x7dd3fc,
  fusion_corrosive_plasma_cloud: 0xa3e635,
  fusion_paradox_singularity: 0xd946ef,
  fusion_primordial_gaia_wrath: 0x10b981,
  fusion_solar_firmament_wrath: 0xfde047
};

export class SupremeVfx {
  constructor(scene) {
    this.scene = scene;
    this.frameCount = 0;
  }

  update() {
    if (!this.scene?.combatSystem) return;
    if (
      this.scene.isPausedManually ||
      this.scene.isPausedByLevelUp ||
      this.scene.isPausedByDebug ||
      this.scene.isGameOver
    ) {
      return;
    }

    this.frameCount += 1;
    const projectiles = this.scene.combatSystem.playerProjectiles || [];
    const vfxAlpha = this.scene.combatSystem.getVfxAlpha?.(0.75) ?? 0.75;

    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p || !p.sprite?.active) continue;
      const slot = p.slotRef;
      const supId = slot?.data?.stars ? slot.id : null;
      if (!supId) continue;

      if (!p._supremeStyled) {
        p._supremeStyled = true;
        const texKey = `proj_${supId}`;
        if (this.scene.textures.exists(texKey)) {
          p.sprite.setTexture(texKey);
          p.sprite.clearTint();
        }
        soundManager.playSupremeCast(supId);
      }

      // Subtle supreme trail sparks (throttled for 60 FPS stability)
      if ((this.frameCount + i) % 5 === 0 && this.scene.add && this.scene.tweens) {
        const col = SUPREME_TRAIL_COLORS[supId] || 0xfde047;
        const isFusion = slot.data.stars >= 2;
        const mote = this.scene.add
          .circle(p.sprite.x, p.sprite.y, isFusion ? 5 : 3.5, col, vfxAlpha * 0.7)
          .setDepth(13);
        this.scene.tweens.add({
          targets: mote,
          scale: isFusion ? 1.8 : 1.4,
          alpha: 0,
          duration: 180,
          onComplete: () => mote.destroy()
        });
      }
    }
  }
}

export default SupremeVfx;
