import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  HERO_SKILL_VFX_PROFILES,
  resolveHeroDamageElement,
  drawHeroWeaponSkillAura,
  drawHeroSkillWindup,
  drawHeroSkillSlash,
  drawHeroImpactSignature,
  drawEnemyHitReaction,
  drawHeroGroundDecal,
  spawnElementalDeathBurst,
  renderElementalCorpseOverlay,
  drawHarmonicStaffRibbon,
  drawArticulatedChainArc,
  drawCalligraphyInkSweep,
  drawBaguaTrigramRing,
  drawStainedGlassButterfly,
  drawLotusMandalaPetalRing,
  drawSolarLanceStreak,
  drawSolarEclipseHalo,
  drawTuanPortal,
  drawTuanScreenDimensionChains,
  drawTuanC3RiftPerimeter,
  drawTuanDim2WorldEnvironment,
  drawFloatingDimCube,
  drawCosmicRiftRibbon,
} from "./heroSkillVfx";
import { spawnEnemyDeathVfx, renderDeadCorpse } from "./deathVfx";
import {
  drawUpgradedSlash,
  drawUpgradedProjectile,
  drawHeroBody,
  drawHeroWeapon,
  drawHeroPassiveAura,
  drawUltimateSequence,
  drawUyenWorldEffects,
  drawHauWorldEffects,
  drawLamWorldEffects,
  drawSanyWorldEffects,
  drawEnemyStatusVfx,
  drawDungCerberusForm,
  drawDungCerberusUlt,
  drawTinChristmasGiftCrystal,
} from "./weaponRenderer";

const ALL_30_HEROES = [
  "dung",
  "tin",
  "kin",
  "trung",
  "eohyen",
  "longhoi",
  "duccong",
  "gau",
  "bao",
  "danh",
  "luan",
  "taidu",
  "nguyen",
  "duy",
  "phong",
  "dang",
  "thien",
  "thanh",
  "nhi",
  "minh",
  "ducanh",
  "bach",
  "thai",
  "khair",
  "uyen",
  "hau",
  "lam",
  "sany",
  "nhat",
  "tuan",
] as const;

const HERO_SLASH_KINDS: Record<string, string[]> = {
  dung: ["dung_c1_charge", "dung_cerberus_bite", "dung_c2_awaken", "dung_c3_howl_ring"],
  tin: ["tin_c1_blood_rift", "tin_c2_twin_shard_cast", "tin_c3_monochrome_cross", "tin_resonance_surge"],
  kin: ["kin_gale_slash", "kin_c2_recoil_gale", "kin_c3_tempest_seal"],
  trung: ["trung_c1_sky_thunder_seal", "trung_c2_orb_ward", "trung_c2_orb_detonate", "arcane_orb_burst", "trung_c3_meteor_crater"],
  eohyen: ["eohyen_frost_slash", "eohyen_c2_ice_bastion", "eohyen_c3_blizzard_crown", "eohyen_pillar_pulse"],
  longhoi: ["longhoi_c1_fox_fan", "longhoi_c2_fox_step", "longhoi_c3_nine_tails_pyre", "longhoi_burn_detonate", "longhoi_nine_tails_clone", "longhoi_foxfire_burst"],
  duccong: ["duccong_c1_orb_launch", "duccong_c1_orb_nova", "duccong_c2_singularity", "duccong_c3_galaxy_collapse", "duccong_pad_warp", "duccong_resonance_nova", "duccong_warp_shockwave"],
  gau: ["gau_punch", "gau_c1_seismic_slap", "gau_c2_counter_guard", "gau_shockring", "gau_c3_quake_crater", "gau_rage_eruption"],
  bao: ["bao_slash", "bao_c1_shadow_crescent", "bao_c2_smoke_vanish", "bao_c3_clone_lattice", "bao_mark_shatter"],
  danh: ["danh_kiem_khi_slash", "danh_c2_dragon_launch", "danh_firebreath", "danh_dragon_shockring", "danh_c3_dragon_nova", "danh_sky_dragon_impact"],
  luan: ["luan_c1_rift_fan", "luan_portal_wave", "luan_c3_prism_fracture"],
  taidu: ["taidu_hex_blast", "taidu_c2_emp_salvo", "taidu_c3_orbital_lock"],
  nguyen: ["nguyen_wave", "nguyen_c2_lotus_ward", "nguyen_lotus_boom", "nguyen_c3_sanctuary_bloom"],
  duy: ["duy_c1_substitute_seal", "duy_c2_shuriken_fan", "duy_c3_cyclone_storm"],
  phong: ["phong_c1_shadow_slash", "phong_swap_burst", "phong_c3_mark", "phong_c3_death_ring"],
  dang: ["dang_punch", "dang_c1_tiger_roar", "dang_black_shield_boom", "dang_c3_frenzy_sigil"],
  thien: [
    "thien_c1_sword_halo",
    "thien_ascend_halo",
    "thien_god_halo",
    "thien_c2_time_dome",
    "thien_c2_time_shatter",
    "thien_c3_gate_arrival",
    "thien_c3_gate_return",
    "thien_c4_solar_judgement",
  ],
  thanh: ["thanh_snake_fan", "thanh_devour_bite", "thanh_shield_pulse"],
  nhi: ["nhi_c1_revolver_snap", "nhi_c2_flask_scatter", "nhi_c3_hunt_lock", "nhi_mist_pulse"],
  minh: ["minh_chain_rect", "minh_c2_banishment_seal", "minh_c3_celestial_jail"],
  ducanh: ["ducanh_c1_ignition_wheel", "ducanh_c2_anvil_bastion", "ducanh_c3_meteor_slam", "ducanh_passive_iron_shell"],
  bach: ["bach_cross_slash", "bach_c1_wind_terminus", "bach_c2_fan_recoil", "bach_c3_phantom_matrix"],
  thai: ["thai_arena_cleave", "thai_cyclone_ring", "thai_c3_colosseum_brand"],
  khair: ["khair_c1_beacon_deploy", "khair_sniper_muzzle", "khair_recoil_blast"],
  uyen: ["uyen_note_cast", "uyen_boomerang_cast", "uyen_dome_burst", "uyen_symphony_beat", "uyen_death_save"],
  hau: ["hau_sickle_sweep", "hau_chain_cast", "hau_vital_shatter", "hau_parry_stance", "hau_parry_riposte", "hau_exec_finisher"],
  lam: ["lam_ink_cast", "lam_pincer_cast", "lam_bagua_cast", "lam_pentagram_pulse", "lam_seal_reaction"],
  sany: ["sany_charm_cast", "sany_hypnosis_wave", "sany_force_field", "sany_dung_summon", "sany_oath_barrier"],
  nhat: ["nhat_javelin_throw", "nhat_c1_split", "nhat_c2_dash", "nhat_c3_awaken"],
  tuan: ["tuan_phase_slash", "tuan_c1_portal_cast", "tuan_c1_dim_double_slash", "tuan_c2_dim_shift", "tuan_c2_c3_launch_slash", "tuan_c3_domain_cast", "tuan_passive_revive"],
};

