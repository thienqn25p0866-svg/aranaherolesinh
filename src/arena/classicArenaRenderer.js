import { isCircleInViewBounds } from "./combatLogic";
import { drawCachedGlowPool, renderCachedTerrainChunks } from "./vfxMaterials";

// Classic Sanctum Colosseum Renderer (AoV / MLBB-inspired carved stone courtyard)
// Strictly zero ctx.shadowBlur and zero ctx.setLineDash; safe under headless Node ctxStub.

function hashCell(ix, iy) {
  let n = Math.imul(ix + 41, 73856093) ^ Math.imul(iy + 83, 19349663);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function drawArenaBrazier(ctx, x, y, elapsedTime, isMono, allowGlows) {
  const seed = x * 0.07 + y * 0.11;
  const flicker = 0.88 + 0.12 * Math.sin(elapsedTime * 11.5 + seed);
  const sway = Math.sin(elapsedTime * 7.8 + seed) * 2.4;

  ctx.save();
  ctx.translate(x, y);

  // Warm ambient ground light pool (cached stamp in browser, zero shader recompile)
  if (!isMono && allowGlows) {
    drawCachedGlowPool(ctx, 0, 0, 96 * flicker, "#FB923C", 0.24, 1, isMono);
  }

  // Ground contact shadow
  ctx.fillStyle = "rgba(2, 6, 23, 0.56)";
  ctx.beginPath();
  ctx.ellipse(2, 6, 17, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Carved octagonal stone pedestal + bronze bowl
  ctx.fillStyle = isMono ? "#1E293B" : "#273248";
  ctx.strokeStyle = isMono ? "#94A3B8" : "#0B111E";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Top-left stone bevel highlight
  ctx.strokeStyle = isMono ? "#E2E8F0" : "rgba(226, 232, 240, 0.28)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 12.2, Math.PI * 0.9, Math.PI * 1.85);
  ctx.stroke();

  // Bronze rim ring
  ctx.fillStyle = isMono ? "#0F172A" : "#451A03";
  ctx.strokeStyle = isMono ? "#CBD5E1" : "#D97706";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -1, 8.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Animated multi-layer brazier flame
  ctx.fillStyle = isMono ? "#CBD5E1" : "#EA580C";
  ctx.beginPath();
  ctx.moveTo(-5.5, 0);
  ctx.quadraticCurveTo(-5, -9 * flicker, sway, -16 * flicker);
  ctx.quadraticCurveTo(5, -9 * flicker, 5.5, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isMono ? "#FFFFFF" : "#FEF08A";
  ctx.beginPath();
  ctx.moveTo(-2.8, 0);
  ctx.quadraticCurveTo(-2.2, -5.5 * flicker, sway * 0.6, -10.5 * flicker);
  ctx.quadraticCurveTo(2.2, -5.5 * flicker, 2.8, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function drawClassicArenaFloor(ctx, mapWidth, mapHeight, viewBounds, elapsedTime = 0, isMono = false, prof = {}) {
  const tileSize = prof?.effectiveTier === "saver" ? 120 : 100;
  const cx = mapWidth * 0.5;
  const cy = mapHeight * 0.5;
  const allowGlows = Boolean(prof?.enableRadialGlows);
  const isHighDetail = prof?.effectiveTier !== "saver";

  const drawStaticClassicPass = (targetCtx, vb) => {
    const minX = Math.max(0, Math.floor((vb?.minX ?? 0) / tileSize) * tileSize);
    const maxX = Math.min(mapWidth, Math.ceil((vb?.maxX ?? mapWidth) / tileSize) * tileSize);
    const minY = Math.max(0, Math.floor((vb?.minY ?? 0) / tileSize) * tileSize);
    const maxY = Math.min(mapHeight, Math.ceil((vb?.maxY ?? mapHeight) / tileSize) * tileSize);

    // 1. Deep basalt courtyard sub-base
    targetCtx.fillStyle = isMono ? "#141A24" : "#0A101D";
    targetCtx.fillRect(minX, minY, Math.max(1, maxX - minX), Math.max(1, maxY - minY));

    // 2. Culled 2.5D Beveled Stone Flagstones
    for (let y = minY; y < maxY; y += tileSize) {
      const iy = Math.round(y / tileSize);
      for (let x = minX; x < maxX; x += tileSize) {
        const ix = Math.round(x / tileSize);
        const h = hashCell(ix, iy);
        const onHorizontalLane = Math.abs(y + tileSize * 0.5 - cy) <= 105;
        const onVerticalLane = Math.abs(x + tileSize * 0.5 - cx) <= 105;
        const isLane = onHorizontalLane || onVerticalLane;

        if (isMono) {
          targetCtx.fillStyle = h > 0.65 ? "#202736" : h > 0.3 ? "#1A202E" : "#151B28";
        } else if (isLane) {
          targetCtx.fillStyle = h > 0.5 ? "#192338" : "#151E31";
        } else {
          targetCtx.fillStyle = h > 0.72 ? "#141D30" : h > 0.36 ? "#101828" : "#0D1422";
        }
        targetCtx.fillRect(x + 1.5, y + 1.5, tileSize - 3, tileSize - 3);

        targetCtx.strokeStyle = isMono
          ? "rgba(226, 232, 240, 0.10)"
          : isLane
            ? "rgba(217, 119, 6, 0.11)"
            : "rgba(148, 163, 184, 0.065)";
        targetCtx.lineWidth = 1.2;
        targetCtx.beginPath();
        targetCtx.moveTo(x + 2, y + tileSize - 2.5);
        targetCtx.lineTo(x + 2, y + 2);
        targetCtx.lineTo(x + tileSize - 2.5, y + 2);
        targetCtx.stroke();

        targetCtx.strokeStyle = "rgba(2, 6, 23, 0.65)";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.moveTo(x + tileSize - 1.5, y + 2.5);
        targetCtx.lineTo(x + tileSize - 1.5, y + tileSize - 1.5);
        targetCtx.lineTo(x + 2.5, y + tileSize - 1.5);
        targetCtx.stroke();

        if (isHighDetail) {
          const subEdge = x + tileSize * (0.38 + h * 0.28);
          targetCtx.strokeStyle = "rgba(2, 6, 23, 0.42)";
          targetCtx.lineWidth = 1;
          targetCtx.beginPath();
          if ((ix + iy) % 2 === 0) {
            targetCtx.moveTo(subEdge, y + 3);
            targetCtx.lineTo(subEdge, y + tileSize - 3);
          } else {
            const subY = y + tileSize * (0.36 + h * 0.28);
            targetCtx.moveTo(x + 3, subY);
            targetCtx.lineTo(x + tileSize - 3, subY);
          }
          targetCtx.stroke();

          if (h > 0.78) {
            targetCtx.strokeStyle = isMono ? "rgba(255,255,255,0.08)" : "rgba(4, 8, 18, 0.55)";
            targetCtx.lineWidth = 1.1;
            targetCtx.beginPath();
            targetCtx.moveTo(x + tileSize * 0.22, y + tileSize * 0.28);
            targetCtx.lineTo(x + tileSize * 0.44, y + tileSize * 0.41);
            targetCtx.lineTo(x + tileSize * 0.52, y + tileSize * 0.58);
            targetCtx.stroke();
          } else if (!isMono && !isLane && h < 0.14) {
            targetCtx.fillStyle = "rgba(20, 83, 45, 0.16)";
            targetCtx.beginPath();
            targetCtx.ellipse(x + tileSize * 0.25, y + tileSize * 0.78, 14, 7, 0.4, 0, Math.PI * 2);
            targetCtx.fill();
          }
        }
      }
    }

    // 3. Carved Battle Avenues
    const laneHalf = 92;
    targetCtx.save();
    targetCtx.strokeStyle = isMono ? "rgba(226, 232, 240, 0.16)" : "rgba(217, 119, 6, 0.24)";
    targetCtx.lineWidth = 2.2;
    for (const sy of [cy - laneHalf, cy + laneHalf]) {
      targetCtx.beginPath();
      targetCtx.moveTo(28, sy);
      targetCtx.lineTo(cx - 256, sy);
      targetCtx.moveTo(cx + 256, sy);
      targetCtx.lineTo(mapWidth - 28, sy);
      targetCtx.stroke();
    }
    for (const sx of [cx - laneHalf, cx + laneHalf]) {
      targetCtx.beginPath();
      targetCtx.moveTo(sx, 28);
      targetCtx.lineTo(sx, cy - 256);
      targetCtx.moveTo(sx, cy + 256);
      targetCtx.lineTo(sx, mapHeight - 28);
      targetCtx.stroke();
    }
    targetCtx.restore();

    // 4A. Grand Central MOBA Sanctum Altar Static Stoneware
    if (isCircleInViewBounds(cx, cy, 310, vb)) {
      targetCtx.save();
      targetCtx.translate(cx, cy);

      if (!isMono && allowGlows) {
        drawCachedGlowPool(targetCtx, 0, 0, 290, "#F59E0B", 0.18, 1, isMono);
      }

      targetCtx.fillStyle = isMono ? "#1E293B" : "#131C30";
      targetCtx.strokeStyle = "rgba(2, 6, 23, 0.85)";
      targetCtx.lineWidth = 8;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 252, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.strokeStyle = isMono ? "rgba(226, 232, 240, 0.42)" : "rgba(217, 119, 6, 0.42)";
      targetCtx.lineWidth = 2.4;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 250, 0, Math.PI * 2);
      targetCtx.stroke();

      targetCtx.strokeStyle = isMono ? "rgba(255,255,255,0.22)" : "rgba(253, 224, 71, 0.24)";
      targetCtx.lineWidth = 1.6;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 224, 0, Math.PI * 2);
      targetCtx.stroke();

      targetCtx.fillStyle = isMono ? "#111827" : "#0D1526";
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 168, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.strokeStyle = isMono ? "rgba(203,213,225,0.28)" : "rgba(56, 189, 248, 0.22)";
      targetCtx.lineWidth = 2.0;
      targetCtx.stroke();

      targetCtx.strokeStyle = isMono ? "rgba(226,232,240,0.26)" : "rgba(245, 158, 11, 0.26)";
      targetCtx.lineWidth = 2.0;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        targetCtx.beginPath();
        targetCtx.moveTo(Math.cos(a) * 86, Math.sin(a) * 86);
        targetCtx.lineTo(Math.cos(a) * 244, Math.sin(a) * 244);
        targetCtx.stroke();

        const nx = Math.cos(a) * 236;
        const ny = Math.sin(a) * 236;
        targetCtx.fillStyle = isMono ? "#E2E8F0" : "#F59E0B";
        targetCtx.beginPath();
        targetCtx.moveTo(nx + Math.cos(a) * 7, ny + Math.sin(a) * 7);
        targetCtx.lineTo(nx + Math.cos(a + 1.57) * 4.5, ny + Math.sin(a + 1.57) * 4.5);
        targetCtx.lineTo(nx - Math.cos(a) * 7, ny - Math.sin(a) * 7);
        targetCtx.lineTo(nx - Math.cos(a + 1.57) * 4.5, ny - Math.sin(a + 1.57) * 4.5);
        targetCtx.closePath();
        targetCtx.fill();
      }
      targetCtx.restore();
    }

    // 6. 3D Beveled Fortress Parapet Border Walls
    targetCtx.save();
    targetCtx.strokeStyle = "rgba(2, 6, 23, 0.72)";
    targetCtx.lineWidth = 24;
    targetCtx.strokeRect(18, 18, mapWidth - 36, mapHeight - 36);

    targetCtx.strokeStyle = isMono ? "#334155" : "#1E293B";
    targetCtx.lineWidth = 14;
    targetCtx.strokeRect(7, 7, mapWidth - 14, mapHeight - 14);

    targetCtx.strokeStyle = isMono ? "#CBD5E1" : "#D97706";
    targetCtx.lineWidth = 2.4;
    targetCtx.strokeRect(14, 14, mapWidth - 28, mapHeight - 28);
    targetCtx.restore();
  };

  const cacheKey = `classic:${mapWidth}x${mapHeight}:${isMono ? "m" : "c"}:${isHighDetail ? "h" : "s"}:${allowGlows ? "g" : "n"}`;
  if (!renderCachedTerrainChunks(ctx, { mapWidth, mapHeight, viewBounds, cacheKey, drawChunk: drawStaticClassicPass })) {
    drawStaticClassicPass(ctx, viewBounds);
  }

  // 4B. Animated Center Sanctum Seal Emblem
  if (isCircleInViewBounds(cx, cy, 110, viewBounds)) {
    ctx.save();
    ctx.translate(cx, cy);
    const pulse = 0.72 + 0.28 * Math.sin(elapsedTime * 2.2);
    ctx.strokeStyle = isMono ? "#FFFFFF" : `rgba(250, 204, 21, ${(0.35 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      const px = Math.cos(a) * 64;
      const py = Math.sin(a) * 64;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // 5. Perimeter Sanctuary Stone Braziers (8 animated torches)
  const braziers = [
    { x: cx - 235, y: cy - 235 },
    { x: cx + 235, y: cy - 235 },
    { x: cx - 235, y: cy + 235 },
    { x: cx + 235, y: cy + 235 },
    { x: 110, y: 110 },
    { x: mapWidth - 110, y: 110 },
    { x: 110, y: mapHeight - 110 },
    { x: mapWidth - 110, y: mapHeight - 110 },
  ];
  for (let i = 0; i < braziers.length; i++) {
    const b = braziers[i];
    if (isCircleInViewBounds(b.x, b.y, 110, viewBounds)) {
      drawArenaBrazier(ctx, b.x, b.y, elapsedTime, isMono, allowGlows);
    }
  }
}

export function drawClassicArenaAtmosphereScene(ctx, engine, isMono = false, prof = {}) {
  const w = engine?.viewW || 1280;
  const h = engine?.viewH || 720;
  const t = engine?.elapsedTime || 0;

  ctx.save();
  // Subtle edge depth vignette (leaves playfield crisp & readable)
  if (prof?.enableRadialGlows) {
    const rad = Math.max(w, h) * 0.76;
    const vg = ctx.createRadialGradient(w * 0.5, h * 0.5, rad * 0.42, w * 0.5, h * 0.5, rad);
    vg.addColorStop(0, "rgba(0, 0, 0, 0)");
    vg.addColorStop(0.74, "rgba(4, 7, 16, 0.14)");
    vg.addColorStop(1, "rgba(2, 5, 12, 0.36)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }

  // Gentle drifting golden sanctuary dust motes (desktop / balanced+ tiers)
  if (prof?.effectiveTier !== "saver") {
    const moteCount = prof?.effectiveTier === "high" ? 16 : 9;
    for (let i = 0; i < moteCount; i++) {
      const seed = i * 17.31;
      const mx = ((Math.sin(seed * 1.7) * 0.5 + 0.5) * w + t * (12 + (i % 4) * 5)) % w;
      const my = ((Math.cos(seed * 2.3) * 0.5 + 0.5) * h - t * (8 + (i % 3) * 4) + h * 10) % h;
      const pulse = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.4 + seed));
      ctx.fillStyle = isMono
        ? `rgba(226, 232, 240, ${pulse.toFixed(3)})`
        : i % 3 === 0
          ? `rgba(125, 211, 252, ${pulse.toFixed(3)})`
          : `rgba(253, 224, 71, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, i % 3 === 0 ? 1.5 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
