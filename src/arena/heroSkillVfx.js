// Extreme VFX Overhaul: 24-Hero Bespoke 4-Stage Visual Language Engine
// Zero ctx.shadowBlur, zero ctx.setLineDash, zero "lighter" composite mode.
// Full isMono monochrome realm support & mobile-safe finite/radius guards.

import {
  clamp,
  safeNum,
  safeRadius,
  colorWithAlpha,
  resolvePalette,
  drawFacetedShard,
  drawVolumetricSmokeLobe,
  drawViscousDroplet,
  drawWindStreamRibbon,
  drawBranchingArc,
  drawSculptedBladeSlash,
  drawStructuralExplosion,
  drawEnergyVortexPillar,
  drawImpactCraterDecal,
  drawGroundLightPool,
  drawStage4DissipationOverlay,
  getCachedStamp,
} from "./vfxMaterials";

const _CHAIN_SCRATCH_PTS = Array.from({ length: 20 }, () => ({ x: 0, y: 0 }));
const _RIFT_SCRATCH_PTS = Array.from({ length: 16 }, () => ({ x: 0, y: 0, env: 0 }));
const _CUBE_RAW_VERTS = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
const _CUBE_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];
const _CUBE_PROJ_X = new Float64Array(8);
const _CUBE_PROJ_Y = new Float64Array(8);
const _CUBE_PROJ_Z = new Float64Array(8);
const _CUBE_FACES = [
  { i0: 0, i1: 1, i2: 2, i3: 3, avgZ: 0, avgY: 0, avgX: 0 },
  { i0: 4, i1: 5, i2: 6, i3: 7, avgZ: 0, avgY: 0, avgX: 0 },
  { i0: 0, i1: 1, i2: 5, i3: 4, avgZ: 0, avgY: 0, avgX: 0 },
  { i0: 3, i1: 2, i2: 6, i3: 7, avgZ: 0, avgY: 0, avgX: 0 },
  { i0: 0, i1: 3, i2: 7, i3: 4, avgZ: 0, avgY: 0, avgX: 0 },
  { i0: 1, i1: 2, i2: 6, i3: 5, avgZ: 0, avgY: 0, avgX: 0 },
];

const SAFE_MIN_R = 0.25;

function safeR(val, fallback = 1) {
  const n = Number(val);
  if (!Number.isFinite(n)) return Math.max(SAFE_MIN_R, fallback);
  return Math.max(SAFE_MIN_R, n);
}

function safeCoord(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function drawPolygonRing(ctx, cx, cy, r, sides, rot, strokeStyle, lineWidth, fillStyle = null) {
  const rad = safeR(r, 4);
  const count = Math.max(3, Math.floor(sides));
  ctx.beginPath();
  for (let i = 0; i <= count; i++) {
    const a = rot + (Math.PI * 2 * i) / count;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = Math.max(0.8, safeNum(lineWidth, 1.5));
    ctx.stroke();
  }
}

function drawStarFlare(ctx, x, y, outerR, innerR, points, rot, fill, stroke, lineWidth = 1.2) {
  const oR = safeR(outerR, 6);
  const iR = safeR(innerR, oR * 0.32);
  const pts = Math.max(3, Math.floor(points));
  ctx.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const r = i % 2 === 0 ? oR : iR;
    const a = rot + (i * Math.PI) / pts;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = Math.max(0.6, lineWidth);
    ctx.stroke();
  }
}

function drawSegmentedArcs(ctx, cx, cy, r, segs, gapRad, rot, stroke, lineWidth, tiltY = 1) {
  const rad = safeR(r, 4);
  const n = Math.max(2, Math.floor(segs));
  const span = (Math.PI * 2) / n;
  const g = clamp(gapRad, 0.04, span * 0.45);
  ctx.save();
  ctx.translate(cx, cy);
  if (tiltY !== 1) ctx.scale(1, clamp(tiltY, 0.3, 1.2));
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(0.8, lineWidth);
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a0 = rot + i * span + g * 0.5;
    const a1 = rot + (i + 1) * span - g * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, rad, a0, a1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTaperedArc(ctx, cx, cy, r, a0, a1, maxW, fillCol, coreCol, isMono = false) {
  const rad = safeR(r, 8);
  const w = Math.max(1.2, safeNum(maxW, 4));
  const start = safeNum(a0, 0);
  const end = safeNum(a1, Math.PI * 0.8);
  const steps = 10;
  const primaryFill = isMono ? "#09090B" : fillCol;
  const innerFill = isMono ? "#020617" : coreCol || "#FFFFFF";
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = start + (end - start) * u;
    const bulge = Math.sin(u * Math.PI) * w * 0.55;
    const px = Math.cos(a) * (rad + bulge);
    const py = Math.sin(a) * (rad + bulge);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const a = start + (end - start) * u;
    const bulge = Math.sin(u * Math.PI) * w * 0.45;
    const px = Math.cos(a) * Math.max(SAFE_MIN_R, rad - bulge);
    const py = Math.sin(a) * Math.max(SAFE_MIN_R, rad - bulge);
    ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = primaryFill;
  ctx.fill();
  ctx.strokeStyle = innerFill;
  ctx.lineWidth = Math.max(0.8, w * 0.24);
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// CHRISTMAS HOLIDAY SKIN PRIMITIVES (STRICT CANVAS 2D COMPLIANT)
// ============================================================================
export function drawBethlehemStar(ctx, x, y, outerR, innerR, rot = 0, fill = "#FEF08A", stroke = "#F59E0B", lineWidth = 1.4, isMono = false) {
  const cx = safeCoord(x, 0);
  const cy = safeCoord(y, 0);
  const oR = safeR(outerR, 10);
  const mR = safeR(oR * 0.56, 5);
  const iR = safeR(innerR, oR * 0.22);
  const fillCol = isMono ? "#020617" : fill;
  const strokeCol = isMono ? "#09090B" : stroke;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(safeNum(rot, 0));
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const rad = i % 2 === 1 ? iR : i % 4 === 0 ? oR : mR;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fillCol) {
    ctx.fillStyle = fillCol;
    ctx.fill();
  }
  if (strokeCol) {
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = Math.max(0.7, safeNum(lineWidth, 1.4));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSnowflakeCrystal(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const r = safeR(opts.radius, 12);
  const rot = safeNum(opts.rot, 0);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#020617" : (opts.primary || "#E0F2FE");
  const secondary = isMono ? "#1E293B" : (opts.secondary || "#38BDF8");
  const darkRim = isMono ? "#09090B" : (opts.shadow || "#082F49");
  const armW = Math.max(0.9, r * 0.14);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);

    // Dark outline backing
    ctx.strokeStyle = darkRim;
    ctx.lineWidth = armW + 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(r * 0.48, 0);
    ctx.lineTo(r * 0.68, -r * 0.24);
    ctx.moveTo(r * 0.48, 0);
    ctx.lineTo(r * 0.68, r * 0.24);
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.88, -r * 0.16);
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(r * 0.88, r * 0.16);
    ctx.stroke();

    // Inner bright frost crystal
    ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
    ctx.lineWidth = armW;
    ctx.stroke();
    ctx.restore();
  }

  // Central hexagonal crystal core
  drawPolygonRing(ctx, 0, 0, safeR(r * 0.26, 1.8), 6, Math.PI / 6, darkRim, 1.2, secondary);
  drawStarFlare(ctx, 0, 0, safeR(r * 0.24, 1.5), safeR(r * 0.08, 0.6), 6, 0, primary, null, 0.8);
  ctx.restore();
}