function createStrictCanvasCtx(label: string) {
  let shadowBlurVal = 0;
  let gcoVal = "source-over";
  let stackDepth = 0;
  let calls = 0;

  const assertFiniteNums = (fnName: string, nums: number[]) => {
    for (let i = 0; i < nums.length; i++) {
      assert.ok(
        Number.isFinite(nums[i]),
        `[${label}] ${fnName} arg #${i} must be finite, got ${nums[i]}`
      );
    }
  };

  const makeGrad = () => ({
    addColorStop(offset: number, color: string) {
      assert.ok(Number.isFinite(offset) && offset >= 0 && offset <= 1, `[${label}] invalid gradient stop ${offset}`);
      assert.equal(typeof color, "string");
    },
  });

  const ctx: any = {
    fillStyle: "#FFFFFF",
    strokeStyle: "#FFFFFF",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    globalAlpha: 1,
    font: "12px sans-serif",
    textAlign: "left",
    textBaseline: "alphabetic",
    get shadowBlur() {
      return shadowBlurVal;
    },
    set shadowBlur(v: number) {
      assert.ok(Number.isFinite(v) && v <= 0, `[${label}] forbidden ctx.shadowBlur > 0: ${v}`);
      shadowBlurVal = v;
    },
    get globalCompositeOperation() {
      return gcoVal;
    },
    set globalCompositeOperation(v: string) {
      assert.notEqual(v, "lighter", `[${label}] forbidden globalCompositeOperation = "lighter"`);
      gcoVal = v;
    },
    save() {
      stackDepth++;
      calls++;
    },
    restore() {
      stackDepth = Math.max(0, stackDepth - 1);
      calls++;
    },
    translate(x: number, y: number) {
      assertFiniteNums("translate", [x, y]);
      calls++;
    },
    rotate(a: number) {
      assertFiniteNums("rotate", [a]);
      calls++;
    },
    scale(sx: number, sy: number) {
      assertFiniteNums("scale", [sx, sy]);
      calls++;
    },
    beginPath() {
      calls++;
    },
    closePath() {
      calls++;
    },
    moveTo(x: number, y: number) {
      assertFiniteNums("moveTo", [x, y]);
      calls++;
    },
    lineTo(x: number, y: number) {
      assertFiniteNums("lineTo", [x, y]);
      calls++;
    },
    quadraticCurveTo(cpx: number, cpy: number, x: number, y: number) {
      assertFiniteNums("quadraticCurveTo", [cpx, cpy, x, y]);
      calls++;
    },
    bezierCurveTo(cp1x: number, cp1y: number, cp2x: number, cp2y: number, x: number, y: number) {
      assertFiniteNums("bezierCurveTo", [cp1x, cp1y, cp2x, cp2y, x, y]);
      calls++;
    },
    arc(x: number, y: number, r: number, startAngle: number, endAngle: number) {
      assertFiniteNums("arc", [x, y, r, startAngle, endAngle]);
      assert.ok(r >= 0.25, `[${label}] arc radius must be >= 0.25, got ${r}`);
      calls++;
    },
    ellipse(x: number, y: number, rx: number, ry: number, rot: number, sa: number, ea: number) {
      assertFiniteNums("ellipse", [x, y, rx, ry, rot, sa, ea]);
      assert.ok(rx >= 0.25 && ry >= 0.25, `[${label}] ellipse radii must be >= 0.25, got ${rx}, ${ry}`);
      calls++;
    },
    rect(x: number, y: number, w: number, h: number) {
      assertFiniteNums("rect", [x, y, w, h]);
      calls++;
    },
    roundRect(x: number, y: number, w: number, h: number, r: number | number[] = 0) {
      assertFiniteNums("roundRect", [x, y, w, h]);
      if (typeof r === "number") assertFiniteNums("roundRect.r", [r]);
      calls++;
    },
    fillRect(x: number, y: number, w: number, h: number) {
      assertFiniteNums("fillRect", [x, y, w, h]);
      calls++;
    },
    strokeRect(x: number, y: number, w: number, h: number) {
      assertFiniteNums("strokeRect", [x, y, w, h]);
      calls++;
    },
    fill() {
      calls++;
    },
    stroke() {
      calls++;
    },
    clip() {
      calls++;
    },
    setLineDash() {
      assert.fail(`[${label}] forbidden ctx.setLineDash call`);
    },
    createLinearGradient(x0: number, y0: number, x1: number, y1: number) {
      assertFiniteNums("createLinearGradient", [x0, y0, x1, y1]);
      return makeGrad();
    },
    createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number) {
      assertFiniteNums("createRadialGradient", [x0, y0, r0, x1, y1, r1]);
      assert.ok(r0 >= 0 && r1 >= 0.25, `[${label}] radial gradient invalid radii ${r0}, ${r1}`);
      return makeGrad();
    },
    getStats: () => ({ calls, stackDepth }),
  };

  return ctx;
}

