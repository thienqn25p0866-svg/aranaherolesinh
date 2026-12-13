import React, { useEffect, useRef } from "react";
import { computeLobbyBattlePose, resolveHeroSkinId } from "./combatLogic.ts";
import {
  drawHeroBody,
  drawHeroWeapon,
  drawDanhDragonForm,
  drawUpgradedSlash,
} from "./weaponRenderer.js";
import {
  drawHeroImpactSignature,
  drawFloatingDimCube,
  drawHarmonicStaffRibbon,
  drawCosmicRiftRibbon,
} from "./heroSkillVfx.js";

const BATTLE_CAST = [
  {
    heroId: "danh",
    team: "left",
    laneIndex: 0,
    phaseOffset: 0.2,
    baseNormX: 0.30,
    baseNormY: 0.38,
    color: "#EF4444",
    accentColor: "#F59E0B",
    slashKind: "danh_firebreath",
    radius: 23,
  },
  {
    heroId: "uyen",
    team: "left",
    laneIndex: 1,
    phaseOffset: 1.5,
    baseNormX: 0.24,
    baseNormY: 0.56,
    color: "#38BDF8",
    accentColor: "#FDE047",
    slashKind: "uyen_note_cast",
    radius: 21,
  },
  {
    heroId: "kin",
    team: "left",
    laneIndex: 2,
    phaseOffset: 2.8,
    baseNormX: 0.19,
    baseNormY: 0.72,
    color: "#34D399",
    accentColor: "#6EE7B7",
    slashKind: "cast_muzzle",
    radius: 20,
  },
  {
    heroId: "tuan",
    team: "right",
    laneIndex: 0,
    phaseOffset: 0.9,
    baseNormX: 0.65,
    baseNormY: 0.40,
    color: "#67E8F9",
    accentColor: "#818CF8",
    slashKind: "tuan_phase_slash",
    radius: 22,
  },
  {
    heroId: "tin",
    team: "right",
    laneIndex: 1,
    phaseOffset: 2.1,
    baseNormX: 0.69,
    baseNormY: 0.57,
    color: "#F43F5E",
    accentColor: "#FB7185",
    slashKind: "tin_spatial_slash",
    radius: 21,
  },
  {
    heroId: "luan",
    team: "right",
    laneIndex: 2,
    phaseOffset: 3.3,
    baseNormX: 0.76,
    baseNormY: 0.72,
    color: "#C084FC",
    accentColor: "#67E8F9",
    slashKind: "cast_muzzle",
    radius: 21,
  },
];

const EMBERS = Array.from({ length: 34 }, (_, idx) => ({
  seed: idx * 1.37 + 0.5,
  xNorm: ((idx * 0.291) % 1),
  yNorm: ((idx * 0.417) % 1),
  speed: 0.025 + (idx % 5) * 0.008,
  size: 1.4 + (idx % 3) * 0.85,
  isCold: idx % 2 === 1,
}));