export function drawChristmasBell(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const sz = safeR(opts.size, 8);
  const rot = safeNum(opts.rot, 0);
  const isMono = Boolean(opts.isMono);
  const gold = isMono ? "#1E293B" : (opts.primary || "#FBBF24");
  const highlight = isMono ? "#09090B" : (opts.highlight || "#FEF08A");
  const bowCol = isMono ? "#020617" : (opts.bowColor || "#EF4444");
  const darkRim = "#090D16";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Clapper sphere
  ctx.fillStyle = isMono ? "#020617" : "#D97706";
  ctx.strokeStyle = darkRim;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, sz * 0.76, safeR(sz * 0.24, 1.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bell dome
  ctx.fillStyle = gold;
  ctx.strokeStyle = darkRim;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -sz * 0.68);
  ctx.bezierCurveTo(sz * 0.65, -sz * 0.62, sz * 0.62, sz * 0.16, sz * 0.86, sz * 0.6);
  ctx.lineTo(-sz * 0.86, sz * 0.6);
  ctx.bezierCurveTo(-sz * 0.62, sz * 0.16, -sz * 0.65, -sz * 0.62, 0, -sz * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Specular gold band
  ctx.strokeStyle = highlight;
  ctx.lineWidth = Math.max(0.9, sz * 0.14);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-sz * 0.26, -sz * 0.36);
  ctx.quadraticCurveTo(-sz * 0.36, sz * 0.08, -sz * 0.48, sz * 0.44);
  ctx.stroke();

  // Festive crimson bow atop bell
  for (const s of [-1, 1]) {
    ctx.fillStyle = bowCol;
    ctx.strokeStyle = darkRim;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, -sz * 0.68);
    ctx.lineTo(s * sz * 0.56, -sz * 1.02);
    ctx.lineTo(s * sz * 0.46, -sz * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHollySprig(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const sz = safeR(opts.size, 8);
  const rot = safeNum(opts.rot, 0);
  const isMono = Boolean(opts.isMono);
  const leafCol = isMono ? "#1E293B" : (opts.leafColor || "#16A34A");
  const berryCol = isMono ? "#020617" : (opts.berryColor || "#EF4444");
  const darkRim = "#090D16";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * 0.58);
    ctx.fillStyle = leafCol;
    ctx.strokeStyle = darkRim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sz * 0.48, -sz * 0.46, sz * 1.12, -sz * 0.08);
    ctx.quadraticCurveTo(sz * 0.56, sz * 0.42, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Three festive holly berries
  const pts = [
    [-sz * 0.16, -sz * 0.1],
    [sz * 0.16, -sz * 0.1],
    [0, sz * 0.16],
  ];
  const br = safeR(sz * 0.2, 1.2);
  for (const [bx, by] of pts) {
    ctx.fillStyle = berryCol;
    ctx.strokeStyle = darkRim;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawChristmasGiftBox(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const sz = safeR(opts.size, 11);
  const rot = safeNum(opts.rot, 0);
  const isMono = Boolean(opts.isMono);
  const boxCol = isMono ? "#1E293B" : (opts.boxColor || "#DC2626");
  const lidCol = isMono ? "#334155" : (opts.lidColor || "#EF4444");
  const ribbonCol = isMono ? "#020617" : (opts.ribbonColor || "#FDE047");
  const darkRim = "#090D16";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const w = sz * 1.48;
  const h = sz * 1.32;
  const rx = -w * 0.5;
  const ry = -h * 0.42;

  // Box base
  ctx.fillStyle = boxCol;
  ctx.strokeStyle = darkRim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, ry, w, h, Math.max(1.5, sz * 0.18));
  ctx.fill();
  ctx.stroke();

  // Vertical & Horizontal Gift Ribbons
  const ribW = Math.max(2.2, sz * 0.28);
  ctx.fillStyle = ribbonCol;
  ctx.fillRect(-ribW * 0.5, ry + 0.5, ribW, h - 1);
  ctx.fillRect(rx + 0.5, -ribW * 0.5 + sz * 0.08, w - 1, ribW);

  // Overhanging Gift Lid
  const lidH = Math.max(2.6, sz * 0.36);
  ctx.fillStyle = lidCol;
  ctx.strokeStyle = darkRim;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(rx - sz * 0.12, ry - lidH * 0.35, w + sz * 0.24, lidH, Math.max(1.2, sz * 0.14));
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ribbonCol;
  ctx.fillRect(-ribW * 0.5, ry - lidH * 0.35 + 0.5, ribW, lidH - 1);

  // Sculpted Gift Bow atop lid
  const bowY = ry - lidH * 0.38;
  for (const s of [-1, 1]) {
    ctx.fillStyle = ribbonCol;
    ctx.strokeStyle = darkRim;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, bowY);
    ctx.quadraticCurveTo(s * sz * 0.56, bowY - sz * 0.56, s * sz * 0.54, bowY + sz * 0.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = ribbonCol;
  ctx.strokeStyle = darkRim;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(0, bowY, safeR(sz * 0.16, 1.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ============================================================================
// BESPOKE VISUAL PRIMITIVES FOR UYÊN, HẬU, LÂM, SA NY, NHẬT
// Strictly zero shadowBlur, zero setLineDash, zero "lighter", all radii >= 0.25.
// ============================================================================

export function drawHarmonicStaffRibbon(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const radius = safeR(opts.radius, 48);
  const startA = safeNum(opts.startAngle, -1.1);
  const endA = safeNum(opts.endAngle, 1.1);
  const phase = safeNum(opts.phase, 0);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#09090B" : (opts.primary || "#2DD4BF");
  const secondary = isMono ? "#1E293B" : (opts.secondary || "#FDE68A");
  const shadow = isMono ? "#334155" : (opts.shadow || "#0F3D3E");
  const strands = Math.max(2, Math.min(4, Math.floor(safeNum(opts.strands, 3))));
  const tiltY = clamp(safeNum(opts.tiltY, 1), 0.4, 1.1);
  const noteCount = Math.max(0, Math.min(4, Math.floor(safeNum(opts.notes, 2))));
  const segs = 14;

  ctx.save();
  ctx.translate(cx, cy);
  if (tiltY !== 1) ctx.scale(1, tiltY);
  ctx.lineCap = "round";

  for (let s = 0; s < strands; s++) {
    const laneOffset = (s - (strands - 1) * 0.5) * Math.max(3.2, radius * 0.068);
    const strandCol = s === Math.floor(strands / 2) ? secondary : primary;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = startA + (endA - startA) * u;
      const wave = Math.sin(u * Math.PI * 2.5 + phase + s * 0.85) * Math.min(5.5, radius * 0.055) * Math.sin(u * Math.PI);
      const r = safeR(radius + laneOffset + wave, 2);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = colorWithAlpha(shadow, 0.55);
    ctx.lineWidth = Math.max(2.2, radius * 0.038);
    ctx.stroke();

    ctx.strokeStyle = colorWithAlpha(strandCol, s === 1 ? 0.92 : 0.72);
    ctx.lineWidth = Math.max(1.0, radius * 0.018);
    ctx.stroke();
  }

  for (let n = 0; n < noteCount; n++) {
    const u = (n + 1) / (noteCount + 1);
    const a = startA + (endA - startA) * u;
    const wave = Math.sin(u * Math.PI * 2.5 + phase) * Math.min(4.5, radius * 0.045);
    const nr = safeR(radius + wave, 4);
    const nx = Math.cos(a) * nr;
    const ny = Math.sin(a) * nr;
    const headR = safeR(Math.min(5.2, Math.max(2.6, radius * 0.06)), 2.2);

    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(a + Math.PI * 0.5);
    // Note stem + graceful treble flag
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(headR * 0.65, 0);
    ctx.lineTo(headR * 0.65, -headR * 2.6);
    ctx.quadraticCurveTo(headR * 2.1, -headR * 1.9, headR * 1.35, -headR * 0.9);
    ctx.stroke();
    // Pearl note head
    ctx.fillStyle = n % 2 === 0 ? secondary : primary;
    ctx.strokeStyle = shadow;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, headR, safeR(headR * 0.72, 1.5), -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawArticulatedChainArc(ctx, opts = {}) {
  const isMono = Boolean(opts.isMono);
  const steel = isMono ? "#1E293B" : (opts.steel || "#CBD5E1");
  const crimson = isMono ? "#09090B" : (opts.primary || "#E11D48");
  const gold = isMono ? "#334155" : (opts.rim || "#FDE047");
  const dark = "#090D16";
  const linkSize = safeR(opts.linkSize, 4.4);

  const hasEndpoints = opts.x1 !== undefined && opts.x2 !== undefined;
  const x1 = safeCoord(opts.x1, -40);
  const y1 = safeCoord(opts.y1, 0);
  const x2 = safeCoord(opts.x2, 40);
  const y2 = safeCoord(opts.y2, 0);
  const sag = safeNum(opts.sag, 0);
  const steps = Math.max(4, Math.min(18, Math.floor(safeNum(opts.links, 8))));

  const ptCount = steps + 1;
  if (hasEndpoints) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const arch = Math.sin(u * Math.PI) * sag;
      _CHAIN_SCRATCH_PTS[i].x = x1 + dx * u + nx * arch;
      _CHAIN_SCRATCH_PTS[i].y = y1 + dy * u + ny * arch;
    }
  } else {
    const cx = safeCoord(opts.x, 0);
    const cy = safeCoord(opts.y, 0);
    const rad = safeR(opts.radius, 48);
    const a0 = safeNum(opts.startAngle, -1.0);
    const a1 = safeNum(opts.endAngle, 1.0);
    const tiltY = clamp(safeNum(opts.tiltY, 1), 0.4, 1.1);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = a0 + (a1 - a0) * u;
      _CHAIN_SCRATCH_PTS[i].x = cx + Math.cos(a) * rad;
      _CHAIN_SCRATCH_PTS[i].y = cy + Math.sin(a) * rad * tiltY;
    }
  }

  ctx.save();
  // Underlying dark tension core + blood-energy filament running through links
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < ptCount; i++) {
    if (i === 0) ctx.moveTo(_CHAIN_SCRATCH_PTS[i].x, _CHAIN_SCRATCH_PTS[i].y);
    else ctx.lineTo(_CHAIN_SCRATCH_PTS[i].x, _CHAIN_SCRATCH_PTS[i].y);
  }
  ctx.strokeStyle = dark;
  ctx.lineWidth = linkSize * 1.15;
  ctx.stroke();
  ctx.strokeStyle = colorWithAlpha(crimson, 0.78);
  ctx.lineWidth = Math.max(1.2, linkSize * 0.42);
  ctx.stroke();

  // Alternating forged steel chain links (batched even/odd paths -> 4 draw calls instead of 2*links)
  const rx = safeR(linkSize * 1.15, 1.5);
  const ryEven = safeR(linkSize * 0.64, 0.9);
  const ryOdd = safeR(linkSize * 0.36, 0.9);
  const segCount = ptCount - 1;
  ctx.lineWidth = 1.25;
  for (let parity = 0; parity < 2; parity++) {
    const ry = parity === 0 ? ryEven : ryOdd;
    ctx.beginPath();
    for (let i = parity; i < segCount; i += 2) {
      const pA = _CHAIN_SCRATCH_PTS[i];
      const pB = _CHAIN_SCRATCH_PTS[i + 1];
      const mx = (pA.x + pB.x) * 0.5;
      const my = (pA.y + pB.y) * 0.5;
      const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      ctx.moveTo(mx + Math.cos(ang) * rx, my + Math.sin(ang) * rx);
      ctx.ellipse(mx, my, rx, ry, ang, 0, Math.PI * 2);
    }
    ctx.fillStyle = parity === 0 ? "#1E293B" : dark;
    ctx.fill();
    ctx.strokeStyle = steel;
    ctx.stroke();
  }
  if (segCount > 0 && gold !== steel) {
    const pA = _CHAIN_SCRATCH_PTS[segCount - 1];
    const pB = _CHAIN_SCRATCH_PTS[segCount];
    const mx = (pA.x + pB.x) * 0.5;
    const my = (pA.y + pB.y) * 0.5;
    const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
    const ry = (segCount - 1) % 2 === 0 ? ryEven : ryOdd;
    ctx.strokeStyle = gold;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, ang, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCosmicRiftRibbon(ctx, opts = {}) {
  if (!ctx) return;
  const isMono = Boolean(opts.isMono);
  const coreDark = isMono ? "#020617" : (opts.voidCore || "#040714");
  const primary = isMono ? "#09090B" : (opts.primary || "#4338CA");
  const secondary = isMono ? "#18181B" : (opts.secondary || "#38BDF8");
  const rim = isMono ? "#334155" : (opts.rim || "#E0F2FE");
  const width = safeR(opts.width, 6.5);
  const stars = Math.max(0, Math.min(6, Math.floor(safeNum(opts.stars, 3))));
  const phase = safeNum(opts.phase, 0);
  const steps = 14;
  const ptCount = steps + 1;

  const hasEndpoints = opts.x1 !== undefined && opts.x2 !== undefined;
  if (hasEndpoints) {
    const x1 = safeCoord(opts.x1, -40);
    const y1 = safeCoord(opts.y1, 0);
    const x2 = safeCoord(opts.x2, 40);
    const y2 = safeCoord(opts.y2, 0);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const jagAmp = Math.min(width * 0.72, safeNum(opts.jag, 4.2));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const env = Math.sin(u * Math.PI);
      const zig = Math.sin(u * Math.PI * 5 + phase) * jagAmp * env;
      _RIFT_SCRATCH_PTS[i].x = x1 + dx * u + nx * zig;
      _RIFT_SCRATCH_PTS[i].y = y1 + dy * u + ny * zig;
      _RIFT_SCRATCH_PTS[i].env = env;
    }
  } else {
    const cx = safeCoord(opts.x, 0);
    const cy = safeCoord(opts.y, 0);
    const rad = safeR(opts.radius, 56);
    const a0 = safeNum(opts.startAngle, -1.0);
    const a1 = safeNum(opts.endAngle, 1.0);
    const tiltY = clamp(safeNum(opts.tiltY, 1), 0.4, 1.15);
    const jagAmp = Math.min(width * 0.65, safeNum(opts.jag, 3.6));
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = a0 + (a1 - a0) * u;
      const env = Math.sin(u * Math.PI);
      const zig = Math.sin(u * Math.PI * 5 + phase) * jagAmp * env;
      const r = safeR(rad + zig, 2);
      _RIFT_SCRATCH_PTS[i].x = cx + Math.cos(a) * r;
      _RIFT_SCRATCH_PTS[i].y = cy + Math.sin(a) * r * tiltY;
      _RIFT_SCRATCH_PTS[i].env = env;
    }
  }

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  for (let i = 0; i < ptCount; i++) {
    if (i === 0) ctx.moveTo(_RIFT_SCRATCH_PTS[i].x, _RIFT_SCRATCH_PTS[i].y);
    else ctx.lineTo(_RIFT_SCRATCH_PTS[i].x, _RIFT_SCRATCH_PTS[i].y);
  }

  ctx.strokeStyle = colorWithAlpha(primary, 0.52);
  ctx.lineWidth = Math.max(2.4, width * 1.9);
  ctx.stroke();

  ctx.strokeStyle = coreDark;
  ctx.lineWidth = Math.max(1.6, width * 1.18);
  ctx.stroke();

  ctx.strokeStyle = colorWithAlpha(secondary, 0.88);
  ctx.lineWidth = Math.max(0.9, width * 0.42);
  ctx.stroke();

  for (let s = 0; s < stars; s++) {
    const idx = clamp(Math.round(((s + 0.5) / stars) * (ptCount - 1)), 1, ptCount - 2);
    const pt = _RIFT_SCRATCH_PTS[idx];
    const flareR = safeR(width * (s % 2 === 0 ? 1.05 : 0.78), 2.2);
    drawStarFlare(ctx, pt.x, pt.y, flareR, safeR(flareR * 0.28, 0.8), 4, phase * 0.3 + s * 0.9, rim, secondary, 0.9);
  }
  ctx.restore();
}

export function drawCalligraphyInkSweep(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const rad = safeR(opts.radius, 48);
  const a0 = safeNum(opts.startAngle, -1.0);
  const a1 = safeNum(opts.endAngle, 1.0);
  const thick = safeR(opts.thickness, 12);
  const p = clamp(safeNum(opts.progress, 0.35), 0, 1);
  const isMono = Boolean(opts.isMono);
  const inkBody = isMono ? "#020617" : (opts.inkColor || "#0F172A");
  const primary = isMono ? "#09090B" : (opts.primary || "#2563EB");
  const rim = isMono ? "#334155" : (opts.rim || "#FBBF24");
  const segs = 18;

  const sweepA1 = a0 + (a1 - a0) * clamp(0.28 + p * 0.85, 0.28, 1);
  const outer = [];
  const inner = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = a0 + (sweepA1 - a0) * u;
    // Bold sumi-e ink head at ~22%, dry-brush feathered taper toward tail
    const headShape = u < 0.2 ? Math.sin((u / 0.2) * Math.PI * 0.5) : Math.pow(Math.max(0, 1 - (u - 0.2) / 0.8), 0.72);
    const halfW = Math.max(0.6, thick * 0.52 * headShape * (1 - p * 0.28));
    outer.push({ x: Math.cos(a) * (rad + halfW), y: Math.sin(a) * (rad + halfW), a, halfW });
    inner.push({ x: Math.cos(a) * Math.max(2, rad - halfW * 0.85), y: Math.sin(a) * Math.max(2, rad - halfW * 0.85) });
  }

  ctx.save();
  ctx.translate(cx, cy);

  // Sumi-e deep ink stroke body
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    if (i === 0) ctx.moveTo(outer[i].x, outer[i].y);
    else ctx.lineTo(outer[i].x, outer[i].y);
  }
  for (let i = segs; i >= 0; i--) {
    ctx.lineTo(inner[i].x, inner[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = colorWithAlpha(inkBody, 0.84);
  ctx.fill();

  // Luminous cobalt/elemental wash & dry-brush hair lines
  ctx.lineCap = "round";
  for (let b = 0; b < 2; b++) {
    const frac = b === 0 ? 0.16 : -0.22;
    ctx.beginPath();
    for (let i = 1; i <= segs - 1; i++) {
      const a = outer[i].a;
      const rr = safeR(rad + outer[i].halfW * frac, 2);
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 1) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = b === 0 ? rim : primary;
    ctx.lineWidth = Math.max(1.2, thick * (b === 0 ? 0.18 : 0.34));
    ctx.stroke();
  }

  // Ink splash droplets trailing off tail & crest
  for (let di = 0; di < 3; di++) {
    const idx = Math.min(segs, 5 + di * 5);
    const dpt = outer[idx];
    const da = dpt.a + 0.18;
    const dist = rad + thick * (0.65 + di * 0.25) + p * 14;
    drawViscousDroplet(ctx, {
      x: Math.cos(da) * dist,
      y: Math.sin(da) * dist,
      rot: da + Math.PI * 0.5,
      length: Math.max(5, thick * 0.65 * (1 - p * 0.4)),
      width: Math.max(2.2, thick * 0.22),
      primary: di === 1 ? rim : primary,
      highlight: isMono ? "#020617" : "#FFFFFF",
      shadow: inkBody,
      isMono,
    });
  }

  ctx.restore();
}

export function drawBaguaTrigramRing(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const rad = safeR(opts.radius, 64);
  const rot = safeNum(opts.rot, 0);
  const tiltY = clamp(safeNum(opts.tiltY, 0.8), 0.45, 1.05);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#09090B" : (opts.primary || "#F97316");
  const rim = isMono ? "#1E293B" : (opts.rim || "#FBBF24");
  const shadow = isMono ? "#334155" : (opts.shadow || "#172554");
  // Classical Former-Heaven Bagua trigram bitmasks (1=Yang solid, 0=Yin broken)
  const TRIGRAMS = [7, 3, 5, 1, 0, 4, 2, 6];

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, tiltY);

  // Subtle octagonal dark ink frame + inner gold bevel
  drawPolygonRing(ctx, 0, 0, rad * 0.72, 8, rot + Math.PI / 8, colorWithAlpha(shadow, 0.7), Math.max(2.0, rad * 0.024));
  drawPolygonRing(ctx, 0, 0, rad * 0.72, 8, rot + Math.PI / 8, colorWithAlpha(rim, 0.75), Math.max(1.1, rad * 0.014));

  const barHalfW = Math.max(4.5, rad * 0.145);
  const gapHalfW = Math.max(1.8, barHalfW * 0.26);
  const barStep = Math.max(3.2, rad * 0.055);
  const barThick = Math.max(1.5, rad * 0.022);

  ctx.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = rot + (Math.PI * 2 * i) / 8;
    const mask = TRIGRAMS[i];
    ctx.save();
    ctx.rotate(a);
    for (let bit = 0; bit < 3; bit++) {
      const rDist = rad * 0.8 + bit * barStep;
      const isYang = ((mask >> bit) & 1) === 1;
      const col = bit === 1 ? rim : primary;
      ctx.beginPath();
      if (isYang) {
        ctx.moveTo(rDist, -barHalfW);
        ctx.lineTo(rDist, barHalfW);
      } else {
        ctx.moveTo(rDist, -barHalfW);
        ctx.lineTo(rDist, -gapHalfW);
        ctx.moveTo(rDist, gapHalfW);
        ctx.lineTo(rDist, barHalfW);
      }
      ctx.strokeStyle = colorWithAlpha("#050811", 0.72);
      ctx.lineWidth = barThick + 1.4;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = barThick;
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawStainedGlassButterfly(ctx, opts = {}) {
  const x = safeCoord(opts.x, 0);
  const y = safeCoord(opts.y, 0);
  const size = safeR(opts.size, 10);
  const rot = safeNum(opts.rot, 0);
  const flap = safeNum(opts.flap, 0);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#09090B" : (opts.primary || "#EC4899");
  const secondary = isMono ? "#1E293B" : (opts.secondary || "#FDE047");
  const accent = isMono ? "#334155" : (opts.accent || "#C084FC");
  const dark = isMono ? "#020617" : "#4A044E";
  const wingScale = clamp(0.4 + 0.6 * Math.abs(Math.cos(flap)), 0.32, 1.05);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  for (const s of [-1, 1]) {
    const wy = s * wingScale;
    // Upper forewing (swept stained-glass lobe)
    ctx.beginPath();
    ctx.moveTo(size * 0.18, 0);
    ctx.bezierCurveTo(size * 0.55, wy * size * 1.15, -size * 0.55, wy * size * 1.35, -size * 0.38, wy * size * 0.25);
    ctx.closePath();
    ctx.fillStyle = s < 0 ? colorWithAlpha(primary, 0.88) : colorWithAlpha(accent, 0.86);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.9, size * 0.1);
    ctx.stroke();

    // Lower hindwing
    ctx.beginPath();
    ctx.moveTo(-size * 0.12, wy * size * 0.12);
    ctx.bezierCurveTo(-size * 0.68, wy * size * 0.92, -size * 1.05, wy * size * 0.28, -size * 0.42, 0);
    ctx.closePath();
    ctx.fillStyle = colorWithAlpha(secondary, 0.82);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.85, size * 0.09);
    ctx.stroke();

    // Stained-glass gold filigree vein + luminous eyespot
    ctx.strokeStyle = secondary;
    ctx.lineWidth = Math.max(0.75, size * 0.075);
    ctx.beginPath();
    ctx.moveTo(size * 0.05, wy * size * 0.1);
    ctx.lineTo(-size * 0.28, wy * size * 0.72);
    ctx.stroke();

    const eyeR = safeR(size * 0.16, 0.6);
    ctx.fillStyle = isMono ? "#020617" : "#FFFFFF";
    ctx.beginPath();
    ctx.arc(-size * 0.18, wy * size * 0.56, eyeR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slender golden-plum thorax & antennae
  ctx.strokeStyle = secondary;
  ctx.lineWidth = Math.max(1.2, size * 0.14);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-size * 0.36, 0);
  ctx.lineTo(size * 0.38, 0);
  ctx.stroke();

  ctx.restore();
}

export function drawLotusMandalaPetalRing(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const rad = safeR(opts.radius, 48);
  const petals = Math.max(4, Math.min(12, Math.floor(safeNum(opts.petals, 8))));
  const rot = safeNum(opts.rot, 0);
  const tiltY = clamp(safeNum(opts.tiltY, 0.82), 0.45, 1.05);
  const petalLen = safeR(opts.petalLength, rad * 0.34);
  const petalW = safeR(opts.petalWidth, petalLen * 0.48);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#09090B" : (opts.primary || "#EC4899");
  const secondary = isMono ? "#1E293B" : (opts.secondary || "#FDE047");
  const dark = isMono ? "#020617" : "#4A044E";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, tiltY);

  for (let i = 0; i < petals; i++) {
    const a = rot + (Math.PI * 2 * i) / petals;
    const baseR = Math.max(4, rad - petalLen * 0.65);
    ctx.save();
    ctx.rotate(a);
    ctx.translate(baseR, 0);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(petalLen * 0.48, -petalW, petalLen, 0);
    ctx.quadraticCurveTo(petalLen * 0.48, petalW, 0, 0);
    ctx.closePath();
    ctx.fillStyle = colorWithAlpha(i % 2 === 0 ? primary : secondary, 0.28);
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Central golden lotus petal vein
    ctx.beginPath();
    ctx.moveTo(petalLen * 0.14, 0);
    ctx.lineTo(petalLen * 0.82, 0);
    ctx.strokeStyle = colorWithAlpha(secondary, 0.85);
    ctx.lineWidth = 1.0;
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}

export function drawSolarLanceStreak(ctx, opts = {}) {
  const x = safeCoord(opts.x, 0);
  const y = safeCoord(opts.y, 0);
  const ang = safeNum(opts.angle, 0);
  const len = safeR(opts.length, 64);
  const width = safeR(opts.width, 10);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#09090B" : (opts.primary || "#F59E0B");
  const rim = isMono ? "#18181B" : (opts.rim || "#EF4444");
  const highlight = isMono ? "#020617" : (opts.highlight || "#FEF9C3");
  const shadow = isMono ? "#334155" : "#451A03";

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);

  // Outer aerodynamic Mach shock-cone wrapping around solar lance tip
  const coneBack = len * 0.18;
  const coneTip = len * 1.14;
  const coneW = width * 1.65;
  ctx.beginPath();
  ctx.moveTo(coneBack, -coneW);
  ctx.quadraticCurveTo(len * 0.84, -coneW * 0.65, coneTip, 0);
  ctx.quadraticCurveTo(len * 0.84, coneW * 0.65, coneBack, coneW);
  ctx.strokeStyle = colorWithAlpha(rim, 0.72);
  ctx.lineWidth = Math.max(1.4, width * 0.2);
  ctx.lineCap = "round";
  ctx.stroke();

  // Molten gradient plasma wake body
  const wakeG = ctx.createLinearGradient(-len * 0.35, 0, len, 0);
  wakeG.addColorStop(0, "rgba(0,0,0,0)");
  wakeG.addColorStop(0.35, colorWithAlpha(rim, 0.58));
  wakeG.addColorStop(0.75, colorWithAlpha(primary, 0.92));
  wakeG.addColorStop(1, highlight);

  ctx.beginPath();
  ctx.moveTo(-len * 0.35, 0);
  ctx.quadraticCurveTo(len * 0.45, -width * 0.52, len * 0.82, -width * 0.32);
  ctx.lineTo(len * 1.08, 0);
  ctx.lineTo(len * 0.82, width * 0.32);
  ctx.quadraticCurveTo(len * 0.45, width * 0.52, -len * 0.35, 0);
  ctx.closePath();
  ctx.fillStyle = wakeG;
  ctx.fill();

  // Sharp gilded lance spearhead + dark edge bevel
  ctx.beginPath();
  ctx.moveTo(len * 0.62, -width * 0.42);
  ctx.lineTo(len * 1.08, 0);
  ctx.lineTo(len * 0.62, width * 0.42);
  ctx.lineTo(len * 0.72, 0);
  ctx.closePath();
  ctx.fillStyle = highlight;
  ctx.fill();
  ctx.strokeStyle = shadow;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Crisp hot inner core spine + elliptical sonic ring
  ctx.beginPath();
  ctx.moveTo(-len * 0.1, 0);
  ctx.lineTo(len * 0.96, 0);
  ctx.strokeStyle = isMono ? "#020617" : "#FFFFFF";
  ctx.lineWidth = Math.max(1.2, width * 0.18);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(len * 0.52, 0, safeR(width * 0.32, 1.5), safeR(width * 0.95, 2.2), 0, 0, Math.PI * 2);
  ctx.strokeStyle = colorWithAlpha(highlight, 0.75);
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.restore();
}

export function drawSolarEclipseHalo(ctx, opts = {}) {
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const rad = safeR(opts.radius, 52);
  const rot = safeNum(opts.rot, 0);
  const tiltY = clamp(safeNum(opts.tiltY, 0.82), 0.45, 1.05);
  const isMono = Boolean(opts.isMono);
  const primary = isMono ? "#09090B" : (opts.primary || "#F59E0B");
  const rim = isMono ? "#18181B" : (opts.rim || "#EF4444");
  const highlight = isMono ? "#020617" : (opts.highlight || "#FEF9C3");
  const flares = Math.max(4, Math.min(8, Math.floor(safeNum(opts.flares, 6))));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, tiltY);

  // Dark eclipse core contrast ring (translucent center so hero silhouette pops)
  const eGrad = ctx.createRadialGradient(0, 0, rad * 0.12, 0, 0, rad * 0.72);
  eGrad.addColorStop(0, isMono ? "rgba(0,0,0,0.22)" : "rgba(15, 6, 2, 0.28)");
  eGrad.addColorStop(0.68, isMono ? "rgba(15,23,42,0.34)" : "rgba(69, 26, 3, 0.38)");
  eGrad.addColorStop(0.88, colorWithAlpha(rim, 0.55));
  eGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = eGrad;
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.72, 0, Math.PI * 2);
  ctx.fill();

  // Blazing corona rim ring
  ctx.beginPath();
  ctx.arc(0, 0, rad * 0.58, 0, Math.PI * 2);
  ctx.strokeStyle = highlight;
  ctx.lineWidth = Math.max(2.0, rad * 0.045);
  ctx.stroke();

  // Sculpted curved solar prominence flame tongues around eclipse ring
  for (let i = 0; i < flares; i++) {
    const a = rot + (Math.PI * 2 * i) / flares;
    const baseR = rad * 0.56;
    const tipR = rad * (0.96 + (i % 2) * 0.16);
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(baseR, -rad * 0.09);
    ctx.quadraticCurveTo((baseR + tipR) * 0.5, -rad * 0.14, tipR, rad * 0.04);
    ctx.quadraticCurveTo((baseR + tipR) * 0.5, rad * 0.08, baseR, rad * 0.09);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? primary : rim;
    ctx.fill();
    ctx.strokeStyle = highlight;
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export const HERO_SKILL_VFX_PROFILES = {
  dung: {
    element: "lightning",
    primary: "#F59E0B",
    secondary: "#38BDF8",
    highlight: "#FEF9C3",
    shadow: "#0C4A6E",
    rim: "#7DD3FC",
    debrisShape: "shard",
    motif: "cerberus_lightning",
    deathStyle: "electro_char",
  },
  tin: {
    element: "blood_rift",
    primary: "#F43F5E",
    secondary: "#E879F9",
    highlight: "#FFE4E6",
    shadow: "#4C0519",
    rim: "#FDA4AF",
    debrisShape: "crystal",
    motif: "crimson_crystal",
    deathStyle: "crystal_shatter",
  },
  kin: {
    element: "gale",
    primary: "#34D399",
    secondary: "#FEF08A",
    highlight: "#ECFDF5",
    shadow: "#064E3B",
    rim: "#6EE7B7",
    debrisShape: "feather",
    motif: "gale_chevron",
    deathStyle: "wind_disperse",
  },
  trung: {
    element: "arcane_meteor",
    primary: "#818CF8",
    secondary: "#FDE047",
    highlight: "#EEF2FF",
    shadow: "#1E1B4B",
    rim: "#C7D2FE",
    debrisShape: "rock",
    motif: "astrolabe_meteor",
    deathStyle: "arcane_vaporize",
  },
  eohyen: {
    element: "frost",
    primary: "#38BDF8",
    secondary: "#E0F2FE",
    highlight: "#FFFFFF",
    shadow: "#082F49",
    rim: "#BAE6FD",
    debrisShape: "crystal",
    motif: "glacial_hex",
    deathStyle: "frost_shatter",
  },
  longhoi: {
    element: "fox_fire",
    primary: "#FB923C",
    secondary: "#FEF08A",
    highlight: "#FFFBEB",
    shadow: "#7C2D12",
    rim: "#FDBA74",
    debrisShape: "ember",
    motif: "nine_tails_pyre",
    deathStyle: "fox_incinerate",
  },
  duccong: {
    element: "cosmos",
    primary: "#A855F7",
    secondary: "#67E8F9",
    highlight: "#F3E8FF",
    shadow: "#1E103C",
    rim: "#D8B4FE",
    debrisShape: "crystal",
    motif: "singularity_orbit",
    deathStyle: "gravity_collapse",
  },
  gau: {
    element: "iron_quake",
    primary: "#FBBF24",
    secondary: "#EA580C",
    highlight: "#FEF3C7",
    shadow: "#451A03",
    rim: "#FDE68A",
    debrisShape: "rock",
    motif: "tectonic_knuckle",
    deathStyle: "seismic_crush",
  },
  bao: {
    element: "shadow_blade",
    primary: "#E879F9",
    secondary: "#9333EA",
    highlight: "#FAE8FF",
    shadow: "#1E0536",
    rim: "#F0ABFC",
    debrisShape: "shard",
    motif: "phantom_mark",
    deathStyle: "shadow_dissolve",
  },
  danh: {
    element: "dragon_fire",
    primary: "#EF4444",
    secondary: "#FBBF24",
    highlight: "#FEF08A",
    shadow: "#450A0A",
    rim: "#FCA5A5",
    debrisShape: "ember",
    motif: "dragon_cleave",
    deathStyle: "dragon_cremate",
  },
  luan: {
    element: "void_prism",
    primary: "#C084FC",
    secondary: "#67E8F9",
    highlight: "#F8FAFC",
    shadow: "#1E1B4B",
    rim: "#E9D5FF",
    debrisShape: "crystal",
    motif: "prism_rift",
    deathStyle: "void_fracture",
  },
  taidu: {
    element: "mecha_emp",
    primary: "#38BDF8",
    secondary: "#F97316",
    highlight: "#E0F2FE",
    shadow: "#0F172A",
    rim: "#7DD3FC",
    debrisShape: "shard",
    motif: "hex_turret_emp",
    deathStyle: "emp_overload",
  },
  nguyen: {
    element: "sanctuary_flora",
    primary: "#10B981",
    secondary: "#FEF08A",
    highlight: "#ECFDF5",
    shadow: "#064E3B",
    rim: "#6EE7B7",
    debrisShape: "feather",
    motif: "lotus_sanctuary",
    deathStyle: "petal_purify",
  },
  duy: {
    element: "shinobi_decoy",
    primary: "#14B8A6",
    secondary: "#F43F5E",
    highlight: "#CCFBF1",
    shadow: "#134E4A",
    rim: "#5EEAD4",
    debrisShape: "shard",
    motif: "shinobi_seal",
    deathStyle: "paper_seal_burst",
  },
  phong: {
    element: "reaper_dual",
    primary: "#22D3EE",
    secondary: "#F43F5E",
    highlight: "#ECFEFF",
    shadow: "#083344",
    rim: "#67E8F9",
    debrisShape: "shard",
    motif: "reaper_crescent",
    deathStyle: "soul_reap",
  },
  dang: {
    element: "tiger_steel",
    primary: "#F8FAFC",
    secondary: "#F59E0B",
    highlight: "#FFFFFF",
    shadow: "#0F172A",
    rim: "#CBD5E1",
    debrisShape: "rock",
    motif: "tiger_fang",
    deathStyle: "steel_rend",
  },
  thien: {
    element: "chrono_sword",
    primary: "#FACC15",
    secondary: "#38BDF8",
    highlight: "#FEFCE8",
    shadow: "#422006",
    rim: "#FDE047",
    debrisShape: "crystal",
    motif: "chrono_gate",
    deathStyle: "chrono_erasure",
  },
  thanh: {
    element: "abyss_serpent",
    primary: "#34D399",
    secondary: "#A78BFA",
    highlight: "#ECFDF5",
    shadow: "#022C22",
    rim: "#6EE7B7",
    debrisShape: "droplet",
    motif: "serpent_fang",
    deathStyle: "venom_dissolve",
  },
  nhi: {
    element: "alchemy_toxin",
    primary: "#E879F9",
    secondary: "#4ADE80",
    highlight: "#FAE8FF",
    shadow: "#3B0764",
    rim: "#86EFAC",
    debrisShape: "droplet",
    motif: "alchemical_vial",
    deathStyle: "acid_melt",
  },
  minh: {
    element: "celestial_chain",
    primary: "#FACC15",
    secondary: "#38BDF8",
    highlight: "#FEF9C3",
    shadow: "#1E3A8A",
    rim: "#93C5FD",
    debrisShape: "crystal",
    motif: "celestial_jail",
    deathStyle: "judgment_seal",
  },
  ducanh: {
    element: "molten_anvil",
    primary: "#F97316",
    secondary: "#FDE047",
    highlight: "#FFF7ED",
    shadow: "#431407",
    rim: "#FDBA74",
    debrisShape: "rock",
    motif: "forge_boulder",
    deathStyle: "anvil_shatter",
  },
  bach: {
    element: "wind_phantom",
    primary: "#22D3EE",
    secondary: "#E879F9",
    highlight: "#ECFEFF",
    shadow: "#164E63",
    rim: "#A5F3FC",
    debrisShape: "feather",
    motif: "phantom_x",
    deathStyle: "gale_rend",
  },
  thai: {
    element: "gladiator_gold",
    primary: "#FDE047",
    secondary: "#EF4444",
    highlight: "#FEFCE8",
    shadow: "#450A0A",
    rim: "#FCA5A5",
    debrisShape: "rock",
    motif: "colosseum_crest",
    deathStyle: "arena_execute",
  },
  khair: {
    element: "emerald_rail",
    primary: "#4ADE80",
    secondary: "#FDE047",
    highlight: "#F0FDF4",
    shadow: "#052E16",
    rim: "#86EFAC",
    debrisShape: "shard",
    motif: "emerald_railgun",
    deathStyle: "rail_pierce",
  },
  uyen: {
    element: "astral_harmony",
    primary: "#2DD4BF",
    secondary: "#FDE68A",
    highlight: "#F0FDFA",
    shadow: "#0F3D3E",
    rim: "#99F6E4",
    debrisShape: "petal",
    motif: "fate_harp",
    deathStyle: "harmonic_ascension",
  },
  hau: {
    element: "chain_vital",
    primary: "#E11D48",
    secondary: "#CBD5E1",
    highlight: "#FFF1F2",
    shadow: "#4C0519",
    rim: "#FDA4AF",
    debrisShape: "shard",
    motif: "crescent_kusarigama",
    deathStyle: "vital_sever",
  },
  lam: {
    element: "calligraphy_seal",
    primary: "#2563EB",
    secondary: "#FBBF24",
    highlight: "#EFF6FF",
    shadow: "#172554",
    rim: "#93C5FD",
    debrisShape: "paper",
    motif: "ink_constellation",
    deathStyle: "ink_obliteration",
  },
  sany: {
    element: "mesmer_lotus",
    primary: "#EC4899",
    secondary: "#FDE047",
    highlight: "#FFF1F2",
    shadow: "#4A044E",
    rim: "#F472B6",
    debrisShape: "crystal",
    motif: "hypnotic_lotus_oath",
    deathStyle: "petal_entrancement",
  },
  nhat: {
    element: "solar_javelin",
    primary: "#F59E0B",
    secondary: "#FDE047",
    highlight: "#FEF9C3",
    shadow: "#451A03",
    rim: "#EF4444",
    debrisShape: "spark",
    motif: "sunburst_lance",
    deathStyle: "lance_impale",
  },
  tuan: {
    element: "second_realm_chain",
    primary: "#4338CA",
    secondary: "#38BDF8",
    highlight: "#E0F2FE",
    shadow: "#090D16",
    rim: "#93C5FD",
    debrisShape: "shard",
    motif: "glacial_shackle_rift",
    deathStyle: "dimensional_chain_shatter",
  },
};

export function drawTuanPortal(ctx, portal, elapsedTime = 0, isMono = false) {
  if (!ctx || !portal) return;
  const x = safeCoord(portal.x, 0);
  const y = safeCoord(portal.y, 0);
  const r = safeR(portal.radius, 52);
  const life = safeNum(portal.life, 0.2);
  const maxLife = Math.max(0.25, safeNum(portal.maxLife, 8.0));
  const fade = clamp(Math.min(life / 0.22, (maxLife - life) / 0.35), 0.16, 1);
  const remain = clamp(1 - life / maxLife, 0, 1);
  const t = safeNum(elapsedTime, 0);
  const isPull = portal.mode === "pull";
  const forceActive = (portal.effectTimer || 0) > 0;
  const primary = isMono ? "#09090B" : isPull ? "#6366F1" : "#38BDF8";
  const secondary = isMono ? "#18181B" : isPull ? "#38BDF8" : "#A5F3FC";
  const coreDark = isMono ? "#020617" : "#070B19";
  const iron = isMono ? "#334155" : "#1E293B";

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= fade;

  // Ground perspective compression for dimensional threshold gate
  ctx.save();
  ctx.scale(1, 0.72);

  // Abyssal cosmic-indigo event horizon pool
  const gateGrad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 1.25);
  gateGrad.addColorStop(0, coreDark);
  gateGrad.addColorStop(0.5, isMono ? "rgba(15,23,42,0.52)" : isPull ? "rgba(67, 56, 202, 0.68)" : "rgba(14, 165, 233, 0.58)");
  gateGrad.addColorStop(0.84, colorWithAlpha(secondary, 0.3));
  gateGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gateGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Inner swirling cosmic constellation arcs & nebula starlight inside void pool
  drawSegmentedArcs(ctx, 0, 0, r * 0.52, 3, 0.65, t * (isPull ? -2.4 : 2.4), colorWithAlpha(secondary, 0.72), 1.8, 1);
  for (let si = 0; si < 5; si++) {
    const sa = t * (isPull ? -1.8 : 1.8) + (Math.PI * 2 * si) / 5;
    const sr = r * (0.34 + (si % 2) * 0.24);
    drawStarFlare(ctx, Math.cos(sa) * sr, Math.sin(sa) * sr, 3.2, 1.0, 4, sa, isMono ? "#020617" : "#FFFFFF", primary, 0.7);
  }

  // Octagonal dimensional seal frame + crossed shackle chains anchoring gate rim
  drawPolygonRing(ctx, 0, 0, r, 8, t * (isPull ? -1.4 : 1.4), "#020617", 4.6, colorWithAlpha(coreDark, 0.65));
  drawPolygonRing(ctx, 0, 0, r, 8, t * (isPull ? -1.4 : 1.4), primary, 2.4);
  drawPolygonRing(ctx, 0, 0, r * 0.68, 4, -t * 1.9, secondary, 1.8);
  for (const s of [-1, 1]) {
    const ca = t * (isPull ? -0.9 : 0.9) + s * 0.78;
    drawArticulatedChainArc(ctx, {
      x1: -Math.cos(ca) * r * 0.96,
      y1: -Math.sin(ca) * r * 0.96,
      x2: Math.cos(ca) * r * 0.96,
      y2: Math.sin(ca) * r * 0.96,
      sag: s * 8,
      links: 7,
      linkSize: 2.8,
      primary,
      steel: secondary,
      rim: isMono ? "#334155" : "#E0F2FE",
      isMono,
    });
  }

  // Remaining lifetime gauge arc
  ctx.strokeStyle = colorWithAlpha(secondary, 0.75);
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r + 9, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * remain);
  ctx.stroke();

  // Push / Pull directional chevrons while 2s force window is active
  if (forceActive) {
    const wave = (t * 2.4) % 1;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI * 0.5) * i + t * (isPull ? -1.2 : 1.2);
      const dist = isPull ? r * (1.28 - wave * 0.72) : r * (0.48 + wave * 0.78);
      const tipSign = isPull ? -1 : 1;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(dist, 0);
      ctx.beginPath();
      ctx.moveTo(tipSign * 8, 0);
      ctx.lineTo(-tipSign * 4, -7);
      ctx.lineTo(-tipSign * 1, 0);
      ctx.lineTo(-tipSign * 4, 7);
      ctx.closePath();
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.strokeStyle = iron;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Orbiting 4 cold-iron shackle diamond nodes
  for (let i = 0; i < 4; i++) {
    const a = t * (isPull ? -2.2 : 2.2) + (Math.PI * 0.5) * i;
    drawFacetedShard(ctx, {
      x: Math.cos(a) * r * 0.94,
      y: Math.sin(a) * r * 0.94,
      size: 6.4,
      rot: a + Math.PI * 0.5,
      shape: "shard",
      primary: secondary,
      highlight: isMono ? "#020617" : "#FFFFFF",
      shadow: coreDark,
      rim: primary,
      isMono,
    });
  }
  ctx.restore();

  // Crisp inner vertical cosmic rift diamond standing above ground plane
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.58);
  ctx.lineTo(r * 0.25, 0);
  ctx.lineTo(0, r * 0.36);
  ctx.lineTo(-r * 0.25, 0);
  ctx.closePath();
  ctx.fillStyle = coreDark;
  ctx.fill();
  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.1;
  ctx.stroke();
  drawStarFlare(ctx, 0, -r * 0.1, r * 0.28, 2.4, 4, t * 2.5, isMono ? "#020617" : "#FFFFFF", primary, 1.15);

  ctx.restore();
}

export function drawFloatingDimCube(ctx, opts = {}) {
  if (!ctx) return;
  const cx = safeCoord(opts.x, 0);
  const cy = safeCoord(opts.y, 0);
  const s = safeR(opts.size, 12);
  const rotY = safeNum(opts.rotY, 0.55);
  const tiltX = clamp(safeNum(opts.tiltX, 0.48), -1.1, 1.1);
  const alpha = clamp(safeNum(opts.alpha, 0.92), 0.04, 1);
  const isMono = Boolean(opts.isMono);
  const wireframeOnly = Boolean(opts.wireframeOnly);

  const faceTop = isMono ? "#1E293B" : (opts.faceTop || "#BAE6FD");
  const faceLeft = isMono ? "#09090B" : (opts.faceLeft || "#0284C7");
  const faceRight = isMono ? "#020617" : (opts.faceRight || "#071A3C");
  const edgeCol = isMono ? "#020617" : (opts.edgeCol || "#E0F2FE");
  const glowCol = isMono ? "#334155" : (opts.glowCol || "#38BDF8");

  const cyR = Math.cos(rotY);
  const syR = Math.sin(rotY);
  const cxR = Math.cos(tiltX);
  const sxR = Math.sin(tiltX);

  // Project 8 unit-cube vertices in-place (zero per-call array/object allocations)
  for (let i = 0; i < 8; i++) {
    const rv = _CUBE_RAW_VERTS[i];
    const vx = rv[0];
    const vy = rv[1];
    const vz = rv[2];
    const x1 = vx * cyR + vz * syR;
    const z1 = -vx * syR + vz * cyR;
    const y2 = vy * cxR - z1 * sxR;
    const z2 = vy * sxR + z1 * cxR;
    _CUBE_PROJ_X[i] = cx + x1 * s;
    _CUBE_PROJ_Y[i] = cy + y2 * s;
    _CUBE_PROJ_Z[i] = z2;
  }

  for (let i = 0; i < 6; i++) {
    const f = _CUBE_FACES[i];
    f.avgZ = (_CUBE_PROJ_Z[f.i0] + _CUBE_PROJ_Z[f.i1] + _CUBE_PROJ_Z[f.i2] + _CUBE_PROJ_Z[f.i3]) * 0.25;
    f.avgY = (_CUBE_PROJ_Y[f.i0] + _CUBE_PROJ_Y[f.i1] + _CUBE_PROJ_Y[f.i2] + _CUBE_PROJ_Y[f.i3]) * 0.25;
    f.avgX = (_CUBE_PROJ_X[f.i0] + _CUBE_PROJ_X[f.i1] + _CUBE_PROJ_X[f.i2] + _CUBE_PROJ_X[f.i3]) * 0.25;
  }

  // Insertion sort 6 elements in-place
  for (let i = 1; i < 6; i++) {
    const cur = _CUBE_FACES[i];
    let j = i - 1;
    while (j >= 0 && _CUBE_FACES[j].avgZ > cur.avgZ) {
      _CUBE_FACES[j + 1] = _CUBE_FACES[j];
      j--;
    }
    _CUBE_FACES[j + 1] = cur;
  }

  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * alpha;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Optional ground shadow diamond beneath levitating world cube
  if (Number.isFinite(opts.shadowY)) {
    const shY = safeCoord(opts.shadowY, cy + s * 2);
    const shR = safeR(s * 0.86, 4);
    ctx.globalAlpha = prevAlpha * alpha * 0.34;
    ctx.fillStyle = isMono ? "#0F172A" : "#020B1F";
    ctx.beginPath();
    ctx.moveTo(cx, shY - shR * 0.42);
    ctx.lineTo(cx + shR, shY);
    ctx.lineTo(cx, shY + shR * 0.42);
    ctx.lineTo(cx - shR, shY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = colorWithAlpha(glowCol, 0.45);
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  // Back wireframe skeleton edges (translucent crystal interior)
  ctx.globalAlpha = prevAlpha * alpha * (wireframeOnly ? 0.72 : 0.32);
  ctx.strokeStyle = glowCol;
  ctx.lineWidth = Math.max(0.7, s * 0.08);
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const e = _CUBE_EDGES[i];
    ctx.moveTo(_CUBE_PROJ_X[e[0]], _CUBE_PROJ_Y[e[0]]);
    ctx.lineTo(_CUBE_PROJ_X[e[1]], _CUBE_PROJ_Y[e[1]]);
  }
  ctx.stroke();

  ctx.globalAlpha = prevAlpha * alpha;
  const strokeCol = colorWithAlpha(edgeCol, wireframeOnly ? 0.88 : 0.92);
  const strokeW = Math.max(0.95, s * 0.105);
  const topThresh = cy - s * 0.25;

  // Painter-sorted 3 front faces (fill per face, then 1 batched outline stroke)
  if (!wireframeOnly) {
    for (let i = 3; i < 6; i++) {
      const f = _CUBE_FACES[i];
      ctx.beginPath();
      ctx.moveTo(_CUBE_PROJ_X[f.i0], _CUBE_PROJ_Y[f.i0]);
      ctx.lineTo(_CUBE_PROJ_X[f.i1], _CUBE_PROJ_Y[f.i1]);
      ctx.lineTo(_CUBE_PROJ_X[f.i2], _CUBE_PROJ_Y[f.i2]);
      ctx.lineTo(_CUBE_PROJ_X[f.i3], _CUBE_PROJ_Y[f.i3]);
      ctx.closePath();
      let fill = faceRight;
      if (f.avgY < topThresh) fill = faceTop;
      else if (f.avgX < cx) fill = faceLeft;
      ctx.fillStyle = colorWithAlpha(fill, f.avgY < topThresh ? 0.76 : 0.68);
      ctx.fill();
    }
  }
  ctx.beginPath();
  for (let i = 3; i < 6; i++) {
    const f = _CUBE_FACES[i];
    ctx.moveTo(_CUBE_PROJ_X[f.i0], _CUBE_PROJ_Y[f.i0]);
    ctx.lineTo(_CUBE_PROJ_X[f.i1], _CUBE_PROJ_Y[f.i1]);
    ctx.lineTo(_CUBE_PROJ_X[f.i2], _CUBE_PROJ_Y[f.i2]);
    ctx.lineTo(_CUBE_PROJ_X[f.i3], _CUBE_PROJ_Y[f.i3]);
    ctx.closePath();
  }
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = strokeW;
  ctx.stroke();

  // Glacial diamond core glint inside the cube
  if (!opts.noCore && s >= 6.5) {
    drawStarFlare(ctx, cx, cy, s * 0.42, s * 0.13, 4, rotY * 0.5, edgeCol, glowCol, 0.85);
  }

  ctx.globalAlpha = prevAlpha;
}

/**
 * @param {any} ctx
 * @param {number} viewW
 * @param {number} viewH
 * @param {number} [elapsedTime=0]
 * @param {number} [intensity=1]
 * @param {boolean} [isMono=false]
 * @param {Record<string, any> | null} [prof=null]
 */
export function drawTuanScreenDimensionChains(ctx, viewW, viewH, elapsedTime = 0, intensity = 1, isMono = false, prof = null) {
  if (!ctx || !Number.isFinite(viewW) || !Number.isFinite(viewH) || viewW < 40 || viewH < 40) return;
  const k = clamp(safeNum(intensity, 1), 0.08, 1);
  const t = safeNum(elapsedTime, 0);
  const effTier = prof?.effectiveTier || "high";

  ctx.save();
  // 1. Deeper arctic-glacial second-dimension atmospheric shift (kept crisp & bright in isMono!)
  if (!isMono) {
    const atmStamp =
      typeof ctx.drawImage === "function"
        ? getCachedStamp(`tuanDim2Atm:0`, 256, (sCtx, dim) => {
            sCtx.fillStyle = "rgba(7, 48, 86, 0.22)";
            sCtx.fillRect(0, 0, dim, dim);

            const frostBands = sCtx.createLinearGradient(0, 0, 0, dim);
            frostBands.addColorStop(0, "rgba(14, 116, 144, 0.22)");
            frostBands.addColorStop(0.42, "rgba(12, 74, 110, 0.05)");
            frostBands.addColorStop(1, "rgba(4, 20, 56, 0.26)");
            sCtx.fillStyle = frostBands;
            sCtx.fillRect(0, 0, dim, dim);

            const half = dim * 0.5;
            const coldVig = sCtx.createRadialGradient(half, half, dim * 0.25, half, half, dim * 0.72);
            coldVig.addColorStop(0, "rgba(0, 0, 0, 0)");
            coldVig.addColorStop(0.58, "rgba(8, 51, 94, 0.24)");
            coldVig.addColorStop(1, "rgba(3, 18, 48, 0.62)");
            sCtx.fillStyle = coldVig;
            sCtx.fillRect(0, 0, dim, dim);
          })
        : null;

    if (atmStamp) {
      const prevA = ctx.globalAlpha;
      ctx.globalAlpha = prevA * k;
      ctx.drawImage(atmStamp, 0, 0, viewW, viewH);
      ctx.globalAlpha = prevA;
    } else {
      ctx.fillStyle = `rgba(7, 48, 86, ${0.22 * k})`;
      ctx.fillRect(0, 0, viewW, viewH);
      const maxDim = Math.max(viewW, viewH);
      const coldVig = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.5,
        Math.min(viewW, viewH) * 0.25,
        viewW * 0.5,
        viewH * 0.5,
        maxDim * 0.72
      );
      coldVig.addColorStop(0, "rgba(0, 0, 0, 0)");
      coldVig.addColorStop(0.58, `rgba(8, 51, 94, ${0.24 * k})`);
      coldVig.addColorStop(1, `rgba(3, 18, 48, ${0.62 * k})`);
      ctx.fillStyle = coldVig;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  const chainPrimary = isMono ? "#09090B" : "#38BDF8";
  const chainSteel = isMono ? "#1E293B" : "#7DD3FC";
  const chainDeep = isMono ? "#334155" : "#0284C7";
  const chainRim = isMono ? "#020617" : "#E0F2FE";

  // 1B. Crisp glacial viewport frost frame & 45-deg geometric corner fractures
  const pad = 10;
  const brk = clamp(Math.min(viewW, viewH) * 0.055, 24, 52);
  ctx.save();
  ctx.globalAlpha *= 0.45 * k;
  ctx.strokeStyle = chainSteel;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pad, pad + brk);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + brk, pad);
  ctx.moveTo(viewW - pad - brk, pad);
  ctx.lineTo(viewW - pad, pad);
  ctx.lineTo(viewW - pad, pad + brk);
  ctx.moveTo(pad, viewH - pad - brk);
  ctx.lineTo(pad, viewH - pad);
  ctx.lineTo(pad + brk, viewH - pad);
  ctx.moveTo(viewW - pad - brk, viewH - pad);
  ctx.lineTo(viewW - pad, viewH - pad);
  ctx.lineTo(viewW - pad, viewH - pad - brk);
  ctx.stroke();
  ctx.restore();

  // 2. Layered cold-toned dimensional chains across all 4 corners + perimeter drapes + hanging anchors
  const spanX = clamp(viewW * 0.22, 95, 280);
  const spanY = clamp(viewH * 0.25, 85, 230);
  const swayA = Math.sin(t * 2.5) * 5.0;
  const swayB = Math.cos(t * 2.0) * 5.0;
  const swayC = Math.sin(t * 1.6 + 1.1) * 6.0;
  const linkSz = clamp(Math.min(viewW, viewH) * 0.0085, 4.4, 7.2);
  const linkScale = effTier === "saver" ? 0.65 : effTier === "balanced" ? 0.8 : 1;

  const cornerStrands = [
    // Top-left crossed diagonal chains
    { x1: -12, y1: spanY * 0.92, x2: spanX * 0.96, y2: -12, sag: 11 + swayA, links: 10, sz: linkSz },
    { x1: -10, y1: spanY * 0.50, x2: spanX * 1.24, y2: spanY * 0.20, sag: -8 + swayB, links: 9, sz: linkSz * 0.92 },
    // Top-right crossed diagonal chains
    { x1: viewW + 12, y1: spanY * 0.92, x2: viewW - spanX * 0.96, y2: -12, sag: -11 - swayA, links: 10, sz: linkSz },
    { x1: viewW + 10, y1: spanY * 0.50, x2: viewW - spanX * 1.24, y2: spanY * 0.20, sag: 8 - swayB, links: 9, sz: linkSz * 0.92 },
    // Bottom-left crossed diagonal chains
    { x1: -12, y1: viewH - spanY * 0.92, x2: spanX * 0.96, y2: viewH + 12, sag: -11 + swayB, links: 10, sz: linkSz },
    { x1: -10, y1: viewH - spanY * 0.50, x2: spanX * 1.24, y2: viewH - spanY * 0.20, sag: 8 + swayA, links: 9, sz: linkSz * 0.92 },
    // Bottom-right crossed diagonal chains
    { x1: viewW + 12, y1: viewH - spanY * 0.92, x2: viewW - spanX * 0.96, y2: viewH + 12, sag: 11 - swayB, links: 10, sz: linkSz },
    { x1: viewW + 10, y1: viewH - spanY * 0.50, x2: viewW - spanX * 1.24, y2: viewH - spanY * 0.20, sag: -8 - swayA, links: 9, sz: linkSz * 0.92 },
    // Outer perimeter border-drape chains
    { x1: spanX * 0.72, y1: -8, x2: viewW * 0.36, y2: spanY * 0.28, sag: 14 + swayC, links: 8, sz: linkSz * 0.8 },
    { x1: viewW - spanX * 0.72, y1: -8, x2: viewW * 0.64, y2: spanY * 0.28, sag: -14 - swayC, links: 8, sz: linkSz * 0.8 },
    { x1: -8, y1: viewH * 0.38, x2: spanX * 0.32, y2: viewH * 0.64, sag: 12 + swayA, links: 7, sz: linkSz * 0.78 },
    { x1: viewW + 8, y1: viewH * 0.38, x2: viewW - spanX * 0.32, y2: viewH * 0.64, sag: -12 - swayA, links: 7, sz: linkSz * 0.78 },
    // Suspended vertical shackle chains dropping from upper/lower corner anchors
    { x1: spanX * 0.66, y1: spanY * 0.14, x2: spanX * 0.62 + swayB * 0.6, y2: spanY * 0.72, sag: 5, links: 5, sz: linkSz * 0.74 },
    { x1: viewW - spanX * 0.66, y1: spanY * 0.14, x2: viewW - spanX * 0.62 - swayB * 0.6, y2: spanY * 0.72, sag: -5, links: 5, sz: linkSz * 0.74 },
    { x1: spanX * 0.66, y1: viewH - spanY * 0.14, x2: spanX * 0.62 - swayA * 0.6, y2: viewH - spanY * 0.72, sag: -5, links: 5, sz: linkSz * 0.74 },
    { x1: viewW - spanX * 0.66, y1: viewH - spanY * 0.14, x2: viewW - spanX * 0.62 + swayA * 0.6, y2: viewH - spanY * 0.72, sag: 5, links: 5, sz: linkSz * 0.74 },
  ];

  const strandLimit = effTier === "saver" ? 8 : effTier === "balanced" ? 12 : cornerStrands.length;
  ctx.globalAlpha *= clamp(0.90 * k, 0.1, 0.96);
  for (let i = 0; i < strandLimit; i++) {
    const s = cornerStrands[i];
    drawArticulatedChainArc(ctx, {
      x1: s.x1,
      y1: s.y1,
      x2: s.x2,
      y2: s.y2,
      sag: s.sag,
      links: Math.max(4, Math.round(s.links * linkScale)),
      linkSize: s.sz,
      primary: i >= 8 ? chainDeep : chainPrimary,
      steel: chainSteel,
      rim: chainRim,
      isMono,
    });
  }

  // Ice-shard weights at the tips of the 4 suspended corner drop chains
  if (effTier !== "saver") {
    const dropTips = [
      { x: spanX * 0.62 + swayB * 0.6, y: spanY * 0.72, rot: Math.PI },
      { x: viewW - spanX * 0.62 - swayB * 0.6, y: spanY * 0.72, rot: Math.PI },
      { x: spanX * 0.62 - swayA * 0.6, y: viewH - spanY * 0.72, rot: 0 },
      { x: viewW - spanX * 0.62 + swayA * 0.6, y: viewH - spanY * 0.72, rot: 0 },
    ];
    for (let i = 0; i < dropTips.length; i++) {
      const dt = dropTips[i];
      drawFacetedShard(ctx, {
        x: dt.x,
        y: dt.y,
        size: linkSz * 1.55,
        rot: dt.rot,
        shape: "crystal",
        primary: chainPrimary,
        highlight: chainRim,
        shadow: isMono ? "#09090B" : "#071938",
        rim: chainRim,
        isMono,
      });
    }
  }

  // 3. Corner cosmic spatial rift slivers & frost constellation anchors
  const anchors = [
    { x: spanX * 0.42, y: spanY * 0.36, cx: spanX * 0.16, cy: spanY * 0.18, ang: -0.65 },
    { x: viewW - spanX * 0.42, y: spanY * 0.36, cx: viewW - spanX * 0.16, cy: spanY * 0.18, ang: 0.65 },
    { x: spanX * 0.42, y: viewH - spanY * 0.36, cx: spanX * 0.16, cy: viewH - spanY * 0.18, ang: 0.65 },
    { x: viewW - spanX * 0.42, y: viewH - spanY * 0.36, cx: viewW - spanX * 0.16, cy: viewH - spanY * 0.18, ang: -0.65 },
  ];
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i];
    drawCosmicRiftRibbon(ctx, {
      x1: a.x - Math.cos(a.ang) * 34,
      y1: a.y - Math.sin(a.ang) * 34,
      x2: a.x + Math.cos(a.ang) * 34,
      y2: a.y + Math.sin(a.ang) * 34,
      width: 4.0,
      stars: effTier === "saver" ? 1 : 2,
      jag: 2.2,
      phase: t * 3.5 + i,
      primary: chainDeep,
      secondary: chainSteel,
      rim: chainRim,
      isMono,
    });
    ctx.strokeStyle = colorWithAlpha(chainSteel, 0.42);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.cx, a.cy);
    ctx.stroke();
    drawStarFlare(ctx, a.cx, a.cy, linkSz * 1.5, linkSz * 0.42, 4, t * 0.7 + i, chainRim, chainPrimary, 0.9);
    drawStarFlare(
      ctx,
      a.x,
      a.y,
      linkSz * 2.6,
      linkSz * 0.74,
      4,
      Math.PI * 0.25 + t * 0.5,
      chainRim,
      chainPrimary,
      1.2
    );
  }

  // 4. Floating 3D isometric dimensional cubes orbiting around outer perimeter & corners
  const edgeCubes = [
    { x: spanX * 0.22, y: spanY * 0.66, size: linkSz * 2.2, speed: 0.85, bob: 7, phase: 0.2, wire: false },
    { x: viewW - spanX * 0.22, y: spanY * 0.66, size: linkSz * 2.15, speed: -0.82, bob: 7, phase: 1.8, wire: false },
    { x: spanX * 0.24, y: viewH - spanY * 0.66, size: linkSz * 2.1, speed: 0.78, bob: 7, phase: 2.7, wire: false },
    { x: viewW - spanX * 0.24, y: viewH - spanY * 0.66, size: linkSz * 2.2, speed: -0.85, bob: 7, phase: 3.9, wire: false },
    { x: spanX * 0.28, y: viewH * 0.56, size: linkSz * 1.75, speed: 0.92, bob: 8, phase: 4.4, wire: false },
    { x: viewW - spanX * 0.28, y: viewH * 0.56, size: linkSz * 1.75, speed: -0.92, bob: 8, phase: 5.8, wire: false },
    { x: spanX * 0.86, y: spanY * 0.42, size: linkSz * 1.55, speed: -1.1, bob: 5, phase: 1.4, wire: true },
    { x: viewW - spanX * 0.86, y: spanY * 0.42, size: linkSz * 1.5, speed: 1.05, bob: 5, phase: 3.1, wire: true },
    { x: viewW * 0.34, y: spanY * 0.26, size: linkSz * 1.65, speed: 0.95, bob: 6, phase: 2.3, wire: false },
    { x: viewW * 0.66, y: spanY * 0.26, size: linkSz * 1.6, speed: -0.9, bob: 6, phase: 4.0, wire: false },
    { x: spanX * 0.92, y: viewH - spanY * 0.38, size: linkSz * 1.45, speed: -1.15, bob: 5, phase: 0.9, wire: true },
    { x: viewW - spanX * 0.92, y: viewH - spanY * 0.38, size: linkSz * 1.5, speed: 1.12, bob: 5, phase: 5.1, wire: true },
  ];
  const cubeLimit = effTier === "saver" ? 6 : effTier === "balanced" ? 8 : edgeCubes.length;
  for (let i = 0; i < cubeLimit; i++) {
    const ec = edgeCubes[i];
    const bobY = Math.sin(t * 1.75 + ec.phase) * ec.bob;
    const driftX = Math.cos(t * 0.9 + ec.phase) * 4;
    drawFloatingDimCube(ctx, {
      x: ec.x + driftX,
      y: ec.y + bobY,
      size: ec.size,
      rotY: t * ec.speed + ec.phase,
      tiltX: 0.46 + Math.sin(t * 0.8 + ec.phase) * 0.14,
      alpha: ec.wire ? 0.78 : 0.86,
      wireframeOnly: ec.wire,
      faceTop: chainRim,
      faceLeft: chainDeep,
      faceRight: isMono ? "#020617" : "#051430",
      edgeCol: chainRim,
      glowCol: chainPrimary,
      isMono,
    });
  }

  // 5. Drifting arctic ice-crystal specks along outer perimeter
  const speckCount = effTier === "saver" ? 8 : effTier === "balanced" ? 12 : 16;
  for (let i = 0; i < speckCount; i++) {
    const side = i % 4;
    const u = ((i * 0.37 + t * 0.035) % 1);
    const edgeBand = 0.04 + ((i * 19) % 12) * 0.011;
    let fx = viewW * 0.5;
    let fy = viewH * 0.5;
    if (side === 0) { fx = viewW * u; fy = viewH * edgeBand; }
    else if (side === 1) { fx = viewW * (1 - u); fy = viewH * (1 - edgeBand); }
    else if (side === 2) { fx = viewW * edgeBand * 0.85; fy = viewH * u; }
    else { fx = viewW * (1 - edgeBand * 0.85); fy = viewH * (1 - u); }
    const mSize = 1.6 + (i % 3) * 0.8;
    ctx.fillStyle = colorWithAlpha(i % 2 === 0 ? chainRim : chainSteel, 0.55 + Math.sin(t * 2.5 + i) * 0.25);
    ctx.beginPath();
    ctx.moveTo(fx, fy - mSize);
    ctx.lineTo(fx + mSize * 0.72, fy);
    ctx.lineTo(fx, fy + mSize);
    ctx.lineTo(fx - mSize * 0.72, fy);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

export function drawTuanC3RiftPerimeter(ctx, x, y, radius = 340, remainingSec = 7.0, totalSec = 7.0, elapsedTime = 0, isMono = false) {
  if (!ctx) return;
  const cx = safeCoord(x, 0);
  const cy = safeCoord(y, 0);
  const r = safeR(radius, 340);
  const tot = Math.max(0.25, safeNum(totalSec, 7.0));
  const rem = clamp(safeNum(remainingSec, 0), 0, tot);
  if (rem <= 0) return;
  const t = safeNum(elapsedTime, 0);
  const frac = clamp(rem / tot, 0, 1);
  const fade = clamp(Math.min(rem / 0.45, (tot - rem + 0.08) / 0.22), 0.15, 1);

  // Extra-cold arctic glacial ice & abyssal steel palette
  const primary = isMono ? "#09090B" : "#38BDF8";
  const secondary = isMono ? "#18181B" : "#7DD3FC";
  const deepIce = isMono ? "#334155" : "#0284C7";
  const rim = isMono ? "#020617" : "#E0F2FE";
  const iron = isMono ? "#1E293B" : "#061530";

  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha *= fade;

  // Hollow cosmic dimensional perimeter arcs & spatial rift slits (strictly no filled underfoot floor mat)
  drawSegmentedArcs(ctx, 0, 0, r, 8, 0.52, t * 0.45, colorWithAlpha(primary, 0.64), 2.5, 1);
  drawSegmentedArcs(ctx, 0, 0, Math.max(12, r - 9), 6, 0.44, -t * 0.65, colorWithAlpha(secondary, 0.52), 1.6, 1);
  for (let ri = 0; ri < 4; ri++) {
    const ra = t * 0.25 + (Math.PI * 2 * ri) / 4;
    drawCosmicRiftRibbon(ctx, {
      x: 0,
      y: 0,
      radius: r - 3,
      startAngle: ra - 0.26,
      endAngle: ra + 0.26,
      width: 4.2,
      stars: 2,
      jag: 2.5,
      phase: t * 4 + ri,
      primary: deepIce,
      secondary: primary,
      rim,
      isMono,
    });
  }

  // Remaining domain lifetime arc along outer boundary
  ctx.strokeStyle = colorWithAlpha(rim, 0.82);
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, r + 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
  ctx.stroke();

  // 6 Floating ice-steel rift chain pylons, perimeter shackle links, inward tethers, & orbiting 3D cubes
  const pylonCount = 6;
  for (let i = 0; i < pylonCount; i++) {
    const a0 = (Math.PI * 2 * i) / pylonCount + t * 0.22;
    const a1 = (Math.PI * 2 * (i + 1)) / pylonCount + t * 0.22;
    const px = Math.cos(a0) * r;
    const py = Math.sin(a0) * r;
    const nx = Math.cos(a1) * r;
    const ny = Math.sin(a1) * r;
    const midSag = Math.sin(t * 2.4 + i * 1.1) * 9;

    ctx.save();
    ctx.globalAlpha *= 0.68;
    drawArticulatedChainArc(ctx, {
      x1: px,
      y1: py,
      x2: nx,
      y2: ny,
      sag: midSag,
      links: 7,
      linkSize: 3.4,
      primary,
      steel: secondary,
      rim,
      isMono,
    });
    ctx.restore();

    // Short inward shackle tether from each perimeter pylon (leaves interior clear)
    const inDist = Math.max(12, r - 46);
    const ix = Math.cos(a0) * inDist;
    const iy = Math.sin(a0) * inDist;
    ctx.save();
    ctx.globalAlpha *= 0.54;
    drawArticulatedChainArc(ctx, {
      x1: px,
      y1: py,
      x2: ix,
      y2: iy,
      sag: Math.sin(t * 3 + i) * 4,
      links: 4,
      linkSize: 2.3,
      primary: deepIce,
      steel: secondary,
      rim,
      isMono,
    });
    ctx.restore();
    drawStarFlare(ctx, ix, iy, 5.5, 1.5, 4, t * 1.4 + i, rim, primary, 0.8);

    // Floating 3D isometric dimensional cube orbiting between pylons & tethered to pylon
    const cubeAng = (a0 + a1) * 0.5;
    const cubeR = r - 18 + Math.sin(t * 2.2 + i * 1.5) * 8;
    const cubeX = Math.cos(cubeAng) * cubeR;
    const cubeY = Math.sin(cubeAng) * cubeR + Math.sin(t * 2.8 + i) * 5;
    ctx.save();
    ctx.globalAlpha *= 0.48;
    drawArticulatedChainArc(ctx, {
      x1: px,
      y1: py,
      x2: cubeX,
      y2: cubeY,
      sag: 6,
      links: 5,
      linkSize: 2.1,
      primary: deepIce,
      steel: primary,
      rim,
      isMono,
    });
    ctx.restore();
    drawFloatingDimCube(ctx, {
      x: cubeX,
      y: cubeY - 8,
      size: 10.5,
      rotY: t * (i % 2 === 0 ? 1.1 : -1.05) + i * 1.1,
      tiltX: 0.48 + Math.sin(t * 1.2 + i) * 0.14,
      alpha: 0.88,
      wireframeOnly: i % 2 === 1,
      faceTop: rim,
      faceLeft: deepIce,
      faceRight: iron,
      edgeCol: rim,
      glowCol: primary,
      isMono,
    });

    const bob = Math.sin(t * 3.1 + i * 1.3) * 4;
    ctx.save();
    ctx.translate(px, py + bob);
    drawFacetedShard(ctx, {
      x: 0,
      y: -6,
      size: 11,
      rot: a0 + Math.PI * 0.5,
      shape: "crystal",
      primary: i % 2 === 0 ? primary : deepIce,
      highlight: rim,
      shadow: iron,
      rim,
      isMono,
    });
    drawStarFlare(ctx, 0, -6, 9.5, 2.4, 4, t * 1.8 + i, rim, primary, 1.0);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * @param {any} ctx
 * @param {Record<string, any>} bounds
 * @param {number} [elapsedTime=0]
 * @param {number} [intensity=1]
 * @param {boolean} [isMono=false]
 * @param {Record<string, any> | null} [prof=null]
 */
export function drawTuanDim2WorldEnvironment(ctx, bounds, elapsedTime = 0, intensity = 1, isMono = false, prof = null) {
  if (!ctx || !bounds) return;
  const minX = safeCoord(bounds.minX, 0);
  const maxX = safeCoord(bounds.maxX, 800);
  const minY = safeCoord(bounds.minY, 0);
  const maxY = safeCoord(bounds.maxY, 600);
  const w = maxX - minX;
  const h = maxY - minY;
  if (w <= 10 || h <= 10) return;

  const t = safeNum(elapsedTime, 0);
  const k = clamp(safeNum(intensity, 1), 0.1, 1);
  const effTier = prof?.effectiveTier || "high";

  const primary = isMono ? "#09090B" : "#38BDF8";
  const steel = isMono ? "#1E293B" : "#7DD3FC";
  const deepIce = isMono ? "#334155" : "#0284C7";
  const rim = isMono ? "#020617" : "#E0F2FE";
  const shadow = isMono ? "#020617" : "#05142E";

  ctx.save();
  // 1. Cold frozen-dimension atmospheric wash over the arena floor (skipped in isMono to keep scene bright white)
  if (!isMono) {
    ctx.fillStyle = `rgba(6, 36, 74, ${0.22 * k})`;
    ctx.fillRect(minX, minY, w, h);
  }

  // 2. Deterministic world-space floating 3D cubes, tethered chains, & frost fissures
  const stepX = effTier === "saver" ? 520 : effTier === "balanced" ? 450 : 400;
  const stepY = effTier === "saver" ? 440 : effTier === "balanced" ? 380 : 340;
  const gx0 = Math.floor(minX / stepX) - 1;
  const gx1 = Math.ceil(maxX / stepX) + 1;
  const gy0 = Math.floor(minY / stepY) - 1;
  const gy1 = Math.ceil(maxY / stepY) + 1;

  ctx.globalAlpha *= clamp(0.84 * k, 0.15, 0.9);
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gy = gy0; gy <= gy1; gy++) {
      // Deterministic pseudo-random per world grid cell (stable as camera pans)
      const h1 = Math.sin(gx * 127.1 + gy * 311.7) * 43758.5453;
      const u1 = h1 - Math.floor(h1);
      const h2 = Math.sin(gx * 269.5 + gy * 183.3) * 43758.5453;
      const u2 = h2 - Math.floor(h2);
      const h3 = Math.sin(gx * 419.2 + gy * 97.1) * 43758.5453;
      const u3 = h3 - Math.floor(h3);

      // Leave sparse breathing room so arena stays clean and non-cluttered
      if (u3 < (effTier === "saver" ? 0.36 : 0.26)) continue;

      const baseX = (gx + 0.22 + u1 * 0.56) * stepX;
      const baseY = (gy + 0.22 + u2 * 0.56) * stepY;
      if (baseX < minX - 60 || baseX > maxX + 60 || baseY < minY - 60 || baseY > maxY + 60) continue;

      const floatH = 22 + u3 * 18 + Math.sin(t * 1.9 + u1 * 6.28) * 6;
      const cubeX = baseX + Math.cos(t * 0.8 + u2 * 6.28) * 5;
      const cubeY = baseY - floatH;
      const cubeSize = 8.5 + u1 * 7.5;

      // Ground tether chain on select cubes anchoring levitating cubes to the frozen floor
      if (u2 > (effTier === "saver" ? 0.68 : 0.54)) {
        const prevA = ctx.globalAlpha;
        ctx.globalAlpha = prevA * 0.55;
        drawArticulatedChainArc(ctx, {
          x1: baseX,
          y1: baseY,
          x2: cubeX,
          y2: cubeY + cubeSize * 0.75,
          sag: Math.sin(t * 2.1 + u1 * 5) * 4,
          links: effTier === "saver" ? 4 : 5,
          linkSize: 2.1,
          primary: deepIce,
          steel,
          rim,
          isMono,
        });
        ctx.globalAlpha = prevA;
        drawStarFlare(ctx, baseX, baseY, 4.5, 1.3, 4, t * 0.8 + u1, rim, primary, 0.75);
      }

      // Main levitating 3D cube
      drawFloatingDimCube(ctx, {
        x: cubeX,
        y: cubeY,
        shadowY: baseY,
        size: cubeSize,
        rotY: t * (u3 > 0.6 ? 0.95 : -0.85) + u1 * 6.28,
        tiltX: 0.45 + Math.sin(t * 1.1 + u2 * 4) * 0.16,
        alpha: u3 > 0.82 ? 0.68 : 0.78,
        wireframeOnly: u3 > 0.82,
        noCore: cubeSize < 11.5,
        faceTop: rim,
        faceLeft: deepIce,
        faceRight: shadow,
        edgeCol: rim,
        glowCol: primary,
        isMono,
      });

      // Small orbiting companion micro-cubelet on select cells
      if (effTier !== "saver" && u1 > 0.66) {
        const satAng = t * 1.45 + u2 * 6.28;
        const satR = cubeSize * 2.1;
        drawFloatingDimCube(ctx, {
          x: cubeX + Math.cos(satAng) * satR,
          y: cubeY + Math.sin(satAng) * satR * 0.55 - 4,
          size: cubeSize * 0.42,
          rotY: -t * 1.8 + u3 * 5,
          tiltX: 0.52,
          alpha: 0.72,
          noCore: true,
          faceTop: rim,
          faceLeft: primary,
          faceRight: shadow,
          edgeCol: rim,
          glowCol: steel,
          isMono,
        });
      } else if (effTier !== "saver" && u2 < 0.25) {
        // Subtle icy spatial fracture slit near ground
        drawCosmicRiftRibbon(ctx, {
          x1: baseX - 18,
          y1: baseY + 6,
          x2: baseX + 18,
          y2: baseY - 6,
          width: 3.2,
          stars: 1,
          jag: 2.0,
          phase: t * 3 + u1 * 5,
          primary: deepIce,
          secondary: primary,
          rim,
          isMono,
        });
      }
    }
  }

  ctx.restore();
}

export function resolveHeroDamageElement(heroId, opts = {}) {
  const prof = HERO_SKILL_VFX_PROFILES[heroId] || HERO_SKILL_VFX_PROFILES.eohyen;
  return {
    heroId: heroId || "eohyen",
    element: opts.element || prof.element,
    deathStyle: opts.deathStyle || prof.deathStyle,
    primary: opts.primary || prof.primary,
    secondary: opts.secondary || prof.secondary,
    highlight: opts.highlight || prof.highlight,
    shadow: opts.shadow || prof.shadow,
    rim: opts.rim || prof.rim,
    debrisShape: prof.debrisShape,
    motif: prof.motif,
  };
}

// ============================================================================
// STAGE 1A: WEAPON SKILL AURA (Drawn at hero weapon mount during windup/buff)
//Distinct C1 vs C2 vs Ult weapon charge + ground light reflection for 24 heroes
// ============================================================================
export function drawHeroWeaponSkillAura(ctx, heroId, p, elapsedTime, state = {}, isMono = false) {
  const skillIdx = Number(p?.weaponSkillIdx || 0);
  const timer = safeNum(p?.weaponSkillTimer, 0);
  if (skillIdx <= 0 || timer <= 0) return false;

  const prof = HERO_SKILL_VFX_PROFILES[heroId] || HERO_SKILL_VFX_PROFILES.eohyen;
  const pal = resolvePalette(prof.primary, prof.highlight, prof.shadow, prof.rim, isMono);
  const sec = isMono ? "#1E293B" : prof.secondary;
  const t = safeNum(elapsedTime, 0);
  const alpha = clamp(timer * 1.4, 0.28, 0.96);
  const radius = safeR(p?.radius, 22);
  const aimAng = safeNum(p?.facingAngle, 0);
  const pulse = 1 + Math.sin(t * 14) * 0.1;

  ctx.save();
  ctx.globalAlpha *= alpha;

  const isC1 = skillIdx === 1;
  const isC2 = skillIdx === 2;
  const scale = isC1 ? 1.02 : isC2 ? 1.16 : 1.32;
  const reach = radius * (1.28 + skillIdx * 0.14) * pulse;

  // Stage 1 Ground light bounce beneath hero weapon stance
  drawGroundLightPool(ctx, {
    x: 0,
    y: 4,
    radius: Math.min(48, reach * 0.9),
    color: isC2 ? sec : pal.primary,
    secondaryColor: pal.highlight,
    alpha: 0.08 * alpha,
    tiltY: 0.68,
    isMono,
  });

  const skinId = p?.skinId || state?.skinId || "default";

  switch (heroId) {
    case "dung": {
      if (skinId === "dung_christmas") {
        if (isC1) {
          for (let i = -1; i <= 1; i += 2) {
            drawWindStreamRibbon(ctx, { x1: Math.cos(aimAng + i * 0.58) * radius * 0.65, y1: Math.sin(aimAng + i * 0.58) * radius * 0.65, x2: Math.cos(aimAng) * (reach + 18), y2: Math.sin(aimAng) * (reach + 18), color: i < 0 ? "#EF4444" : "#38BDF8", coreColor: "#FFFFFF", width: 4.4, phase: t * 18 + i, isMono });
          }
          drawSnowflakeCrystal(ctx, { x: Math.cos(aimAng) * (reach + 14), y: Math.sin(aimAng) * (reach + 14), radius: 11, rot: t * 4, primary: "#FFFFFF", secondary: "#7DD3FC", isMono });
        } else if (isC2) {
          drawSegmentedArcs(ctx, 0, 0, reach * 1.02, 4, 0.28, t * 4.6, isMono ? "#020617" : "#EF4444", 3.2, 0.7);
          drawSegmentedArcs(ctx, 0, 0, reach * 0.78, 3, 0.42, -t * 3.8, isMono ? "#1E293B" : "#FDE047", 2.4, 0.7);
          for (let i = 0; i < 3; i++) {
            const ba = t * 3.4 + (Math.PI * 2 * i) / 3;
            drawChristmasBell(ctx, { x: Math.cos(ba) * reach * 0.96, y: Math.sin(ba) * reach * 0.67, size: 7.2, rot: Math.sin(t * 10 + i) * 0.28, isMono });
          }
        } else {
          drawBethlehemStar(ctx, Math.cos(aimAng) * (reach + 12), Math.sin(aimAng) * (reach + 12), 14, 3.2, t * 2.4, "#FEF08A", "#EF4444", 1.3, isMono);
          for (let i = 0; i < 3; i++) {
            const ang = aimAng + (i - 1) * 0.55;
            drawSnowflakeCrystal(ctx, { x: Math.cos(ang) * reach * 0.95, y: Math.sin(ang) * reach * 0.95, radius: 9.5, rot: t * 3.2 + i, primary: "#E0F2FE", secondary: "#FBBF24", isMono });
          }
        }
        break;
      }
      if (isC1) {
        // C1: Forward crackling thunder fang converging to jaw point
        for (let i = -1; i <= 1; i += 2) {
          drawBranchingArc(ctx, { x1: Math.cos(aimAng + i * 0.55) * radius * 0.6, y1: Math.sin(aimAng + i * 0.55) * radius * 0.6, x2: Math.cos(aimAng) * (reach + 16), y2: Math.sin(aimAng) * (reach + 16), color: i < 0 ? pal.primary : sec, coreColor: pal.highlight, width: 2.3, seed: t * 24 + i * 5, isMono });
        }
      } else if (isC2) {
        // C2: Spinning golden-cyan berserker storm crown
        drawSegmentedArcs(ctx, 0, 0, reach * 0.96, 4, 0.3, t * 5.2, pal.primary, 3.0, 0.68);
        drawSegmentedArcs(ctx, 0, 0, reach * 0.72, 2, 0.6, -t * 4, sec, 2.2, 0.68);
      } else {
        for (let i = 0; i < 3; i++) {
          const ang = aimAng + (i - 1) * 0.52;
          drawBranchingArc(ctx, { x1: Math.cos(ang) * radius * 0.45, y1: Math.sin(ang) * radius * 0.45, x2: Math.cos(ang) * (reach + 18), y2: Math.sin(ang) * (reach + 18), color: i === 1 ? pal.primary : sec, coreColor: pal.highlight, width: 2.8, seed: t * 26 + i * 7, isMono });
        }
      }
      break;
    }
    case "tin": {
      if (skinId === "tin_christmas") {
        if (isC1) {
          drawBethlehemStar(ctx, Math.cos(aimAng) * radius * 1.12, Math.sin(aimAng) * radius * 1.12, 14.5, 3.5, aimAng + t * 2, "#FEF08A", "#10B981", 1.3, isMono);
          drawWindStreamRibbon(ctx, { x1: Math.cos(aimAng + Math.PI) * radius * 0.6, y1: Math.sin(aimAng + Math.PI) * radius * 0.6, x2: Math.cos(aimAng) * reach, y2: Math.sin(aimAng) * reach, color: "#10B981", coreColor: "#F43F5E", width: 4.8, phase: t * 15, isMono });
          drawHollySprig(ctx, { x: Math.cos(aimAng) * radius * 0.75, y: Math.sin(aimAng) * radius * 0.75, size: 7.5, rot: aimAng, isMono });
        } else {
          drawSegmentedArcs(ctx, 0, 0, radius * 1.42, isC2 ? 3 : 4, 0.44, t * 4.5, isMono ? "#020617" : "#10B981", 2.6, 0.72);
          for (let i = -1; i <= 1; i += 2) {
            drawChristmasGiftBox(ctx, { x: Math.cos(aimAng + i * 0.62) * reach * 0.88, y: Math.sin(aimAng + i * 0.62) * reach * 0.88, size: 7.8 * scale, rot: aimAng + Math.sin(t * 6 + i) * 0.25, boxColor: i < 0 ? "#DC2626" : "#059669", lidColor: i < 0 ? "#EF4444" : "#10B981", ribbonColor: "#FDE047", isMono });
          }
        }
        break;
      }
      if (isC1) {
        drawStarFlare(ctx, Math.cos(aimAng) * radius * 1.05, Math.sin(aimAng) * radius * 1.05, 14, 3.8, 4, aimAng, pal.highlight, pal.primary, 1.6);
        drawWindStreamRibbon(ctx, { x1: Math.cos(aimAng + Math.PI) * radius * 0.6, y1: Math.sin(aimAng + Math.PI) * radius * 0.6, x2: Math.cos(aimAng) * reach, y2: Math.sin(aimAng) * reach, color: pal.primary, coreColor: pal.highlight, width: 4.5, phase: t * 14, isMono });
      } else {
        drawSegmentedArcs(ctx, 0, 0, radius * 1.38, isC2 ? 2 : 4, 0.55, t * 4.8, sec, 2.4, 0.72);
        for (let i = -1; i <= 1; i += 2) {
          drawFacetedShard(ctx, { x: Math.cos(aimAng + i * 0.6) * reach * 0.85, y: Math.sin(aimAng + i * 0.6) * reach * 0.85, size: 7.5 * scale, rot: aimAng + t * 5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
        }
      }
      break;
    }
    case "kin": {
      if (isC1) {
        // C1: Arrowhead wind-tunnel convergence ahead of bow
        for (let i = -1; i <= 1; i += 2) {
          drawWindStreamRibbon(ctx, { x1: Math.cos(aimAng + i * 0.65) * radius * 0.85, y1: Math.sin(aimAng + i * 0.65) * radius * 0.85, x2: Math.cos(aimAng) * (reach + 15), y2: Math.sin(aimAng) * (reach + 15), color: pal.primary, coreColor: pal.highlight, width: 3.6, phase: t * 16 + i, isMono });
        }
      } else {
        // C2/Ult: Orbiting cyclone feather vortex around bowman
        drawSegmentedArcs(ctx, 0, 0, reach * 0.94, 3, 0.42, t * 6.5, pal.primary, 2.6, 0.7);
        drawStarFlare(ctx, Math.cos(aimAng) * reach * 0.78, Math.sin(aimAng) * reach * 0.78, 9 * scale, 2.8, 4, t * 5, sec, pal.highlight, 1.2);
      }
      break;
    }
    case "trung": {
      if (isC1) {
        drawPolygonRing(ctx, Math.cos(aimAng) * radius * 0.7, Math.sin(aimAng) * radius * 0.7, 13, 3, aimAng + t * 4, sec, 2.0);
        drawPolygonRing(ctx, 0, 0, reach * 0.82, 4, t * 3.5, pal.primary, 1.8);
      } else {
        drawPolygonRing(ctx, 0, 0, reach * 0.96, isC2 ? 6 : 8, t * 3.8, pal.primary, 2.1);
        drawPolygonRing(ctx, 0, 0, reach * 0.66, 3, -t * 5.2, sec, 1.6);
      }
      break;
    }
    case "eohyen": {
      if (isC1) {
        // C1: Forward razor frost lance shards aligned on strike vector
        for (let i = -1; i <= 1; i++) {
          const a = aimAng + i * 0.36;
          drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.95, y: Math.sin(a) * reach * 0.95, size: 7.5, rot: a + Math.PI * 0.5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
        }
      } else {
        // C2/Ult: Hexagonal ice crystal armor halo
        const shards = isC2 ? 6 : 8;
        drawPolygonRing(ctx, 0, 0, reach * 0.92, 6, t * 1.4, pal.rim, 1.8);
        for (let i = 0; i < shards; i++) {
          const a = t * 2.2 + (Math.PI * 2 * i) / shards;
          drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.92, y: Math.sin(a) * reach * 0.92, size: 7 * scale, rot: a + Math.PI * 0.5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
        }
      }
      break;
    }
    case "longhoi": {
      if (isC1) {
        // C1: 3 converging fox-fire tail tips aimed forward
        for (let i = -1; i <= 1; i++) {
          const a = aimAng + i * 0.28;
          drawWindStreamRibbon(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * (reach + 14), y2: Math.sin(a) * (reach + 14), color: i === 0 ? pal.primary : sec, coreColor: pal.highlight, width: 5.0, phase: t * 18 + i, isMono });
        }
      } else {
        const tails = isC2 ? 4 : 6;
        for (let i = 0; i < tails; i++) {
          const a = aimAng + Math.PI + (i - (tails - 1) * 0.5) * 0.38;
          const sway = Math.sin(t * 13 + i * 1.4) * 7;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * radius * 0.45, Math.sin(a) * radius * 0.45);
          ctx.quadraticCurveTo(Math.cos(a + 0.2) * reach * 0.85 + sway, Math.sin(a + 0.2) * reach * 0.85, Math.cos(a) * (reach + 15), Math.sin(a) * (reach + 15));
          ctx.strokeStyle = i % 2 === 0 ? pal.primary : sec;
          ctx.lineWidth = 3.2 * scale;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }
      break;
    }
    case "duccong": {
      if (isC1) {
        drawSegmentedArcs(ctx, Math.cos(aimAng) * radius * 0.6, Math.sin(aimAng) * radius * 0.6, reach * 0.65, 2, 0.55, aimAng + t * 5, sec, 2.4, 0.7);
        drawStarFlare(ctx, Math.cos(aimAng) * reach * 0.9, Math.sin(aimAng) * reach * 0.9, 10, 2.8, 4, t * 6, pal.highlight, pal.primary, 1.2);
      } else {
        drawSegmentedArcs(ctx, 0, 0, reach, 4, 0.35, t * 4, pal.primary, 2.4, 0.56);
        drawSegmentedArcs(ctx, 0, 0, reach * 0.72, 3, 0.45, -t * 5.5, sec, 1.9, 0.56);
        const orbAng = t * 5.5;
        drawStarFlare(ctx, Math.cos(orbAng) * reach, Math.sin(orbAng) * reach * 0.56, 8 * scale, 2.4, 4, t * 6, pal.highlight, sec, 1.1);
      }
      break;
    }
    case "gau":
    case "ducanh": {
      if (isC1) {
        for (let i = -1; i <= 1; i += 2) {
          drawFacetedShard(ctx, { x: Math.cos(aimAng + i * 0.42) * radius * 1.18, y: Math.sin(aimAng + i * 0.42) * radius * 1.18, size: 8.5, rot: aimAng + t * 5, shape: "rock", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
        }
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: reach * 0.9, startAngle: aimAng - 0.65, endAngle: aimAng + 0.65, thickness: 8, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: 0.4, isMono });
      } else {
        // C2: Heavy octagonal iron bastion aura
        drawPolygonRing(ctx, 0, 0, reach * 0.96, 8, -t * 2.5, pal.primary, 3.0);
        drawSegmentedArcs(ctx, 0, 0, reach * 0.76, 4, 0.35, t * 3.5, sec, 2.4, 0.82);
      }
      break;
    }
    case "bao":
    case "phong": {
      if (isC1) {
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: reach * 0.95, startAngle: aimAng - 0.75, endAngle: aimAng + 0.75, thickness: 8.5, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: 0.35, isMono });
      } else {
        for (let i = -1; i <= 1; i += 2) {
          drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: reach * 0.98, startAngle: aimAng + i * 0.95 - 0.55, endAngle: aimAng + i * 0.95 + 0.55, thickness: 7 * scale, primary: i < 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: 0.44, isMono });
        }
      }
      break;
    }
    case "bach": {
      // Twin-gale X shuriken slipstream & toxic cyan-magenta cross arcs
      if (isC1) {
        for (let i = -1; i <= 1; i += 2) {
          drawWindStreamRibbon(ctx, { x1: -Math.cos(aimAng) * radius * 0.35, y1: -Math.sin(aimAng) * radius * 0.35, x2: Math.cos(aimAng + i * 0.36) * reach * 1.06, y2: Math.sin(aimAng + i * 0.36) * reach * 1.06, color: i < 0 ? pal.primary : sec, coreColor: pal.highlight, width: 4.5, phase: t * 18 + i, isMono });
        }
        drawStarFlare(ctx, Math.cos(aimAng) * reach * 0.85, Math.sin(aimAng) * reach * 0.85, 11, 2.8, 4, aimAng + t * 7, pal.highlight, sec, 1.3);
      } else {
        drawSegmentedArcs(ctx, 0, 0, reach * 0.95, 4, 0.42, t * 5.2 + aimAng, pal.primary, 2.5 * scale, 0.85);
        for (let i = 0; i < (isC2 ? 3 : 4); i++) {
          const a = aimAng + (Math.PI * 2 * i) / (isC2 ? 3 : 4) + t * 4.5;
          drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.92, y: Math.sin(a) * reach * 0.92, size: 7.5 * scale, rot: a + Math.PI * 0.35, shape: "shard", primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
        }
      }
      break;
    }
    case "danh": {
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: reach * (isC1 ? 1.0 : 1.12), startAngle: aimAng - (isC1 ? 0.9 : 1.35), endAngle: aimAng + (isC1 ? 0.9 : 1.35), thickness: (isC1 ? 8 : 11) * scale, primary: isC2 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: 0.42, isMono });
      if (isC2) drawSegmentedArcs(ctx, 0, 0, reach * 0.84, 4, 0.35, t * 4.5, pal.primary, 2.6, 0.72);
      break;
    }
    case "thai": {
      // Colosseum battlement shock arcs + orbiting crimson-gold arena shields
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: reach * (isC1 ? 1.02 : 1.15), startAngle: aimAng - (isC1 ? 1.0 : 1.45), endAngle: aimAng + (isC1 ? 1.0 : 1.45), thickness: (isC1 ? 8.5 : 11.5) * scale, primary: isC2 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: 0.45, isMono });
      drawSegmentedArcs(ctx, 0, 0, reach * 0.94, isC1 ? 4 : 6, 0.3, -t * 3.8, sec, 2.4 * scale, 0.8);
      for (let i = 0; i < (isC1 ? 2 : 4); i++) {
        const a = aimAng + (Math.PI * 2 * i) / (isC1 ? 2 : 4) + t * 3.2;
        drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.88, y: Math.sin(a) * reach * 0.88, size: 7.2 * scale, rot: a, shape: "plate", primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      break;
    }
    case "luan": {
      const prisms = isC1 ? 3 : isC2 ? 2 : 5;
      for (let i = 0; i < prisms; i++) {
        const a = isC1 ? aimAng + (i - 1) * 0.55 : t * 2.8 + (Math.PI * 2 * i) / prisms;
        drawFacetedShard(ctx, { x: Math.cos(a) * reach, y: Math.sin(a) * reach, size: 8.5 * scale, rot: a + t * 4, shape: "crystal", primary: i % 2 === 1 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      break;
    }
    case "taidu": {
      if (isC1) {
        drawPolygonRing(ctx, Math.cos(aimAng) * radius * 0.95, Math.sin(aimAng) * radius * 0.95, 13, 6, t * 4.5, pal.primary, 2.0);
        drawSegmentedArcs(ctx, 0, 0, reach * 0.9, 2, 0.75, aimAng - 0.5, sec, 2.2);
      } else {
        drawPolygonRing(ctx, 0, 0, reach * 0.96, 6, -t * 3, sec, 2.2);
        drawStarFlare(ctx, Math.cos(aimAng) * reach * 0.95, Math.sin(aimAng) * reach * 0.95, 12 * scale, 3, 4, aimAng, pal.highlight, pal.primary, 1.4);
      }
      break;
    }
    case "khair": {
      // Holographic emerald-gold railgun reticle & forward barrel lock
      const reticleX = isC1 ? Math.cos(aimAng) * reach * 0.92 : 0;
      const reticleY = isC1 ? Math.sin(aimAng) * reach * 0.92 : 0;
      drawPolygonRing(ctx, reticleX, reticleY, isC1 ? 12 : reach * 0.95, 6, t * 3.5, pal.primary, 2.1);
      drawSegmentedArcs(ctx, 0, 0, reach * 0.88, isC1 ? 2 : 4, 0.48, aimAng - 0.4, sec, 2.1, 0.85);
      ctx.save();
      ctx.rotate(aimAng);
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(reach * 0.35, -7 * scale);
      ctx.lineTo(reach * 1.12, 0);
      ctx.lineTo(reach * 0.35, 7 * scale);
      ctx.stroke();
      ctx.restore();
      drawStarFlare(ctx, Math.cos(aimAng) * reach * 1.05, Math.sin(aimAng) * reach * 1.05, 11 * scale, 2.8, 4, aimAng, pal.highlight, sec, 1.35);
      break;
    }
    case "nguyen": {
      const petals = isC1 ? 3 : isC2 ? 6 : 8;
      for (let i = 0; i < petals; i++) {
        const a = (isC1 ? aimAng - 0.5 + i * 0.5 : t * 2.8 + (Math.PI * 2 * i) / petals);
        drawViscousDroplet(ctx, { x: Math.cos(a) * reach * 0.9, y: Math.sin(a) * reach * 0.9, rot: a + Math.PI * 0.5, length: 11 * scale, width: 5 * scale, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      break;
    }
    case "duy": {
      const count = isC1 ? 2 : isC2 ? 4 : 6;
      for (let i = 0; i < count; i++) {
        const a = t * 6.5 + (Math.PI * 2 * i) / count;
        drawStarFlare(ctx, Math.cos(a) * reach, Math.sin(a) * reach, 8.5 * scale, 2.8, 4, a + t * 8, i % 2 === 0 ? pal.primary : sec, pal.highlight, 1.2);
      }
      break;
    }
    case "dang": {
      const col = isC2 ? (isMono ? "#09090B" : "#1E293B") : pal.primary;
      const rimCol = isC2 ? sec : pal.rim;
      drawSegmentedArcs(ctx, 0, 0, reach * 0.95, isC2 ? 4 : 2, 0.55, aimAng - Math.PI * 0.5, col, 3.2 * scale);
      drawSegmentedArcs(ctx, 0, 0, reach * 0.78, 2, 0.95, aimAng + Math.PI * 0.3, rimCol, 2.0 * scale);
      break;
    }
    case "thien": {
      const swCount = isC1 ? 4 : isC2 ? 6 : 8;
      if (isC2) drawSegmentedArcs(ctx, 0, 0, reach * 0.9, 12, 0.16, -t * 2, sec, 1.8, 0.72);
      for (let i = 0; i < swCount; i++) {
        const a = t * 3.8 + (Math.PI * 2 * i) / swCount;
        const sx = Math.cos(a) * reach;
        const sy = Math.sin(a) * reach;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -10 * scale);
        ctx.lineTo(3.2 * scale, 2);
        ctx.lineTo(0, 7 * scale);
        ctx.lineTo(-3.2 * scale, 2);
        ctx.closePath();
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "thanh":
    case "nhi": {
      const drops = isC1 ? 3 : 5;
      for (let i = 0; i < drops; i++) {
        const a = isC1 ? aimAng + (i - 1) * 0.45 : t * 4.2 + (Math.PI * 2 * i) / drops;
        drawViscousDroplet(ctx, { x: Math.cos(a) * reach * 0.88, y: Math.sin(a) * reach * 0.88, rot: a + Math.PI * 0.4, length: 10.5 * scale, width: 4.8 * scale, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      break;
    }
    case "minh": {
      if (isC1) {
        drawPolygonRing(ctx, Math.cos(aimAng) * reach * 0.7, Math.sin(aimAng) * reach * 0.7, 11, 4, aimAng, pal.primary, 2.2);
      } else {
        drawPolygonRing(ctx, 0, 0, reach * 0.92, 4, t * 2.5, pal.primary, 2.3);
        drawSegmentedArcs(ctx, 0, 0, reach * 1.08, 4, 0.45, -t * 3.2, sec, 1.9);
      }
      break;
    }
    case "uyen": {
      const chords = isC1 ? 3 : isC2 ? 4 : 5;
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: reach * 0.94, startAngle: aimAng - 1.15, endAngle: aimAng + 1.15, phase: t * 8.5, strands: 3, notes: isC1 ? 1 : 2, primary: pal.primary, secondary: sec, shadow: pal.shadow, tiltY: 0.92, isMono });
      drawSegmentedArcs(ctx, 0, 0, reach * 0.72, chords, 0.44, -t * 3.1, sec, 1.9 * scale, 0.84);
      const starCount = isC1 ? 3 : isC2 ? 4 : 5;
      for (let i = 0; i < starCount; i++) {
        const a = t * 3.1 + (Math.PI * 2 * i) / starCount;
        drawStarFlare(ctx, Math.cos(a) * reach * 0.88, Math.sin(a) * reach * 0.82, 8.2 * scale, 2.4, 4, a + t * 2, i % 2 === 0 ? sec : pal.primary, pal.highlight, 1.25);
      }
      break;
    }
    case "hau": {
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: reach * 0.95, startAngle: aimAng - 1.1 + Math.sin(t * 6) * 0.25, endAngle: aimAng + 1.1 + Math.sin(t * 6) * 0.25, links: 8, linkSize: 4.0 * scale, primary: pal.primary, steel: sec, rim: pal.rim, tiltY: 0.88, isMono });
      drawSegmentedArcs(ctx, 0, 0, reach * 0.72, isC2 ? 4 : 2, 0.56, aimAng - 0.5 + t * 4.2, pal.primary, 2.4 * scale, 0.85);
      for (let i = 0; i < 4; i++) {
        const a = (isC2 ? aimAng : t * 4.2) + (Math.PI * 0.5) * i;
        drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.92, y: Math.sin(a) * reach * 0.84, size: (i === 0 ? 8.2 : 6.4) * scale, rot: a + Math.PI * 0.5, shape: "shard", primary: i === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      break;
    }
    case "lam": {
      drawBaguaTrigramRing(ctx, { x: 0, y: 0, radius: reach * 0.95, rot: t * 2.1, tiltY: 0.88, primary: pal.primary, rim: sec, shadow: pal.shadow, isMono });
      drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: reach * 0.78, startAngle: aimAng - 1.0, endAngle: aimAng + 1.0, thickness: 8.5 * scale, progress: (t * 2.5) % 1, primary: pal.primary, rim: sec, inkColor: "#0F172A", isMono });
      const elemCols = ["#F97316", "#38BDF8", "#A855F7", "#60A5FA", "#FBBF24"];
      const talismanCount = isC1 ? 3 : 5;
      for (let i = 0; i < talismanCount; i++) {
        const a = t * 2.5 + (Math.PI * 2 * i) / talismanCount;
        drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.92, y: Math.sin(a) * reach * 0.86, size: 6.4 * scale, rot: a + Math.PI * 0.25, shape: "paper", primary: elemCols[i % 5], highlight: elemCols[i % 5], shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "sany": {
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: reach * 0.94, petals: isC1 ? 6 : 8, rot: t * 1.9, tiltY: 0.88, petalLength: reach * 0.34, petalWidth: reach * 0.14, primary: pal.primary, secondary: sec, isMono });
      drawSegmentedArcs(ctx, 0, 0, reach * 0.68, 4, 0.42, -t * 2.6, sec, 1.9 * scale, 0.85);
      const wingCount = isC1 ? 2 : 3;
      for (let i = 0; i < wingCount; i++) {
        const a = t * 2.8 + (Math.PI * 2 * i) / wingCount;
        drawStainedGlassButterfly(ctx, { x: Math.cos(a) * reach * 0.86, y: Math.sin(a) * reach * 0.8, size: 8.2 * scale, rot: a + Math.PI * 0.5, flap: t * 13 + i, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      }
      break;
    }
    case "nhat": {
      drawSolarEclipseHalo(ctx, { x: 0, y: 0, radius: reach * 0.92, rot: t * 2.8, tiltY: 0.88, flares: isC2 ? 6 : 5, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (const s of [-1, 1]) {
        const a = aimAng + s * (Math.PI / 6);
        drawSolarLanceStreak(ctx, { x: Math.cos(a) * reach * 0.15, y: Math.sin(a) * reach * 0.15, angle: a, length: reach * 1.02, width: 6.5 * scale, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      drawStarFlare(ctx, Math.cos(aimAng) * reach * 0.8, Math.sin(aimAng) * reach * 0.8, 9.8 * scale, 2.6 * scale, 4, t * 2.5, pal.highlight, pal.rim, 1.25);
      break;
    }
    case "tuan": {
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: reach * 0.96, startAngle: aimAng - 1.1, endAngle: aimAng + 1.1, width: 4.8 * scale, stars: 3, phase: t * 9, primary: pal.primary, secondary: sec, rim: pal.highlight, tiltY: 0.88, isMono });
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: reach * 0.88, startAngle: aimAng - 1.25, endAngle: aimAng + 1.25, links: isC1 ? 6 : 8, linkSize: 3.6 * scale, primary: pal.primary, steel: sec, rim: pal.highlight, tiltY: 0.88, isMono });
      drawPolygonRing(ctx, 0, 0, reach * 0.78, isC2 ? 4 : 8, t * 2.2, sec, 2.0 * scale);
      for (const s of [-1, 1]) {
        const a = aimAng + s * 0.42;
        drawFacetedShard(ctx, { x: Math.cos(a) * reach * 0.86, y: Math.sin(a) * reach * 0.8, size: 7.4 * scale, rot: a, aspect: 1.65, shape: "shard", primary: s > 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      drawStarFlare(ctx, Math.cos(aimAng) * reach * 0.92, Math.sin(aimAng) * reach * 0.84, 8.6 * scale, 2.4 * scale, 4, t * 3.2, pal.highlight, sec, 1.1);
      break;
    }
    default: {
      drawSegmentedArcs(ctx, 0, 0, reach, 4, 0.4, t * 4, pal.primary, 2.2);
      break;
    }
  }

  ctx.restore();
  return true;
}

// ============================================================================
// STAGE 1B: SKILL CAST WINDUP / ANTICIPATION (Ground lock & convergence)
// Distinct C1 (directional aim/lunge lock) vs C2 (guard/nova/barrier) vs Ult
// ============================================================================
export function drawHeroSkillWindup(ctx, w, elapsedTime, isMono = false) {
  if (!w) return;
  const maxLife = Math.max(0.08, safeNum(w.maxLife, 0.28));
  const f = clamp(safeNum(w.life, 0) / maxLife, 0, 1);
  if (f >= 1) return;

  const prof = HERO_SKILL_VFX_PROFILES[w.heroId] || HERO_SKILL_VFX_PROFILES.eohyen;
  const pal = resolvePalette(w.color || prof.primary, prof.highlight, prof.shadow, w.secondaryColor || prof.rim, isMono);
  const sec = isMono ? "#1E293B" : (w.secondaryColor || prof.secondary);
  const x = safeCoord(w.x, 0);
  const y = safeCoord(w.y, 0);
  const rad = safeR(w.radius, 52);
  const ang = safeNum(w.angle, 0);
  const skillIdx = Number(w.skillIdx || 1);
  const isC1 = skillIdx === 1;
  const isC2 = skillIdx === 2;
  const env = f < 0.24 ? f / 0.24 : 1 - (f - 0.24) / 0.76;
  const converge = 1 - f * 0.58;
  const t = safeNum(elapsedTime, 0);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= clamp(env, 0, 1) * (skillIdx >= 3 ? 0.94 : 0.84);

  // Dynamic ground illumination bouncing onto terrain during windup
  drawGroundLightPool(ctx, {
    x: 0,
    y: 0,
    radius: rad * 1.25 * (0.85 + 0.25 * env),
    color: isC2 ? sec : pal.primary,
    secondaryColor: pal.highlight,
    alpha: (skillIdx >= 3 ? 0.22 : 0.18) * env,
    tiltY: 0.68,
    isMono,
  });

  // Clean directional perimeter bracket during cast windup (no flat floor mat)
  drawSegmentedArcs(ctx, 0, 0, rad * converge, isC1 ? 3 : isC2 ? 4 : 6, 0.42, ang + f * 1.4, colorWithAlpha(pal.primary, 0.72), skillIdx >= 3 ? 2.6 : 2.1, 0.68);

  // Skill-specific anticipation silhouette layer
  if (isC1) {
    // Directional forward lock guide + converging kinetic arc on cast vector
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = colorWithAlpha("#020617", 0.55);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(rad * 0.2, 0);
    ctx.lineTo(rad * 1.15 * converge, 0);
    ctx.stroke();
    ctx.strokeStyle = pal.highlight;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.restore();
  } else if (isC2) {
    // Expanding/contracting tactical guard/nova double bracket
    drawSegmentedArcs(ctx, 0, 0, rad * (0.72 + f * 0.28), 4, 0.36, ang + f * 1.8, sec, 2.8, 0.68);
  }

  const skinId = w.skinId || "default";
  if (w.heroId === "dung" && skinId === "dung_christmas") {
    drawSegmentedArcs(ctx, 0, 0, rad * converge, 6, 0.28, t * 4.2, isMono ? "#020617" : "#EF4444", 2.8, 0.68);
    drawSegmentedArcs(ctx, 0, 0, rad * converge * 0.72, 3, 0.45, -t * 3.5, isMono ? "#1E293B" : "#FDE047", 2.2, 0.68);
    drawSnowflakeCrystal(ctx, { x: 0, y: 0, radius: rad * 0.42 * converge, rot: t * 2.2, primary: "#FFFFFF", secondary: "#38BDF8", isMono });
    for (let i = 0; i < 3; i++) {
      const a = ang + (Math.PI * 2 * i) / 3 + f * 1.4;
      drawChristmasBell(ctx, { x: Math.cos(a) * rad * converge * 0.88, y: Math.sin(a) * rad * converge * 0.6, size: 7.5, rot: Math.sin(t * 10 + i) * 0.3, isMono });
    }
    ctx.restore();
    return;
  }
  if (w.heroId === "tin" && skinId === "tin_christmas") {
    drawSegmentedArcs(ctx, 0, 0, rad * converge, 4, 0.34, t * 4.8, isMono ? "#020617" : "#10B981", 2.6, 0.68);
    drawBethlehemStar(ctx, 0, 0, rad * 0.46 * converge, rad * 0.11, ang + t * 1.8, "#FEF08A", "#EF4444", 1.4, isMono);
    for (let i = 0; i < 4; i++) {
      const a = ang + (Math.PI * 0.5) * i + f * 1.6;
      drawChristmasGiftBox(ctx, { x: Math.cos(a) * rad * converge * 0.86, y: Math.sin(a) * rad * converge * 0.58, size: 7.2, rot: a * 0.4, boxColor: i % 2 === 0 ? "#DC2626" : "#059669", lidColor: i % 2 === 0 ? "#EF4444" : "#10B981", isMono });
    }
    ctx.restore();
    return;
  }

  switch (prof.element) {
    case "lightning":
    case "chrono_sword":
    case "celestial_chain": {
      drawSegmentedArcs(ctx, 0, 0, rad * converge, skillIdx >= 3 ? 6 : 4, 0.34, t * 5 + f * 3, pal.primary, 2.5, 0.68);
      for (let i = 0; i < 3; i++) {
        const a = ang + (i - 1) * (isC1 ? 0.68 : 1.15) + f * 1.2;
        drawBranchingArc(ctx, {
          x1: Math.cos(a) * rad * converge,
          y1: Math.sin(a) * rad * converge * 0.68,
          x2: 0,
          y2: 0,
          color: i === 1 ? pal.primary : sec,
          coreColor: pal.highlight,
          width: 2.1,
          seed: (w.seed || 1) + i * 11,
          isMono,
        });
      }
      break;
    }
    case "frost":
    case "void_prism":
    case "blood_rift": {
      ctx.save();
      ctx.scale(1, 0.68);
      drawPolygonRing(ctx, 0, 0, rad * converge, isC1 ? 4 : 6, ang + f * 1.4, pal.primary, 2.4, colorWithAlpha(pal.shadow, 0.24));
      drawPolygonRing(ctx, 0, 0, rad * converge * 0.64, 3, -ang - f * 2.1, sec, 1.8);
      ctx.restore();
      break;
    }
    case "fox_fire":
    case "dragon_fire":
    case "molten_anvil":
    case "iron_quake": {
      drawSculptedBladeSlash(ctx, {
        x: 0,
        y: 0,
        radius: rad * converge,
        startAngle: ang - (isC1 ? 0.72 : 1.05),
        endAngle: ang + (isC1 ? 0.72 : 1.05),
        thickness: 10 * (1 - f * 0.4),
        primary: pal.primary,
        highlight: pal.highlight,
        shadow: pal.shadow,
        rim: sec,
        progress: f * 0.7,
        isMono,
      });
      for (let i = 0; i < 4; i++) {
        const a = ang + (i - 1.5) * 0.72;
        const dist = rad * (1.08 - f * 0.72);
        drawFacetedShard(ctx, {
          x: Math.cos(a) * dist,
          y: Math.sin(a) * dist * 0.68,
          size: 6.5 * (1 - f * 0.3),
          rot: a,
          shape: prof.debrisShape === "ember" ? "crystal" : prof.debrisShape,
          primary: pal.primary,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: sec,
          isMono,
        });
      }
      break;
    }
    case "gladiator_gold": {
      // Thái: Colosseum shield-plate convergence + crimson-gold war cleave anticipation
      drawSegmentedArcs(ctx, 0, 0, rad * converge, isC1 ? 4 : 6, 0.32, ang + f * 1.8, pal.primary, 2.8, 0.68);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: rad * converge * 0.92, startAngle: ang - 1.1, endAngle: ang + 1.1, thickness: 11 * (1 - f * 0.35), primary: isC2 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f * 0.68, isMono });
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.5) * i + f * 1.1;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * converge * 0.96, y: Math.sin(a) * rad * converge * 0.66, size: 7.2 * (1 - f * 0.25), rot: a, shape: "plate", primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "solar_javelin": {
      // Nhật: Converging twin Mach-cone solar vectors + eclipse corona lock
      drawSolarEclipseHalo(ctx, { x: 0, y: 0, radius: rad * converge * 0.85, rot: -t * 3 + f * 1.6, tiltY: 0.72, flares: 6, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (const s of [-1, 1]) {
        const sa = ang + s * (Math.PI / 6);
        drawSolarLanceStreak(ctx, { x: Math.cos(sa) * rad * 0.16, y: Math.sin(sa) * rad * 0.12, angle: sa, length: rad * 0.96 * converge, width: 7.4 * (1 - f * 0.25), primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      drawStarFlare(ctx, Math.cos(ang) * rad * 0.7 * converge, Math.sin(ang) * rad * 0.48 * converge, 12 * (1 - f * 0.25), 3.0, 4, ang + f * 2, pal.highlight, sec, 1.3);
      break;
    }
    case "second_realm_chain": {
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: rad * converge * 0.96, startAngle: ang - 1.35, endAngle: ang + 1.35, width: 5.4, stars: 3, phase: t * 10, primary: pal.primary, secondary: sec, rim: pal.highlight, tiltY: 0.72, isMono });
      drawPolygonRing(ctx, 0, 0, rad * converge * 0.86, 8, ang + f * 1.4, pal.primary, 2.4);
      drawArticulatedChainArc(ctx, { x1: -Math.cos(ang + 0.65) * rad * converge, y1: -Math.sin(ang + 0.65) * rad * converge * 0.7, x2: Math.cos(ang + 0.65) * rad * converge, y2: Math.sin(ang + 0.65) * rad * converge * 0.7, links: 7, linkSize: 3.8, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      drawArticulatedChainArc(ctx, { x1: -Math.cos(ang - 0.65) * rad * converge, y1: -Math.sin(ang - 0.65) * rad * converge * 0.7, x2: Math.cos(ang - 0.65) * rad * converge, y2: Math.sin(ang - 0.65) * rad * converge * 0.7, links: 7, linkSize: 3.8, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      drawStarFlare(ctx, 0, 0, 11 * (1 - f * 0.25), 2.8, 4, ang + t * 2.5, pal.highlight, sec, 1.2);
      break;
    }
    case "gale":
    case "reaper_dual":
    case "shadow_blade":
    case "shinobi_decoy": {
      for (let i = 0; i < 3; i++) {
        const offset = (i - 1) * 0.55;
        drawWindStreamRibbon(ctx, {
          x1: Math.cos(ang + offset + Math.PI) * rad * 0.9 * converge,
          y1: Math.sin(ang + offset + Math.PI) * rad * 0.62 * converge,
          x2: Math.cos(ang) * rad * 0.65,
          y2: Math.sin(ang) * rad * 0.44,
          color: i === 1 ? sec : pal.primary,
          coreColor: pal.highlight,
          width: 4.4,
          phase: offset * 14 * (1 - f),
          isMono,
        });
      }
      break;
    }
    case "wind_phantom": {
      // Bách: Dual cyan-magenta X wind ribbons + spinning shuriken slipstream
      for (let i = -1; i <= 1; i += 2) {
        const a = ang + i * 0.52;
        drawWindStreamRibbon(ctx, { x1: -Math.cos(a) * rad * 0.72 * converge, y1: -Math.sin(a) * rad * 0.5 * converge, x2: Math.cos(a) * rad * 0.88 * converge, y2: Math.sin(a) * rad * 0.6 * converge, color: i < 0 ? pal.primary : sec, coreColor: pal.highlight, width: 5.2, phase: t * 18 + i, isMono });
      }
      drawSegmentedArcs(ctx, 0, 0, rad * converge * 0.85, 4, 0.4, t * 5 + f * 2, pal.primary, 2.3, 0.68);
      break;
    }
    case "cosmos":
    case "arcane_meteor":
    case "mecha_emp": {
      const sides = prof.element === "mecha_emp" ? 6 : isC1 ? 4 : 5;
      drawSegmentedArcs(ctx, 0, 0, rad * converge, sides, 0.34, t * 3 + f * 2, pal.primary, 2.4, 0.72);
      drawPolygonRing(ctx, 0, 0, rad * converge * 0.68, sides, -t * 2.2, sec, 1.8);
      for (let i = 0; i < 3; i++) {
        const a = t * 3.4 + (Math.PI * 2 * i) / 3;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * converge * 0.88, y: Math.sin(a) * rad * converge * 0.64, size: 5.5, rot: a, shape: prof.debrisShape === "shard" ? "crystal" : prof.debrisShape, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "emerald_rail": {
      // Khair: Emerald-gold sniper hex lock + laser converging barrel ticks
      drawPolygonRing(ctx, 0, 0, rad * converge * 0.92, 6, ang + f * 1.4, pal.primary, 2.3);
      drawSegmentedArcs(ctx, 0, 0, rad * converge * 0.64, 2, 0.62, ang - 0.5, sec, 2.2, 0.72);
      ctx.save();
      ctx.rotate(ang);
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 2.0;
      for (let s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(rad * 0.25, s * rad * 0.36 * converge);
        ctx.lineTo(rad * 1.08, s * 3.2);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case "astral_harmony": {
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: rad * converge * 0.92, startAngle: ang - 1.4, endAngle: ang + 1.4, phase: t * 8, strands: 3, notes: 2, primary: pal.primary, secondary: sec, shadow: pal.shadow, tiltY: 0.72, isMono });
      drawSegmentedArcs(ctx, 0, 0, rad * converge * 0.68, isC1 ? 3 : 5, 0.46, -t * 3.4, sec, 2.1, 0.72);
      for (let i = 0; i < 3; i++) {
        const a = ang + (Math.PI * 2 * i) / 3 + f * 1.8;
        drawStarFlare(ctx, Math.cos(a) * rad * converge * 0.85, Math.sin(a) * rad * converge * 0.58, 8.2, 2.3, 4, a, sec, pal.highlight, 1.2);
      }
      break;
    }
    case "chain_vital": {
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: rad * converge * 0.9, startAngle: ang - 1.35 + f * 1.5, endAngle: ang + 1.35 + f * 1.5, links: 8, linkSize: 4.4, primary: pal.primary, steel: sec, rim: pal.rim, tiltY: 0.72, isMono });
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: rad * converge * 0.78, startAngle: ang - 0.9, endAngle: ang + 0.9, thickness: 8.5 * (1 - f * 0.3), primary: pal.primary, highlight: pal.highlight, shadow: "#020617", rim: sec, progress: f * 0.65, isMono });
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.5) * i;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * converge * 0.88, y: Math.sin(a) * rad * converge * 0.62, size: 6.4, rot: a + Math.PI * 0.5, shape: "shard", primary: i === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "calligraphy_seal": {
      drawBaguaTrigramRing(ctx, { x: 0, y: 0, radius: rad * converge, rot: t * 2.4, tiltY: 0.72, primary: pal.primary, rim: sec, shadow: pal.shadow, isMono });
      drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: rad * converge * 0.76, startAngle: ang - 1.0, endAngle: ang + 1.0, thickness: 9, progress: f, primary: pal.primary, rim: sec, inkColor: "#0F172A", isMono });
      const slipCols = ["#F97316", "#38BDF8", "#A855F7", "#60A5FA", "#FBBF24"];
      const slips = isC1 ? 3 : 5;
      for (let i = 0; i < slips; i++) {
        const a = t * 2.8 + (Math.PI * 2 * i) / slips;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * converge * 0.82, y: Math.sin(a) * rad * converge * 0.6, size: 6.5, rot: a + Math.PI * 0.25, shape: "paper", primary: slipCols[i % 5], highlight: slipCols[i % 5], shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "mesmer_lotus": {
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: rad * converge * 0.94, petals: 8, rot: t * 2.2, tiltY: 0.72, petalLength: rad * 0.34, petalWidth: rad * 0.14, primary: pal.primary, secondary: sec, isMono });
      drawSegmentedArcs(ctx, 0, 0, rad * converge * 0.64, 6, 0.38, -t * 3.1, sec, 2.0, 0.72);
      for (let i = 0; i < 3; i++) {
        const a = t * 2.4 + (Math.PI * 2 * i) / 3;
        drawStainedGlassButterfly(ctx, { x: Math.cos(a) * rad * converge * 0.8, y: Math.sin(a) * rad * converge * 0.58, size: 8.5, rot: a + Math.PI * 0.5, flap: t * 14 + i, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      }
      break;
    }
    default: {
      drawSegmentedArcs(ctx, 0, 0, rad * converge, isC1 ? 3 : 5, 0.35, t * 4, pal.primary, 2.6, 0.68);
      drawStarFlare(ctx, 0, 0, rad * 0.42 * (1 - f * 0.35), rad * 0.14, 5, t * 3, pal.highlight, sec, 1.3);
      break;
    }
  }

  // Central focal glint
  drawStarFlare(ctx, 0, -4, 14 * (0.4 + f * 0.75), 3.2, 4, ang + f * 1.5, pal.highlight, pal.primary, 1.1);
  ctx.restore();
}

// ============================================================================
// STAGE 2 & 3: HERO SKILL SLASHES / SHAPED BURSTS (ALL 24 HEROES BESPOKE)
// ============================================================================
export function drawHeroSkillSlash(ctx, h, f, elapsedTime, isMono = false) {
  if (!h || !h.kind) return false;
  const kind = h.kind;
  const x = safeCoord(h.x, 0);
  const y = safeCoord(h.y, 0);
  const maxR = safeR(h.maxRadius || h.radius, 64);
  const ang = safeNum(h.angle, 0);
  const easeOut = 1 - Math.pow(1 - clamp(f, 0, 1), 2.4);
  const fade = f < 0.12 ? f / 0.12 : clamp(1 - (f - 0.12) / 0.88, 0, 1);
  const t = safeNum(elapsedTime, 0);

  // Resolve palette from heroId or slash metadata
  const heroProf = HERO_SKILL_VFX_PROFILES[h.heroId] || {};
  const pal = resolvePalette(
    h.color || heroProf.primary || "#38BDF8",
    h.highlight || heroProf.highlight || "#FFFFFF",
    heroProf.shadow || "#0F172A",
    h.secondaryColor || heroProf.rim || "#BAE6FD",
    isMono
  );
  const sec = isMono ? "#1E293B" : (h.secondaryColor || heroProf.secondary || pal.rim);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= fade;

  // Stage 2: Skill terrain illumination beneath slash/burst
  drawGroundLightPool(ctx, {
    x: 0,
    y: 0,
    radius: Math.min(115, maxR * 0.78),
    color: pal.primary,
    secondaryColor: sec,
    alpha: 0.08 * fade,
    tiltY: 0.68,
    isMono,
  });

  const skinId = h.skinId || "default";

  switch (kind) {
    // -----------------------------------------------------------------------
    // 1. DŨNG (THẦN SÉT / TAM ĐẦU KHUYỂN — + GIÁNG SINH SKIN)
    // -----------------------------------------------------------------------
    case "dung_c1_charge": {
      if (skinId === "dung_christmas") {
        const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 16);
        ctx.save();
        ctx.rotate(ang);
        const stripCols = ["#EF4444", "#FFFFFF", "#38BDF8"];
        for (let i = -1; i <= 1; i++) {
          drawWindStreamRibbon(ctx, {
            x1: -curR * 0.55,
            y1: i * 15,
            x2: curR * 0.96,
            y2: i * 4.5,
            color: stripCols[i + 1],
            highlight: "#FEF08A",
            width: i === 0 ? 11.5 : 6.2,
            twist: Math.sin(t * 24 + i * 2) * 8,
            isMono,
          });
        }
        drawSnowflakeCrystal(ctx, { x: curR + 12, y: 0, radius: 19 * (1 - f * 0.22), rot: t * 5, primary: "#FFFFFF", secondary: "#7DD3FC", isMono });
        for (const s of [-1, 1]) {
          drawChristmasBell(ctx, { x: curR * 0.42, y: s * 20, size: 8.2 * (1 - f * 0.35), rot: s * 0.35 + Math.sin(t * 18) * 0.2, isMono });
        }
        ctx.restore();
        ctx.restore();
        return true;
      }
      // Stage 2 Thunder Fang Dash Corridor + Jagged Arc Lance
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 16);
      ctx.save();
      ctx.rotate(ang);
      for (let i = -1; i <= 1; i++) {
        drawWindStreamRibbon(ctx, {
          x1: -curR * 0.55,
          y1: i * 16,
          x2: curR * 0.95,
          y2: i * 5,
          color: i === 0 ? pal.primary : sec,
          highlight: pal.highlight,
          width: i === 0 ? 11 : 5.5,
          twist: Math.sin(t * 24 + i * 2) * 8,
          isMono,
        });
      }
      drawBranchingArc(ctx, { x1: -curR * 0.4, y1: 0, x2: curR, y2: 0, color: sec, coreColor: pal.highlight, width: 3.4, seed: f * 30 + x, jaggedness: 14, isMono });
      // Lightning fang chevron head
      ctx.beginPath();
      ctx.moveTo(curR + 18, 0);
      ctx.lineTo(curR - 22, -24);
      ctx.lineTo(curR - 8, 0);
      ctx.lineTo(curR - 22, 24);
      ctx.closePath();
      ctx.fillStyle = pal.highlight;
      ctx.fill();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      return true;
    }
    case "dung_cerberus_bite": {
      if (skinId === "dung_christmas") {
        const jawOpen = Math.max(0.08, (1 - easeOut) * 0.85);
        for (let side = -1; side <= 1; side += 2) {
          drawSculptedBladeSlash(ctx, {
            x: 0,
            y: side * 8 * (1 - f),
            radius: maxR * (0.74 + 0.28 * easeOut),
            startAngle: ang + side * jawOpen - 0.95,
            endAngle: ang + side * jawOpen + 0.95,
            thickness: 16 * (1 - f * 0.4),
            primary: side < 0 ? "#EF4444" : "#38BDF8",
            highlight: "#FFFFFF",
            shadow: "#082F49",
            rim: "#FDE047",
            progress: f,
            isMono,
          });
        }
        drawSnowflakeCrystal(ctx, { x: Math.cos(ang) * maxR * 0.48, y: Math.sin(ang) * maxR * 0.48, radius: 18 * (1 - f * 0.35), rot: f * 3, primary: "#FFFFFF", secondary: "#38BDF8", isMono });
        drawChristmasBell(ctx, { x: Math.cos(ang) * maxR * 0.82, y: Math.sin(ang) * maxR * 0.82, size: 8.5 * (1 - f * 0.3), rot: Math.sin(t * 16) * 0.3, isMono });
        ctx.restore();
        return true;
      }
      // Twin opposing lightning jaws clamping down
      const jawOpen = Math.max(0.08, (1 - easeOut) * 0.85);
      for (let side = -1; side <= 1; side += 2) {
        drawSculptedBladeSlash(ctx, {
          x: 0,
          y: side * 8 * (1 - f),
          radius: maxR * (0.72 + 0.28 * easeOut),
          startAngle: ang + side * jawOpen - 0.9,
          endAngle: ang + side * jawOpen + 0.9,
          thickness: 15 * (1 - f * 0.4),
          primary: side < 0 ? pal.primary : sec,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: sec,
          progress: f,
          isMono,
        });
      }
      drawBranchingArc(ctx, { x1: Math.cos(ang - 0.6) * maxR * 0.7, y1: Math.sin(ang - 0.6) * maxR * 0.7, x2: Math.cos(ang + 0.6) * maxR * 0.7, y2: Math.sin(ang + 0.6) * maxR * 0.7, color: sec, coreColor: pal.highlight, width: 3.2, seed: f * 21, jaggedness: 12, isMono });
      ctx.restore();
      return true;
    }
    case "dung_c2_awaken": {
      if (skinId === "dung_christmas") {
        const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 18);
        drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: maxR * 0.45, height: 168, progress: f, phase: t * 8, primary: "#EF4444", highlight: "#FEF08A", shadow: "#064E3B", rim: "#38BDF8", debrisShape: "crystal", isMono });
        drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.24, f * 4.5, isMono ? "#020617" : "#10B981", 3.4, 0.7);
        drawSegmentedArcs(ctx, 0, 0, curR * 0.74, 4, 0.32, -f * 4.0, isMono ? "#1E293B" : "#FDE047", 2.6, 0.7);
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6 + f * 0.9;
          const sx = Math.cos(a) * curR;
          const sy = Math.sin(a) * curR * 0.72;
          if (i % 2 === 0) {
            drawSnowflakeCrystal(ctx, { x: sx, y: sy, radius: 11.5 * (1 - f * 0.35), rot: f * 2.5 + i, primary: "#FFFFFF", secondary: "#38BDF8", isMono });
          } else {
            drawChristmasBell(ctx, { x: sx, y: sy, size: 8.5 * (1 - f * 0.35), rot: Math.sin(t * 14 + i) * 0.32, isMono });
          }
        }
        drawBethlehemStar(ctx, 0, -45 * f, 20 * (1 - f * 0.35), 4.8, f * 1.4, "#FEF08A", "#EF4444", 1.5, isMono);
        ctx.restore();
        return true;
      }
      // Cuồng Chiến golden-sky lightning surge crown + 6 radial discharges
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 18);
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: maxR * 0.42, height: 155, progress: f, phase: t * 8, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "shard", isMono });
      drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.26, f * 4.5, sec, 3.2, 0.7);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 0.8;
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * curR, y2: Math.sin(a) * curR * 0.72, color: i % 2 === 0 ? pal.primary : sec, coreColor: pal.highlight, width: 2.5, seed: i * 13 + x, jaggedness: 11, isMono });
      }
      ctx.restore();
      return true;
    }
    case "dung_c3_howl_ring": {
      if (skinId === "dung_christmas") {
        const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 22);
        drawTaperedArc(ctx, 0, 0, curR * 0.88, ang - 1.2, ang + 1.2, 11 * (1 - f * 0.35), "#EF4444", "#FEF08A", isMono);
        drawSegmentedArcs(ctx, 0, 0, curR * 0.96, 3, 0.34, -t * 4.5, isMono ? "#020617" : "#10B981", 4.5, 0.68);
        for (let i = 0; i < 3; i++) {
          const a = (Math.PI * 2 * i) / 3 + ang;
          const ox = Math.cos(a) * curR * 0.88;
          const oy = Math.sin(a) * curR * 0.6;
          drawSnowflakeCrystal(ctx, { x: ox, y: oy, radius: 14 * (1 - f * 0.3), rot: t * 3 + i, primary: "#FFFFFF", secondary: "#7DD3FC", isMono });
          drawChristmasBell(ctx, { x: ox * 0.6, y: oy * 0.6, size: 9 * (1 - f * 0.3), rot: Math.sin(t * 14 + i) * 0.3, isMono });
        }
        drawBethlehemStar(ctx, 0, 0, curR * 0.32 * (1 - f * 0.25), 4.5, t * 1.5, "#FEF08A", "#EF4444", 1.5, isMono);
        ctx.restore();
        return true;
      }
      // Tri-head Cerberus storm fangs + radial thunder teeth
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 22);
      drawTaperedArc(ctx, 0, 0, curR * 0.84, ang - 1.1, ang + 1.1, 10 * (1 - f * 0.4), sec, pal.highlight, isMono);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.94, 3, 0.4, -t * 5, pal.primary, 4.5, 0.68);
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3 + ang;
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * curR, y2: Math.sin(a) * curR * 0.68, color: sec, coreColor: pal.highlight, width: 3.4, seed: i * 19 + f * 15, jaggedness: 15, isMono });
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.85, y: Math.sin(a) * curR * 0.58, size: 12 * (1 - f * 0.4), rot: a + Math.PI * 0.5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 2. TÍN (HUYẾT ẢNH / MA THẠCH — + GIÁNG SINH SKIN)
    // -----------------------------------------------------------------------
    case "tin_c1_blood_rift": {
      if (skinId === "tin_christmas") {
        const len = maxR * (0.45 + 0.65 * easeOut);
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-len * 0.45, 0);
        ctx.lineTo(0, -17 * (1 - f * 0.4));
        ctx.lineTo(len, 0);
        ctx.lineTo(0, 17 * (1 - f * 0.4));
        ctx.closePath();
        ctx.fillStyle = isMono ? "#020617" : "#064E3B";
        ctx.fill();
        ctx.strokeStyle = isMono ? "#09090B" : "#EF4444";
        ctx.lineWidth = 3.6;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-len * 0.38, 0);
        ctx.lineTo(len * 0.96, 0);
        ctx.strokeStyle = isMono ? "#FFFFFF" : "#FEF08A";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        for (let i = -1; i <= 1; i++) {
          if (i === 0) {
            drawHollySprig(ctx, { x: len * 0.25, y: -15, size: 9.5 * (1 - f * 0.3), rot: -0.2, isMono });
          } else {
            drawSnowflakeCrystal(ctx, { x: len * (0.25 + i * 0.24), y: i * 17, radius: 10 * (1 - f * 0.35), rot: i * 0.9 + t * 3, primary: "#FFFFFF", secondary: "#34D399", isMono });
          }
        }
        ctx.restore();
        drawSculptedBladeSlash(ctx, {
          x: Math.cos(ang) * len * 0.24,
          y: Math.sin(ang) * len * 0.24,
          radius: safeR(len * 0.58, 20),
          startAngle: ang - 0.9,
          endAngle: ang + 0.9,
          thickness: 10.5 * (1 - f * 0.38),
          primary: "#10B981",
          highlight: "#FEF08A",
          shadow: "#064E3B",
          rim: "#EF4444",
          progress: f,
          isMono,
        });
        ctx.restore();
        return true;
      }
      // Crimson crystal spatial tear + twin crescent shock arcs bisecting dash line
      const len = maxR * (0.45 + 0.65 * easeOut);
      const inkCore = isMono ? "#020617" : pal.shadow;
      const inkEdge = isMono ? "#FFFFFF" : pal.highlight;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-len * 0.45, 0);
      ctx.lineTo(0, -16 * (1 - f * 0.42));
      ctx.lineTo(len, 0);
      ctx.lineTo(0, 16 * (1 - f * 0.42));
      ctx.closePath();
      ctx.fillStyle = inkCore;
      ctx.fill();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3.4;
      ctx.stroke();
      // Razor center slit
      ctx.beginPath();
      ctx.moveTo(-len * 0.38, 0);
      ctx.lineTo(len * 0.94, 0);
      ctx.strokeStyle = inkEdge;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        drawFacetedShard(ctx, { x: len * (0.25 + i * 0.24), y: (i % 2 === 0 ? 1 : -1) * 16, size: 10.5 * (1 - f * 0.35), rot: i * 0.9, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      drawSculptedBladeSlash(ctx, {
        x: Math.cos(ang) * len * 0.24,
        y: Math.sin(ang) * len * 0.24,
        radius: safeR(len * 0.56, 20),
        startAngle: ang - 0.85,
        endAngle: ang + 0.85,
        thickness: 9.5 * (1 - f * 0.38),
        primary: pal.primary,
        highlight: pal.highlight,
        shadow: pal.shadow,
        rim: sec,
        progress: f,
        isMono,
      });
      ctx.restore();
      return true;
    }
    case "tin_c2_twin_shard_cast": {
      if (skinId === "tin_christmas") {
        const spread = safeR(maxR * (0.35 + 0.65 * easeOut), 16);
        for (let side = -1; side <= 1; side += 2) {
          drawSculptedBladeSlash(ctx, {
            x: 0,
            y: 0,
            radius: spread,
            startAngle: ang + side * 0.28 - 0.76,
            endAngle: ang + side * 0.28 + 0.76,
            thickness: 14 * (1 - f * 0.38),
            primary: side < 0 ? "#DC2626" : "#10B981",
            highlight: "#FFFFFF",
            shadow: "#064E3B",
            rim: "#FDE047",
            progress: f,
            isMono,
          });
        }
        for (let k = -1; k <= 1; k++) {
          const ka = ang + k * 0.18;
          drawChristmasGiftBox(ctx, { x: Math.cos(ka) * spread * 0.74, y: Math.sin(ka) * spread * 0.74, size: (k === 0 ? 11.5 : 8.5) * (1 - f * 0.3), rot: ka * 0.3 + f, boxColor: k === 0 ? "#DC2626" : "#059669", lidColor: k === 0 ? "#EF4444" : "#10B981", isMono });
        }
        drawBethlehemStar(ctx, Math.cos(ang) * spread * 0.5, Math.sin(ang) * spread * 0.5, 19 * (1 - f * 0.25), 4.2, ang, "#FEF08A", "#EF4444", 1.5, isMono);
        ctx.restore();
        return true;
      }
      // Tri-shard convergence launch wings + prism burst
      const spread = safeR(maxR * (0.35 + 0.65 * easeOut), 16);
      for (let side = -1; side <= 1; side += 2) {
        drawSculptedBladeSlash(ctx, {
          x: 0,
          y: 0,
          radius: spread,
          startAngle: ang + side * 0.26 - 0.72,
          endAngle: ang + side * 0.26 + 0.72,
          thickness: 13 * (1 - f * 0.38),
          primary: side < 0 ? pal.primary : sec,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: pal.rim,
          progress: f,
          isMono,
        });
      }
      for (let k = -1; k <= 1; k++) {
        const ka = ang + k * 0.16;
        drawFacetedShard(ctx, { x: Math.cos(ka) * spread * 0.72, y: Math.sin(ka) * spread * 0.72, size: (k === 0 ? 12 : 9) * (1 - f * 0.32), rot: ka, shape: "crystal", primary: k === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      drawStarFlare(ctx, Math.cos(ang) * spread * 0.52, Math.sin(ang) * spread * 0.52, 18 * (1 - f * 0.25), 4.2, 4, ang, isMono ? "#020617" : pal.highlight, pal.primary, 1.5);
      ctx.restore();
      return true;
    }
    case "tin_c3_monochrome_cross": {
      if (skinId === "tin_christmas") {
        // Bát Giác Sao Đêm Thánh & Hoa Tuyết Khổng Lồ (crisp black ink on #F8FAFC in isMono!)
        const curR = safeR(maxR * (0.44 + 0.58 * easeOut), 28);
        drawPolygonRing(ctx, 0, 0, curR * 0.84, 8, ang + Math.PI / 8, isMono ? "#020617" : "#10B981", 2.8, isMono ? "rgba(2,6,23,0.10)" : null);
        drawBethlehemStar(ctx, 0, 0, curR * 1.08, curR * 0.22, ang, isMono ? "#020617" : "#EF4444", isMono ? "#09090B" : "#FEF08A", 2.6, isMono);
        drawSnowflakeCrystal(ctx, { x: 0, y: 0, radius: curR * 0.76, rot: ang + Math.PI / 6, primary: isMono ? "#09090B" : "#FFFFFF", secondary: isMono ? "#1E293B" : "#34D399", isMono });
        drawSegmentedArcs(ctx, 0, 0, curR * 0.96, 6, 0.26, t * 4.2, isMono ? "#020617" : "#FDE047", 3.4, 0.72);
        for (let i = 0; i < 4; i++) {
          const a = ang + (Math.PI * 0.5) * i + Math.PI * 0.25;
          drawChristmasGiftBox(ctx, { x: Math.cos(a) * curR * 0.86, y: Math.sin(a) * curR * 0.86, size: 10.5 * (1 - f * 0.3), rot: a, boxColor: i % 2 === 0 ? "#DC2626" : "#059669", lidColor: i % 2 === 0 ? "#EF4444" : "#10B981", isMono });
        }
        ctx.restore();
        return true;
      }
      // Cross-dimension monochrome execution X-rift (crisp black-ink silhouette on white realm)
      const curR = safeR(maxR * (0.42 + 0.58 * easeOut), 28);
      drawPolygonRing(ctx, 0, 0, curR * 0.78, 4, ang + Math.PI * 0.25, pal.primary, 2.8, isMono ? "rgba(2,6,23,0.12)" : null);
      drawPolygonRing(ctx, 0, 0, curR * 0.48, 8, -ang - f * 1.4, sec, 1.8);
      for (let k = -1; k <= 1; k += 2) {
        ctx.save();
        ctx.rotate(ang + k * 0.78);
        ctx.beginPath();
        ctx.moveTo(-curR * 1.06, 0);
        ctx.lineTo(0, -16 * (1 - f * 0.46));
        ctx.lineTo(curR * 1.06, 0);
        ctx.lineTo(0, 16 * (1 - f * 0.46));
        ctx.closePath();
        ctx.fillStyle = isMono ? "#020617" : pal.shadow;
        ctx.fill();
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        // Sharp inner slit
        ctx.beginPath();
        ctx.moveTo(-curR * 0.86, 0);
        ctx.lineTo(curR * 0.86, 0);
        ctx.strokeStyle = isMono ? "#FFFFFF" : pal.highlight;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.92, 4, 0.32, t * 4.5, pal.primary, 3.4, 0.72);
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.5) * i + Math.PI * 0.25;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.84, y: Math.sin(a) * curR * 0.84, size: 11 * (1 - f * 0.35), rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "tin_resonance_surge": {
      if (skinId === "tin_christmas") {
        const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
        drawSegmentedArcs(ctx, 0, 0, curR, 5, 0.26, -t * 5, isMono ? "#020617" : "#10B981", 3.6, 0.72);
        drawPolygonRing(ctx, 0, 0, curR * 0.66, 6, t * 3.2, isMono ? "#1E293B" : "#EF4444", 2.2);
        for (let i = 0; i < 5; i++) {
          const a = (Math.PI * 2 * i) / 5 + f * 1.2;
          const gx = Math.cos(a) * curR * 0.88;
          const gy = Math.sin(a) * curR * 0.63;
          if (i % 2 === 0) {
            drawChristmasGiftBox(ctx, { x: gx, y: gy, size: 9.5 * (1 - f * 0.35), rot: a, boxColor: "#DC2626", lidColor: "#EF4444", isMono });
          } else {
            drawSnowflakeCrystal(ctx, { x: gx, y: gy, radius: 10 * (1 - f * 0.35), rot: a + t * 2, primary: "#FFFFFF", secondary: "#34D399", isMono });
          }
        }
        drawBethlehemStar(ctx, 0, 0, curR * 0.36 * (1 - f * 0.25), 4.2, t * 2, "#FEF08A", "#EF4444", 1.4, isMono);
        ctx.restore();
        return true;
      }
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      drawSegmentedArcs(ctx, 0, 0, curR, 5, 0.28, -t * 5, pal.primary, 3.4, 0.72);
      drawPolygonRing(ctx, 0, 0, curR * 0.64, 5, t * 3.2, sec, 2.0);
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 + f * 1.2;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.88, y: Math.sin(a) * curR * 0.63, size: 11 * (1 - f * 0.38), rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.32 * (1 - f * 0.3), 4, 4, t * 2, isMono ? "#020617" : pal.highlight, pal.primary, 1.3);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 3. KIN (PHONG CUNG)
    // -----------------------------------------------------------------------
    case "kin_gale_slash": {
      // Multi-chevron emerald sonic wind bow arc + streaming wind ribbons
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 18);
      for (let i = -1; i <= 1; i++) {
        drawSculptedBladeSlash(ctx, {
          x: Math.cos(ang) * (i === 0 ? 10 : -4),
          y: Math.sin(ang) * (i === 0 ? 10 : -4),
          radius: curR * (i === 0 ? 1.0 : 0.82),
          startAngle: ang - 0.85 + i * 0.14,
          endAngle: ang + 0.85 + i * 0.14,
          thickness: (i === 0 ? 13 : 7.5) * (1 - f * 0.4),
          primary: i === 0 ? pal.primary : sec,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: pal.rim,
          progress: f,
          isMono,
        });
      }
      drawWindStreamRibbon(ctx, { x1: Math.cos(ang - 0.7) * curR * 0.4, y1: Math.sin(ang - 0.7) * curR * 0.4, x2: Math.cos(ang) * curR * 1.12, y2: Math.sin(ang) * curR * 1.12, color: sec, highlight: pal.highlight, width: 4.5, twist: 10, isMono });
      ctx.restore();
      return true;
    }
    case "kin_c2_recoil_gale": {
      // Backdash vortex blast cone + feather-emerald gale ring
      const curR = safeR(maxR * (0.32 + 0.68 * easeOut), 20);
      drawSegmentedArcs(ctx, 0, 0, curR, 4, 0.35, ang + f * 3.5, pal.primary, 3.2, 0.7);
      for (let i = -1; i <= 1; i += 2) {
        drawWindStreamRibbon(ctx, { x1: 0, y1: 0, x2: Math.cos(ang + i * 0.55) * curR, y2: Math.sin(ang + i * 0.55) * curR * 0.72, color: sec, highlight: pal.highlight, width: 5.5 * (1 - f * 0.35), twist: i * 14, isMono });
      }
      ctx.restore();
      return true;
    }
    case "kin_c3_tempest_seal": {
      // Tempest cyclone eye + spiral wind blades
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 28);
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.45, height: 170, progress: f, phase: t * 9, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "feather", isMono });
      drawSegmentedArcs(ctx, 0, 0, curR * 0.94, 6, 0.28, -t * 6, sec, 3.0, 0.68);
      drawWindStreamRibbon(ctx, { x1: -curR * 0.8, y1: 0, x2: curR * 0.8, y2: 0, color: pal.primary, coreColor: pal.highlight, width: 6.5 * (1 - f * 0.35), phase: t * 18, isMono });
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 4. TRUNG (MA PHÁP SƯ)
    // -----------------------------------------------------------------------
    case "trung_c1_sky_thunder_seal": {
      // Orbital arcane sky-bolt + faceted shock arcs
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.36, height: 220, progress: f, phase: t * 7, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "shard", isMono });
      drawSegmentedArcs(ctx, 0, 0, curR * 0.96, 6, 0.28, t * 2.5, pal.primary, 3.0, 0.72);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.5 * i) + f * 2;
        drawBranchingArc(ctx, { x1: 0, y1: -120 * (1 - f * 0.5), x2: Math.cos(a) * curR * 0.8, y2: Math.sin(a) * curR * 0.54, color: sec, coreColor: pal.highlight, width: 2.6, seed: i * 17 + x, jaggedness: 13, isMono });
      }
      ctx.restore();
      return true;
    }
    case "trung_c2_orb_ward": {
      // 6-sided astrolabe shield ward expanding around Trung
      const curR = safeR(maxR * (0.45 + 0.55 * easeOut), 20);
      drawPolygonRing(ctx, 0, 0, curR * 0.88, 6, -t * 3.5, pal.primary, 3.2);
      drawSegmentedArcs(ctx, 0, 0, curR * 1.12, 6, 0.25, t * 4, sec, 2.8, 0.72);
      ctx.restore();
      return true;
    }
    case "trung_c2_orb_detonate":
    case "arcane_orb_burst": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 16);
      drawStructuralExplosion(ctx, { x: 0, y: 0, radius: curR, progress: f, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "crystal", isMono });
      drawPolygonRing(ctx, 0, 0, curR * 0.9, 5, f * 3, sec, 2.2);
      ctx.restore();
      return true;
    }
    case "trung_c3_meteor_crater": {
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 32);
      drawStructuralExplosion(ctx, { x: 0, y: 0, radius: curR, progress: f, primary: "#EA580C", highlight: "#FEF08A", shadow: "#431407", rim: pal.primary, debrisShape: "rock", isMono });
      drawSegmentedArcs(ctx, 0, 0, curR * 1.05, 8, 0.24, f * 2.2, pal.primary, 3.2, 0.72);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 5. EOHYEN (BĂNG KIẾM / EVITA)
    // -----------------------------------------------------------------------
    case "eohyen_frost_slash": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 18);
      drawSculptedBladeSlash(ctx, {
        x: 0,
        y: 0,
        radius: curR,
        startAngle: ang - 1.15,
        endAngle: ang + 1.15,
        thickness: 16 * (1 - f * 0.35),
        primary: pal.primary,
        highlight: pal.highlight,
        shadow: pal.shadow,
        rim: sec,
        progress: f,
        isMono,
      });
      // Trailing crystal snowflakes along slash arc
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.42;
        drawFacetedShard(ctx, {
          x: Math.cos(a) * curR * (0.88 + (i % 2) * 0.1),
          y: Math.sin(a) * curR * (0.88 + (i % 2) * 0.1),
          size: 8.5 * (1 - f * 0.4),
          rot: a + Math.PI * 0.5,
          shape: "crystal",
          primary: pal.primary,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: sec,
          isMono,
        });
      }
      ctx.restore();
      return true;
    }
    case "eohyen_c2_ice_bastion": {
      // Hexagonal frost crystal bastion perimeter
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 24);
      ctx.save();
      ctx.scale(1, 0.7);
      drawPolygonRing(ctx, 0, 0, curR, 6, f * 0.8, pal.primary, 3.4, colorWithAlpha(pal.shadow, 0.25));
      drawPolygonRing(ctx, 0, 0, curR * 0.74, 6, -f * 1.1, pal.highlight, 1.8);
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR, y: Math.sin(a) * curR * 0.7, size: 12 * (1 - f * 0.35), rot: 0, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "eohyen_c3_blizzard_crown": {
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 32);
      drawSegmentedArcs(ctx, 0, 0, curR, 8, 0.22, t * 4, pal.highlight, 3.0, 0.68);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + f * 0.7;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.78, y: Math.sin(a) * curR * 0.54, size: 11 * (1 - f * 0.35), rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.48, curR * 0.14, 6, t * 1.5, colorWithAlpha(pal.highlight, 0.6), pal.primary, 2.0);
      ctx.restore();
      return true;
    }
    case "eohyen_pillar_pulse": {
      const curR = safeR(Math.min(85, maxR) * (0.35 + 0.65 * easeOut), 16);
      ctx.save();
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, curR, 6, f * 1.2, pal.primary, 2.8, colorWithAlpha(pal.primary, 0.16 * fade));
      drawPolygonRing(ctx, 0, 0, curR * 0.62, 6, -f * 1.6, pal.highlight, 1.7);
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + f * 0.6;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.82, y: Math.sin(a) * curR * 0.58, size: 6.5 * (1 - f * 0.35), rot: a + Math.PI * 0.5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.28, curR * 0.09, 6, t * 2, pal.highlight, pal.primary, 1.2);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 6. LONG HÓI (HỎA HỒ / CỬU VĨ)
    // -----------------------------------------------------------------------
    case "longhoi_c1_fox_fan": {
      // Triple fiery fox-tail crescent fan
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 18);
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.32;
        drawWindStreamRibbon(ctx, {
          x1: Math.cos(a) * 10,
          y1: Math.sin(a) * 10,
          x2: Math.cos(a) * curR,
          y2: Math.sin(a) * curR,
          color: i === 0 ? pal.primary : sec,
          highlight: pal.highlight,
          width: i === 0 ? 10 : 7,
          twist: Math.sin(t * 20 + i) * 11,
          isMono,
        });
      }
      ctx.restore();
      return true;
    }
    case "longhoi_c2_fox_step": {
      // Spinning fox-flame dash cloak + ember trail petals
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      for (let i = 0; i < 3; i++) {
        const a = ang + (Math.PI * 2 * i) / 3 + f * 4;
        drawSculptedBladeSlash(ctx, {
          x: 0,
          y: 0,
          radius: curR * 0.9,
          startAngle: a - 0.55,
          endAngle: a + 0.55,
          thickness: 10 * (1 - f * 0.4),
          primary: i === 0 ? pal.primary : sec,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: pal.rim,
          progress: f,
          isMono,
        });
      }
      ctx.restore();
      return true;
    }
    case "longhoi_c3_nine_tails_pyre":
    case "longhoi_burn_detonate": {
      const isUlt = kind === "longhoi_c3_nine_tails_pyre";
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 20);
      drawStructuralExplosion(ctx, { x: 0, y: 0, radius: curR, progress: f, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "ember", isMono });
      const petals = isUlt ? 9 : 5;
      for (let i = 0; i < petals; i++) {
        const a = (Math.PI * 2 * i) / petals + f * 1.4;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.78, y: Math.sin(a) * curR * 0.56, angle: a, length: 18 * (1 - f * 0.4), width: 7 * (1 - f * 0.4), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      ctx.restore();
      return true;
    }
    case "longhoi_nine_tails_clone": {
      const curR = safeR(Math.min(95, maxR) * (0.36 + 0.64 * easeOut), 20);
      drawStructuralExplosion(ctx, { x: 0, y: 0, radius: curR * 0.86, progress: f, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "ember", isMono });
      for (let i = 0; i < 9; i++) {
        const a = ang + ((Math.PI * 2 * i) / 9) + f * 0.9;
        drawWindStreamRibbon(ctx, {
          x1: Math.cos(a) * curR * 0.22,
          y1: Math.sin(a) * curR * 0.16,
          x2: Math.cos(a) * curR,
          y2: Math.sin(a) * curR * 0.72,
          color: i % 2 === 0 ? pal.primary : sec,
          highlight: pal.highlight,
          width: 6.2 * (1 - f * 0.35),
          twist: Math.sin(t * 20 + i) * 7,
          isMono,
        });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.36, curR * 0.12, 4, ang + f * 2, pal.highlight, pal.primary, 1.4);
      ctx.restore();
      return true;
    }
    case "longhoi_foxfire_burst": {
      const curR = safeR(Math.min(64, maxR) * (0.35 + 0.65 * easeOut), 14);
      drawSegmentedArcs(ctx, 0, 0, curR, 3, 0.35, ang + f * 5.2, pal.primary, 2.8, 0.74);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.5) * i + f * 2.2;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.7, y: Math.sin(a) * curR * 0.52, angle: a, length: 12 * (1 - f * 0.4), width: 5 * (1 - f * 0.4), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.42, curR * 0.14, 4, f * 3, pal.highlight, sec, 1.2);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 7. ĐỨC CÔNG (TINH TÚ PHÁP SƯ)
    // -----------------------------------------------------------------------
    case "duccong_c1_orb_launch": {
      // Cosmic orbital propulsion ring
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 18);
      drawSegmentedArcs(ctx, 0, 0, curR, 3, 0.35, ang + f * 4.5, pal.primary, 3.2, 0.62);
      drawStarFlare(ctx, Math.cos(ang) * curR * 0.55, Math.sin(ang) * curR * 0.34, 15, 4, 4, ang, pal.highlight, sec, 1.4);
      ctx.restore();
      return true;
    }
    case "duccong_c1_orb_nova":
    case "duccong_c2_singularity":
    case "duccong_c3_galaxy_collapse": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 22);
      const isGalaxy = kind === "duccong_c3_galaxy_collapse";
      drawSegmentedArcs(ctx, 0, 0, curR * 0.96, isGalaxy ? 6 : 4, 0.25, t * 5, pal.primary, 3.4, 0.58);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.65, 3, 0.35, -t * 6.5, sec, 2.4, 0.58);
      // Black hole event horizon core
      ctx.beginPath();
      ctx.ellipse(0, 0, safeR(curR * 0.22, 4), safeR(curR * 0.13, 2.5), 0, 0, Math.PI * 2);
      ctx.fillStyle = isMono ? "#000000" : "#090418";
      ctx.fill();
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
      return true;
    }
    case "duccong_pad_warp": {
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: maxR * 0.55, height: 140, progress: f, phase: t * 8, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "crystal", isMono });
      ctx.restore();
      return true;
    }
    case "duccong_resonance_nova": {
      const curR = safeR(Math.min(165, maxR) * (0.35 + 0.65 * easeOut), 22);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.94, 5, 0.24, f * 5.4, pal.highlight, 3.2, 0.68);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.62, 4, 0.32, -f * 6.5, sec, 2.4, 0.68);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + f * 1.6;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.76, y: Math.sin(a) * curR * 0.52, size: 7.5 * (1 - f * 0.35), rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.4, curR * 0.13, 4, f * 3.5, pal.highlight, sec, 1.5);
      ctx.restore();
      return true;
    }
    case "duccong_warp_shockwave": {
      const curR = safeR(Math.min(125, maxR) * (0.36 + 0.64 * easeOut), 20);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.92, 4, 0.28, f * 4.8, sec, 3.0, 0.7);
      drawPolygonRing(ctx, 0, 0, curR * 0.56, 4, -f * 2.4, pal.highlight, 2.0);
      drawStarFlare(ctx, 0, 0, curR * 0.34, curR * 0.1, 4, f * 2, pal.highlight, pal.primary, 1.4);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 8. GẤU (CUỒNG CHIẾN KHUYỂN / BRAWLER)
    // -----------------------------------------------------------------------
    case "gau_punch":
    case "gau_c1_seismic_slap": {
      // Heavy gauntlet shock-knuckle pressure wave + faceted granite rubble
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 18);
      drawSculptedBladeSlash(ctx, {
        x: 0,
        y: 0,
        radius: curR,
        startAngle: ang - 0.72,
        endAngle: ang + 0.72,
        thickness: 22 * (1 - f * 0.35),
        primary: pal.primary,
        highlight: pal.highlight,
        shadow: pal.shadow,
        rim: sec,
        progress: f,
        isMono,
      });
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.24;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.92, y: Math.sin(a) * curR * 0.92, size: 10 * (1 - f * 0.35), rot: a + f * 4, shape: "rock", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "gau_c2_counter_guard": {
      // Thiết Bích iron-gold octagonal shield barrier
      const curR = safeR(maxR * (0.5 + 0.5 * easeOut), 22);
      ctx.save();
      ctx.scale(1, 0.76);
      drawPolygonRing(ctx, 0, 0, curR, 8, f * 0.7, pal.primary, 4.0, colorWithAlpha(pal.shadow, 0.28));
      drawPolygonRing(ctx, 0, 0, curR * 0.78, 8, -f * 0.9, sec, 2.2);
      ctx.restore();
      ctx.restore();
      return true;
    }
    case "gau_shockring":
    case "gau_c3_quake_crater":
    case "gau_rage_eruption": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 24);
      drawImpactCraterDecal(ctx, { x: 0, y: 0, radius: curR * 0.95, alpha: clamp(fade * 1.1, 0, 1), tiltY: 0.7, seed: x * 0.1 + y * 0.2, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "rock", isMono });
      drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.24, f * 2.5, pal.primary, 4.4, 0.7);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 9. BẢO (ÁM ẢNH SÁT THỦ)
    // -----------------------------------------------------------------------
    case "bao_slash":
    case "bao_c1_shadow_crescent": {
      // Double asymmetric violet shadow-dagger crescent + smoke wisps
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 18);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: ang - 1.05, endAngle: ang + 1.05, thickness: 14 * (1 - f * 0.35), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.75, startAngle: ang + 0.85, endAngle: ang - 0.85, thickness: 7.5 * (1 - f * 0.4), primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      ctx.restore();
      return true;
    }
    case "bao_c2_smoke_vanish": {
      // Volumetric purple smoke bomb cloud + shadow dagger decoy burst
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 22);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 1.2;
        drawVolumetricSmokeLobe(ctx, { x: Math.cos(a) * curR * 0.55, y: Math.sin(a) * curR * 0.42, radius: curR * 0.32 * (1 - f * 0.25), primary: pal.primary, shadow: pal.shadow, highlight: pal.rim, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.55, 6, 4, f * 3, pal.highlight, pal.primary, 1.5);
      ctx.restore();
      return true;
    }
    case "bao_c3_clone_lattice":
    case "bao_mark_shatter": {
      // Crossed assassin mark detonation + 4-way shadow lattice
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.5 * i) + Math.PI * 0.25;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-curR * 0.9, 0);
        ctx.lineTo(0, -8 * (1 - f * 0.45));
        ctx.lineTo(curR * 0.9, 0);
        ctx.lineTo(0, 8 * (1 - f * 0.45));
        ctx.closePath();
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.restore();
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.85, 4, 0.45, -t * 5, sec, 2.8, 0.72);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 10. DANH (HỎA LONG ĐẠI KIẾM)
    // -----------------------------------------------------------------------
    case "danh_kiem_khi_slash": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: ang - 1.25, endAngle: ang + 1.25, thickness: 22 * (1 - f * 0.35), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.35;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.96, y: Math.sin(a) * curR * 0.96, size: 9.5 * (1 - f * 0.4), rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "danh_c2_dragon_launch":
    case "danh_firebreath": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 24);
      ctx.save();
      ctx.rotate(ang);
      for (let i = -2; i <= 2; i++) {
        drawWindStreamRibbon(ctx, { x1: 8, y1: i * 6, x2: curR, y2: i * 24, color: i % 2 === 0 ? pal.primary : sec, coreColor: pal.highlight, width: (i === 0 ? 13 : 8) * (1 - f * 0.35), phase: t * 20 + i, isMono });
      }
      ctx.restore();
      ctx.restore();
      return true;
    }
    case "danh_dragon_shockring":
    case "danh_c3_dragon_nova":
    case "danh_sky_dragon_impact": {
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 30);
      drawStructuralExplosion(ctx, { x: 0, y: 0, radius: curR, progress: f, element: "fire", color: pal.primary, isMono });
      drawSegmentedArcs(ctx, 0, 0, curR * 1.05, 5, 0.28, f * 3.5, sec, 3.8, 0.7);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 11. LUÂN (HƯ KHÔNG PHẢN CHIẾU)
    // -----------------------------------------------------------------------
    case "luan_c1_rift_fan": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.24;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(curR * 0.55, -7);
        ctx.lineTo(curR, 0);
        ctx.lineTo(curR * 0.55, 7);
        ctx.closePath();
        ctx.fillStyle = colorWithAlpha(i === 0 ? sec : pal.primary, 0.55);
        ctx.fill();
        ctx.strokeStyle = pal.highlight;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return true;
    }
    case "luan_portal_wave":
    case "luan_c3_prism_fracture": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      ctx.save();
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, curR, 3, ang + f * 2.2, pal.primary, 3.4, colorWithAlpha(pal.shadow, 0.28));
      drawPolygonRing(ctx, 0, 0, curR * 0.82, 3, ang - f * 2.2 + Math.PI, sec, 2.4);
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 1.5;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR, y: Math.sin(a) * curR * 0.72, size: 11 * (1 - f * 0.35), rot: a + t * 4, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 12. TÀI DỰ (KỸ SƯ CƠ KHÍ / DRONE) — C1 Hex Rail Blast vs C2 EMP Salvo vs C3 Orbital
    // -----------------------------------------------------------------------
    case "taidu_hex_blast": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 20);
      ctx.save();
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, curR, 6, f * 1.2, pal.primary, 3.4, colorWithAlpha(pal.shadow, 0.28));
      drawPolygonRing(ctx, 0, 0, curR * 0.58, 6, -f * 1.8, pal.highlight, 2.0);
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.5 * i) + f * 2.4;
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * curR * 0.92, y2: Math.sin(a) * curR * 0.66, color: pal.primary, coreColor: pal.highlight, width: 2.3, seed: i * 11 + x, isMono });
      }
      ctx.restore();
      return true;
    }
    case "taidu_c2_emp_salvo": {
      // C2: Tactical angled missile pod barrage cone + radar lock chevrons
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      ctx.save();
      ctx.rotate(ang);
      for (let i = -2; i <= 2; i++) {
        drawWindStreamRibbon(ctx, { x1: 4, y1: i * 7, x2: curR * (i === 0 ? 1.08 : 0.9), y2: i * 22, color: i % 2 === 0 ? sec : pal.primary, coreColor: pal.highlight, width: 5.8 * (1 - f * 0.35), phase: t * 22 + i, isMono });
      }
      ctx.restore();
      drawSegmentedArcs(ctx, 0, 0, curR * 0.76, 3, 0.45, ang - 0.55, sec, 2.8, 0.72);
      ctx.restore();
      return true;
    }
    case "taidu_c3_orbital_lock": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      ctx.save();
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, curR, 6, f * 1.5, pal.primary, 3.6, colorWithAlpha(pal.shadow, 0.24));
      drawPolygonRing(ctx, 0, 0, curR * 0.62, 6, -f * 2.0, sec, 2.2);
      ctx.restore();
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.44, height: 225, progress: f, phase: t * 9, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "plate", isMono });
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 13. NGUYÊN (THÁNH ÂN / SINH MỆNH) — C1 Emerald Crescent vs C2 Lotus Ward vs C3 Bloom
    // -----------------------------------------------------------------------
    case "nguyen_wave": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 20);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: ang - 1.05, endAngle: ang + 1.05, thickness: 15 * (1 - f * 0.35), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.42;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.9, y: Math.sin(a) * curR * 0.9, rot: a, length: 13 * (1 - f * 0.35), width: 6, primary: i === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      ctx.restore();
      return true;
    }
    case "nguyen_c2_lotus_ward": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 22);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.96, 6, 0.28, t * 2.4, pal.primary, 2.8, 0.72);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 1.1;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.76, y: Math.sin(a) * curR * 0.54, rot: a, length: curR * 0.36, width: curR * 0.13, primary: i % 2 === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      ctx.restore();
      return true;
    }
    case "nguyen_lotus_boom":
    case "nguyen_c3_sanctuary_bloom": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      const petals = kind === "nguyen_c3_sanctuary_bloom" ? 8 : 6;
      for (let i = 0; i < petals; i++) {
        const a = (Math.PI * 2 * i) / petals + f * 0.9;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.74, y: Math.sin(a) * curR * 0.52, rot: a, length: curR * 0.42, width: curR * 0.14, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.98, 4, 0.25, -t * 3, pal.highlight, 2.8, 0.7);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 14. DUY (NHẪN GIẢ THẾ THÂN) — C1 Log Substitute vs C2 Shuriken Fan vs C3 Cyclone
    // -----------------------------------------------------------------------
    case "duy_c1_substitute_seal": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 20);
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5 + f * 1.6;
        drawVolumetricSmokeLobe(ctx, { x: Math.cos(a) * curR * 0.48, y: Math.sin(a) * curR * 0.36, radius: curR * 0.28 * (1 - f * 0.3), primary: pal.rim, shadow: pal.shadow, highlight: pal.highlight, isMono });
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.85, y: Math.sin(a) * curR * 0.6, size: 7.5 * (1 - f * 0.3), rot: a + f * 4, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      }
      ctx.restore();
      return true;
    }
    case "duy_c2_shuriken_fan": {
      // C2: 5-point ninja shuriken throw fan + teal slash ribbons
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.24;
        drawWindStreamRibbon(ctx, { x1: 6, y1: 0, x2: Math.cos(a) * curR, y2: Math.sin(a) * curR, color: i === 0 ? sec : pal.primary, coreColor: pal.highlight, width: 5.5 * (1 - f * 0.35), phase: t * 18 + i, isMono });
        drawStarFlare(ctx, Math.cos(a) * curR * 0.88, Math.sin(a) * curR * 0.88, 10 * (1 - f * 0.35), 3.2, 4, a + t * 14, i % 2 === 0 ? pal.primary : sec, pal.highlight, 1.3);
      }
      ctx.restore();
      return true;
    }
    case "duy_c3_cyclone_storm": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 22);
      const blades = 6;
      drawSegmentedArcs(ctx, 0, 0, curR, blades, 0.32, t * 8, pal.primary, 3.2, 0.72);
      for (let i = 0; i < blades; i++) {
        const a = (Math.PI * 2 * i) / blades + t * 9;
        drawStarFlare(ctx, Math.cos(a) * curR * 0.85, Math.sin(a) * curR * 0.62, 13 * (1 - f * 0.35), 4, 4, a + t * 12, i % 2 === 0 ? pal.primary : sec, pal.highlight, 1.4);
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 15. PHONG (TỬ THẦN SONG ĐAO)
    // -----------------------------------------------------------------------
    case "phong_c1_shadow_slash": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 18);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: ang - 1.1, endAngle: ang + 1.1, thickness: 15 * (1 - f * 0.35), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.78, startAngle: ang + 0.9, endAngle: ang - 0.9, thickness: 9 * (1 - f * 0.4), primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      ctx.restore();
      return true;
    }
    case "phong_swap_burst":
    case "phong_c3_mark":
    case "phong_c3_death_ring": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 22);
      for (let i = -1; i <= 1; i += 2) {
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: ang + i * 1.1 - 0.8, endAngle: ang + i * 1.1 + 0.8, thickness: 14 * (1 - f * 0.35), primary: i < 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.48, 5, 4, ang + f * 2, sec, pal.highlight, 1.5);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 16. ĐĂNG (BẠCH HỔ / HẮC HỔ)
    // -----------------------------------------------------------------------
    case "dang_punch":
    case "dang_c1_tiger_roar": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 20);
      for (let c = -1; c <= 1; c++) {
        drawSculptedBladeSlash(ctx, {
          x: Math.cos(ang + Math.PI * 0.5) * c * 14,
          y: Math.sin(ang + Math.PI * 0.5) * c * 14,
          radius: curR * (c === 0 ? 1.05 : 0.88),
          startAngle: ang - 0.78,
          endAngle: ang + 0.78,
          thickness: (c === 0 ? 13 : 8.5) * (1 - f * 0.35),
          primary: c === 0 ? pal.primary : sec,
          highlight: pal.highlight,
          shadow: pal.shadow,
          rim: sec,
          progress: f,
          isMono,
        });
      }
      ctx.restore();
      return true;
    }
    case "dang_black_shield_boom":
    case "dang_c3_frenzy_sigil": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      const isBlack = kind === "dang_black_shield_boom";
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.94, startAngle: ang - 1.15, endAngle: ang + 1.15, thickness: 13 * (1 - f * 0.35), primary: isBlack ? "#1E293B" : pal.primary, highlight: pal.highlight, shadow: "#020617", rim: sec, progress: f, isMono });
      drawSegmentedArcs(ctx, 0, 0, curR, 3, 0.38, ang + f * 3.5, sec, 4.2, 0.7);
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3 + f * 2;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.86, y: Math.sin(a) * curR * 0.6, size: 13 * (1 - f * 0.35), rot: a + Math.PI * 0.5, shape: "plate", primary: isBlack ? "#0F172A" : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 17. THIÊN (THIÊN KIẾM / THỜI KHÔNG)
    // -----------------------------------------------------------------------
    case "thien_c1_sword_halo":
    case "thien_ascend_halo":
    case "thien_god_halo": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      const count = kind === "thien_c1_sword_halo" ? 6 : 8;
      drawSegmentedArcs(ctx, 0, 0, curR * 0.96, count, 0.25, t * 3, pal.primary, 2.8, 0.72);
      drawStarFlare(ctx, 0, 0, curR * 0.36, curR * 0.1, 4, t * 2, pal.highlight, sec, 1.4);
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + f * 1.4;
        ctx.save();
        ctx.translate(Math.cos(a) * curR * 0.9, Math.sin(a) * curR * 0.65);
        ctx.rotate(a + Math.PI * 0.5);
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(4, 2);
        ctx.lineTo(0, 8);
        ctx.lineTo(-4, 2);
        ctx.closePath();
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.strokeStyle = pal.primary;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return true;
    }
    case "thien_c2_time_dome":
    case "thien_c2_time_shatter": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 26);
      drawSegmentedArcs(ctx, 0, 0, curR, 12, 0.16, -t * 2.5, pal.primary, 2.8, 0.72);
      drawPolygonRing(ctx, 0, 0, curR * 0.74, 4, t * 2, sec, 2.0);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(-t * 4) * curR * 0.68, Math.sin(-t * 4) * curR * 0.48);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(-t * 1.2) * curR * 0.45, Math.sin(-t * 1.2) * curR * 0.32);
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
      return true;
    }
    case "thien_c3_gate_arrival":
    case "thien_c3_gate_return":
    case "thien_c4_solar_judgement": {
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 28);
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.42, height: kind === "thien_c4_solar_judgement" ? 260 : 185, progress: f, phase: t * 7, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "crystal", isMono });
      drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.28, -t * 3, pal.primary, 3.0, 0.72);
      drawStarFlare(ctx, 0, 0, curR * 0.42, curR * 0.12, 6, t * 2, pal.highlight, sec, 1.4);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 18. THANH (XÀ VƯƠNG) — C1 Triple Viper Ribbon vs C2 Guard Scale Pulse vs C3 Devour
    // -----------------------------------------------------------------------
    case "thanh_snake_fan": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.28;
        drawWindStreamRibbon(ctx, { x1: 6, y1: 0, x2: Math.cos(a) * curR, y2: Math.sin(a) * curR, color: i === 0 ? pal.primary : sec, coreColor: pal.highlight, width: i === 0 ? 10 : 7, phase: t * 18 + i * 2, isMono });
      }
      ctx.restore();
      return true;
    }
    case "thanh_shield_pulse": {
      // C2: Coiled hexagonal serpent-scale shield barrier
      const curR = safeR(maxR * (0.42 + 0.58 * easeOut), 22);
      ctx.save();
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, curR, 6, t * 2.4, pal.primary, 3.6, colorWithAlpha(pal.shadow, 0.26));
      drawSegmentedArcs(ctx, 0, 0, curR * 0.78, 3, 0.42, -t * 3.8, sec, 2.8);
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const a = t * 4 + (Math.PI * 0.5 * i);
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.85, y: Math.sin(a) * curR * 0.62, rot: a + Math.PI * 0.5, length: 12, width: 5.5, primary: sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      ctx.restore();
      return true;
    }
    case "thanh_devour_bite": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 24);
      for (let side = -1; side <= 1; side += 2) {
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.92, startAngle: ang + side * 0.4 - 0.8, endAngle: ang + side * 0.4 + 0.8, thickness: 13 * (1 - f * 0.35), primary: side < 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
        drawWindStreamRibbon(ctx, { x1: -Math.cos(ang + side * 0.5) * curR * 0.4, y1: -Math.sin(ang + side * 0.5) * curR * 0.4, x2: Math.cos(ang + side * 0.45) * curR, y2: Math.sin(ang + side * 0.45) * curR, color: side < 0 ? sec : pal.primary, coreColor: pal.highlight, width: 5.5 * (1 - f * 0.35), phase: t * 18 + side, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 19. NHI (ĐỘC NỎ / GIẢ KIM) — C1 Snap vs C2 Vial Splash vs C3 Hunt Lock
    // -----------------------------------------------------------------------
    case "nhi_c1_revolver_snap": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.55, 3, 0.4, ang + f * 4, pal.primary, 3.0);
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.2;
        drawWindStreamRibbon(ctx, { x1: 8, y1: 0, x2: Math.cos(a) * curR, y2: Math.sin(a) * curR, color: i === 0 ? sec : pal.primary, coreColor: pal.highlight, width: 6, phase: t * 18 + i, isMono });
      }
      ctx.restore();
      return true;
    }
    case "nhi_c2_flask_scatter": {
      // C2: Shattered reagent vial shards + violet/lime mist lobes
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 1.4;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.72, y: Math.sin(a) * curR * 0.5, rot: a, length: 14 * (1 - f * 0.3), width: 6.5, primary: i % 2 === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, isMono });
        if (i % 2 === 0) drawFacetedShard(ctx, { x: Math.cos(a + 0.3) * curR * 0.55, y: Math.sin(a + 0.3) * curR * 0.38, size: 6.5 * (1 - f * 0.35), rot: a, shape: "crystal", primary: pal.highlight, highlight: isMono ? "#020617" : "#FFFFFF", shadow: pal.shadow, rim: pal.rim, isMono });
      }
      ctx.restore();
      return true;
    }
    case "nhi_c3_hunt_lock":
    case "nhi_mist_pulse": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 22);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.92, 4, 0.32, t * 4, sec, 3.0, 0.7);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 1.5;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.75, y: Math.sin(a) * curR * 0.54, rot: a, length: 14 * (1 - f * 0.3), width: 6.5, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 20. MINH (THIÊN LAO SCEPTER) — C1 Chain Corridor vs C2 Banishment vs C3 Jail
    // -----------------------------------------------------------------------
    case "minh_chain_rect": {
      const len = safeR(h.length || maxR, 180);
      const hw = safeR(h.halfWidth || 44, 24);
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = colorWithAlpha(pal.shadow, 0.36);
      ctx.fillRect(0, -hw, len, hw * 2);
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.8;
      ctx.strokeRect(0, -hw, len, hw * 2);
      const links = 5;
      for (let i = 0; i < links; i++) {
        const lx = ((i + 0.5) / links) * len;
        drawPolygonRing(ctx, lx, 0, hw * 0.48, 4, f * 2 + i * 0.5, i % 2 === 0 ? pal.primary : sec, 2.2);
      }
      ctx.restore();
      ctx.restore();
      return true;
    }
    case "minh_c2_banishment_seal": {
      // C2: Rising gold-cyan decree pillars & concentric displacement ring
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 24);
      drawSegmentedArcs(ctx, 0, 0, curR, 4, 0.28, -t * 3.8, sec, 3.8, 0.7);
      drawPolygonRing(ctx, 0, 0, curR * 0.68, 4, t * 2.5, pal.primary, 2.6);
      drawStarFlare(ctx, 0, 0, curR * 0.48, 6, 4, 0, pal.highlight, pal.primary, 1.5);
      ctx.restore();
      return true;
    }
    case "minh_c3_celestial_jail": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 28);
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.46, height: 195, progress: f, phase: t * 7, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "crystal", isMono });
      drawPolygonRing(ctx, 0, 0, curR * 0.88, 8, t * 2.4, pal.primary, 2.8);
      drawSegmentedArcs(ctx, 0, 0, curR * 1.06, 4, 0.3, -t * 3.5, sec, 3.6, 0.7);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 21. ĐỨC ANH (THIẾT CẦU / LĂN BÚA) — C1 Flaming Wheel vs C2 Anvil Shield vs C3 Meteor
    // -----------------------------------------------------------------------
    case "ducanh_c1_ignition_wheel": {
      // C1: Spinning molten gear rim + rocket exhaust tongues
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.24, t * 7, pal.primary, 4.2, 0.74);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.68, 3, 0.45, -t * 5, sec, 2.8, 0.74);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.5 * i) + t * 6;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.92, y: Math.sin(a) * curR * 0.68, size: 9.5 * (1 - f * 0.35), rot: a, shape: "plate", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "ducanh_c2_anvil_bastion":
    case "ducanh_passive_iron_shell": {
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 22);
      ctx.save();
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, curR, 8, f * 0.9, pal.primary, 4.2, colorWithAlpha(pal.shadow, 0.28));
      drawPolygonRing(ctx, 0, 0, curR * 0.72, 4, -f * 0.9, sec, 2.6);
      ctx.restore();
      ctx.restore();
      return true;
    }
    case "ducanh_c3_meteor_slam": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 26);
      drawImpactCraterDecal(ctx, { x: 0, y: 0, radius: curR, alpha: clamp(fade * 1.1, 0, 1), tiltY: 0.72, seed: x * 0.2 + y, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "rock", isMono });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6 + f * 2;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.9, y: Math.sin(a) * curR * 0.65, size: 11 * (1 - f * 0.35), rot: a + f * 3, shape: "rock", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 22. BÁCH (PHONG ẢNH SONG ĐAO) — C1 Terminus X vs C2 Recoil Fan vs C3 Matrix
    // -----------------------------------------------------------------------
    case "bach_cross_slash":
    case "bach_c1_wind_terminus": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      for (let i = 0; i < 2; i++) {
        const a = ang + (i === 0 ? -0.58 : 0.58);
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: a - 0.85, endAngle: a + 0.85, thickness: 14 * (1 - f * 0.32), primary: i === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      }
      drawWindStreamRibbon(ctx, { x1: Math.cos(ang + Math.PI) * curR * 0.45, y1: Math.sin(ang + Math.PI) * curR * 0.45, x2: Math.cos(ang) * curR * 1.12, y2: Math.sin(ang) * curR * 1.12, color: sec, coreColor: pal.highlight, width: 6.5 * (1 - f * 0.35), phase: t * 20, isMono });
      drawStarFlare(ctx, Math.cos(ang) * curR * 0.72, Math.sin(ang) * curR * 0.72, 12 * (1 - f * 0.3), 3.0, 4, ang + f * 3, pal.highlight, sec, 1.3);
      ctx.restore();
      return true;
    }
    case "bach_c2_fan_recoil": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      for (let i = -2; i <= 2; i++) {
        const a = ang + i * 0.22;
        drawWindStreamRibbon(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * curR, y2: Math.sin(a) * curR, color: i % 2 === 0 ? pal.primary : sec, coreColor: pal.highlight, width: 5.8 * (1 - f * 0.32), phase: t * 22 + i, isMono });
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.85, y: Math.sin(a) * curR * 0.85, size: 7.2 * (1 - f * 0.35), rot: a, shape: "shard", primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.58, 2, 0.54, ang + Math.PI, sec, 2.8, 0.72);
      ctx.restore();
      return true;
    }
    case "bach_c3_phantom_matrix": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.25 * i) + 0.52;
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: a - 0.88, endAngle: a + 0.88, thickness: 13 * (1 - f * 0.32), primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.84, 4, 0.44, t * 7, pal.highlight, 2.6, 0.72);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 23. THÁI (ĐẤU SĨ BÁ CHỦ) — C1 Heavy Cleave vs C2 Cyclone Whirl vs C3 Colosseum
    // -----------------------------------------------------------------------
    case "thai_arena_cleave": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR, startAngle: ang - 1.38, endAngle: ang + 1.38, thickness: 21 * (1 - f * 0.34), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.45;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.9, y: Math.sin(a) * curR * 0.68, size: 8.5 * (1 - f * 0.35), rot: a, shape: "plate", primary: i === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "thai_cyclone_ring": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.25, t * 8.5, pal.primary, 4.4, 0.72);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.68, 3, 0.38, -t * 6.5, sec, 3.2, 0.72);
      for (let i = 0; i < 4; i++) {
        const a = t * 7 + (Math.PI * 0.5) * i;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.88, y: Math.sin(a) * curR * 0.64, size: 7.5 * (1 - f * 0.35), rot: a, shape: "plate", primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }
    case "thai_c3_colosseum_brand": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 26);
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.88, startAngle: ang - 1.55, endAngle: ang + 1.55, thickness: 22 * (1 - f * 0.35), primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      drawSegmentedArcs(ctx, 0, 0, curR, 8, 0.22, t * 4, pal.primary, 4.0, 0.72);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + f * 0.9;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.94, y: Math.sin(a) * curR * 0.68, size: 11 * (1 - f * 0.35), rot: a, shape: "plate", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 24. KHAIR (XẠ THỦ BẮN TỈA) — C1 Beacon vs C2 Sniper Muzzle vs C3 Recoil
    // -----------------------------------------------------------------------
    case "khair_c1_beacon_deploy": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 18);
      drawPolygonRing(ctx, 0, 0, curR * 0.86, 6, t * 2.4, pal.primary, 2.4);
      drawSegmentedArcs(ctx, 0, 0, curR, 3, 0.5, -t * 2.8, sec, 2.8, 0.72);
      ctx.strokeStyle = pal.highlight;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-curR * 0.85, 0); ctx.lineTo(-curR * 0.35, 0);
      ctx.moveTo(curR * 0.35, 0); ctx.lineTo(curR * 0.85, 0);
      ctx.moveTo(0, -curR * 0.62); ctx.lineTo(0, -curR * 0.25);
      ctx.moveTo(0, curR * 0.25); ctx.lineTo(0, curR * 0.62);
      ctx.stroke();
      drawStarFlare(ctx, 0, 0, curR * 0.32, 3.2, 4, t * 2, pal.highlight, sec, 1.3);
      ctx.restore();
      return true;
    }
    case "khair_sniper_muzzle":
    case "khair_recoil_blast": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 18);
      ctx.save();
      ctx.rotate(ang);
      const ringCount = kind === "khair_sniper_muzzle" ? 3 : 2;
      for (let r = 0; r < ringCount; r++) {
        const rx = (r + 1) * curR * 0.34;
        const ry = (r + 1) * 14 * (1 - f * 0.3);
        ctx.beginPath();
        ctx.ellipse(rx, 0, Math.max(2.5, ry * 0.34), Math.max(4, ry), 0, 0, Math.PI * 2);
        ctx.strokeStyle = r === 0 ? pal.highlight : pal.primary;
        ctx.lineWidth = 2.6 - r * 0.5;
        ctx.stroke();
      }
      drawWindStreamRibbon(ctx, { x1: -12, y1: 0, x2: curR * 1.28, y2: 0, color: sec, coreColor: pal.highlight, width: 7.4 * (1 - f * 0.35), phase: t * 24, isMono });
      drawStarFlare(ctx, curR * 0.42, 0, 11 * (1 - f * 0.3), 2.8, 4, 0, pal.highlight, sec, 1.35);
      ctx.restore();
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 25. UYÊN (TRỢ THỦ TƠ MỆNH) — C1 Harmonic Cast, C2 Dome Burst, C3 Beat, Death-Save
    // -----------------------------------------------------------------------
    case "uyen_note_cast":
    case "uyen_boomerang_cast": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 20);
      const isBoom = kind === "uyen_boomerang_cast";
      // Layered acoustic crescent + undulating 3-line musical staff ribbon + glowing chime pearls
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.9, startAngle: ang - (isBoom ? 1.15 : 0.88), endAngle: ang + (isBoom ? 1.15 : 0.88), thickness: (isBoom ? 10 : 7.5) * (1 - f * 0.42), style: "wind_gale", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: curR * 1.02, startAngle: ang - 1.15, endAngle: ang + 1.15, phase: t * 12 + f * 6, strands: 3, notes: isBoom ? 3 : 2, primary: pal.primary, secondary: sec, shadow: pal.shadow, isMono });
      drawWindStreamRibbon(ctx, { x1: -Math.cos(ang) * 12, y1: -Math.sin(ang) * 12, x2: Math.cos(ang) * curR * 1.08, y2: Math.sin(ang) * curR * 1.08, color: sec, coreColor: pal.highlight, width: 5.2 * (1 - f * 0.4), phase: t * 14, isMono });
      drawStarFlare(ctx, Math.cos(ang) * curR * 0.82, Math.sin(ang) * curR * 0.82, (isBoom ? 13 : 10.5) * (1 - f * 0.3), 3.2, 4, t * 4, sec, pal.highlight, 1.3);
      ctx.restore();
      return true;
    }
    case "uyen_dome_burst":
    case "uyen_symphony_beat":
    case "uyen_death_save": {
      const curR = safeR(maxR * (0.28 + 0.72 * easeOut), 24);
      const isSave = kind === "uyen_death_save";
      const isDome = kind === "uyen_dome_burst";
      // Translucent acoustic prism shell + sweeping harmonic staff arcs + plucked harp chords
      ctx.save();
      ctx.scale(1, 0.78);
      const domeG = ctx.createRadialGradient(0, 0, curR * 0.25, 0, 0, curR);
      domeG.addColorStop(0, "rgba(0,0,0,0)");
      domeG.addColorStop(0.65, colorWithAlpha(pal.primary, 0.12 * (1 - f)));
      domeG.addColorStop(0.9, colorWithAlpha(sec, 0.34 * (1 - f * 0.5)));
      domeG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = domeG;
      ctx.beginPath();
      ctx.arc(0, 0, curR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (let si = 0; si < 2; si++) {
        const sOff = si * Math.PI + t * (si === 0 ? 1.8 : -2.2);
        drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: curR * (si === 0 ? 0.96 : 0.7), startAngle: sOff - 1.15, endAngle: sOff + 1.15, phase: t * 10 + si * 2, strands: 3, notes: isSave ? 3 : 2, primary: si === 0 ? pal.primary : sec, secondary: si === 0 ? sec : pal.highlight, shadow: pal.shadow, tiltY: 0.76, isMono });
      }
      if (isDome || isSave) {
        for (let ci = 0; ci < 2; ci++) {
          const ca = ang + ci * Math.PI + f * 0.6;
          drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.88, startAngle: ca - 1.1, endAngle: ca + 1.1, thickness: 9 * (1 - f * 0.45), style: "celestial_gold", primary: ci === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, tiltY: 0.78, isMono });
        }
      }
      // Ascending plucked harp-string chords
      for (let hs = -2; hs <= 2; hs++) {
        const hx = hs * curR * 0.16;
        const vib = Math.sin(t * 28 + hs * 1.4) * 5.5 * (1 - f);
        ctx.strokeStyle = colorWithAlpha(hs === 0 ? sec : pal.primary, 0.72 * (1 - f * 0.4));
        ctx.lineWidth = (hs === 0 ? 2.4 : 1.4) * (1 - f * 0.35);
        ctx.beginPath();
        ctx.moveTo(hx, curR * 0.25);
        ctx.quadraticCurveTo(hx + vib, -curR * 0.32, hx * 1.25, -curR * 0.85);
        ctx.stroke();
      }
      const count = isSave ? 6 : 4;
      for (let i = 0; i < count; i++) {
        const na = t * 2.4 + (Math.PI * 2 * i) / count;
        drawStarFlare(ctx, Math.cos(na) * curR * 0.92, Math.sin(na) * curR * 0.7, 9.5 * (1 - f * 0.3), 2.7, 4, na + t * 3, i % 2 === 0 ? sec : pal.primary, pal.highlight, 1.25);
      }
      drawStarFlare(ctx, 0, 0, curR * 0.34 * (1 - f * 0.35), 4.0, 4, t * 3, pal.highlight, sec, 1.4);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 26. HẬU (SÁT THỦ PHÁ HUYỆT) — Sickle Sweep, Chain Cast, Parry, Vital Shatter & 4-Star Sever
    // -----------------------------------------------------------------------
    case "hau_sickle_sweep":
    case "hau_chain_cast": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      const sp = safeNum(h.spread, 1.5);
      const isChain = kind === "hau_chain_cast";
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.94, startAngle: ang - sp * 0.68, endAngle: ang + sp * 0.68, thickness: 12.5 * (1 - f * 0.42) + 2, style: "blood_crystal", primary: pal.primary, highlight: pal.highlight, shadow: "#020617", rim: sec, progress: f, isMono });
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: curR * (isChain ? 0.96 : 0.76), startAngle: ang - sp * 0.55, endAngle: ang + sp * 0.55, links: isChain ? 9 : 7, linkSize: isChain ? 4.8 : 4.0, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      if (isChain) {
        drawArticulatedChainArc(ctx, { x1: -Math.cos(ang) * 14, y1: -Math.sin(ang) * 14, x2: Math.cos(ang) * curR * 1.1, y2: Math.sin(ang) * curR * 1.1, sag: 10 * Math.sin(f * Math.PI * 2), links: 7, linkSize: 4.5, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      }
      drawFacetedShard(ctx, { x: Math.cos(ang) * curR * 0.88, y: Math.sin(ang) * curR * 0.88, size: 9 * (1 - f * 0.3), rot: ang + Math.PI * 0.5, shape: "shard", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      ctx.restore();
      return true;
    }
    case "hau_vital_shatter": {
      const curR = safeR(maxR * (0.28 + 0.72 * easeOut), 26);
      // Curved opposing blood-crystal vital crescents + orbiting chain + 4-corner shards (zero straight sticks!)
      for (let xi = 0; xi < 2; xi++) {
        const xa = ang + (xi === 0 ? 0.68 : -0.68);
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * (0.86 + xi * 0.08), startAngle: xa - 1.05, endAngle: xa + 1.05, thickness: 11.5 * (1 - f * 0.42), style: "blood_crystal", primary: xi === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: "#020617", rim: "#FDE047", progress: f, dir: xi === 0 ? 1 : -1, tiltY: 0.82, isMono });
      }
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: curR * 0.88, startAngle: ang + f * 0.9, endAngle: ang + f * 0.9 + Math.PI * 1.65, links: 10, linkSize: 4.2, primary: pal.primary, steel: sec, rim: "#FDE047", tiltY: 0.78, isMono });
      for (let vi = 0; vi < 4; vi++) {
        const va = ang + (Math.PI * 0.5 * vi) + f * 0.7;
        drawFacetedShard(ctx, { x: Math.cos(va) * curR * 0.94, y: Math.sin(va) * curR * 0.74, size: 9.5 * (1 - f * 0.3), rot: va + Math.PI * 0.5, shape: "crystal", primary: vi % 2 === 0 ? pal.primary : "#FDE047", highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.4 * (1 - f * 0.3), 3.6, 4, ang + Math.PI * 0.25, pal.highlight, pal.primary, 1.4);
      ctx.restore();
      return true;
    }
    case "hau_parry_stance":
    case "hau_parry_riposte":
    case "hau_exec_finisher": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 26);
      const isParry = kind === "hau_parry_stance";
      const isExec = kind === "hau_exec_finisher";
      if (isParry) {
        // Metallic crossed guard crescents + radial parry spark flares
        for (const s of [-1, 1]) {
          drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.86, startAngle: ang + s * 0.3 - 0.95, endAngle: ang + s * 0.3 + 0.95, thickness: 10.5 * (1 - f * 0.35), style: "steel", primary: s > 0 ? sec : pal.primary, highlight: pal.highlight, shadow: "#020617", rim: "#FDE047", progress: f, tiltY: 0.84, isMono });
        }
        drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: curR * 0.94, startAngle: ang - 1.7, endAngle: ang + 1.7, links: 10, linkSize: 4.4, primary: pal.primary, steel: sec, rim: "#FDE047", tiltY: 0.84, isMono });
        drawStarFlare(ctx, Math.cos(ang) * curR * 0.45, Math.sin(ang) * curR * 0.38, curR * 0.36 * (1 - f * 0.25), 3.6, 4, ang + f * 2, isMono ? pal.highlight : "#FDE047", pal.highlight, 1.35);
      } else {
        // Riposte / Execution Finisher: 4-blade curved reaper scythe crescents + orbiting forged chains (no straight yellow X)
        const blades = isExec ? 4 : 2;
        for (let bi = 0; bi < blades; bi++) {
          const ba = ang + (Math.PI * bi) / (blades === 4 ? 2 : 1) + 0.45;
          drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.95, startAngle: ba - 0.92, endAngle: ba + 0.92, thickness: (isExec ? 13 : 10.5) * (1 - f * 0.4), style: "blood_crystal", primary: bi % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: "#020617", rim: "#FDE047", progress: f, dir: bi % 2 === 0 ? 1 : -1, tiltY: 0.82, isMono });
        }
        drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: curR * 0.92, startAngle: ang + f * 1.2, endAngle: ang + f * 1.2 + Math.PI * 1.85, links: 12, linkSize: 4.5, primary: pal.primary, steel: sec, rim: "#FDE047", tiltY: 0.8, isMono });
        for (let vi = 0; vi < 4; vi++) {
          const va = ang + (Math.PI * 0.5 * vi);
          drawFacetedShard(ctx, { x: Math.cos(va) * curR * 0.92, y: Math.sin(va) * curR * 0.72, size: 9 * (1 - f * 0.3), rot: va + Math.PI * 0.5, shape: "shard", primary: vi === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: "#FDE047", isMono });
        }
      }
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 27. LÂM (PHÁP SƯ TAM ẤN) — Ink Cast, Pincer, Bagua, Pentagram & Dual Reaction
    // -----------------------------------------------------------------------
    case "lam_ink_cast":
    case "lam_pincer_cast": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 22);
      const isPin = kind === "lam_pincer_cast";
      // Sumi-e calligraphic ink sweeps + golden star brush highlights
      for (const s of [-1, 1]) {
        drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: curR * 0.88, startAngle: ang + s * 0.14 - (isPin ? 0.82 : 0.58), endAngle: ang + s * 0.14 + (isPin ? 0.82 : 0.58), thickness: (isPin ? 11.5 : 8.5) * (1 - f * 0.35), progress: f, primary: s > 0 ? pal.primary : sec, rim: sec, inkColor: "#090D16", isMono });
      }
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.76, startAngle: ang - 0.72, endAngle: ang + 0.72, thickness: 6.8 * (1 - f * 0.42), style: "arcane", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      drawFacetedShard(ctx, { x: Math.cos(ang) * curR * 0.68, y: Math.sin(ang) * curR * 0.68, size: 7.4 * (1 - f * 0.35), rot: ang + Math.PI * 0.25, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      drawStarFlare(ctx, Math.cos(ang) * curR * 0.84, Math.sin(ang) * curR * 0.84, 10.5 * (1 - f * 0.32), 2.9, 4, ang, pal.highlight, sec, 1.25);
      ctx.restore();
      return true;
    }
    case "lam_bagua_cast":
    case "lam_pentagram_pulse":
    case "lam_seal_reaction": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 26);
      const isBagua = kind === "lam_bagua_cast";
      const isPent = kind === "lam_pentagram_pulse";
      drawBaguaTrigramRing(ctx, { x: 0, y: 0, radius: curR * 0.96, rot: t * 2.1 + f * 0.6, tiltY: 0.78, primary: pal.primary, rim: sec, shadow: pal.shadow, isMono });
      for (const s of [-1, 1]) {
        drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: curR * 0.74, startAngle: ang + s * Math.PI * 0.5 - 0.85, endAngle: ang + s * Math.PI * 0.5 + 0.85, thickness: 9.5 * (1 - f * 0.38), progress: f, primary: s > 0 ? pal.primary : sec, rim: sec, inkColor: "#090D16", isMono });
      }
      const elemCols = ["#F97316", "#38BDF8", "#A855F7", "#60A5FA", "#FBBF24"];
      const pts = [];
      for (let i = 0; i < 5; i++) {
        const ta = t * 1.8 + (Math.PI * 2 * i) / 5;
        const px = Math.cos(ta) * curR * 0.84;
        const py = Math.sin(ta) * curR * 0.64;
        pts.push({ x: px, y: py, col: elemCols[i] });
        drawFacetedShard(ctx, { x: px, y: py, size: 8.6 * (1 - f * 0.3), rot: ta + Math.PI * 0.25, shape: "paper", primary: elemCols[i], highlight: elemCols[i], shadow: pal.shadow, rim: sec, isMono });
      }
      if (!isBagua) {
        // Star pentagram calligraphy linkage across elemental seals
        for (let i = 0; i < (isPent ? 5 : 3); i++) {
          const aPt = pts[i % 5];
          const bPt = pts[(i + 2) % 5];
          drawBranchingArc(ctx, { x1: aPt.x, y1: aPt.y, x2: bPt.x, y2: bPt.y, color: i % 2 === 0 ? sec : pal.primary, coreColor: pal.highlight, width: 2.0 * (1 - f * 0.4) + 0.6, seed: Math.round(t * 16) + i * 5, isMono });
        }
      }
      drawStarFlare(ctx, 0, 0, curR * 0.38 * (1 - f * 0.3), 3.8, 5, ang + t * 2.4, pal.highlight, sec, 1.35);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 28. SA NY (MỘNG ĐIỆP THÔI MIÊN) — Charm Cast, Hypnosis Wave, Force Field, Dũng Oath
    // -----------------------------------------------------------------------
    case "sany_charm_cast": {
      const curR = safeR(maxR * (0.35 + 0.65 * easeOut), 20);
      for (const s of [-1, 1]) {
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.86, startAngle: ang + s * 0.16 - 0.64, endAngle: ang + s * 0.16 + 0.64, thickness: 7.4 * (1 - f * 0.4) + 1.0, style: "void", primary: s > 0 ? pal.primary : "#C084FC", highlight: pal.highlight, shadow: "#4A044E", rim: sec, progress: f, isMono });
      }
      drawWindStreamRibbon(ctx, { x1: -Math.cos(ang) * 10, y1: -Math.sin(ang) * 10, x2: Math.cos(ang) * curR * 0.96, y2: Math.sin(ang) * curR * 0.96, color: pal.primary, coreColor: sec, width: 4.6 * (1 - f * 0.4), phase: t * 14, isMono });
      drawStainedGlassButterfly(ctx, { x: Math.cos(ang) * curR * 0.74, y: Math.sin(ang) * curR * 0.74, size: 9.5 * (1 - f * 0.25), rot: ang, flap: t * 18, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      ctx.restore();
      return true;
    }
    case "sany_hypnosis_wave":
    case "sany_force_field": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 26);
      const isHyp = kind === "sany_hypnosis_wave";
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: curR * 0.94, petals: isHyp ? 8 : 6, rot: t * (isHyp ? 1.8 : -1.5), tiltY: 0.8, petalLength: curR * 0.34, petalWidth: curR * 0.14, primary: pal.primary, secondary: sec, isMono });
      for (let ri = 0; ri < 2; ri++) {
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * (0.64 + ri * 0.26), startAngle: ang + ri * Math.PI - 1.25, endAngle: ang + ri * Math.PI + 1.25, thickness: 7.5 * (1 - f * 0.4), style: isHyp ? "void" : "wind_gale", primary: ri === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: "#4A044E", rim: sec, progress: f, tiltY: 0.8, isMono });
      }
      const bCnt = isHyp ? 4 : 3;
      for (let bi = 0; bi < bCnt; bi++) {
        const ba = t * 2.2 + (Math.PI * 2 * bi) / bCnt;
        drawStainedGlassButterfly(ctx, { x: Math.cos(ba) * curR * 0.8, y: Math.sin(ba) * curR * 0.64, size: 9.2 * (1 - f * 0.25), rot: ba + Math.PI * 0.5, flap: t * 15 + bi, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.32 * (1 - f * 0.35), 3.4, 6, -t * 2, pal.highlight, pal.primary, 1.25);
      ctx.restore();
      return true;
    }
    case "sany_dung_summon":
    case "sany_oath_barrier": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 28);
      // Grand stained-glass Morpho wings + blooming lotus mandala + golden Cerberus lightning conduit
      const wingOpen = 0.65 + 0.35 * Math.sin(f * Math.PI);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(s * curR * 0.6 * wingOpen, -curR * 0.78, s * curR * 1.04 * wingOpen, -curR * 0.08, s * curR * 0.54 * wingOpen, curR * 0.26);
        ctx.closePath();
        ctx.fillStyle = colorWithAlpha(s > 0 ? pal.primary : (isMono ? sec : "#C084FC"), 0.24 * (1 - f * 0.4));
        ctx.fill();
        ctx.strokeStyle = colorWithAlpha(sec, 0.85);
        ctx.lineWidth = 2.0 * (1 - f * 0.35);
        ctx.stroke();
      }
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: curR * 0.92, petals: 8, rot: t * 1.8, tiltY: 0.76, petalLength: curR * 0.32, petalWidth: curR * 0.13, primary: pal.primary, secondary: sec, isMono });
      for (let pi = 0; pi < 4; pi++) {
        const pa = t * 1.9 + (Math.PI * 0.5) * pi;
        drawStainedGlassButterfly(ctx, { x: Math.cos(pa) * curR * 0.78, y: Math.sin(pa) * curR * 0.6, size: 10.5 * (1 - f * 0.25), rot: pa + Math.PI * 0.5, flap: t * 16 + pi, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      }
      for (let i = 0; i < 4; i++) {
        const ba = ang + (Math.PI * 0.5) * i + f * 1.2;
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(ba) * curR * 0.92, y2: Math.sin(ba) * curR * 0.74, color: i % 2 === 0 ? sec : pal.primary, coreColor: pal.highlight, width: 2.3 * (1 - f * 0.4) + 0.8, seed: Math.round(t * 20) + i * 13, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.42 * (1 - f * 0.3), 4.0, 4, ang + t * 3, pal.highlight, sec, 1.4);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 29. NHẬT (PHI LAO NHẬT THỰC) — Solar Javelin, 60° Prism Split, Mach Dash, Eclipse
    // -----------------------------------------------------------------------
    case "nhat_javelin_throw": {
      const curR = safeR(maxR * (0.4 + 0.6 * easeOut), 20);
      drawSolarLanceStreak(ctx, { x: 0, y: 0, angle: ang, length: curR * 0.96, width: 10.5 * (1 - f * 0.35), primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.76, startAngle: ang - 0.64, endAngle: ang + 0.64, thickness: 6.5 * (1 - f * 0.42) + 1.0, style: "celestial_gold", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      drawStarFlare(ctx, Math.cos(ang) * curR * 0.88, Math.sin(ang) * curR * 0.88, 10.5 * (1 - f * 0.3), 2.8, 4, ang, pal.highlight, pal.rim, 1.3);
      ctx.restore();
      return true;
    }
    case "nhat_c1_split": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 24);
      // 60-degree twin solar prism refraction lances + sunburst shard shatter
      drawSolarEclipseHalo(ctx, { x: 0, y: 0, radius: curR * 0.56, rot: ang + f * 2.2, tiltY: 0.85, flares: 4, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (const s of [-1, 1]) {
        const ba = ang + s * (Math.PI / 6);
        drawSolarLanceStreak(ctx, { x: 0, y: 0, angle: ba, length: curR * 0.96, width: 10 * (1 - f * 0.35), primary: s > 0 ? sec : pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
        drawFacetedShard(ctx, { x: Math.cos(ba) * curR * 0.82, y: Math.sin(ba) * curR * 0.82, size: 7.5 * (1 - f * 0.3), rot: ba, aspect: 1.7, primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.46 * (1 - f * 0.28), 3.8, 4, ang + f * 1.5, pal.highlight, pal.rim, 1.4);
      ctx.restore();
      return true;
    }
    case "nhat_c2_dash": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 26);
      // Blazing Mach-cone solar spear dash corridor projecting forward along dash vector + flanking streaks
      drawSolarLanceStreak(ctx, { x: Math.cos(ang) * curR * 0.1, y: Math.sin(ang) * curR * 0.1, angle: ang, length: curR * 2.1, width: 14 * (1 - f * 0.35), primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (const s of [-1, 1]) {
        const perpX = Math.cos(ang + Math.PI * 0.5) * s * 18;
        const perpY = Math.sin(ang + Math.PI * 0.5) * s * 18;
        drawSolarLanceStreak(ctx, { x: perpX - Math.cos(ang) * curR * 0.15, y: perpY - Math.sin(ang) * curR * 0.15, angle: ang, length: curR * 1.45, width: 6.5 * (1 - f * 0.4), primary: sec, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      drawSculptedBladeSlash(ctx, { x: Math.cos(ang) * curR * 0.55, y: Math.sin(ang) * curR * 0.55, radius: curR * 0.88, startAngle: ang - 0.88, endAngle: ang + 0.88, thickness: 8.5 * (1 - f * 0.4), style: "celestial_gold", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, isMono });
      ctx.restore();
      return true;
    }
    case "nhat_c3_awaken": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 32);
      // Solar Eclipse Awakening — Dark Eclipse Corona + Opposing Sunburst Crescents + Orbiting Lances
      drawSolarEclipseHalo(ctx, { x: 0, y: 0, radius: curR * 0.98, rot: t * 2.4, tiltY: 0.78, flares: 8, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (let ji = 0; ji < 2; ji++) {
        const ja = ang + ji * Math.PI + f * 0.5;
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.92, startAngle: ja - 1.25, endAngle: ja + 1.25, thickness: 13 * (1 - f * 0.4), style: "celestial_gold", primary: ji === 0 ? pal.primary : pal.rim, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, tiltY: 0.78, isMono });
      }
      for (let ri = 0; ri < 4; ri++) {
        const ra = ang + (Math.PI * 0.5) * ri + f * 0.8;
        drawSolarLanceStreak(ctx, { x: Math.cos(ra) * curR * 0.24, y: Math.sin(ra) * curR * 0.18, angle: ra, length: curR * 0.82, width: 7.5 * (1 - f * 0.35), primary: ri % 2 === 0 ? sec : pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.46 * (1 - f * 0.25), 4.6, 4, ang + t * 2.5, pal.highlight, pal.rim, 1.5);
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // 30. TUẤN (SÁT THỦ NHỊ GIỚI) — Cosmic Spatial Rift, Constellation Arcs, Articulated Chains
    // -----------------------------------------------------------------------
    case "tuan_phase_slash": {
      const curR = safeR(maxR * (0.36 + 0.64 * easeOut), 22);
      const sweepDir = h.dir >= 0 ? 1 : -1;
      // Outer cosmic void tear fissure arcing along slash perimeter
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: curR * 1.02, startAngle: ang - 0.94, endAngle: ang + 0.94, width: 6.8 * (1 - f * 0.32), stars: 4, jag: 4.1, phase: t * 12 + f * 6, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      // Twin sculpted phase-tonfa crescent slashes
      for (const s of [-1, 1]) {
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * (s > 0 ? 0.94 : 0.72), startAngle: ang + s * 0.14 - 0.84, endAngle: ang + s * 0.14 + 0.84, thickness: (s > 0 ? 11.4 : 7.8) * (1 - f * 0.34), style: "plasma_cyan", primary: s > 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, dir: sweepDir * s, isMono });
      }
      // Snapping inner articulated cosmic chain following the strike arc
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: curR * 0.65, startAngle: ang - 0.88, endAngle: ang + 0.88, links: 7, linkSize: 3.3 * (1 - f * 0.24) + 0.7, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      // Dual leading dimensional starflares + faceted void shard
      drawStarFlare(ctx, Math.cos(ang) * curR * 0.96, Math.sin(ang) * curR * 0.96, 12.5 * (1 - f * 0.26), 3.2, 4, ang + f * 2.4, pal.highlight, sec, 1.3);
      drawStarFlare(ctx, Math.cos(ang - sweepDir * 0.42) * curR * 0.78, Math.sin(ang - sweepDir * 0.42) * curR * 0.78, 8.2 * (1 - f * 0.3), 2.2, 4, ang - f * 2.0, sec, pal.highlight, 1.0);
      drawFacetedShard(ctx, { x: Math.cos(ang) * curR * 0.82, y: Math.sin(ang) * curR * 0.82, size: 8.4 * (1 - f * 0.28), rot: ang, aspect: 1.7, shape: "shard", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      ctx.restore();
      return true;
    }
    case "tuan_c1_portal_cast": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 24);
      const isPull = h.portalMode === "pull";
      // Cosmic octagonal rift seal + inner galaxy constellation ring
      drawPolygonRing(ctx, 0, 0, curR * 0.98, 8, ang + f * (isPull ? -2.0 : 2.0), isPull ? pal.primary : sec, 3.0, colorWithAlpha(pal.shadow, 0.25 * (1 - f * 0.5)));
      drawPolygonRing(ctx, 0, 0, curR * 0.62, 4, -ang - f * 2.6, pal.highlight, 2.2);
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: curR * 0.84, startAngle: ang - 1.3, endAngle: ang + 1.3, width: 5.8 * (1 - f * 0.34), stars: 4, phase: t * 10, primary: pal.primary, secondary: sec, rim: pal.highlight, tiltY: 0.78, isMono });
      // Crossed articulated chains anchoring the portal gate
      for (const s of [-1, 1]) {
        const ca = ang + s * 0.78;
        drawArticulatedChainArc(ctx, { x1: -Math.cos(ca) * curR * 0.9, y1: -Math.sin(ca) * curR * 0.7, x2: Math.cos(ca) * curR * 0.9, y2: Math.sin(ca) * curR * 0.7, sag: s * 9, links: 6, linkSize: 3.3 * (1 - f * 0.25) + 0.7, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      }
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.5) * i;
        const from = isPull ? curR * 1.04 : curR * 0.24;
        const to = isPull ? curR * 0.20 : curR * 1.08;
        drawWindStreamRibbon(ctx, { x1: Math.cos(a) * from, y1: Math.sin(a) * from * 0.76, x2: Math.cos(a) * to, y2: Math.sin(a) * to * 0.76, color: isPull ? pal.primary : sec, coreColor: pal.highlight, width: 5.2 * (1 - f * 0.35), phase: t * 14 + i, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.36 * (1 - f * 0.25), 3.4, 4, ang + t * 2, pal.highlight, sec, 1.35);
      ctx.restore();
      return true;
    }
    case "tuan_c1_dim_double_slash": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 26);
      drawSegmentedArcs(ctx, 0, 0, curR * 1.04, 4, 0.34, ang + t * 4, sec, 2.6, 0.78);
      for (const s of [-1, 1]) {
        const sa = ang + s * 0.58;
        // Twin crossed cosmic spatial fissures slicing the plane
        drawCosmicRiftRibbon(ctx, { x1: -Math.cos(sa) * curR * 0.62, y1: -Math.sin(sa) * curR * 0.62, x2: Math.cos(sa) * curR * 1.06, y2: Math.sin(sa) * curR * 1.06, width: 6.8 * (1 - f * 0.32), stars: 4, jag: 4.5, phase: t * 14 + s * 2, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
        drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.98, startAngle: sa - 0.98, endAngle: sa + 0.98, thickness: 12.6 * (1 - f * 0.34), style: "plasma_cyan", primary: s > 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, progress: f, dir: s, isMono });
        drawArticulatedChainArc(ctx, { x1: -Math.cos(sa) * curR * 0.74, y1: -Math.sin(sa) * curR * 0.74, x2: Math.cos(sa) * curR * 1.02, y2: Math.sin(sa) * curR * 1.02, sag: s * 11, links: 7, linkSize: 3.8 * (1 - f * 0.26) + 0.7, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.48 * (1 - f * 0.24), 4.0, 4, ang + f, pal.highlight, sec, 1.5);
      ctx.restore();
      return true;
    }
    case "tuan_c2_dim_shift": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 28);
      drawPolygonRing(ctx, 0, 0, curR, 8, ang + f * 1.6, sec, 2.8, colorWithAlpha(pal.shadow, 0.28));
      drawPolygonRing(ctx, 0, 0, curR * 0.68, 4, -ang - f * 2.2, pal.primary, 2.0);
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: curR * 0.80, startAngle: ang - 1.55, endAngle: ang + 1.55, width: 6.2 * (1 - f * 0.3), stars: 4, phase: t * 10, primary: pal.primary, secondary: sec, rim: pal.highlight, tiltY: 0.82, isMono });
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.25) + (Math.PI * 0.5) * i;
        const px = Math.cos(a) * curR * 1.0;
        const py = Math.sin(a) * curR * 0.84;
        drawArticulatedChainArc(ctx, { x1: Math.cos(a) * curR * 0.22, y1: Math.sin(a) * curR * 0.18, x2: px, y2: py, links: 7, linkSize: 4.1 * (1 - f * 0.26) + 0.8, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
        drawStarFlare(ctx, px, py, 9.6 * (1 - f * 0.28), 2.6, 4, a, pal.highlight, sec, 1.1);
      }
      drawStarFlare(ctx, 0, 0, curR * 0.52 * (1 - f * 0.26), 4.4, 4, ang + f, pal.highlight, sec, 1.5);
      ctx.restore();
      return true;
    }
    case "tuan_c2_c3_launch_slash": {
      const curR = safeR(maxR * (0.34 + 0.66 * easeOut), 32);
      const liftY = -curR * 1.02 * Math.sin(Math.min(1, f * 1.35) * Math.PI * 0.5);
      drawCosmicRiftRibbon(ctx, { x1: -Math.cos(ang) * curR * 0.52, y1: -Math.sin(ang) * curR * 0.52, x2: Math.cos(ang) * curR * 0.96, y2: Math.sin(ang) * curR * 0.96, width: 7.8 * (1 - f * 0.32), stars: 4, jag: 4.8, phase: t * 14, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      drawWindStreamRibbon(ctx, { x1: -Math.cos(ang) * curR * 0.36, y1: -Math.sin(ang) * curR * 0.36, x2: Math.cos(ang) * curR * 0.76, y2: Math.sin(ang) * curR * 0.76, color: sec, coreColor: pal.highlight, width: 13.5 * (1 - f * 0.34), phase: t * 18, isMono });
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.24, height: curR * 1.2, progress: f, phase: t * 9, primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      // Ascending upward knockup cleave arc + twin coiled rising cosmic chains
      drawSculptedBladeSlash(ctx, { x: 0, y: liftY * 0.45, radius: curR * 1.02, startAngle: -Math.PI * 0.90, endAngle: -Math.PI * 0.10, thickness: 15.2 * (1 - f * 0.34), style: "plasma_cyan", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, progress: f, isMono });
      for (const s of [-1, 1]) {
        drawArticulatedChainArc(ctx, { x1: s * 18, y1: 12, x2: -s * 12, y2: liftY * 1.18, sag: s * 15, links: 8, linkSize: 4.2 * (1 - f * 0.25) + 0.8, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      }
      drawStarFlare(ctx, 0, liftY * 0.9, curR * 0.44 * (1 - f * 0.25), 4.0, 4, t * 3, pal.highlight, sec, 1.55);
      ctx.restore();
      return true;
    }
    case "tuan_c3_domain_cast": {
      const curR = safeR(maxR * (0.28 + 0.72 * easeOut), 42);
      ctx.save();
      ctx.scale(1, 0.74);
      drawPolygonRing(ctx, 0, 0, curR, 8, t * 1.8, sec, 3.4, colorWithAlpha(pal.primary, 0.20 * (1 - f * 0.4)));
      drawPolygonRing(ctx, 0, 0, curR * 0.74, 4, -t * 2.2, pal.highlight, 2.4);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.54, 4, 0.36, t * 3.1, pal.primary, 2.4, 1);
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: curR * 0.90, startAngle: ang - 1.25, endAngle: ang + 1.25, width: 6.8 * (1 - f * 0.34), stars: 4, phase: t * 8, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: curR * 0.90, startAngle: ang + Math.PI - 1.25, endAngle: ang + Math.PI + 1.25, width: 6.8 * (1 - f * 0.34), stars: 4, phase: t * 8 + 2, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.25) + (Math.PI * 0.5) * i + f * 0.35;
        const px = Math.cos(a) * curR * 0.98;
        const py = Math.sin(a) * curR * 0.73;
        drawArticulatedChainArc(ctx, { x1: Math.cos(a) * curR * 0.20, y1: Math.sin(a) * curR * 0.15, x2: px, y2: py, links: 9, linkSize: 4.4 * (1 - f * 0.25) + 0.8, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
        drawStarFlare(ctx, px, py, 11.2 * (1 - f * 0.25), 3.0, 4, a + t, pal.highlight, sec, 1.15);
      }
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.26, height: curR * 1.0, progress: f, phase: t * 8, primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      drawStarFlare(ctx, 0, 0, curR * 0.40 * (1 - f * 0.25), 4.8, 4, ang + t * 2, pal.highlight, sec, 1.55);
      ctx.restore();
      return true;
    }
    case "tuan_passive_revive": {
      const curR = safeR(maxR * (0.3 + 0.7 * easeOut), 38);
      drawPolygonRing(ctx, 0, 0, curR * 0.98, 8, t * 2.8, pal.highlight, 3.2);
      drawCosmicRiftRibbon(ctx, { x: 0, y: 0, radius: curR * 0.80, startAngle: t, endAngle: t + Math.PI * 1.5, width: 6.6 * (1 - f * 0.34), stars: 4, phase: t * 10, primary: pal.primary, secondary: sec, rim: pal.highlight, tiltY: 0.82, isMono });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + f * 1.2;
        const px = Math.cos(a) * curR * 0.98;
        const py = Math.sin(a) * curR * 0.78;
        drawArticulatedChainArc(ctx, { x1: 0, y1: 0, x2: px, y2: py, links: 7, linkSize: 4.0 * (1 - f * 0.25) + 0.8, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
        drawFacetedShard(ctx, { x: px * 0.92, y: py * 0.92, size: 8.8 * (1 - f * 0.3), rot: a, shape: "crystal", primary: i % 2 === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      drawEnergyVortexPillar(ctx, { x: 0, y: 0, radius: curR * 0.26, height: curR * 1.18, progress: f, phase: t * 8, primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      ctx.restore();
      return true;
    }

    // -----------------------------------------------------------------------
    // SHARED SYSTEM UTILITIES
    // -----------------------------------------------------------------------
    case "shield_burst":
    case "levelup_halo": {
      const curR = safeR(maxR * (0.38 + 0.62 * easeOut), 20);
      drawSegmentedArcs(ctx, 0, 0, curR, 6, 0.28, t * 4, pal.primary, 3.2, 0.72);
      drawStarFlare(ctx, 0, 0, curR * 0.45, 5, 4, t * 3, pal.highlight, sec, 1.4);
      ctx.restore();
      return true;
    }

    default:
      ctx.restore();
      return false;
  }
}

// ============================================================================
// STAGE 3A: BESPOKE PER-HERO x SKILL IMPACT SIGNATURES (ALL 24 HEROES)
// ============================================================================
export function drawHeroImpactSignature(ctx, b, f, isMono = false) {
  if (!b || !b.heroId) return false;
  const prof = HERO_SKILL_VFX_PROFILES[b.heroId];
  if (!prof) return false;

  const pal = resolvePalette(b.color || prof.primary, prof.highlight, prof.shadow, prof.rim, isMono);
  const sec = isMono ? "#1E293B" : prof.secondary;
  const maxR = safeR(b.maxRadius, 36);
  const curR = safeR(maxR * (0.28 + 0.72 * Math.sin(clamp(f, 0, 1) * Math.PI * 0.5)), 8);
  const fade = clamp(1 - f, 0, 1);
  const ang = safeNum(b.angle, 0);
  const skillIdx = Number(b.skillIdx || 0);
  const isC1 = skillIdx === 1;
  const isC2 = skillIdx === 2;
  const isUlt = skillIdx >= 3;
  const scale = isUlt ? 1.24 : isC2 ? 1.12 : 1.0;

  ctx.save();
  ctx.globalAlpha *= clamp(fade * 1.15, 0, 1);

  // Dark contrast backing + localized light pool (zero strobe flash)
  drawGroundLightPool(ctx, { x: 0, y: 0, radius: curR * 1.15 * scale, color: isC2 ? sec : pal.primary, secondaryColor: pal.highlight, alpha: 0.18 * fade, tiltY: 0.78, isMono });
  ctx.beginPath();
  ctx.arc(0, 0, safeR(curR * 0.62 * scale, 4), 0, Math.PI * 2);
  ctx.strokeStyle = colorWithAlpha("#020617", 0.45 * fade);
  ctx.lineWidth = 3.2;
  ctx.stroke();

  const skinId = b.skinId || "default";

  switch (b.heroId) {
    case "dung": {
      if (skinId === "dung_christmas") {
        drawSnowflakeCrystal(ctx, { x: 0, y: 0, radius: curR * 0.82 * fade, rot: ang + f * 2.5, primary: "#FFFFFF", secondary: "#38BDF8", isMono });
        drawSegmentedArcs(ctx, 0, 0, curR * 0.92, 4, 0.35, -f * 3, isMono ? "#020617" : "#EF4444", 2.6, 0.78);
        if (isC2 || isUlt) {
          drawChristmasBell(ctx, { x: Math.cos(ang) * curR * 0.7, y: Math.sin(ang) * curR * 0.7, size: 7.2 * fade, rot: Math.sin(f * 16) * 0.3, isMono });
        }
        break;
      }
      if (isC2) {
        drawPolygonRing(ctx, 0, 0, curR * 0.78, 6, ang + f * 1.8, sec, 2.2);
      } else {
        for (let i = -1; i <= 1; i += 2) {
          drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * scale, startAngle: ang + i * 0.45 - 0.55, endAngle: ang + i * 0.45 + 0.55, thickness: 8.5 * fade, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
        }
      }
      for (let i = 0; i < (isUlt ? 4 : 3); i++) {
        const a = ang + (i - 1) * 1.35 + f * 0.9;
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * curR * scale, y2: Math.sin(a) * curR * scale, color: i === 0 ? pal.primary : sec, coreColor: pal.highlight, width: 2.4, seed: (b.x || 0) + i * 17, isMono });
      }
      break;
    }
    case "tin": {
      if (skinId === "tin_christmas") {
        const gifts = isC2 ? 4 : 3;
        for (let i = 0; i < gifts; i++) {
          const a = ang + (Math.PI * 2 * i) / gifts + f * 1.2;
          drawChristmasGiftBox(ctx, { x: Math.cos(a) * curR * 0.74 * scale, y: Math.sin(a) * curR * 0.74 * scale, size: 6.4 * scale * fade, rot: a * 0.5, boxColor: i % 2 === 0 ? "#DC2626" : "#059669", lidColor: i % 2 === 0 ? "#EF4444" : "#10B981", isMono });
        }
        drawBethlehemStar(ctx, 0, 0, curR * 0.78 * fade, 3.2, ang + f, "#FEF08A", "#EF4444", 1.3, isMono);
        break;
      }
      const shards = isC2 ? 5 : 4;
      for (let i = 0; i < shards; i++) {
        const a = ang + (Math.PI * 2 * i) / shards + (isC1 ? 0 : f * 0.8);
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.76 * scale, y: Math.sin(a) * curR * 0.76 * scale, size: 7.5 * scale * fade, rot: a + Math.PI * 0.5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      if (isC1 || isUlt) {
        ctx.save();
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(-curR * scale, 0);
        ctx.lineTo(0, -4.5 * fade);
        ctx.lineTo(curR * scale, 0);
        ctx.lineTo(0, 4.5 * fade);
        ctx.closePath();
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case "kin": {
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * (isC2 ? 0.52 : 0.25);
        drawWindStreamRibbon(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * curR * 1.15 * scale, y2: Math.sin(a) * curR * 1.15 * scale, color: i === 0 ? sec : pal.primary, coreColor: pal.highlight, width: 4.5 * fade, phase: f * 14 + i, isMono });
      }
      if (isC2 || isUlt) drawSegmentedArcs(ctx, 0, 0, curR * 0.75 * scale, 3, 0.5, ang + f * 3, pal.primary, 2.4);
      break;
    }
    case "trung": {
      drawPolygonRing(ctx, 0, 0, curR * 0.8 * scale, isC1 ? 3 : 6, ang + f * 1.5, pal.primary, 2.2);
      drawStarFlare(ctx, 0, 0, curR * 0.65 * scale, curR * 0.16 * scale, 4, -ang, pal.highlight, sec, 1.3);
      break;
    }
    case "eohyen": {
      drawPolygonRing(ctx, 0, 0, curR * 0.78 * scale, 6, ang + f * 0.6, pal.rim, 2.0);
      for (let i = 0; i < (isC2 ? 6 : 4); i++) {
        const a = ang + (Math.PI * 2 * i) / (isC2 ? 6 : 4);
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.74 * scale, y: Math.sin(a) * curR * 0.74 * scale, size: 7.5 * scale * fade, rot: a + Math.PI * 0.5, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "longhoi": {
      const flames = isUlt ? 7 : isC2 ? 5 : 3;
      for (let i = 0; i < flames; i++) {
        const a = isC1 ? ang + (i - 1) * 0.42 : (Math.PI * 2 * i) / flames + f * 1.1;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.72 * scale, y: Math.sin(a) * curR * 0.72 * scale, rot: a, length: 13 * scale * fade, width: 5.5, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      break;
    }
    case "duccong": {
      drawSegmentedArcs(ctx, 0, 0, curR * 0.82 * scale, 3, 0.35, ang + f * 3.5, pal.primary, 2.4, 0.62);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.54 * scale, 2, 0.6, -ang - f * 4.5, sec, 2.0, 0.62);
      drawStarFlare(ctx, 0, 0, curR * 0.42 * scale, 3, 4, f * 3, pal.highlight, sec, 1.2);
      break;
    }
    case "gau":
    case "ducanh": {
      for (let i = 0; i < (isC2 ? 6 : 4); i++) {
        const a = ang + (i - 1.5) * (isC1 ? 0.55 : 1.05);
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.8 * scale, y: Math.sin(a) * curR * 0.8 * scale, size: 8.5 * scale * fade, rot: a + f * 5, shape: isC2 && b.heroId === "ducanh" ? "plate" : "rock", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.85 * scale, isC2 ? 8 : 4, 0.3, ang, sec, 2.8);
      break;
    }
    case "bao":
    case "phong": {
      const cuts = isC2 ? 3 : 2;
      for (let i = 0; i < cuts; i++) {
        const a = ang + (i - (cuts - 1) * 0.5) * 0.72;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-curR * 0.95 * scale, 0);
        ctx.lineTo(0, -4.8 * fade);
        ctx.lineTo(curR * 0.95 * scale, 0);
        ctx.lineTo(0, 4.8 * fade);
        ctx.closePath();
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.strokeStyle = i % 2 === 0 ? pal.primary : sec;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
      if (isC2 && b.heroId === "bao") {
        drawVolumetricSmokeLobe(ctx, { x: 0, y: -6 * f, radius: curR * 0.46, primary: pal.primary, shadow: pal.shadow, highlight: pal.rim, isMono });
      }
      break;
    }
    case "bach": {
      // Twin-gale X shuriken fracture impact + cyan-magenta razor petals
      const cuts = isUlt ? 4 : 2;
      for (let i = 0; i < cuts; i++) {
        const a = ang + 0.52 + (Math.PI * i) / cuts;
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-curR * 0.96 * scale, 0);
        ctx.lineTo(0, -4.6 * fade);
        ctx.lineTo(curR * 0.96 * scale, 0);
        ctx.lineTo(0, 4.6 * fade);
        ctx.closePath();
        ctx.fillStyle = pal.highlight;
        ctx.fill();
        ctx.strokeStyle = i % 2 === 0 ? pal.primary : sec;
        ctx.lineWidth = 1.9;
        ctx.stroke();
        ctx.restore();
      }
      drawSegmentedArcs(ctx, 0, 0, curR * 0.8 * scale, 4, 0.36, ang + f * 3.5, sec, 2.2, 0.74);
      break;
    }
    case "danh": {
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.88 * scale, startAngle: ang - 1.05, endAngle: ang + 1.05, thickness: 11 * scale * fade, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.5;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.85 * scale, y: Math.sin(a) * curR * 0.85 * scale, size: 7.5 * fade, rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "thai": {
      drawSculptedBladeSlash(ctx, { x: 0, y: 0, radius: curR * 0.9 * scale, startAngle: ang - 1.2, endAngle: ang + 1.2, thickness: 12 * scale * fade, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, progress: f, isMono });
      drawSegmentedArcs(ctx, 0, 0, curR * 0.96 * scale, 6, 0.24, ang + f * 2.2, sec, 2.6, 0.72);
      for (let i = 0; i < 4; i++) {
        const a = ang + (Math.PI * 0.5) * i + f;
        drawFacetedShard(ctx, { x: Math.cos(a) * curR * 0.88 * scale, y: Math.sin(a) * curR * 0.88 * scale, size: 8 * fade, rot: a, shape: "plate", primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "luan": {
      drawPolygonRing(ctx, 0, 0, curR * 0.75 * scale, 3, ang + f * 2, pal.primary, 2.4);
      drawPolygonRing(ctx, 0, 0, curR * 0.62 * scale, 3, -ang - f * 2 + Math.PI, sec, 1.8);
      break;
    }
    case "taidu": {
      drawPolygonRing(ctx, 0, 0, curR * 0.72 * scale, 6, ang, pal.primary, 2.2);
      for (let i = -1; i <= 1; i += 2) {
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(ang + i * 0.5) * curR * scale, y2: Math.sin(ang + i * 0.5) * curR * scale, color: sec, coreColor: pal.highlight, width: 2.2, seed: (b.x || 1) + i * 9, isMono });
      }
      break;
    }
    case "khair": {
      // Precision emerald-gold sniper reticle lock + double rail shockwave
      drawPolygonRing(ctx, 0, 0, curR * 0.78 * scale, 6, ang + f * 0.8, pal.primary, 2.3);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.96 * scale, 2, 0.56, ang - 0.5, sec, 2.2, 0.82);
      for (let i = -1; i <= 1; i += 2) {
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(ang + i * 0.38) * curR * 1.05 * scale, y2: Math.sin(ang + i * 0.38) * curR * 1.05 * scale, color: sec, coreColor: pal.highlight, width: 2.2, seed: (b.x || 1) + i * 11, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.56 * scale, 2.6, 4, ang, pal.highlight, sec, 1.3);
      break;
    }
    case "nguyen": {
      for (let i = 0; i < (isC2 ? 6 : 4); i++) {
        const a = (Math.PI * 2 * i) / (isC2 ? 6 : 4) + f * 0.9;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.7 * scale, y: Math.sin(a) * curR * 0.7 * scale, rot: a, length: 11 * scale * fade, width: 4.8, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      break;
    }
    case "duy": {
      drawStarFlare(ctx, 0, 0, curR * 0.82 * scale, curR * 0.25 * scale, 4, ang + f * 5, pal.primary, pal.highlight, 1.5);
      drawFacetedShard(ctx, { x: Math.cos(ang + 0.6) * curR * 0.6, y: Math.sin(ang + 0.6) * curR * 0.6, size: 7 * fade, rot: f * 6, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      break;
    }
    case "dang": {
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.28;
        drawWindStreamRibbon(ctx, { x1: -curR * 0.2, y1: i * 6, x2: Math.cos(a) * curR * 0.95 * scale, y2: Math.sin(a) * curR * 0.95 * scale, color: isC2 ? "#1E293B" : pal.primary, coreColor: sec, width: 5 * fade, phase: f * 12, isMono });
      }
      break;
    }
    case "thien": {
      drawPolygonRing(ctx, 0, 0, curR * 0.76 * scale, isC2 ? 12 : 4, ang + f * 2, pal.primary, 2.0);
      drawStarFlare(ctx, 0, 0, curR * 0.84 * scale, 3.5, 4, ang, pal.highlight, sec, 1.4);
      break;
    }
    case "thanh":
    case "nhi": {
      for (let i = 0; i < (isC2 ? 6 : 4); i++) {
        const a = (Math.PI * 2 * i) / (isC2 ? 6 : 4) + f * 1.1;
        drawViscousDroplet(ctx, { x: Math.cos(a) * curR * 0.74 * scale, y: Math.sin(a) * curR * 0.74 * scale, rot: a, length: 11 * scale * fade, width: 5, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      break;
    }
    case "minh": {
      drawPolygonRing(ctx, 0, 0, curR * 0.78 * scale, 4, ang, pal.primary, 2.4);
      drawSegmentedArcs(ctx, 0, 0, curR * 0.92 * scale, 2, 0.55, ang + Math.PI * 0.5, sec, 2.6);
      break;
    }
    case "uyen": {
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: curR * 0.88 * scale, startAngle: ang - 1.1 + f * 1.8, endAngle: ang + 1.1 + f * 1.8, phase: f * 12, strands: 3, notes: 2, primary: pal.primary, secondary: sec, shadow: pal.shadow, tiltY: 0.84, isMono });
      drawSegmentedArcs(ctx, 0, 0, curR * 0.56 * scale, 2, 0.62, -ang - f * 2.2, sec, 2.0, 0.8);
      drawStarFlare(ctx, 0, 0, curR * 0.68 * scale, 2.8, 4, ang + f, sec, pal.highlight, 1.35);
      break;
    }
    case "hau": {
      drawArticulatedChainArc(ctx, { x: 0, y: 0, radius: curR * 0.82 * scale, startAngle: ang - 1.4 + f * 1.2, endAngle: ang + 1.4 + f * 1.2, links: 6, linkSize: 3.6, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      for (let i = -1; i <= 1; i += 2) {
        const ba = ang + i * 0.58;
        drawWindStreamRibbon(ctx, { x1: -Math.cos(ba) * curR * 0.45, y1: -Math.sin(ba) * curR * 0.45, x2: Math.cos(ba) * curR * 0.96 * scale, y2: Math.sin(ba) * curR * 0.96 * scale, color: i > 0 ? pal.primary : sec, coreColor: pal.highlight, width: 5.6 * fade, phase: f * 12, isMono });
      }
      drawFacetedShard(ctx, { x: Math.cos(ang) * curR * 0.72 * scale, y: Math.sin(ang) * curR * 0.72 * scale, size: 7.8 * fade, rot: ang + Math.PI * 0.5, shape: "shard", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      break;
    }
    case "lam": {
      drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: curR * 0.78 * scale, startAngle: ang - 1.2 + f * 1.6, endAngle: ang + 1.2 + f * 1.6, thickness: 7.5 * fade, progress: f, primary: pal.primary, rim: sec, inkColor: "#090D16", isMono });
      drawFacetedShard(ctx, { x: Math.cos(ang + 0.6) * curR * 0.68 * scale, y: Math.sin(ang + 0.6) * curR * 0.68 * scale, size: 7.5 * fade, rot: ang + f * 3, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      drawStarFlare(ctx, 0, 0, curR * 0.74 * scale, 3.0, 5, -ang, sec, pal.highlight, 1.3);
      break;
    }
    case "sany": {
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: curR * 0.88 * scale, petals: 6, rot: ang + f * 2.2, tiltY: 0.85, petalLength: curR * 0.34, petalWidth: curR * 0.14, primary: pal.primary, secondary: sec, isMono });
      drawStainedGlassButterfly(ctx, { x: Math.cos(ang) * curR * 0.54 * scale, y: Math.sin(ang) * curR * 0.54 * scale, size: 8.2 * fade, rot: ang, flap: f * 14, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      drawStarFlare(ctx, 0, 0, curR * 0.52 * scale, 2.8, 4, -ang, sec, pal.highlight, 1.3);
      break;
    }
    case "nhat": {
      drawSolarEclipseHalo(ctx, { x: 0, y: 0, radius: curR * 0.78 * scale, rot: ang + f * 2.2, tiltY: 0.84, flares: 4, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (const s of [-1, 1]) {
        const sa = ang + s * (Math.PI / 6);
        drawSolarLanceStreak(ctx, { x: 0, y: 0, angle: sa, length: curR * 0.96 * scale, width: 7.2 * fade, primary: s > 0 ? sec : pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      drawStarFlare(ctx, 0, 0, curR * 0.78 * scale, 3.0, 4, ang + f * 2, pal.highlight, pal.rim, 1.35);
      break;
    }
    case "tuan": {
      drawCosmicRiftRibbon(ctx, { x1: -Math.cos(ang - 0.65) * curR * 0.72 * scale, y1: -Math.sin(ang - 0.65) * curR * 0.72 * scale, x2: Math.cos(ang - 0.65) * curR * 0.86 * scale, y2: Math.sin(ang - 0.65) * curR * 0.86 * scale, width: 5.0 * fade, stars: 2, phase: f * 8, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      drawPolygonRing(ctx, 0, 0, curR * 0.78 * scale, 8, ang + f * 1.6, sec, 2.2);
      drawArticulatedChainArc(ctx, { x1: -Math.cos(ang + 0.7) * curR * 0.72 * scale, y1: -Math.sin(ang + 0.7) * curR * 0.72 * scale, x2: Math.cos(ang + 0.7) * curR * 0.88 * scale, y2: Math.sin(ang + 0.7) * curR * 0.88 * scale, links: 5, linkSize: 3.4, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      drawFacetedShard(ctx, { x: Math.cos(ang) * curR * 0.7 * scale, y: Math.sin(ang) * curR * 0.7 * scale, size: 7.8 * fade, rot: ang, aspect: 1.6, shape: "shard", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      drawStarFlare(ctx, 0, 0, curR * 0.42 * scale * fade, 2.2, 4, ang + f * 2, pal.highlight, sec, 1.15);
      break;
    }
    default: {
      drawStarFlare(ctx, 0, 0, curR * 0.85 * scale, curR * 0.2 * scale, 4, ang + f, pal.highlight, pal.primary, 1.5);
      break;
    }
  }

  ctx.restore();
  return true;
}

// ============================================================================
// STAGE 3B: TARGET HIT REACTION OVERLAY ON STRUCK ENEMY
// ============================================================================
export function drawEnemyHitReaction(ctx, react, elapsedTime, isMono = false) {
  if (!react) return;
  const maxLife = Math.max(0.06, safeNum(react.maxLife, 0.24));
  const f = clamp(safeNum(react.life, 0) / maxLife, 0, 1);
  if (f >= 1) return;

  const prof = HERO_SKILL_VFX_PROFILES[react.heroId] || HERO_SKILL_VFX_PROFILES.eohyen;
  const pal = resolvePalette(react.color || prof.primary, prof.highlight, prof.shadow, prof.rim, isMono);
  const sec = isMono ? "#1E293B" : prof.secondary;
  const x = safeCoord(react.x, 0);
  const y = safeCoord(react.y, 0);
  const rad = safeR(react.radius, 18);
  const ang = safeNum(react.angle, 0);
  const fade = clamp(1 - f, 0, 1);

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= fade * 0.92;

  switch (prof.element) {
    case "frost":
    case "void_prism":
      drawPolygonRing(ctx, 0, 0, rad * (0.95 + f * 0.32), 6, ang + f * 0.8, pal.highlight, 2.1);
      drawFacetedShard(ctx, { x: Math.cos(ang) * rad * 0.7, y: Math.sin(ang) * rad * 0.7, size: 8 * fade, rot: ang, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      break;
    case "lightning":
    case "mecha_emp":
      drawBranchingArc(ctx, { x1: -rad * 0.85, y1: -rad * 0.4, x2: rad * 0.85, y2: rad * 0.4, color: pal.primary, coreColor: pal.highlight, width: 2.4, seed: elapsedTime * 30 + x, isMono });
      break;
    case "emerald_rail":
      drawPolygonRing(ctx, 0, 0, rad * (0.85 + f * 0.28), 6, ang + f * 0.8, sec, 1.9);
      drawBranchingArc(ctx, { x1: -Math.cos(ang) * rad * 0.85, y1: -Math.sin(ang) * rad * 0.85, x2: Math.cos(ang) * rad * 0.95, y2: Math.sin(ang) * rad * 0.95, color: pal.primary, coreColor: pal.highlight, width: 2.4, seed: elapsedTime * 30 + x, isMono });
      break;
    case "fox_fire":
    case "dragon_fire":
    case "molten_anvil":
      drawVolumetricSmokeLobe(ctx, { x: Math.cos(ang) * 4, y: -rad * 0.4 - f * 12, radius: rad * 0.45 * fade, primary: pal.primary, shadow: pal.shadow, highlight: pal.highlight, isMono });
      drawStarFlare(ctx, 0, -4, rad * 0.7 * fade, 3, 4, ang, pal.highlight, pal.primary, 1.3);
      break;
    case "iron_quake":
    case "tiger_steel":
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.55;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * (0.65 + f * 0.45), y: Math.sin(a) * rad * (0.65 + f * 0.45), size: 7.5 * fade, rot: a + f * 3, shape: "rock", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    case "gladiator_gold":
      drawSegmentedArcs(ctx, 0, 0, rad * (0.9 + f * 0.3), 4, 0.45, ang + f * 1.4, pal.primary, 2.2, 0.78);
      for (let i = -1; i <= 1; i += 2) {
        const a = ang + i * 0.58;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * (0.65 + f * 0.4), y: Math.sin(a) * rad * (0.65 + f * 0.4), size: 7.5 * fade, rot: a, shape: "plate", primary: i > 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    case "alchemy_toxin":
    case "abyss_serpent":
    case "sanctuary_flora":
      for (let i = 0; i < 3; i++) {
        const a = ang + (i - 1) * 0.9;
        drawViscousDroplet(ctx, { x: Math.cos(a) * rad * (0.65 + f * 0.4), y: Math.sin(a) * rad * (0.65 + f * 0.4), rot: a, length: 9 * fade, width: 4.5, primary: i === 1 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      break;
    case "astral_harmony":
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: rad * (0.85 + f * 0.32), startAngle: ang - 1.1 + f * 2, endAngle: ang + 1.1 + f * 2, phase: f * 12, strands: 2, notes: 1, primary: pal.primary, secondary: sec, shadow: pal.shadow, tiltY: 0.82, isMono });
      drawStarFlare(ctx, 0, 0, rad * 0.58 * fade, 2.5, 4, ang, sec, pal.highlight, 1.2);
      break;
    case "chain_vital":
      drawArticulatedChainArc(ctx, { x1: -Math.cos(ang) * rad * 0.75, y1: -Math.sin(ang) * rad * 0.75, x2: Math.cos(ang) * rad * 0.95, y2: Math.sin(ang) * rad * 0.95, links: 5, linkSize: 3.4 * fade + 0.8, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      drawWindStreamRibbon(ctx, { x1: -Math.cos(ang) * rad * 0.6, y1: -Math.sin(ang) * rad * 0.6, x2: Math.cos(ang) * rad * 0.9, y2: Math.sin(ang) * rad * 0.9, color: pal.primary, coreColor: pal.highlight, width: 4.5 * fade, phase: elapsedTime * 16, isMono });
      break;
    case "calligraphy_seal":
      drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: rad * (0.86 + f * 0.25), startAngle: ang - 1.0, endAngle: ang + 1.0, thickness: 6.5 * fade, progress: f, primary: pal.primary, rim: sec, inkColor: "#090D16", isMono });
      drawFacetedShard(ctx, { x: Math.cos(ang) * rad * 0.55, y: Math.sin(ang) * rad * 0.55, size: 7.2 * fade, rot: ang, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      break;
    case "mesmer_lotus":
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: rad * (0.9 + f * 0.3), petals: 6, rot: ang + f * 2.4, tiltY: 0.84, petalLength: rad * 0.36, petalWidth: rad * 0.15, primary: pal.primary, secondary: sec, isMono });
      drawStainedGlassButterfly(ctx, { x: Math.cos(ang) * rad * 0.45, y: Math.sin(ang) * rad * 0.45, size: 7.5 * fade, rot: ang, flap: elapsedTime * 16, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      break;
    case "solar_javelin":
      for (const s of [-1, 1]) {
        const sa = ang + s * (Math.PI / 6);
        drawSolarLanceStreak(ctx, { x: -Math.cos(sa) * rad * 0.35, y: -Math.sin(sa) * rad * 0.35, angle: sa, length: rad * 1.25, width: 5.8 * fade + 1.2, primary: s > 0 ? sec : pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      drawStarFlare(ctx, 0, 0, rad * 0.58 * fade, 2.4, 4, ang, pal.highlight, pal.rim, 1.25);
      break;
    case "second_realm_chain":
      drawCosmicRiftRibbon(ctx, { x1: -Math.cos(ang - 0.5) * rad * 0.8, y1: -Math.sin(ang - 0.5) * rad * 0.8, x2: Math.cos(ang - 0.5) * rad * 0.94, y2: Math.sin(ang - 0.5) * rad * 0.94, width: 4.4 * fade + 0.6, stars: 2, phase: elapsedTime * 10, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      drawPolygonRing(ctx, 0, 0, rad * (0.88 + f * 0.28), 8, ang + f * 1.2, sec, 2.0);
      drawArticulatedChainArc(ctx, { x1: -Math.cos(ang) * rad * 0.75, y1: -Math.sin(ang) * rad * 0.75, x2: Math.cos(ang) * rad * 0.92, y2: Math.sin(ang) * rad * 0.92, links: 5, linkSize: 3.2 * fade + 0.7, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      drawFacetedShard(ctx, { x: Math.cos(ang) * rad * 0.6, y: Math.sin(ang) * rad * 0.6, size: 7.2 * fade, rot: ang, shape: "shard", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      drawStarFlare(ctx, 0, 0, rad * 0.45 * fade, 2.0, 4, ang + f * 2, pal.highlight, sec, 1.05);
      break;
    default:
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-rad * 1.15, 0);
      ctx.lineTo(0, -3.5 * fade);
      ctx.lineTo(rad * 1.15, 0);
      ctx.lineTo(0, 3.5 * fade);
      ctx.closePath();
      ctx.fillStyle = pal.highlight;
      ctx.fill();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      break;
  }

  ctx.restore();
}

// ============================================================================
// STAGE 4: PERSISTENT ~5s GROUND AFTERMATH DECALS (heroSkillDecals)
// Layered cooling fade: Phase A hot core (0..0.24) -> Phase B drift (0.15..0.85) -> Phase C ground stain (0..1)
// ============================================================================
export function drawHeroGroundDecal(ctx, d, elapsedTime, isMono = false) {
  if (!d) return;
  const maxLife = Math.max(0.25, safeNum(d.maxLife, 5.0));
  const f = clamp(safeNum(d.life, 0) / maxLife, 0, 1);
  if (f >= 1) return;

  const prof = HERO_SKILL_VFX_PROFILES[d.heroId] || HERO_SKILL_VFX_PROFILES.eohyen;
  const pal = resolvePalette(d.color || prof.primary, prof.highlight, prof.shadow, d.secondaryColor || prof.rim, isMono);
  const sec = isMono ? "#1E293B" : (d.secondaryColor || prof.secondary);
  const x = safeCoord(d.x, 0);
  const y = safeCoord(d.y, 0);
  const rad = safeR(d.radius, 44);
  const ang = safeNum(d.angle, 0);
  // Crisp entry (0..0.06), steady visible scar (~3s), gentle layered cooling dissolve (~2s)
  const envFade = f < 0.06 ? f / 0.06 : f < 0.52 ? 1 - (f - 0.06) * 0.35 : Math.pow(clamp((1 - f) / 0.48, 0, 1), 1.15) * 0.84;
  const alpha = clamp(envFade * clamp(safeNum(d.alpha, 0.82), 0.1, 1), 0, 1);
  if (alpha <= 0.01) return;

  const coreHot = clamp(1 - f / 0.32, 0, 1);
  const motif = d.motif || prof.element;

  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= alpha;

  switch (motif) {
    case "molten_tread":
    case "molten_anvil": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      ctx.fillStyle = isMono ? "rgba(15,23,42,0.52)" : "rgba(22, 10, 4, 0.58)";
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.9, rad * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colorWithAlpha(pal.primary, 0.42 + 0.48 * coreHot);
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-rad * 0.65, -rad * 0.18);
      ctx.lineTo(rad * 0.65, -rad * 0.18);
      ctx.moveTo(-rad * 0.65, rad * 0.18);
      ctx.lineTo(rad * 0.65, rad * 0.18);
      ctx.stroke();
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "ember", isMono });
      break;
    }
    case "iron_quake":
    case "gladiator_gold": {
      drawImpactCraterDecal(ctx, { x: 0, y: 0, radius: rad, alpha: alpha * 0.9, tiltY: 0.7, seed: d.seed || x, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "rock", isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.8, progress: f, seed: d.seed || y, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "frost": {
      ctx.save();
      ctx.scale(1, 0.68);
      drawPolygonRing(ctx, 0, 0, rad * 0.9, 6, ang, colorWithAlpha(pal.primary, 0.4 + 0.4 * coreHot), 2.3, colorWithAlpha(pal.shadow, 0.36));
      for (let i = 0; i < 6; i++) {
        const a = ang + (Math.PI * 2 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * rad * 0.88, Math.sin(a) * rad * 0.88);
        ctx.strokeStyle = colorWithAlpha(pal.highlight, 0.32 + 0.38 * coreHot);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: pal.highlight, kind: "frost", isMono });
      break;
    }
    case "fox_fire": {
      drawImpactCraterDecal(ctx, { x: 0, y: 0, radius: rad, alpha: alpha * 0.84, tiltY: 0.68, seed: d.seed || x, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "crystal", isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.9, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "ember", isMono });
      break;
    }
    case "dragon_fire":
    case "arcane_meteor": {
      drawImpactCraterDecal(ctx, { x: 0, y: 0, radius: rad, alpha: alpha * 0.9, tiltY: 0.68, seed: d.seed || x, primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, debrisShape: "rock", isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.95, progress: f, seed: d.seed || y, primary: pal.primary, secondary: sec, kind: "ember", isMono });
      break;
    }
    case "lightning":
    case "mecha_emp":
    case "emerald_rail": {
      ctx.save();
      ctx.scale(1, 0.68);
      ctx.fillStyle = "rgba(4, 9, 20, 0.5)";
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < (motif === "mecha_emp" ? 6 : 4); i++) {
        const a = ang + (Math.PI * 2 * i) / (motif === "mecha_emp" ? 6 : 4) + 0.3;
        drawBranchingArc(ctx, { x1: 0, y1: 0, x2: Math.cos(a) * rad * 0.9, y2: Math.sin(a) * rad * 0.9, color: i % 2 === 0 ? pal.primary : sec, coreColor: pal.highlight, width: 1.8 * (0.55 + 0.45 * coreHot), seed: (d.seed || 1) + i * 7, isMono });
      }
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "alchemy_toxin":
    case "abyss_serpent": {
      ctx.save();
      ctx.scale(1, 0.68);
      const puddle = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad);
      puddle.addColorStop(0, colorWithAlpha(sec, 0.3 + 0.25 * coreHot));
      puddle.addColorStop(0.65, colorWithAlpha(pal.primary, 0.34));
      puddle.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = puddle;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.8, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spore", isMono });
      break;
    }
    case "blood_rift":
    case "void_prism":
    case "shadow_blade":
    case "reaper_dual": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      ctx.beginPath();
      ctx.moveTo(-rad, 0);
      ctx.lineTo(0, -7.2);
      ctx.lineTo(rad, 0);
      ctx.lineTo(0, 7.2);
      ctx.closePath();
      ctx.fillStyle = isMono ? "rgba(0,0,0,0.7)" : "rgba(6, 6, 16, 0.72)";
      ctx.fill();
      ctx.strokeStyle = colorWithAlpha(pal.primary, 0.5 + 0.4 * coreHot);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "void", isMono });
      break;
    }
    case "wind_phantom":
    case "gale": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      drawSegmentedArcs(ctx, 0, 0, rad * 0.78, 3, 0.45, f * 0.8, colorWithAlpha(pal.primary, 0.55), 2.0);
      ctx.beginPath();
      ctx.moveTo(-rad * 0.9, 0);
      ctx.lineTo(rad * 0.9, 0);
      ctx.strokeStyle = colorWithAlpha(sec, 0.65);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || y, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "sanctuary_flora": {
      ctx.save();
      ctx.scale(1, 0.68);
      drawPolygonRing(ctx, 0, 0, rad * 0.82, 6, ang, colorWithAlpha(pal.primary, 0.52), 2.0, colorWithAlpha(pal.shadow, 0.24));
      for (let i = 0; i < 6; i++) {
        const a = ang + (Math.PI * 2 * i) / 6;
        drawViscousDroplet(ctx, { x: Math.cos(a) * rad * 0.52, y: Math.sin(a) * rad * 0.52, rot: a, length: rad * 0.34, width: rad * 0.12, primary: i % 2 === 0 ? pal.primary : sec, highlight: pal.highlight, shadow: pal.shadow, isMono });
      }
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.8, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spore", isMono });
      break;
    }
    case "tiger_steel": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      for (let c = -1; c <= 1; c++) {
        ctx.beginPath();
        ctx.moveTo(-rad * 0.82, c * 8);
        ctx.lineTo(rad * 0.82, c * 8);
        ctx.strokeStyle = "#09090B";
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.strokeStyle = colorWithAlpha(c === 0 ? sec : pal.primary, 0.78);
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case "fate_harp": {
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: rad * 0.86, startAngle: ang - 1.5, endAngle: ang + 1.5, phase: safeNum(elapsedTime, 0) * 3, strands: 3, notes: 2, primary: pal.primary, secondary: sec, shadow: pal.shadow, tiltY: 0.68, isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spore", isMono });
      break;
    }
    case "crescent_kusarigama": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      drawArticulatedChainArc(ctx, { x1: -rad * 0.75, y1: rad * 0.36, x2: rad * 0.75, y2: -rad * 0.36, links: 7, linkSize: 3.6, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      drawArticulatedChainArc(ctx, { x1: -rad * 0.75, y1: -rad * 0.36, x2: rad * 0.75, y2: rad * 0.36, links: 7, linkSize: 3.6, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || y, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "ink_constellation": {
      drawBaguaTrigramRing(ctx, { x: 0, y: 0, radius: rad * 0.88, rot: ang, tiltY: 0.7, primary: pal.primary, rim: sec, shadow: pal.shadow, isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "hypnotic_lotus_oath":
    case "mesmer_lotus": {
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: rad * 0.88, petals: 6, rot: ang + safeNum(elapsedTime, 0) * 0.4, tiltY: 0.7, petalLength: rad * 0.32, petalWidth: rad * 0.14, primary: pal.primary, secondary: sec, isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.86, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spore", isMono });
      break;
    }
    case "sunburst_lance":
    case "solar_javelin": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      drawSolarEclipseHalo(ctx, { x: 0, y: 0, radius: rad * 0.72, rot: 0, tiltY: 1, flares: 4, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      for (const s of [-1, 1]) {
        drawSolarLanceStreak(ctx, { x: -rad * 0.32, y: 0, angle: s * (Math.PI / 6), length: rad * 1.15, width: 6.4, primary: s > 0 ? sec : pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      }
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.84, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "second_realm_chain":
    case "glacial_shackle_rift": {
      ctx.save();
      ctx.rotate(ang);
      ctx.scale(1, 0.72);
      drawPolygonRing(ctx, 0, 0, rad * 0.84, 8, f * 0.6, colorWithAlpha(sec, 0.48 + 0.32 * coreHot), 2.1, colorWithAlpha(pal.shadow, 0.32));
      drawCosmicRiftRibbon(ctx, { x1: -rad * 0.82, y1: 0, x2: rad * 0.82, y2: 0, width: 4.5, stars: 3, phase: f * 6, primary: pal.primary, secondary: sec, rim: pal.highlight, isMono });
      drawArticulatedChainArc(ctx, { x1: -rad * 0.78, y1: -rad * 0.34, x2: rad * 0.78, y2: rad * 0.34, links: 6, linkSize: 3.4, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      drawArticulatedChainArc(ctx, { x1: -rad * 0.78, y1: rad * 0.34, x2: rad * 0.78, y2: -rad * 0.34, links: 6, linkSize: 3.4, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "frost", isMono });
      break;
    }
    default: {
      // cosmos, chrono_sword, celestial_chain, shinobi_decoy
      ctx.save();
      ctx.scale(1, 0.68);
      drawPolygonRing(ctx, 0, 0, rad * 0.85, motif === "chrono_sword" ? 12 : 6, ang + safeNum(elapsedTime, 0) * 0.25, colorWithAlpha(pal.primary, 0.45 + 0.35 * coreHot), 2.1, colorWithAlpha(pal.shadow, 0.26));
      drawSegmentedArcs(ctx, 0, 0, rad * 0.62, 4, 0.4, -ang, colorWithAlpha(sec, 0.6), 1.8);
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: d.seed || x, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
  }

  ctx.restore();
}

// ============================================================================
// STAGE 5: CAUSE-OF-DEATH ENEMY BURST & CORPSE RESIDUE (24 Bespoke Styles)
// ============================================================================
export function spawnElementalDeathBurst(engine, enemy, killerHeroId, damageElement, hitDir = 0, perf = {}) {
  if (!engine || !enemy) return;
  const resolved = resolveHeroDamageElement(killerHeroId, { element: damageElement });
  const x = safeCoord(enemy.x, 0);
  const y = safeCoord(enemy.y, 0);
  const rad = safeR(enemy.radius, 18);
  const budget = perf?.particleBudgetScale ?? 1;
  const count = Math.max(2, Math.round((perf.particlesScale ? 4 * perf.particlesScale : 3.5) * budget));

  if (Array.isArray(engine.particles)) {
    for (let i = 0; i < count; i++) {
      const a = hitDir + (i - count * 0.5) * 0.45 + (Math.random() - 0.5) * 0.35;
      const spd = 70 + Math.random() * 125;
      engine.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        radius: 2.6 + Math.random() * 3.8,
        color: i % 2 === 0 ? resolved.primary : resolved.secondary,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        shape: resolved.debrisShape,
      });
    }
  }

  if (typeof engine.spawnSkillDecal === "function") {
    engine.spawnSkillDecal({
      x,
      y,
      radius: Math.min(34, rad * 1.15),
      angle: hitDir,
      heroId: resolved.heroId,
      motif: resolved.element,
      color: resolved.primary,
      secondaryColor: resolved.secondary,
      maxLife: 2.0,
      alpha: 0.36,
    });
  }
}

export function renderElementalCorpseOverlay(ctx, corpse, isMono = false) {
  if (!corpse || !corpse.killerHeroId) return;
  const resolved = resolveHeroDamageElement(corpse.killerHeroId, { element: corpse.damageElement });
  const pal = resolvePalette(resolved.primary, resolved.highlight, resolved.shadow, resolved.rim, isMono);
  const sec = isMono ? "#1E293B" : resolved.secondary;
  const f = clamp(safeNum(corpse.life, 0) / Math.max(0.5, safeNum(corpse.maxLife, 4.8)), 0, 1);
  const fade = clamp(1 - f, 0, 1);
  const rad = safeR(corpse.radius, 18);
  const ang = safeNum(corpse.angle, 0);

  ctx.save();
  ctx.globalAlpha *= fade * 0.85;

  switch (resolved.deathStyle) {
    case "frost_shatter":
    case "crystal_shatter":
    case "void_fracture": {
      const count = resolved.deathStyle === "void_fracture" ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (corpse.seed || 0.4);
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * 0.6, y: Math.sin(a) * rad * 0.42, size: 7 * fade, rot: a, shape: "crystal", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "fox_incinerate":
    case "dragon_cremate":
    case "arcane_vaporize": {
      drawVolumetricSmokeLobe(ctx, { x: 0, y: -f * 20, radius: rad * 0.55 * fade, primary: pal.primary, shadow: pal.shadow, highlight: pal.highlight, isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad, progress: f, seed: corpse.seed || 1, primary: pal.primary, secondary: sec, kind: "ember", isMono });
      break;
    }
    case "electro_char":
    case "emp_overload":
    case "rail_pierce": {
      drawBranchingArc(ctx, { x1: -rad * 0.65, y1: -4, x2: rad * 0.65, y2: 4, color: sec, coreColor: pal.highlight, width: 1.8 * fade, seed: (corpse.x || 0) + f * 12, isMono });
      if (resolved.deathStyle === "rail_pierce") {
        ctx.save();
        ctx.rotate(ang);
        ctx.strokeStyle = pal.highlight;
        ctx.lineWidth = 2.0 * fade;
        ctx.beginPath();
        ctx.moveTo(-rad * 1.1, 0);
        ctx.lineTo(rad * 1.1, 0);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "venom_dissolve":
    case "acid_melt":
    case "petal_purify": {
      ctx.save();
      ctx.scale(1, 0.68);
      ctx.fillStyle = colorWithAlpha(pal.primary, 0.42);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.9, progress: f, seed: corpse.seed || 2, primary: pal.primary, secondary: sec, kind: "spore", isMono });
      break;
    }
    case "seismic_crush":
    case "anvil_shatter":
    case "arena_execute": {
      for (let i = 0; i < 4; i++) {
        const a = ang + i * 1.45;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * 0.58, y: Math.sin(a) * rad * 0.42, size: 7 * fade, rot: a, shape: resolved.deathStyle === "arena_execute" ? "plate" : "rock", primary: pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: sec, isMono });
      }
      break;
    }
    case "paper_seal_burst": {
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3 + f * 1.5;
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * 0.65, y: Math.sin(a) * rad * 0.45 - f * 14, size: 6.2 * fade, rot: a + f * 3, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      }
      break;
    }
    case "shadow_dissolve":
    case "soul_reap":
    case "steel_rend":
    case "gale_rend":
    case "wind_disperse": {
      drawSegmentedArcs(ctx, 0, 0, rad * 0.78, 2, 0.6, ang + f, colorWithAlpha(pal.primary, 0.72), 2.2, 0.68);
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: corpse.seed || 3, primary: pal.primary, secondary: sec, kind: resolved.deathStyle === "shadow_dissolve" ? "void" : "spark", isMono });
      break;
    }
    case "harmonic_ascension": {
      drawHarmonicStaffRibbon(ctx, { x: 0, y: 0, radius: rad * 0.86, startAngle: ang - 1.2 + f * 1.4, endAngle: ang + 1.2 + f * 1.4, phase: f * 8, strands: 2, notes: 2, primary: pal.primary, secondary: sec, shadow: pal.shadow, tiltY: 0.7, isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.9, progress: f, seed: corpse.seed || 5, primary: pal.primary, secondary: sec, kind: "spore", isMono });
      break;
    }
    case "vital_sever": {
      for (const s of [-1, 1]) {
        drawArticulatedChainArc(ctx, { x1: -rad * 0.62, y1: s * 6, x2: rad * 0.62, y2: -s * 6, links: 5, linkSize: 3.0 * fade + 0.6, primary: pal.primary, steel: sec, rim: "#FDE047", isMono });
      }
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.82, progress: f, seed: corpse.seed || 6, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "ink_obliteration": {
      drawCalligraphyInkSweep(ctx, { x: 0, y: 0, radius: rad * 0.78, startAngle: ang - 1.3 + f * 1.6, endAngle: ang + 1.3 + f * 1.6, thickness: 6.5 * fade, progress: f, primary: pal.primary, rim: sec, inkColor: "#090D16", isMono });
      drawFacetedShard(ctx, { x: 0, y: -f * 14, size: 6.5 * fade, rot: f * 3, shape: "paper", primary: sec, highlight: pal.highlight, shadow: pal.shadow, rim: pal.primary, isMono });
      break;
    }
    case "petal_entrancement": {
      drawLotusMandalaPetalRing(ctx, { x: 0, y: 0, radius: rad * 0.84, petals: 6, rot: ang + f * 1.8, tiltY: 0.72, petalLength: rad * 0.3, petalWidth: rad * 0.13, primary: pal.primary, secondary: sec, isMono });
      drawStainedGlassButterfly(ctx, { x: 0, y: -f * 14, size: 7.5 * fade, rot: ang, flap: f * 10, primary: pal.primary, secondary: sec, accent: "#C084FC", isMono });
      break;
    }
    case "lance_impale": {
      drawSolarLanceStreak(ctx, { x: -Math.cos(ang) * rad * 0.5, y: -Math.sin(ang) * rad * 0.5, angle: ang, length: rad * 1.5, width: 6.0 * fade + 1.2, primary: pal.primary, rim: pal.rim, highlight: pal.highlight, isMono });
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.84, progress: f, seed: corpse.seed || 7, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
    case "dimensional_chain_shatter": {
      drawArticulatedChainArc(ctx, { x1: -rad * 0.66, y1: -8, x2: rad * 0.66, y2: 8, links: 5, linkSize: 3.2 * fade + 0.6, primary: pal.primary, steel: sec, rim: pal.highlight, isMono });
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI * 0.5) * i + (corpse.seed || 0.3);
        drawFacetedShard(ctx, { x: Math.cos(a) * rad * 0.56, y: Math.sin(a) * rad * 0.42, size: 6.8 * fade, rot: a, shape: "crystal", primary: i % 2 === 0 ? sec : pal.primary, highlight: pal.highlight, shadow: pal.shadow, rim: pal.rim, isMono });
      }
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.84, progress: f, seed: corpse.seed || 8, primary: pal.primary, secondary: sec, kind: "frost", isMono });
      break;
    }
    default: {
      // gravity_collapse, chrono_erasure, judgment_seal
      drawPolygonRing(ctx, 0, 0, rad * 0.72, resolved.deathStyle === "judgment_seal" ? 4 : 6, ang + f * 1.2, colorWithAlpha(pal.primary, 0.68), 1.9);
      drawStage4DissipationOverlay(ctx, { radius: rad * 0.85, progress: f, seed: corpse.seed || 4, primary: pal.primary, secondary: sec, kind: "spark", isMono });
      break;
    }
  }

  ctx.restore();
}