test("all 30 heroes have complete, distinct VFX profiles", () => {
  assert.equal(Object.keys(HERO_SKILL_VFX_PROFILES).length, 30);
  const motifs = new Set<string>();
  const elements = new Set<string>();
  const deathStyles = new Set<string>();

  for (const heroId of ALL_30_HEROES) {
    const prof = HERO_SKILL_VFX_PROFILES[heroId];
    assert.ok(prof, `Missing VFX profile for ${heroId}`);
    assert.ok(prof.element, `Missing element for ${heroId}`);
    assert.ok(prof.motif, `Missing motif for ${heroId}`);
    assert.ok(prof.deathStyle, `Missing deathStyle for ${heroId}`);
    motifs.add(prof.motif);
    elements.add(prof.element);
    deathStyles.add(prof.deathStyle);

    const resolved = resolveHeroDamageElement(heroId);
    assert.equal(resolved.heroId, heroId);
    assert.equal(resolved.element, prof.element);
    assert.equal(resolved.deathStyle, prof.deathStyle);
  }

  assert.equal(motifs.size, 30, "All 30 heroes must have unique decals/motifs");
  assert.equal(elements.size, 30, "All 30 heroes must have distinct elemental tags");
  assert.equal(deathStyles.size, 30, "All 30 heroes must have unique death dissolve styles");
});

test("Stage 1A weapon skill aura & Stage 1B windup render safely across all 30 heroes (color & monochrome)", () => {
  for (const isMono of [false, true]) {
    for (const heroId of ALL_30_HEROES) {
      for (const skillIdx of [1, 2, 3, 4]) {
        const ctx = createStrictCanvasCtx(`aura:${heroId}:c${skillIdx}:mono=${isMono}`);
        const drawn = drawHeroWeaponSkillAura(
          ctx,
          heroId,
          { weaponSkillIdx: skillIdx, weaponSkillTimer: 0.22, weaponSkillDur: 0.36, facing: 0.4, radius: 22 },
          12.5,
          { atkProg: 0.5 },
          isMono
        );
        assert.equal(drawn, true, `Expected weapon aura draw for ${heroId}`);
        assert.ok(ctx.getStats().calls > 0);
        assert.equal(ctx.getStats().stackDepth, 0);

        const wCtx = createStrictCanvasCtx(`windup:${heroId}:c${skillIdx}:mono=${isMono}`);
        drawHeroSkillWindup(
          wCtx,
          { x: 420, y: 310, radius: 74, angle: 0.75, heroId, skillIdx, life: 0.08, maxLife: 0.24 },
          12.5,
          isMono
        );
        assert.ok(wCtx.getStats().calls > 0);
        assert.equal(wCtx.getStats().stackDepth, 0);
      }
    }
  }
});

test("Stage 2 bespoke C1/C2/C3 slash kinds render safely via drawHeroSkillSlash & drawUpgradedSlash", () => {
  for (const isMono of [false, true]) {
    for (const heroId of ALL_30_HEROES) {
      const kinds = HERO_SLASH_KINDS[heroId];
      assert.ok(kinds && kinds.length >= 3, `Expected >= 3 bespoke slash kinds for ${heroId}`);
      for (const kind of kinds) {
        for (const f of [0.18, 0.62]) {
          const ctx = createStrictCanvasCtx(`slash:${heroId}:${kind}:f=${f}:mono=${isMono}`);
          const slashObj = {
            x: 500,
            y: 360,
            angle: 0.85,
            radius: 135,
            length: 190,
            halfWidth: 42,
            spread: 1.55,
            dir: 1,
            step: 1,
            comboStep: 2,
            empowered: true,
            crossed: true,
            heavy: true,
            color: HERO_SKILL_VFX_PROFILES[heroId].primary,
            accentColor: HERO_SKILL_VFX_PROFILES[heroId].secondary,
            kind,
            heroId,
          };
          const handled = drawHeroSkillSlash(ctx, slashObj, f, 8.4, isMono);
          assert.equal(handled, true, `drawHeroSkillSlash must handle ${kind} directly`);
          assert.ok(ctx.getStats().calls > 0);
          assert.equal(ctx.getStats().stackDepth, 0);

          const upCtx = createStrictCanvasCtx(`upgradedSlash:${heroId}:${kind}:f=${f}:mono=${isMono}`);
          drawUpgradedSlash(upCtx, slashObj, f, isMono, false, 8.4);
          assert.ok(upCtx.getStats().calls > 0);
          assert.equal(upCtx.getStats().stackDepth, 0);
        }
      }
    }
  }
});