function drawArenaFloor(ctx, w, h, t) {
  const cx = w * 0.48;
  const cy = h * 0.55;
  const outerR = Math.min(w, h) * 0.44;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.38, 0.54);

  ctx.strokeStyle = "rgba(212, 169, 84, 0.18)";
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, 0, outerR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.rotate(t * 0.14);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.20)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a0 = (Math.PI * 2 * i) / 8;
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.72, a0 + 0.08, a0 + 0.58);
    ctx.stroke();
  }
  ctx.restore();

  const pulseR = outerR * (0.34 + 0.04 * Math.sin(t * 2.4));
  ctx.strokeStyle = "rgba(251, 191, 36, 0.24)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBattleProjectiles(ctx, w, h, t) {
  // Emerald arrows from Kin -> Right team
  for (let i = 0; i < 4; i++) {
    const p = ((t * 0.9 + i * 0.25) % 1);
    const sx = w * 0.22;
    const sy = h * (0.68 - i * 0.05);
    const ex = w * 0.68;
    const ey = h * (0.42 + (i % 3) * 0.12);
    const x = sx + (ex - sx) * p;
    const y = sy + (ey - sy) * p - Math.sin(p * Math.PI) * 18;
    const ang = Math.atan2(ey - sy, ex - sx);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.globalAlpha = Math.sin(p * Math.PI) * 0.92;
    ctx.strokeStyle = "#6EE7B7";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.fillStyle = "#ECFDF5";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(5, -4);
    ctx.lineTo(5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Luan purple-cyan cosmic orbs flying toward Left team
  for (let i = 0; i < 3; i++) {
    const p = ((t * 0.68 + i * 0.33) % 1);
    const sx = w * 0.74;
    const sy = h * (0.68 - i * 0.08);
    const ex = w * 0.30;
    const ey = h * (0.42 + i * 0.11);
    const x = sx + (ex - sx) * p;
    const y = sy + (ey - sy) * p + Math.sin(p * Math.PI * 2 + i) * 14;
    const fade = Math.sin(p * Math.PI);
    ctx.save();
    ctx.globalAlpha = fade * 0.9;
    ctx.fillStyle = "#C084FC";
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#E0F2FE";
    ctx.beginPath();
    ctx.arc(x, y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#67E8F9";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 12.5, t * 4 + i, t * 4 + i + 2.2);
    ctx.stroke();
    ctx.restore();
  }
}

export default function LobbyBattleBackdrop({ className = "", selectedSkins = {} }) {
  const canvasRef = useRef(null);
  const selectedSkinsRef = useRef(selectedSkins);
  selectedSkinsRef.current = selectedSkins;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let disposed = false;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 1.8;
    let cachedW = 960;
    let cachedH = 540;
    let cachedDpr = 1;

    const prefersReduced =
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);

    const measureAndSync = () => {
      const rect = canvas.getBoundingClientRect();
      const rawW = Math.max(320, Math.round(rect.width || window.innerWidth || 960));
      const rawH = Math.max(240, Math.round(rect.height || window.innerHeight || 540));
      const maxInternalW = 840;
      const scaleDown = rawW > maxInternalW ? maxInternalW / rawW : 1;
      const w = Math.round(rawW * scaleDown);
      const h = Math.round(rawH * scaleDown);
      cachedW = w;
      cachedH = h;
      cachedDpr = 1;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    const renderFrame = (t) => {
      const w = cachedW;
      const h = cachedH;
      const dpr = cachedDpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawArenaFloor(ctx, w, h, t);

      // Ambient Tuan Second-Dimension floating spatial cubes on the right flank
      for (let cIdx = 0; cIdx < 5; cIdx++) {
        const cx = w * (0.58 + cIdx * 0.085) + Math.sin(t * 0.9 + cIdx) * 12;
        const cy = h * (0.24 + ((cIdx * 0.19) % 0.56)) + Math.cos(t * 1.1 + cIdx) * 10;
        drawFloatingDimCube(ctx, {
          x: cx,
          y: cy,
          size: 9 + (cIdx % 3) * 3,
          rotY: t * 0.8 + cIdx,
          tiltX: 0.45,
          alpha: 0.34,
          edgeCol: "#67E8F9",
          glowCol: "#38BDF8",
        });
      }

      // Cosmic rift & Uyen harmonic backdrop ribbons across center clash
      const clashX = w * 0.48;
      const clashY = h * 0.49;
      drawCosmicRiftRibbon(ctx, {
        x1: w * 0.44,
        y1: h * 0.33,
        x2: w * 0.54,
        y2: h * 0.66,
        phase: t * 2.2,
        width: Math.min(w, h) * 0.015,
        primary: "#4338CA",
        secondary: "#38BDF8",
        rim: "#E0F2FE",
        stars: 3,
      });
      drawHarmonicStaffRibbon(ctx, {
        x: w * 0.30,
        y: h * 0.55,
        radius: Math.min(w, h) * 0.14,
        startAngle: -0.75,
        endAngle: 0.85,
        phase: t * 2.6,
        primary: "#38BDF8",
        secondary: "#FDE047",
        tiltY: 0.58,
        notes: 2,
      });

      // Scale factor adapts smoothly from desktop to mobile
      const scaleFactor = Math.max(0.95, Math.min(1.75, Math.min(w, h) / 480));

      // Ground contact shadows + champions sorted top-to-bottom for clean depth
      const posed = BATTLE_CAST.map((cfg) => ({
        cfg,
        pose: computeLobbyBattlePose(t, cfg),
      })).sort((a, b) => a.pose.normY - b.pose.normY);

      for (let i = 0; i < posed.length; i++) {
        const { cfg, pose } = posed[i];
        const px = pose.normX * w;
        const py = pose.normY * h;
        const heroSkin = resolveHeroSkinId(cfg.heroId, selectedSkinsRef.current?.[cfg.heroId]);
        const fakePlayer = {
          skinId: heroSkin,
          facing: pose.facing,
          attackAnimTimer: pose.isAttacking ? (1 - pose.atkProg) * 0.26 : 0,
          weaponAttackDuration: 0.26,
          weaponSkillTimer: pose.isSkillBurst ? (1 - pose.skillProg) * 0.48 : 0,
          weaponSkillDur: 0.48,
          weaponSkillIdx: pose.isSkillBurst ? 3 : 0,
          attackParity: i % 2 === 0 ? 1 : -1,
          tuan_dim2Timer: cfg.heroId === "tuan" ? 1.5 : 0,
          tuan_c3Timer: cfg.heroId === "tuan" ? 2.5 : 0,
          tuan_c2AmbushReady: cfg.heroId === "tuan" && pose.isSkillBurst,
          uyen_noteStep: Math.floor(t * 2.4) % 4,
          tin_resonance_stacks: 3,
          tin_empowered: pose.isSkillBurst,
          luan_portals: 2,
          danh_dragonTimer: cfg.heroId === "danh" && pose.isSkillBurst ? 2.0 : 0,
        };

        // Ground shadow ellipse
        ctx.save();
        ctx.translate(px, py + cfg.radius * scaleFactor * 0.85);
        ctx.scale(1.4, 0.42);
        ctx.fillStyle = "rgba(2, 6, 23, 0.62)";
        ctx.beginPath();
        ctx.arc(0, 0, cfg.radius * scaleFactor, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = cfg.color;
        ctx.globalAlpha = 0.28 + pose.lunge * 0.4;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, cfg.radius * scaleFactor * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Slash VFX during active swing / skill burst
        if (pose.isAttacking || pose.isSkillBurst) {
          const prog = pose.isSkillBurst ? pose.skillProg : pose.atkProg;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(scaleFactor, scaleFactor);
          ctx.globalAlpha = Math.max(0.15, Math.sin(prog * Math.PI));
          drawUpgradedSlash(
            ctx,
            {
              kind: cfg.slashKind,
              skinId: heroSkin,
              x: cfg.slashKind === "cast_muzzle" ? Math.cos(pose.facing) * 28 : 0,
              y: cfg.slashKind === "cast_muzzle" ? Math.sin(pose.facing) * 28 : 0,
              angle: pose.facing,
              radius: pose.isSkillBurst ? 86 : 64,
              spread: 1.45,
              dir: cfg.team === "left" ? 1 : -1,
              step: pose.isSkillBurst ? 1 : 0,
              empowered: pose.isSkillBurst,
              color: cfg.color,
              accentColor: cfg.accentColor,
              life: prog * 0.48,
              maxLife: 0.48,
            },
            prog,
            false,
            true,
            t
          );
          ctx.restore();
        }

        // Champion body + weapon
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(scaleFactor, scaleFactor);
        if (cfg.heroId === "danh" && pose.isSkillBurst) {
          drawDanhDragonForm(ctx, 0, 0, cfg.radius, pose.facing, t, false, {
            isAttacking: pose.isAttacking,
            atkProg: pose.atkProg,
            atkParity: 1,
            isMoving: true,
          });
        } else {
          drawHeroBody(ctx, {
            heroId: cfg.heroId,
            skinId: heroSkin,
            radius: cfg.radius,
            facing: pose.facing,
            color: cfg.color,
            accentColor: cfg.accentColor,
            uyenActive: cfg.heroId === "uyen" && pose.isSkillBurst,
            uyenNoteStep: fakePlayer.uyen_noteStep,
            tuanDim2: cfg.heroId === "tuan",
            tuanC3Active: cfg.heroId === "tuan",
            tuanAmbushReady: Boolean(fakePlayer.tuan_c2AmbushReady),
            isMono: false,
            hitFlash: false,
            isUlt: pose.isSkillBurst,
            isStealth: false,
            isDowned: false,
            elapsedTime: t,
            moveSpeedFactor: 0.55,
            walkCyclePhase: t * 5.2 + cfg.phaseOffset,
            attackAnimTimer: fakePlayer.attackAnimTimer,
            weaponAttackDuration: 0.26,
            weaponSkillTimer: fakePlayer.weaponSkillTimer,
            weaponSkillDur: 0.48,
            weaponSkillIdx: fakePlayer.weaponSkillIdx,
          });
          ctx.rotate(pose.facing);
          drawHeroWeapon(ctx, cfg.heroId, fakePlayer, t, false);
        }
        ctx.restore();
      }

      // Projectiles & central clash shockwave burst
      drawBattleProjectiles(ctx, w, h, t);

      const clashBeat = (t * 0.72) % 1;
      if (clashBeat < 0.42) {
        const beatProg = clashBeat / 0.42;
        const beatX = clashX + Math.sin(t * 2.1) * 28;
        const beatY = clashY + Math.cos(t * 1.7) * 18;
        ctx.save();
        ctx.translate(beatX, beatY);
        ctx.globalAlpha = (1 - beatProg) * 0.72;
        drawHeroImpactSignature(
          ctx,
          {
            heroId: Math.floor(t * 0.72) % 2 === 0 ? "tuan" : "danh",
            x: 0,
            y: 0,
            maxRadius: 56,
            skillIdx: 3,
            angle: t * 0.8,
            color: Math.floor(t * 0.72) % 2 === 0 ? "#67E8F9" : "#F59E0B",
          },
          beatProg,
          false
        );
        ctx.restore();
      }

      // Drifting sparks & embers
      for (let i = 0; i < EMBERS.length; i++) {
        const e = EMBERS[i];
        const pyNorm = (e.yNorm - t * e.speed + 10) % 1;
        const px = e.xNorm * w + Math.sin(t * 1.5 + e.seed) * 16;
        const py = pyNorm * h;
        ctx.fillStyle = e.isCold ? "rgba(125, 211, 252, 0.55)" : "rgba(251, 191, 36, 0.55)";
        ctx.beginPath();
        ctx.arc(px, py, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    let timerId = 0;

    const scheduleNext = (delayMs = 24) => {
      if (disposed || prefersReduced) return;
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => {
        timerId = 0;
        if (!disposed && !(typeof document !== "undefined" && document.hidden)) {
          rafId = requestAnimationFrame(tick);
        }
      }, delayMs);
    };

    const tick = (now) => {
      rafId = 0;
      if (disposed) return;
      if (typeof document !== "undefined" && document.hidden) return;
      const frameStart = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;
      renderFrame(elapsed);
      const renderCostMs = performance.now() - frameStart;
      scheduleNext(Math.max(40, Math.min(110, Math.round(35 + renderCostMs * 1.1))));
    };

    const onVis = () => {
      if (typeof document !== "undefined" && !document.hidden && !prefersReduced && !rafId && !timerId && !disposed) {
        lastTime = performance.now();
        scheduleNext(20);
      }
    };

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (disposed) return;
            measureAndSync();
            renderFrame(elapsed);
          })
        : null;
    ro?.observe(canvas);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVis);
    }

    measureAndSync();
    renderFrame(elapsed);
    if (!prefersReduced) {
      scheduleNext(45);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      ro?.disconnect();
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVis);
      }
    };
  }, []);

  return (
    <div
      className={`relative w-full h-full pointer-events-none ${className}`}
      style={{
        background:
          "radial-gradient(circle at 24% 50%, rgba(245, 158, 11, 0.16) 0%, rgba(239, 68, 68, 0.06) 35%, rgba(5, 8, 18, 0) 60%), radial-gradient(circle at 72% 52%, rgba(56, 189, 248, 0.18) 0%, rgba(129, 140, 248, 0.08) 38%, rgba(5, 8, 18, 0) 64%), radial-gradient(circle at 48% 48%, #132345 0%, #0b1328 48%, #050812 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="lobby-battle-canvas"
        aria-label="Cảnh chiến đấu giữa các vị tướng"
        className="block w-full h-full pointer-events-none"
      />
    </div>
  );
}