test("Stage 3 impacts, hit reactions, and Stage 4 ground decals render safely for all 30 heroes", () => {
  for (const isMono of [false, true]) {
    for (const heroId of ALL_30_HEROES) {
      const prof = HERO_SKILL_VFX_PROFILES[heroId];

      for (const tier of ["light", "heavy", "finisher"]) {
        const iCtx = createStrictCanvasCtx(`impact:${heroId}:${tier}:mono=${isMono}`);
        const drawn = drawHeroImpactSignature(
          iCtx,
          { x: 640, y: 420, heroId, skillIdx: 2, tier, radius: 42, angle: -0.6, color: prof.primary },
          0.45,
          isMono
        );
        assert.equal(drawn, true);
        assert.ok(iCtx.getStats().calls > 0);
        assert.equal(iCtx.getStats().stackDepth, 0);
      }

      const hCtx = createStrictCanvasCtx(`hitReact:${heroId}:mono=${isMono}`);
      drawEnemyHitReaction(
        hCtx,
        { x: 650, y: 410, radius: 22, angle: 0.4, heroId, color: prof.primary, life: 0.09, maxLife: 0.26 },
        5.2,
        isMono
      );
      assert.ok(hCtx.getStats().calls > 0);
      assert.equal(hCtx.getStats().stackDepth, 0);

      const dCtx = createStrictCanvasCtx(`decal:${heroId}:mono=${isMono}`);
      drawHeroGroundDecal(
        dCtx,
        { x: 660, y: 430, radius: 74, angle: 1.1, heroId, motif: prof.element, color: prof.primary, secondaryColor: prof.secondary, alpha: 0.72, life: 0.65, maxLife: 2.8 },
        5.2,
        isMono
      );
      assert.ok(dCtx.getStats().calls > 0);
      assert.equal(dCtx.getStats().stackDepth, 0);
    }
  }
});

test("Stage 5 elemental death bursts and corpse overlays diversify kills cleanly across all 30 heroes", () => {
  const archetypes = [
    { kind: "minion", radius: 18 },
    { kind: "venom_spider", radius: 20 },
    { kind: "frost_knight", radius: 24 },
    { kind: "stone_warden", radius: 26 },
    { kind: "boss", bossWave: 9, radius: 46 },
  ];

  for (const heroId of ALL_30_HEROES) {
    for (const enemyTemplate of archetypes) {
      const decals: any[] = [];
      const engineStub: any = {
        redCrystals: [],
        bloodParticles: [],
        flameParticles: [],
        smokePuffs: [],
        particles: [],
        deadCorpses: [],
        getPerformanceProfile: () => ({
          particleBudgetScale: 1,
          maxCrystals: 120,
          maxBlood: 140,
          maxFlames: 120,
          maxSmoke: 60,
          maxCorpses: 40,
          particlesScale: 1,
        }),
        spawnSkillDecal: (d: any) => decals.push(d),
        spawnImpactBurst: () => {},
        spawnParticles: (_x: number, _y: number, color: string) => engineStub.particles.push({ x: _x, y: _y, color }),
        createCataclysmicExplosion: () => {},
      };

      const enemy = {
        x: 320,
        y: 280,
        facing: 0.5,
        lastKillerHeroId: heroId,
        lastDamageElement: resolveHeroDamageElement(heroId).element,
        ...enemyTemplate,
      };

      spawnEnemyDeathVfx(engineStub, enemy, { attackerFacing: 0.5, killerHeroId: heroId });
      assert.equal(engineStub.deadCorpses.length, 1);
      assert.equal(engineStub.deadCorpses[0].killerHeroId, heroId);
      assert.ok(engineStub.particles.length >= 3, `Expected elemental particles for ${heroId}`);
      assert.ok(decals.length >= 1, `Expected elemental death decal for ${heroId}`);

      for (const isMono of [false, true]) {
        const cCtx = createStrictCanvasCtx(`corpse:${heroId}:${enemy.kind}:mono=${isMono}`);
        const corpse = { ...engineStub.deadCorpses[0], timer: 0.45, life: 0.45 };
        renderDeadCorpse(cCtx, corpse, isMono);
        renderElementalCorpseOverlay(cCtx, corpse, isMono);
        assert.ok(cCtx.getStats().calls > 0);
        assert.equal(cCtx.getStats().stackDepth, 0);
      }
    }
  }
});

test("Heroes 21-30 (bach..tuan) bodies, weapons, passive auras, and ultimates satisfy strict Canvas 2D rules", () => {
  const TARGET_HEROES = ["bach", "thai", "khair", "uyen", "hau", "lam", "sany", "nhat", "tuan"] as const;

  for (const isMono of [false, true]) {
    for (const heroId of TARGET_HEROES) {
      const prof = HERO_SKILL_VFX_PROFILES[heroId];
      const fakePlayer: any = {
        heroId,
        radius: 22,
        facing: 0.35,
        color: prof.primary,
        accentColor: prof.secondary,
        moveSpeedFactor: 0.65,
        walkCyclePhase: 2.1,
        attackAnimTimer: 0.12,
        weaponAttackDuration: 0.24,
        weaponSkillTimer: 0.28,
        weaponSkillDur: 0.48,
        weaponSkillIdx: 3,
        bachDashing: true,
        bach_passiveStacks: 3,
        bach_empoweredBasic: true,
        thai_inArena: true,
        thai_fervorStacks: 5,
        khair_aimZoomBlend: 1,
        khair_shotCount: 3,
        uyen_c3Timer: 1.2,
        uyen_noteStep: 2,
        hau_parryTimer: 0.9,
        hau_bloodSeals: 3,
        lam_queuedSeal: "loi",
        sany_immuneTimer: 1.5,
        nhat_c2BuffTimer: 1.8,
        nhat_c3Timer: 1.6,
        tuan_dim2Timer: 2.5,
        tuan_c3Timer: 3.0,
        tuan_c1PendingCast2: true,
        tuan_c2AmbushReady: true,
        tuan_passiveStacks: 3,
        tuan_passiveUsed: false,
      };

      const bodyCtx = createStrictCanvasCtx(`body:${heroId}:mono=${isMono}`);
      drawHeroBody(bodyCtx, {
        heroId,
        radius: 22,
        facing: 0.35,
        color: prof.primary,
        accentColor: prof.secondary,
        bachDashing: true,
        bachStacks: 3,
        bachEmpowered: true,
        thaiInArena: true,
        thaiFervor: 5,
        khairAiming: true,
        khairShots: 3,
        uyenActive: true,
        uyenNoteStep: 2,
        hauParrying: true,
        hauSeals: 3,
        lamSeal: "loi",
        sanyActive: true,
        nhatActive: true,
        nhatC2Active: true,
        nhatC3Active: true,
        tuanDim2: true,
        tuanC3Active: true,
        tuanPendingPortal: true,
        tuanAmbushReady: true,
        isMono,
        isUlt: true,
        elapsedTime: 4.5,
        moveSpeedFactor: 0.65,
        walkCyclePhase: 2.1,
        attackAnimTimer: 0.12,
        weaponAttackDuration: 0.24,
        weaponSkillTimer: 0.28,
        weaponSkillDur: 0.48,
        weaponSkillIdx: 3,
      });
      assert.ok(bodyCtx.getStats().calls > 0);
      assert.equal(bodyCtx.getStats().stackDepth, 0);

      const weaponCtx = createStrictCanvasCtx(`weapon:${heroId}:mono=${isMono}`);
      drawHeroWeapon(weaponCtx, heroId, fakePlayer, 4.5, isMono);
      assert.ok(weaponCtx.getStats().calls > 0);
      assert.equal(weaponCtx.getStats().stackDepth, 0);

      const passiveCtx = createStrictCanvasCtx(`passive:${heroId}:mono=${isMono}`);
      drawHeroPassiveAura(passiveCtx, {
        heroId,
        radius: 22,
        facing: 0.35,
        elapsedTime: 4.5,
        isMono,
        player: fakePlayer,
      });
      assert.ok(passiveCtx.getStats().calls > 0);
      assert.equal(passiveCtx.getStats().stackDepth, 0);

      for (const f of [0.15, 0.55, 0.85]) {
        const ultCtx = createStrictCanvasCtx(`ult:${heroId}:f=${f}:mono=${isMono}`);
        drawUltimateSequence(
          ultCtx,
          { x: 400, y: 300, heroId, radius: 130, angle: 0.5, color: prof.primary, accentColor: prof.secondary, life: f * 1.35, maxLife: 1.35 },
          4.5,
          isMono
        );
        assert.ok(ultCtx.getStats().calls > 0);
        assert.equal(ultCtx.getStats().stackDepth, 0);
      }
    }
  }
});

test("GameEngine removes repetitive C3/Ult underfoot ground formations while keeping C1/C2 decals", () => {
  const engineSrc = fs.readFileSync(path.resolve("src/arena/GameEngine.js"), "utf8");
  const decalCalls = [...engineSrc.matchAll(/this\.spawnSkillDecal\(\{([\s\S]*?)\}\);/g)].map((m) => m[1]);
  assert.ok(decalCalls.length >= 1, "C1/C2 skill decals should still exist");
  for (const callBody of decalCalls) {
    assert.ok(!/skillIdx:\s*[34]\b/.test(callBody), `Found forbidden C3/Ult spawnSkillDecal: ${callBody}`);
  }
  assert.ok(!/heroId === "thien"[\s\S]{0,120}spawnWarpRing/.test(engineSrc), "Ult warp ring around Thien should be removed");
});

test("Bespoke primitives, projectiles, world effects, and status VFX for Uyen..Nhat satisfy strict Canvas 2D rules", () => {
  for (const isMono of [false, true]) {
    // 1. 8 Bespoke Primitives
    const primCtx = createStrictCanvasCtx(`primitives:mono=${isMono}`);
    drawHarmonicStaffRibbon(primCtx, { x: 100, y: 100, radius: 60, startAngle: -1.1, endAngle: 1.1, phase: 2.3, strands: 3, notes: 2, isMono });
    drawArticulatedChainArc(primCtx, { x1: 20, y1: 30, x2: 140, y2: 90, sag: 12, links: 8, linkSize: 4.2, isMono });
    drawArticulatedChainArc(primCtx, { x: 100, y: 100, radius: 54, startAngle: -0.9, endAngle: 0.9, links: 6, linkSize: 3.6, isMono });
    drawCalligraphyInkSweep(primCtx, { x: 100, y: 100, radius: 64, startAngle: -1.0, endAngle: 1.0, thickness: 12, progress: 0.45, isMono });
    drawBaguaTrigramRing(primCtx, { x: 100, y: 100, radius: 72, rot: 0.8, isMono });
    drawStainedGlassButterfly(primCtx, { x: 100, y: 100, size: 12, rot: 0.4, flap: 1.2, isMono });
    drawLotusMandalaPetalRing(primCtx, { x: 100, y: 100, radius: 64, petals: 8, rot: 0.5, isMono });
    drawSolarLanceStreak(primCtx, { x: 80, y: 100, angle: 0.3, length: 56, width: 8, isMono });
    drawSolarEclipseHalo(primCtx, { x: 100, y: 100, radius: 58, rot: 0.9, flares: 6, isMono });
    assert.ok(primCtx.getStats().calls > 0);
    assert.equal(primCtx.getStats().stackDepth, 0);

    // 2. Projectiles for uyen..nhat
    const projFixtures: any[] = [
      { kind: "uyen_note", x: 100, y: 100, vx: 600, vy: 0, radius: 10, isResonantChord: false },
      { kind: "uyen_note", x: 100, y: 100, vx: 600, vy: 0, radius: 11, isResonantChord: true },
      { kind: "uyen_boomerang", x: 120, y: 100, vx: 500, vy: 0, uyenReturning: true },
      { kind: "hau_chain", x: 140, y: 100, vx: 800, vy: 0 },
      { kind: "lam_ink_bolt", x: 100, y: 100, vx: 700, vy: 0, lamSeal: "loi", lamSurged: true },
      { kind: "lam_pincer_left", x: 100, y: 100, vx: 700, vy: 0, lamSeal: "hoa" },
      { kind: "lam_star_shard", x: 100, y: 100, vx: 500, vy: 0, color: "#FBBF24" },
      { kind: "sany_charm_orb", x: 100, y: 100, vx: 650, vy: 0 },
      { kind: "nhat_javelin", x: 100, y: 100, vx: 800, vy: 0, nhatUltActive: false },
      { kind: "nhat_c1_javelin", x: 100, y: 100, vx: 850, vy: 0, nhatUltActive: true, pierceLeft: 3 },
    ];
    for (const proj of projFixtures) {
      const pCtx = createStrictCanvasCtx(`proj:${proj.kind}:mono=${isMono}`);
      drawUpgradedProjectile(pCtx, proj, 4.2, isMono);
      assert.ok(pCtx.getStats().calls > 0);
      assert.equal(pCtx.getStats().stackDepth, 0);
    }

    // 3. World Effects & Enemy Status VFX
    const wBase = createStrictCanvasCtx(`worldEffects:mono=${isMono}`);
    const wCtx = {
      ...wBase,
      fillText: (_txt: string, x: number, y: number) => {
        assert.ok(Number.isFinite(x) && Number.isFinite(y));
      },
      strokeText: (_txt: string, x: number, y: number) => {
        assert.ok(Number.isFinite(x) && Number.isFinite(y));
      },
    };
    const enemies = [
      { id: 1, x: 260, y: 210, hp: 500, radius: 22, hau_vitalAngle: 0.4, lam_seal: "hoa", uyen_discordTimer: 1.2, sany_hypnosisLockTimer: 1.5, tuan_c2FreezeTimer: 2.0 },
      { id: 2, x: 340, y: 240, hp: 600, radius: 24, hau_allVitalsOpen: true, lam_seal: "huyen", sany_hypnotizedTimer: 1.0, _inTuanDim2: true },
    ];
    const engineMock: any = {
      player: { heroId: "uyen", x: 200, y: 200, radius: 22, uyen_domeTimer: 2, uyen_domeRadius: 170, uyen_domeCharge: 3, uyen_c3Timer: 3, uyen_c3Radius: 250 },
      enemies,
      projectiles: [{ kind: "hau_chain", x: 310, y: 210 }],
      uyenSoulLinks: [{ enemyId: 1, life: 0.8 }, { enemyId: 2, life: 0.9 }],
      hau_execZones: [{ x: 280, y: 220, radius: 190, life: 4, maxLife: 6, shatterCount: 2 }],
      lam_anchors: [{ x: 220, y: 180, seal: "hoa" }, { x: 340, y: 260, seal: "loi" }],
      lam_baguaRings: [{ x: 280, y: 220, radius: 165, seal: "loi", life: 3, maxLife: 5 }],
      lam_scrollDomains: [{ x: 280, y: 220, radius: 240, life: 4, maxLife: 5 }],
      sanyHypnosisZones: [{ x: 280, y: 220, radius: 190, life: 4, maxLife: 6.75, lockedBossId: 1 }],
      sanyForceFields: [{ x: 220, y: 200, radius: 220, life: 3, maxLife: 5, followPlayer: true }],
      sanyDungSummons: [{ x: 240, y: 230, radius: 22, facing: 0.4, life: 6, maxLife: 10.5, shieldMode: false, attackAnimTimer: 0.1 }],
    };
    drawUyenWorldEffects(wCtx, engineMock, 4.2, isMono);
    drawHauWorldEffects(wCtx, engineMock, 4.2, isMono);
    drawLamWorldEffects(wCtx, engineMock, 4.2, isMono);
    drawSanyWorldEffects(wCtx, engineMock, 4.2, isMono);
    drawTuanPortal(wCtx, { x: 240, y: 220, mode: "push", radius: 68, effectTimer: 1.5, life: 6.5, maxLife: 8.0 }, 4.2, isMono);
    drawTuanPortal(wCtx, { x: 420, y: 260, mode: "pull", radius: 68, effectTimer: 1.5, life: 6.5, maxLife: 8.0 }, 4.2, isMono);
    drawTuanScreenDimensionChains(wCtx, 1280, 720, 4.2, 1.0, isMono);
    drawTuanC3RiftPerimeter(wCtx, 360, 240, 340, 4.5, 7.0, 4.2, isMono);
    drawTuanDim2WorldEnvironment(wCtx, { minX: -200, maxX: 900, minY: -200, maxY: 600 }, 4.2, 1.0, isMono);
    drawFloatingDimCube(wCtx, { x: 280, y: 200, shadowY: 232, size: 14, rotY: 1.2, tiltX: 0.5, isMono });
    drawFloatingDimCube(wCtx, { x: 340, y: 200, size: 10, rotY: -0.9, wireframeOnly: true, isMono });
    drawCosmicRiftRibbon(wCtx, { x: 260, y: 210, radius: 64, startAngle: -1.1, endAngle: 1.1, width: 6.0, stars: 3, phase: 4.2, isMono });
    drawCosmicRiftRibbon(wCtx, { x1: 180, y1: 180, x2: 340, y2: 260, width: 5.4, stars: 3, phase: 4.2, isMono });
    for (const en of enemies) {
      drawEnemyStatusVfx(wCtx, en, 4.2, isMono);
    }
    assert.ok(wBase.getStats().calls > 0);
    assert.equal(wBase.getStats().stackDepth, 0);
  }
});

test("Tuan Dim-2 screen chains, world environment, and 3D cubes honor quality profiles cleanly under strict Canvas 2D rules", () => {
  const tiers = [
    { effectiveTier: "high", enableSecondaryGradients: true },
    { effectiveTier: "balanced", enableSecondaryGradients: true },
    { effectiveTier: "saver", enableSecondaryGradients: false },
  ];
  for (const prof of tiers) {
    for (const isMono of [false, true]) {
      const ctx = createStrictCanvasCtx(`tuanDim2Prof:${prof.effectiveTier}:mono=${isMono}`);
      drawTuanScreenDimensionChains(ctx, 1920, 1080, 5.1, 0.9, isMono, prof);
      drawTuanDim2WorldEnvironment(ctx, { minX: -200, maxX: 1600, minY: -200, maxY: 900 }, 5.1, 0.9, isMono, prof);
      drawFloatingDimCube(ctx, { x: 420, y: 260, shadowY: 292, size: 15, rotY: 1.7, tiltX: 0.45, isMono });
      assert.ok(ctx.getStats().calls > 0);
      assert.equal(ctx.getStats().stackDepth, 0);
    }
  }
});

test("Christmas skins (dung_christmas & tin_christmas) render all visual layers cleanly under strict Canvas 2D rules", () => {
  const configs: Array<{ heroId: "dung" | "tin"; skinId: string; slashes: string[]; projs: any[] }> = [
    {
      heroId: "dung",
      skinId: "dung_christmas",
      slashes: ["dung_c1_charge", "dung_cerberus_bite", "dung_c2_awaken", "dung_c3_howl_ring"],
      projs: [],
    },
    {
      heroId: "tin",
      skinId: "tin_christmas",
      slashes: ["tin_c1_blood_rift", "tin_c2_twin_shard_cast", "tin_c3_monochrome_cross", "tin_resonance_surge"],
      projs: [
        { kind: "tin_slash_wave", x: 160, y: 120, vx: 620, vy: 120, radius: 34, color: "#FCA5A5", isResonance: true, skinId: "tin_christmas" },
        { kind: "tin_crystal_throw", x: 180, y: 130, vx: 700, vy: 80, radius: 14, color: "#34D399", skinId: "tin_christmas" },
      ],
    },
  ];

  for (const isMono of [false, true]) {
    for (const cfg of configs) {
      const prof = HERO_SKILL_VFX_PROFILES[cfg.heroId];
      const fakePlayer: any = {
        heroId: cfg.heroId,
        skinId: cfg.skinId,
        radius: 22,
        facing: 0.45,
        color: prof.primary,
        accentColor: prof.secondary,
        moveSpeedFactor: 0.7,
        walkCyclePhase: 1.8,
        attackAnimTimer: 0.14,
        weaponAttackDuration: 0.24,
        weaponSkillTimer: 0.25,
        weaponSkillDur: 0.45,
        weaponSkillIdx: 2,
        dungAwakenTimer: cfg.heroId === "dung" ? 2.4 : 0,
        dungHowlReady: cfg.heroId === "dung",
        dungShieldStacks: 3,
        tinStacks: 3,
        tinBladeResonance: 2,
        tinCrystalCount: 3,
      };

      const bodyCtx = createStrictCanvasCtx(`xmasBody:${cfg.skinId}:mono=${isMono}`);
      drawHeroBody(bodyCtx, {
        heroId: cfg.heroId,
        skinId: cfg.skinId,
        radius: 22,
        facing: 0.45,
        color: prof.primary,
        accentColor: prof.secondary,
        isMono,
        isUlt: true,
        elapsedTime: 6.2,
        moveSpeedFactor: 0.7,
        walkCyclePhase: 1.8,
        attackAnimTimer: 0.14,
        weaponAttackDuration: 0.24,
        weaponSkillTimer: 0.25,
        weaponSkillDur: 0.45,
        weaponSkillIdx: 2,
      });
      assert.ok(bodyCtx.getStats().calls > 0);
      assert.equal(bodyCtx.getStats().stackDepth, 0);

      const weaponCtx = createStrictCanvasCtx(`xmasWeapon:${cfg.skinId}:mono=${isMono}`);
      drawHeroWeapon(weaponCtx, cfg.heroId, fakePlayer, 6.2, isMono);
      assert.ok(weaponCtx.getStats().calls > 0);
      assert.equal(weaponCtx.getStats().stackDepth, 0);

      const passiveCtx = createStrictCanvasCtx(`xmasPassive:${cfg.skinId}:mono=${isMono}`);
      drawHeroPassiveAura(passiveCtx, {
        heroId: cfg.heroId,
        skinId: cfg.skinId,
        radius: 22,
        facing: 0.45,
        elapsedTime: 6.2,
        isMono,
        player: fakePlayer,
      });
      assert.ok(passiveCtx.getStats().calls > 0);
      assert.equal(passiveCtx.getStats().stackDepth, 0);

      for (const skillIdx of [1, 2, 3]) {
        const auraCtx = createStrictCanvasCtx(`xmasAura:${cfg.skinId}:c${skillIdx}:mono=${isMono}`);
        assert.equal(drawHeroWeaponSkillAura(auraCtx, cfg.heroId, fakePlayer, 6.2, { atkProg: 0.5 }, isMono), true);
        assert.equal(auraCtx.getStats().stackDepth, 0);

        const windCtx = createStrictCanvasCtx(`xmasWindup:${cfg.skinId}:c${skillIdx}:mono=${isMono}`);
        drawHeroSkillWindup(windCtx, { x: 240, y: 200, radius: 76, angle: 0.6, heroId: cfg.heroId, skinId: cfg.skinId, skillIdx, life: 0.12, maxLife: 0.25 }, 6.2, isMono);
        assert.equal(windCtx.getStats().stackDepth, 0);

        const impCtx = createStrictCanvasCtx(`xmasImpact:${cfg.skinId}:c${skillIdx}:mono=${isMono}`);
        assert.equal(drawHeroImpactSignature(impCtx, { x: 300, y: 220, heroId: cfg.heroId, skinId: cfg.skinId, skillIdx, tier: "finisher", radius: 44, angle: 0.4, color: prof.primary }, 0.45, isMono), true);
        assert.equal(impCtx.getStats().stackDepth, 0);
      }

      for (const kind of cfg.slashes) {
        const sCtx = createStrictCanvasCtx(`xmasSlash:${cfg.skinId}:${kind}:mono=${isMono}`);
        const slashObj = {
          x: 320,
          y: 220,
          angle: 0.65,
          radius: 130,
          length: 185,
          halfWidth: 42,
          spread: 1.5,
          dir: 1,
          step: 1,
          empowered: true,
          heavy: true,
          color: prof.primary,
          accentColor: prof.secondary,
          kind,
          heroId: cfg.heroId,
          skinId: cfg.skinId,
        };
        assert.equal(drawHeroSkillSlash(sCtx, slashObj, 0.45, 6.2, isMono), true);
        drawUpgradedSlash(sCtx, slashObj, 0.45, isMono, false, 6.2);
        assert.ok(sCtx.getStats().calls > 0);
        assert.equal(sCtx.getStats().stackDepth, 0);
      }

      for (const proj of cfg.projs) {
        const pCtx = createStrictCanvasCtx(`xmasProj:${proj.kind}:mono=${isMono}`);
        drawUpgradedProjectile(pCtx, proj, 6.2, isMono);
        assert.ok(pCtx.getStats().calls > 0);
        assert.equal(pCtx.getStats().stackDepth, 0);
      }
    }

    const cerbCtx = createStrictCanvasCtx(`xmasCerberus:mono=${isMono}`);
    drawDungCerberusForm(cerbCtx, 260, 200, 22, 0.4, 6.2, { skinId: "dung_christmas", atkActive: true, skillActive: true, berserkActive: true, ratio: 0.9 }, isMono);
    drawDungCerberusUlt(cerbCtx, [{ x: 260, y: 200, radius: 185, life: 0.4, maxLife: 1.35, skinId: "dung_christmas" }], 6.2, isMono);
    assert.ok(cerbCtx.getStats().calls > 0);
    assert.equal(cerbCtx.getStats().stackDepth, 0);

    const giftCtx = createStrictCanvasCtx(`xmasGiftCrystal:mono=${isMono}`);
    drawTinChristmasGiftCrystal(giftCtx, { x: 200, y: 200 }, 6.2, isMono);
    drawTinChristmasGiftCrystal(giftCtx, { x: 240, y: 200 }, 6.2, isMono);
    assert.ok(giftCtx.getStats().calls > 0);
    assert.equal(giftCtx.getStats().stackDepth, 0);
  }
});



