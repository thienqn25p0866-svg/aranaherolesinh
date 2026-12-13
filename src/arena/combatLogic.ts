// [AI_AUTO_VERSION_RULE]: Bất kỳ AI nào đọc hoặc sửa mã nguồn PHẢI tăng GAME_VERSION trong src/arena/gameVersion.ts thêm +0.1 so với bản trước đó (vd: 21.7 -> 21.8) và ghi chi tiết các thay đổi vào GAME_CHANGELOG.
export const MAX_WAVES = 27;
export const BOSS_WAVES = [3, 6, 9, 12, 15, 18, 21, 24, 27] as const;
export const MAX_BOSS_CC_SEC = 2.6;

export const TIN_RESONANCE_MAX = 4;
export const TIN_RESONANCE_DURATION = 4.5;
export const TIN_HASTE_PER_STACK = 0.05;
export const TIN_BASIC_HIT_CD_REFUND = 0.2;
export const TIN_RECAST_WINDOW_SEC = 2.0;
export const TIN_EMPOWERED_SKILL_MULT = 1.15;
export const TIN_OVERLOAD_SKILL_AMP_MULT = 1.28;
export const TIN_OVERLOAD_SHIELD_RATIO = 0.07;
export const TIN_OVERLOAD_AURA_DURATION = 4.0;
export const TIN_MARK_VULN_BONUS = 0.16;
export const TIN_MARK_VULN_DURATION = 4.0;
export const TIN_MONO_REALM_DURATION = 1.85;

export function computeTinResonanceCombatBonuses({
  stacks = 0,
  overloadAuraTimer = 0,
  monoRealmTimer = 0,
}: {
  stacks?: number;
  overloadAuraTimer?: number;
  monoRealmTimer?: number;
}): {
  atkMult: number;
  asBonus: number;
  msBonus: number;
  lifestealBonus: number;
} {
  const safeStacks = Math.max(0, Math.min(TIN_RESONANCE_MAX, Math.floor(stacks || 0)));
  const hasAura = (overloadAuraTimer || 0) > 0;
  const inMono = (monoRealmTimer || 0) > 0;
  return {
    atkMult: Math.round((1 + safeStacks * 0.05 + (hasAura ? 0.18 : 0) + (inMono ? 0.18 : 0)) * 1000) / 1000,
    asBonus: Math.round((safeStacks * 0.04 + (hasAura ? 0.22 : 0) + (inMono ? 0.28 : 0)) * 1000) / 1000,
    msBonus: Math.round((safeStacks * 0.03 + (hasAura ? 0.16 : 0) + (inMono ? 0.20 : 0)) * 1000) / 1000,
    lifestealBonus: Math.round((0.03 + safeStacks * 0.015 + (hasAura ? 0.05 : 0)) * 1000) / 1000,
  };
}

export function computeTinC3ExecuteDamage({
  baseDamage,
  targetHp,
  targetMaxHp,
  isBoss,
}: {
  baseDamage: number;
  targetHp: number;
  targetMaxHp: number;
  isBoss: boolean;
}): { totalDamage: number; bonusDamage: number; executePct: number } {
  const safeBase = Math.max(0, Number(baseDamage) || 0);
  const maxHp = Math.max(1, Number(targetMaxHp) || 1);
  const missingRatio = Math.max(0, Math.min(1, 1 - Math.max(0, Number(targetHp) || 0) / maxHp));
  const maxBonusRatio = isBoss ? 0.4 : 0.65;
  const executePct = Math.round(missingRatio * maxBonusRatio * 1000) / 1000;
  const bonusDamage = Math.round(safeBase * executePct);
  return {
    totalDamage: Math.round(safeBase + bonusDamage),
    bonusDamage,
    executePct,
  };
}

export const LONGHOI_MAX_BURN_STACKS = 100;
export const LONGHOI_BURN_DURATION = 4.0;
export const LONGHOI_AMP_DURATION = 5.5;
export const LONGHOI_AMP_MULTIPLIER = 1.75;
export const LONGHOI_DETONATION_STEP = 5;

export type BossCcType = 'stun' | 'root' | 'slow' | 'silence' | 'knockback';

export function clampBossCcDuration(durationSec: number): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  return Math.min(MAX_BOSS_CC_SEC, Math.round(durationSec * 100) / 100);
}

/**
 * Exact per-boss CC progression: starts at 1.0s on Boss 1 (Wave 3)
 * and increases by +0.2s for each subsequent boss up to 2.6s at Wave 27.
 */
export function getBossStageCcDuration(bossWave: number): number {
  const bossIndex = Math.max(0, Math.round((Math.max(3, bossWave) - 3) / 3));
  return clampBossCcDuration(1.0 + bossIndex * 0.2);
}

/**
 * Scales boss crowd-control duration upward with boss wave (3 -> 27) and phase (1 -> 3),
 * strictly capped at 2.6s maximum.
 */
export function getBossCcDuration(
  baseSec: number,
  bossWave: number,
  phase: number = 1,
  ccType: BossCcType = 'stun'
): number {
  if (!Number.isFinite(baseSec) || baseSec <= 0) return 0;
  const waveTier = Math.max(0, (Math.max(3, bossWave) - 3) / 3); // 0 at w3 .. 8 at w27
  const phaseTier = Math.max(0, Math.min(2, phase - 1));
  const typeScale = ccType === 'slow' ? 1.15 : ccType === 'root' ? 1.08 : 1.0;
  const waveScale = 1 + Math.min(1.12, waveTier * 0.14) + phaseTier * 0.14;
  return clampBossCcDuration(baseSec * waveScale * typeScale);
}

export function getBossPowerModifiers(bossWave: number): {
  hpMultiplier: number;
  damageMultiplier: number;
  speedMultiplier: number;
} {
  const waveTier = Math.max(0, (Math.max(3, bossWave) - 3) / 3);
  return {
    hpMultiplier: Math.round((1.28 + Math.min(0.24, waveTier * 0.03)) * 1000) / 1000,
    damageMultiplier: Math.round((1.22 + Math.min(0.20, waveTier * 0.025)) * 1000) / 1000,
    speedMultiplier: Math.round((1.06 + Math.min(0.08, waveTier * 0.01)) * 1000) / 1000,
  };
}

export const LUAN_C1_BASE_DMG = 28;
export const LUAN_C1_AP_RATIO = 0.38;
export const LUAN_RIFT_BASE_DMG = 7;
export const LUAN_RIFT_AP_RATIO = 0.13;
export const LUAN_RIFT_TICK_INTERVAL = 0.5;
export const LUAN_RIFT_MAX_SEGMENTS = 14;

export function computeLuanC1ShardDamage(ap: number): number {
  return Math.round(LUAN_C1_BASE_DMG + LUAN_C1_AP_RATIO * Math.max(0, ap || 0));
}

export function computeLuanRiftTickDamage(ap: number): number {
  return Math.round(LUAN_RIFT_BASE_DMG + LUAN_RIFT_AP_RATIO * Math.max(0, ap || 0));
}

export interface TinResonanceState {
  stacks: number;
  timer: number;
  empowered: boolean;
  recastTimer: number;
}

export function computeTinStackGain(
  state: TinResonanceState,
  stacksAdded: number = 1,
  crystalReset: boolean = false
): {
  next: TinResonanceState;
  triggeredOverload: boolean;
  c2c3RefundSec: number;
} {
  if (crystalReset) {
    return {
      next: {
        stacks: Math.min(TIN_RESONANCE_MAX, Math.max(1, state.stacks)),
        timer: TIN_RESONANCE_DURATION,
        empowered: true,
        recastTimer: TIN_RECAST_WINDOW_SEC,
      },
      triggeredOverload: true,
      c2c3RefundSec: 0.8,
    };
  }

  const combined = Math.max(0, state.stacks) + Math.max(1, stacksAdded);
  if (combined >= TIN_RESONANCE_MAX) {
    return {
      next: {
        stacks: 0,
        timer: 0,
        empowered: true,
        recastTimer: TIN_RECAST_WINDOW_SEC,
      },
      triggeredOverload: true,
      c2c3RefundSec: 0.8,
    };
  }

  return {
    next: {
      stacks: combined,
      timer: TIN_RESONANCE_DURATION,
      empowered: state.empowered,
      recastTimer: state.recastTimer,
    },
    triggeredOverload: false,
    c2c3RefundSec: 0,
  };
}

export function computeTinCooldownTickRate(stacks: number): number {
  const clamped = Math.max(0, Math.min(TIN_RESONANCE_MAX, stacks));
  return 1 + clamped * TIN_HASTE_PER_STACK;
}

export function applyTinBasicHitCooldownRefund(cooldowns: number[]): number[] {
  return cooldowns.map((cd, idx) => {
    if (cd <= 0) return 0;
    const refund = idx <= 1 ? TIN_BASIC_HIT_CD_REFUND : TIN_BASIC_HIT_CD_REFUND * 0.6;
    return Math.max(0, Math.round((cd - refund) * 1000) / 1000);
  });
}

export interface LongHoiBurnApplicationResult {
  newStacks: number;
  newBurnTimer: number;
  newBurnAmpTimer: number;
  detonationsTriggered: number;
  detonationDamage: number;
}

export function computeLongHoiDetonationDamage(effectiveDamage: number, stacks: number): number {
  return Math.round(effectiveDamage * (1.35 + Math.max(1, stacks) * 0.095));
}

export function computeLongHoiBurnApplication(params: {
  currentStacks: number;
  wasBurning: boolean;
  currentAmpTimer: number;
  stacksToAdd: number;
  effectiveDamage: number;
}): LongHoiBurnApplicationResult {
  const prev = Math.max(0, Math.min(LONGHOI_MAX_BURN_STACKS, params.currentStacks));
  const add = Math.max(1, params.stacksToAdd);
  const newStacks = Math.min(LONGHOI_MAX_BURN_STACKS, prev + add);

  const prevStep = Math.floor(prev / LONGHOI_DETONATION_STEP);
  const nextStep = Math.floor(newStacks / LONGHOI_DETONATION_STEP);
  const detonationsTriggered = Math.max(0, nextStep - prevStep);

  let detonationDamage = 0;
  for (let s = prevStep + 1; s <= nextStep; s++) {
    detonationDamage += computeLongHoiDetonationDamage(
      params.effectiveDamage,
      s * LONGHOI_DETONATION_STEP
    );
  }

  return {
    newStacks,
    newBurnTimer: LONGHOI_BURN_DURATION,
    newBurnAmpTimer:
      params.wasBurning || prev > 0
        ? LONGHOI_AMP_DURATION
        : Math.max(0, params.currentAmpTimer),
    detonationsTriggered,
    detonationDamage,
  };
}

export function computeLongHoiBurnDps(params: {
  stacks: number;
  targetCurrentHp: number;
  effectiveDamage: number;
  isBoss: boolean;
  burnAmpActive: boolean;
}): number {
  const stacks = Math.max(0, Math.min(LONGHOI_MAX_BURN_STACKS, params.stacks));
  if (stacks <= 0) return 0;
  const safeEffDmg = Math.max(1, params.effectiveDamage);
  const rawHpPct = Math.max(0, params.targetCurrentHp) * 0.068;
  const hpPctPart = params.isBoss
    ? Math.min(rawHpPct, safeEffDmg * 3.0)
    : rawHpPct;
  const stackPart = stacks * (0.055 * safeEffDmg + 1.8);
  const ampMult = params.burnAmpActive ? LONGHOI_AMP_MULTIPLIER : 1.0;
  return (hpPctPart + stackPart) * ampMult;
}

export function isLocalFileProtocol(protocol: string): boolean {
  const p = (protocol || '').toLowerCase();
  return p === 'file:' || p === 'content:' || p === 'blob:';
}

export function isPrivateOrDevOrigin(originOrUrl: string): boolean {
  const raw = (originOrUrl || '').trim();
  if (!raw) return true;
  let hostname = '';
  let protocol = '';
  try {
    const parsed = new URL(raw);
    hostname = (parsed.hostname || '').toLowerCase();
    protocol = (parsed.protocol || '').toLowerCase();
  } catch {
    return true;
  }
  if (protocol !== 'http:' && protocol !== 'https:') return true;
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '::1' ||
    hostname === '[::1]' ||
    hostname.endsWith('.local')
  ) {
    return true;
  }
  if (/^ais-dev-/i.test(hostname)) {
    return true;
  }
  if (/^10\.\d+\.\d+\.\d+$/.test(hostname) || /^192\.168\.\d+\.\d+$/.test(hostname)) {
    return true;
  }
  const m172 = hostname.match(/^172\.(\d+)\.\d+\.\d+$/);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export const ITEM_TIER_RANK: Record<string, number> = {
  basic: 1,
  intermediate: 2,
  advanced: 3,
  rare: 4,
  epic: 5,
  mythic: 6,
};

export function parseItemNumericId(id: string): number {
  const n = parseInt(String(id || '').replace('item_', ''), 10);
  return Number.isFinite(n) ? n : 0;
}

export function sortItemsByRarityAsc<T extends { id: string; tier: string; cost: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const rankDiff = (ITEM_TIER_RANK[a.tier] ?? 99) - (ITEM_TIER_RANK[b.tier] ?? 99);
    if (rankDiff !== 0) return rankDiff;
    const costDiff = (a.cost || 0) - (b.cost || 0);
    if (costDiff !== 0) return costDiff;
    return parseItemNumericId(a.id) - parseItemNumericId(b.id);
  });
}

export function sortItemsByRarityDesc<T extends { id: string; tier: string; cost: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const rankDiff = (ITEM_TIER_RANK[b.tier] ?? 0) - (ITEM_TIER_RANK[a.tier] ?? 0);
    if (rankDiff !== 0) return rankDiff;
    const costDiff = (b.cost || 0) - (a.cost || 0);
    if (costDiff !== 0) return costDiff;
    return parseItemNumericId(a.id) - parseItemNumericId(b.id);
  });
}

export function isSixDigitCode(rawCode: string): boolean {
  return /^\d{6}$/.test(String(rawCode || '').trim().replace(/\s+/g, ''));
}

export function classifyJoinCode(rawCode: string): {
  kind: 'empty' | 'p2p_signal' | 'server_room';
  normalized: string;
} {
  const stripped = String(rawCode || '').trim().replace(/\s+/g, '');
  if (!stripped) {
    return { kind: 'empty', normalized: '' };
  }
  const p2pMatch = stripped.match(/^(ah1[gj]):(.+)$/i);
  if (p2pMatch) {
    return {
      kind: 'p2p_signal',
      normalized: `${p2pMatch[1].toUpperCase()}:${p2pMatch[2]}`,
    };
  }
  return {
    kind: 'server_room',
    normalized: stripped.toUpperCase(),
  };
}

export function buildCoopWsUrl(params: {
  protocol: string;
  host: string;
  overrideUrl?: string;
}): { ok: true; url: string } | { ok: false; reason: 'file_protocol' | 'invalid_host'; message: string } {
  const override = (params.overrideUrl || '').trim();
  if (override) {
    if (override.startsWith('ws://') || override.startsWith('wss://')) {
      return { ok: true, url: override };
    }
    if (override.startsWith('http://') || override.startsWith('https://')) {
      const wsBase = override.replace(/^http:\/\//, 'ws://').replace(/^https:\/\//, 'wss://').replace(/\/+$/, '');
      return { ok: true, url: wsBase.endsWith('/ws') ? wsBase : `${wsBase}/ws` };
    }
  }

  if (isLocalFileProtocol(params.protocol)) {
    return {
      ok: false,
      reason: 'file_protocol',
      message:
        'Bạn đang mở file HTML đã tải về máy. Hệ thống sẽ dùng chế độ P2P Trực Tiếp để bạn tạo phòng và mời bạn bè bằng Mã Mời AH1...!',
    };
  }

  const host = (params.host || '').trim();
  if (!host) {
    return {
      ok: false,
      reason: 'invalid_host',
      message: 'Không xác định được máy chủ Co-op. Hãy dùng chế độ P2P Trực Tiếp bên dưới hoặc mở link web trên Chrome/Safari.',
    };
  }

  const wsProto = params.protocol === 'https:' ? 'wss:' : 'ws:';
  return { ok: true, url: `${wsProto}//${host}/ws` };
}

export function buildCoopHttpBase(params: {
  protocol: string;
  host: string;
  overrideUrl?: string;
}): { ok: true; baseUrl: string } | { ok: false; reason: 'file_protocol' | 'invalid_host'; message: string } {
  const override = (params.overrideUrl || '').trim();
  if (override) {
    if (override.startsWith('http://') || override.startsWith('https://')) {
      return { ok: true, baseUrl: override.replace(/\/+$/, '') };
    }
    if (override.startsWith('ws://')) {
      return { ok: true, baseUrl: override.replace(/^ws:\/\//, 'http://').replace(/\/ws\/?$/, '').replace(/\/+$/, '') };
    }
    if (override.startsWith('wss://')) {
      return { ok: true, baseUrl: override.replace(/^wss:\/\//, 'https://').replace(/\/ws\/?$/, '').replace(/\/+$/, '') };
    }
  }

  if (isLocalFileProtocol(params.protocol)) {
    return {
      ok: false,
      reason: 'file_protocol',
      message:
        'Bạn đang mở file HTML đã tải về máy. Hệ thống sẽ tự chuyển sang chế độ P2P Trực Tiếp (hoặc bạn có thể dán link máy chủ vào mục Kết nối link)!',
    };
  }

  const host = (params.host || '').trim();
  if (!host) {
    return {
      ok: false,
      reason: 'invalid_host',
      message: 'Không xác định được máy chủ Co-op. Hãy dùng chế độ P2P Trực Tiếp bên dưới hoặc mở link web trên Chrome/Safari.',
    };
  }

  const httpProto = params.protocol === 'https:' ? 'https:' : 'http:';
  return { ok: true, baseUrl: `${httpProto}//${host}` };
}

export function coalesceCoopOutbox<T extends { type?: string }>(messages: T[]): T[] {
  if (!Array.isArray(messages) || messages.length <= 1) return messages || [];
  let lastSyncPlayerIdx = -1;
  let lastWorldSnapIdx = -1;
  for (let i = 0; i < messages.length; i++) {
    const t = messages[i]?.type;
    if (t === 'SYNC_PLAYER') lastSyncPlayerIdx = i;
    else if (t === 'WORLD_SNAPSHOT') lastWorldSnapIdx = i;
  }
  return messages.filter((msg, idx) => {
    const t = msg?.type;
    if (t === 'SYNC_PLAYER' && idx !== lastSyncPlayerIdx) return false;
    if (t === 'WORLD_SNAPSHOT' && idx !== lastWorldSnapIdx) return false;
    return true;
  });
}

const COOP_WAVE_TARGET_TIMES: Record<number, number> = {
  1: 22, 2: 26, 3: 48, 4: 32, 5: 36,
  6: 58, 7: 40, 8: 44, 9: 68, 10: 50,
  11: 55, 12: 78, 13: 60, 14: 65, 15: 88,
  16: 65, 17: 70, 18: 98, 19: 75, 20: 80,
  21: 108, 22: 85, 23: 90, 24: 118, 25: 95,
  26: 100, 27: 135,
};

const COOP_BOSS_COIN_REWARDS: Record<number, number> = {
  3: 150, 6: 220, 9: 300, 12: 400, 15: 500,
  18: 620, 21: 760, 24: 920, 27: 1200,
};

export function computeCoopWaveReward(params: {
  wave: number;
  elapsedSec: number;
  kills: number;
  maxWaves?: number;
}) {
  const wave = Math.max(1, Math.round(params.wave));
  const maxWaves = params.maxWaves || MAX_WAVES;
  const elapsedSec = Math.max(0.5, params.elapsedSec || 1);
  const baseCoins = 100 + 100 * (wave - 1);
  const targetSec = COOP_WAVE_TARGET_TIMES[wave] || 35;
  let speedCoins = 0;
  let speedText = 'Bình thường · +10 Xu';
  let speedClass = 'speed-normal';

  if (elapsedSec <= targetSec * 0.6) {
    speedCoins = 40;
    speedText = 'Rất nhanh · +40 Xu';
    speedClass = 'speed-super';
  } else if (elapsedSec <= targetSec * 0.85) {
    speedCoins = 30;
    speedText = 'Nhanh · +30 Xu';
    speedClass = 'speed-fast';
  } else if (elapsedSec <= targetSec) {
    speedCoins = 20;
    speedText = 'Khá nhanh · +20 Xu';
    speedClass = 'speed-fair';
  } else if (elapsedSec <= targetSec * 1.35) {
    speedCoins = 10;
    speedText = 'Bình thường · +10 Xu';
    speedClass = 'speed-normal';
  } else {
    speedCoins = 0;
    speedText = 'Chậm · +0 Xu';
    speedClass = 'speed-slow';
  }

  const isBossWave = (BOSS_WAVES as readonly number[]).includes(wave);
  const bossCoins = isBossWave ? COOP_BOSS_COIN_REWARDS[wave] || 150 : 0;
  const totalEarned = baseCoins + speedCoins + bossCoins;

  const em = Math.floor(elapsedSec / 60);
  const es = Math.floor(elapsedSec % 60);
  const tm = Math.floor(targetSec / 60);
  const ts = Math.floor(targetSec % 60);

  return {
    wave,
    baseCoins,
    speedCoins,
    bossCoins,
    totalEarned,
    speedText,
    speedClass,
    elapsedFormatted: `${String(em).padStart(2, '0')}:${String(es).padStart(2, '0')}`,
    targetFormatted: `${String(tm).padStart(2, '0')}:${String(ts).padStart(2, '0')}`,
    kills: params.kills || 0,
    isFinalWave: wave >= maxWaves,
  };
}

export interface ClientEnvironmentInfo {
  isIOS: boolean;
  isZalo: boolean;
  isMessenger: boolean;
  isInAppBrowser: boolean;
  isFileProtocol: boolean;
  isStandalonePwa: boolean;
  supportsNativeFullscreen: boolean;
}

export function detectClientEnvironment(params: {
  userAgent: string;
  protocol: string;
  hasNativeFullscreen: boolean;
  fullscreenEnabled?: boolean;
  isStandalone?: boolean;
  maxTouchPoints?: number;
}): ClientEnvironmentInfo {
  const ua = params.userAgent || '';
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && (params.maxTouchPoints || 0) > 1);
  const isZalo = /Zalo/i.test(ua);
  const isMessenger = /FBAN|FBAV|Messenger/i.test(ua);
  const isLineOrInstagram = /Instagram|Line\//i.test(ua);
  const isInAppBrowser = isZalo || isMessenger || isLineOrInstagram;
  const isFileProtocol = isLocalFileProtocol(params.protocol);
  const isStandalonePwa = Boolean(params.isStandalone);
  const fsAllowed = params.fullscreenEnabled !== false;
  const supportsNativeFullscreen = Boolean(params.hasNativeFullscreen) && fsAllowed && !isIOS;

  return {
    isIOS,
    isZalo,
    isMessenger,
    isInAppBrowser,
    isFileProtocol,
    isStandalonePwa,
    supportsNativeFullscreen,
  };
}

export type TaiDuDroneMode = 'attack' | 'guard' | 'pursuit';

export const TAI_DU_DRONE_MODES: TaiDuDroneMode[] = ['attack', 'guard', 'pursuit'];

export const LUAN_C3_MONOCHROME_DURATION = 1.5;

export const TAI_DU_DRONE_OVERDRIVE_DURATION = 3.0;
export const TAI_DU_MAX_TURRETS = 2;

export function cycleTaiDuDroneMode(current: TaiDuDroneMode): TaiDuDroneMode {
  const idx = TAI_DU_DRONE_MODES.indexOf(current);
  return TAI_DU_DRONE_MODES[(idx + 1) % TAI_DU_DRONE_MODES.length];
}

export function getTaiDuDroneProfile(mode: TaiDuDroneMode) {
  if (mode === 'guard') {
    return {
      mode: 'guard' as const,
      label: 'Hộ Vệ',
      color: '#34D399',
      fireInterval: 0.92,
      damageScale: 0.26,
      dmgRatio: 0.26,
      orbitRadius: 42,
      orbitDist: 42,
      scanRange: 290,
      prioritizeLowHp: false,
      healInterval: 1.7,
      healPctMaxHp: 0.03,
      healPct: 0.03,
      guardAbsorbPct: 0.2,
      guardPulseThreshold: 160,
      guardPulseHealRatio: 0.08,
      pursuitSpeedBonus: 0,
      executeThreshold: 0,
      executeBonusMult: 1,
    };
  }
  if (mode === 'pursuit') {
    return {
      mode: 'pursuit' as const,
      label: 'Truy Kích',
      color: '#F97316',
      fireInterval: 0.46,
      damageScale: 0.38,
      dmgRatio: 0.38,
      orbitRadius: 118,
      orbitDist: 118,
      scanRange: 480,
      prioritizeLowHp: true,
      healInterval: 0,
      healPctMaxHp: 0,
      healPct: 0,
      guardAbsorbPct: 0,
      guardPulseThreshold: 0,
      guardPulseHealRatio: 0,
      pursuitSpeedBonus: 24,
      executeThreshold: 0.35,
      executeBonusMult: 1.25,
    };
  }
  return {
    mode: 'attack' as const,
    label: 'Tấn Công',
    color: '#38BDF8',
    fireInterval: 0.55,
    damageScale: 0.44,
    dmgRatio: 0.44,
    orbitRadius: 56,
    orbitDist: 56,
    scanRange: 390,
    prioritizeLowHp: false,
    healInterval: 0,
    healPctMaxHp: 0,
    healPct: 0,
    guardAbsorbPct: 0,
    guardPulseThreshold: 0,
    guardPulseHealRatio: 0,
    pursuitSpeedBonus: 0,
    executeThreshold: 0,
    executeBonusMult: 1,
  };
}

export function computeTaiDuDroneShot(params: {
  mode: TaiDuDroneMode;
  effectiveAtk: number;
  overdriveActive?: boolean;
  targetHpRatio?: number;
}) {
  const profile = getTaiDuDroneProfile(params.mode);
  const overdriveMult = params.overdriveActive ? 1.18 : 1;
  const fireInterval = params.overdriveActive ? Math.round(profile.fireInterval * 0.65 * 100) / 100 : profile.fireInterval;
  const isExecute =
    profile.executeThreshold > 0 &&
    typeof params.targetHpRatio === 'number' &&
    params.targetHpRatio <= profile.executeThreshold;
  const execMult = isExecute ? profile.executeBonusMult : 1;
  const damage = Math.max(1, Math.round(Math.max(1, params.effectiveAtk) * profile.dmgRatio * overdriveMult * execMult));
  return {
    damage,
    fireInterval,
    isExecute,
    pierceLeft: params.mode === 'pursuit' ? 2 : 1,
  };
}

export function computeNguyenOverhealConversion(params: {
  currentHp: number;
  maxHp: number;
  currentShield: number;
  rawHeal: number;
  healAmp?: number;
  lowHpThreshold?: number;
  lowHpBonusAmp?: number;
  shieldCapRatio?: number;
  convertOverheal?: boolean;
}) {
  const maxHp = Math.max(1, params.maxHp);
  const currentHp = Math.max(0, Math.min(maxHp, params.currentHp));
  const currentShield = Math.max(0, params.currentShield || 0);
  const rawHeal = Math.max(0, params.rawHeal || 0);
  const threshold = params.lowHpThreshold ?? 0.45;
  const isLowHp = currentHp / maxHp <= threshold;
  const lowHpMult = isLowHp ? 1 + (params.lowHpBonusAmp ?? 0.35) : 1;
  const ampMult = 1 + Math.max(0, params.healAmp || 0);
  const totalEffectiveHeal = Math.round(rawHeal * ampMult * lowHpMult);

  const missingHp = Math.max(0, maxHp - currentHp);
  const actualHpHealed = Math.min(missingHp, totalEffectiveHeal);
  const nextHp = currentHp + actualHpHealed;

  const overheal = Math.max(0, totalEffectiveHeal - actualHpHealed);
  const shieldCap = Math.round(maxHp * (params.shieldCapRatio ?? 0.65));
  const convert = params.convertOverheal !== false;
  const shieldAdded = convert ? Math.max(0, Math.min(overheal, Math.max(0, shieldCap - currentShield))) : 0;
  const nextShield = currentShield + shieldAdded;

  return {
    nextHp,
    nextShield,
    actualHpHealed,
    healedHp: actualHpHealed,
    shieldAdded,
    overheal,
    totalEffectiveHeal,
    isLowHp,
  };
}

export function computeLuanPortalBeamTransform(params: {
  baseDamage: number;
  baseRange: number;
  portalCount: number;
  passThroughCount: number;
}) {
  const passed = Math.max(0, params.passThroughCount || 0);
  if (passed <= 0) {
    return {
      damage: Math.round(params.baseDamage),
      range: Math.round(params.baseRange),
      splitStreams: 1,
      boosted: false,
    };
  }
  const activePortals = Math.max(1, Math.min(3, params.portalCount || 1));
  const splitStreams = activePortals >= 2 ? 3 : 2;
  return {
    damage: Math.round(params.baseDamage * 1.28),
    range: Math.round(params.baseRange * 1.45),
    splitStreams,
    boosted: true,
  };
}

export function computeItemParryAndReflect(params: {
  incomingDamage: number;
  parryChance?: number;
  reflectPct?: number;
  damageReduction?: number;
  parryRoll?: number;
}) {
  const incoming = Math.max(0, params.incomingDamage || 0);
  const dr = Math.max(0, Math.min(0.75, params.damageReduction || 0));
  const parryChance = Math.max(0, Math.min(0.6, params.parryChance || 0));
  const roll = params.parryRoll ?? 1;
  const parried = parryChance > 0 && roll < parryChance;

  if (parried) {
    const damageTaken = Math.max(1, Math.round(incoming * 0.2 * (1 - dr)));
    const reflectDamage = Math.round(incoming * (0.45 + Math.max(0, params.reflectPct || 0)));
    return { parried: true, damageTaken, reflectDamage };
  }

  const damageTaken = Math.max(1, Math.round(incoming * (1 - dr)));
  const reflectDamage = Math.round(incoming * Math.max(0, params.reflectPct || 0));
  return { parried: false, damageTaken, reflectDamage };
}

export function computeDanhDragonFormModifiers(active: boolean) {
  return {
    duration: 12,
    cooldown: 22,
    ccImmune: active,
    damageReductionBonus: active ? 0.35 : 0,
    attackSpeedMult: active ? 1.35 : 1.0,
    basicDmgMult: active ? 1.35 : 1.0,
    transformsC1C2ToFireBreath: active,
  };
}

export type LayoutMode = 'auto' | 'portrait' | 'standard';
export type PortraitFovPreset = 'wide' | 'balanced' | 'close';

export interface CameraViewportConfig {
  isPortrait: boolean;
  zoom: number;
  focusX: number;
  focusY: number;
  visibleWorldW: number;
  visibleWorldH: number;
}

export function isPortraitViewport(
  viewW: number,
  viewH: number,
  layoutMode: LayoutMode = 'auto'
): boolean {
  if (layoutMode === 'portrait') return true;
  if (layoutMode === 'standard') return false;
  return viewW > 0 && viewH > 0 && viewH > viewW && viewW <= 760;
}

export function computeCameraViewportConfig(params: {
  viewW: number;
  viewH: number;
  layoutMode?: LayoutMode;
  fovPreset?: PortraitFovPreset;
}): CameraViewportConfig {
  const viewW = Math.max(1, Number(params.viewW) || 1);
  const viewH = Math.max(1, Number(params.viewH) || 1);
  const layoutMode: LayoutMode = params.layoutMode || 'auto';
  const fovPreset: PortraitFovPreset = params.fovPreset || 'balanced';
  const isPortrait = isPortraitViewport(viewW, viewH, layoutMode);

  if (!isPortrait) {
    // On compact landscape phones (short viewport height), zoom out gently so controls moved inward never crowd vertical visibility
    if (viewH > 0 && viewH <= 540 && viewW >= 540) {
      const targetH = 560;
      const zoom = Math.round(Math.max(0.7, Math.min(1, viewH / targetH)) * 1000) / 1000;
      return {
        isPortrait: false,
        zoom,
        focusX: viewW / 2,
        focusY: Math.round(viewH * 0.44),
        visibleWorldW: Math.round(viewW / zoom),
        visibleWorldH: Math.round(viewH / zoom),
      };
    }
    return {
      isPortrait: false,
      zoom: 1,
      focusX: viewW / 2,
      focusY: viewH / 2,
      visibleWorldW: viewW,
      visibleWorldH: viewH,
    };
  }

  const presetBounds: Record<PortraitFovPreset, { targetW: number; minZoom: number; maxZoom: number }> = {
    wide: { targetW: 820, minZoom: 0.44, maxZoom: 0.88 },
    balanced: { targetW: 720, minZoom: 0.48, maxZoom: 0.9 },
    close: { targetW: 560, minZoom: 0.58, maxZoom: 0.96 },
  };
  const cfg = presetBounds[fovPreset] || presetBounds.balanced;
  const rawZoom = viewW / cfg.targetW;
  const zoom = Math.round(Math.max(cfg.minZoom, Math.min(cfg.maxZoom, rawZoom)) * 1000) / 1000;
  const focusX = viewW / 2;
  const focusY = Math.round(viewH * 0.42);

  return {
    isPortrait: true,
    zoom,
    focusX,
    focusY,
    visibleWorldW: Math.round(viewW / zoom),
    visibleWorldH: Math.round(viewH / zoom),
  };
}

export function screenToWorldWithCamera(
  screenX: number,
  screenY: number,
  cameraX: number,
  cameraY: number,
  vp: CameraViewportConfig
): { x: number; y: number } {
  const z = vp.zoom > 0 ? vp.zoom : 1;
  return {
    x: (screenX - vp.focusX) / z + cameraX,
    y: (screenY - vp.focusY) / z + cameraY,
  };
}

export function worldToScreenWithCamera(
  worldX: number,
  worldY: number,
  cameraX: number,
  cameraY: number,
  vp: CameraViewportConfig
): { x: number; y: number } {
  const z = vp.zoom > 0 ? vp.zoom : 1;
  return {
    x: vp.focusX + (worldX - cameraX) * z,
    y: vp.focusY + (worldY - cameraY) * z,
  };
}

export function computeJoystickDragRadius(zoneWidthPx: number): number {
  if (!Number.isFinite(zoneWidthPx) || zoneWidthPx <= 0) return 42;
  return Math.max(28, Math.min(44, Math.round(zoneWidthPx * 0.31)));
}

export const DUY_PASSIVE_MAX_MULT = 4.5;
export const DUY_PASSIVE_RAMP_SEC = 4.5;
export const DUY_QUIET_REGEN_DELAY = 1.2;
export const DUY_DECOY_DURATION = 5.0;
export const DUY_DECOY_BLAST_RADIUS = 195;
export const DUY_DECOY_REFLECT_RATIO = 0.12;
export const DUY_C2_BASE_SHURIKENS = 3;
export const DUY_C2_BONUS_ATK_STEP = 30;
export const DUY_C2_STUN_DUR = 0.75;
export const DUY_C3_BASE_SHURIKENS = 40;
export const DUY_C3_BONUS_ATK_STEP = 30;
export const DUY_C3_SHURIKENS_PER_STEP = 3;
export const DUY_C3_BASE_DMG = 12;
export const DUY_C3_ATK_RATIO = 0.16;
export const DUY_C3_HEAL_PER_HIT = 100;

export function computeDuyPassiveMultiplier(idleSeconds: number): number {
  const t = Math.max(0, Number.isFinite(idleSeconds) ? idleSeconds : 0);
  const ratio = Math.min(1, t / DUY_PASSIVE_RAMP_SEC);
  return Math.round((1 + ratio * (DUY_PASSIVE_MAX_MULT - 1)) * 1000) / 1000;
}

export function computeDuyDecoyBlastDamage(absorbedDamage: number, passiveMultiplier = 1, fallbackAtk = 0): number {
  const absorbed = Math.max(0, Number.isFinite(absorbedDamage) ? absorbedDamage : 0);
  const mult = Math.max(1, Number.isFinite(passiveMultiplier) ? passiveMultiplier : 1);
  if (absorbed > 0) {
    return Math.round(absorbed * DUY_DECOY_REFLECT_RATIO * mult);
  }
  const atk = Math.max(0, Number.isFinite(fallbackAtk) ? fallbackAtk : 0);
  return Math.round((28 + 0.2 * atk) * mult);
}

export function computeDuyC2ShurikenCount(bonusPhysicalAtk: number): number {
  const bonus = Math.max(0, Number.isFinite(bonusPhysicalAtk) ? bonusPhysicalAtk : 0);
  return DUY_C2_BASE_SHURIKENS + Math.floor(bonus / DUY_C2_BONUS_ATK_STEP);
}

export function computeDuyC3ShurikenCount(effectiveAtk: number): number {
  const atk = Math.max(0, Number.isFinite(effectiveAtk) ? effectiveAtk : 0);
  return DUY_C3_BASE_SHURIKENS + Math.floor(atk / DUY_C3_BONUS_ATK_STEP) * DUY_C3_SHURIKENS_PER_STEP;
}

export function computeDuyC3ShurikenDamage(effectiveAtk: number, passiveMultiplier = 1): number {
  const atk = Math.max(0, Number.isFinite(effectiveAtk) ? effectiveAtk : 0);
  const mult = Math.max(1, Number.isFinite(passiveMultiplier) ? passiveMultiplier : 1);
  return Math.round((DUY_C3_BASE_DMG + DUY_C3_ATK_RATIO * atk) * mult);
}

export interface DecoyCandidate {
  id: number | string;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  visualOnly?: boolean;
}

export function selectMonsterTargetWithDecoy<T extends { x: number; y: number }>(
  playerCandidates: T[],
  decoys: DecoyCandidate[],
  fromX: number,
  fromY: number
): { kind: 'decoy'; decoy: DecoyCandidate } | { kind: 'player'; player: T } | null {
  let bestDecoy: DecoyCandidate | null = null;
  let bestDecoyDist = Infinity;
  for (const d of decoys) {
    if (!d || d.visualOnly || d.life >= d.maxLife) continue;
    const dist = Math.hypot(d.x - fromX, d.y - fromY);
    if (dist < bestDecoyDist) {
      bestDecoyDist = dist;
      bestDecoy = d;
    }
  }
  if (bestDecoy) {
    return { kind: 'decoy', decoy: bestDecoy };
  }
  let bestPlayer: T | null = null;
  let bestPlayerDist = Infinity;
  for (const p of playerCandidates) {
    if (!p) continue;
    const dist = Math.hypot(p.x - fromX, p.y - fromY);
    if (dist < bestPlayerDist) {
      bestPlayerDist = dist;
      bestPlayer = p;
    }
  }
  return bestPlayer ? { kind: 'player', player: bestPlayer } : null;
}

export type HeroClassRole = 'fighter' | 'assassin' | 'marksman' | 'mage' | 'tank';
export type HeroRoleFilter = 'all' | HeroClassRole;

export const HERO_ROLE_CATALOG: Record<string, HeroClassRole> = {
  dung: 'fighter',
  eohyen: 'fighter',
  danh: 'fighter',
  dang: 'fighter',
  thien: 'fighter',
  tin: 'assassin',
  bao: 'assassin',
  duy: 'assassin',
  phong: 'assassin',
  trung: 'mage',
  duccong: 'mage',
  luan: 'mage',
  thanh: 'mage',
  kin: 'marksman',
  longhoi: 'marksman',
  taidu: 'marksman',
  nhi: 'marksman',
  gau: 'tank',
  nguyen: 'tank',
  ducanh: 'tank',
  minh: 'mage',
  bach: 'assassin',
  thai: 'fighter',
  khair: 'marksman',
  uyen: 'tank',
  hau: 'assassin',
  lam: 'mage',
  sany: 'mage',
  nhat: 'marksman',
  tuan: 'assassin',
};

export const HERO_ROLE_ORDER: HeroRoleFilter[] = [
  'all',
  'fighter',
  'assassin',
  'marksman',
  'mage',
  'tank',
];

export const HERO_ROLE_LABELS: Record<'vi' | 'en', Record<HeroRoleFilter, string>> = {
  vi: {
    all: 'Tất Cả',
    fighter: 'Đấu Sĩ',
    assassin: 'Sát Thủ',
    marksman: 'Xạ Thủ',
    mage: 'Pháp Sư',
    tank: 'Hộ Vệ',
  },
  en: {
    all: 'All',
    fighter: 'Fighter',
    assassin: 'Assassin',
    marksman: 'Marksman',
    mage: 'Mage',
    tank: 'Tank',
  },
};

export function getHeroRoleKey(heroId: string): HeroClassRole {
  return HERO_ROLE_CATALOG[heroId] || 'fighter';
}

export function filterHeroesByRole<T extends { id: string }>(
  heroes: readonly T[],
  roleFilter: HeroRoleFilter
): T[] {
  if (!Array.isArray(heroes)) return [];
  if (!roleFilter || roleFilter === 'all') return [...heroes];
  return heroes.filter((h) => getHeroRoleKey(h?.id) === roleFilter);
}

export const PHONG_MAX_ILLUSIONS = 4;
export const PHONG_ILLUSION_DURATION = 5.5;
export const PHONG_KILL_HEAL_RATIO = 0.08;
export const PHONG_KILL_CD_REFUND = 1.2;

export function computePhongIllusionHitHeal(maxHp: number, ap: number): number {
  const safeMax = Math.max(1, maxHp || 1);
  const safeAp = Math.max(0, ap || 0);
  return Math.max(1, Math.round(safeMax * 0.014 + safeAp * 0.18));
}

export function computePhongMissingHpScale(targetHp: number, targetMaxHp: number): number {
  const safeMax = Math.max(1, targetMaxHp || 1);
  const safeHp = Math.max(0, Math.min(safeMax, targetHp ?? safeMax));
  const missingRatio = (safeMax - safeHp) / safeMax;
  return Number((1 + Math.min(1.2, missingRatio * 1.2)).toFixed(4));
}

export function computePhongC3SlashDamage({
  baseDamage,
  targetHp,
  targetMaxHp,
  isBoss = false,
}: {
  baseDamage: number;
  targetHp: number;
  targetMaxHp: number;
  isBoss?: boolean;
}): number {
  const rawScale = computePhongMissingHpScale(targetHp, targetMaxHp);
  const cappedScale = isBoss ? Math.min(1.85, rawScale) : rawScale;
  return Math.max(1, Math.round(Math.max(0, baseDamage) * cappedScale));
}

export const DANG_RAGE_MAX = 100;
export const DANG_ARMOR_DURATION = 3.2;
export const DANG_ARMOR_DR = 0.42;
export const DANG_C3_AS_BONUS = 0.5;
export const DANG_C3_AS_DURATION = 5.0;

export function computeDangRageGain({
  baseGain,
  currentHp,
  maxHp,
}: {
  baseGain: number;
  currentHp: number;
  maxHp: number;
}): number {
  const safeMax = Math.max(1, maxHp || 1);
  const hpRatio = Math.max(0, Math.min(1, (currentHp ?? safeMax) / safeMax));
  const missingBoost = Math.min(1, Math.max(0, (1 - hpRatio) / 0.8)) * 1.2;
  return Math.max(0, Math.round(Math.max(0, baseGain) * (1 + missingBoost) * 10) / 10);
}

export function computeDangC1WaveHeal(maxHp: number, enemiesHit: number): number {
  const safeMax = Math.max(1, maxHp || 1);
  const count = Math.max(0, enemiesHit || 0);
  if (count <= 0) return 0;
  const ratio = Math.min(0.14, 0.032 + count * 0.018);
  return Math.max(1, Math.round(safeMax * ratio));
}

export const THIEN_ENERGY_MAX = 100;
export const THIEN_ASCENDED_DURATION = 7.0;
export const THIEN_GOD_MODE_CDR_MULT = 5.5;
export const THIEN_GOD_MODE_DMG_MULT = 2.2;
export const THIEN_GOD_MODE_REGEN_PER_SEC = 420;
export const THIEN_C1_SWORD_COUNT = 12;

export function computeThienPassiveGain({
  currentEnergy,
  amount,
  isAscended = false,
}: {
  currentEnergy: number;
  amount: number;
  isAscended?: boolean;
}): { nextEnergy: number; triggeredAscension: boolean } {
  const cur = Math.max(0, Math.min(THIEN_ENERGY_MAX, Number.isFinite(currentEnergy) ? currentEnergy : 0));
  const add = Math.max(0, Number.isFinite(amount) ? amount : 0);
  if (isAscended) {
    return { nextEnergy: THIEN_ENERGY_MAX, triggeredAscension: false };
  }
  const sum = Math.min(THIEN_ENERGY_MAX, Math.round((cur + add) * 10) / 10);
  if (sum >= THIEN_ENERGY_MAX) {
    return { nextEnergy: THIEN_ENERGY_MAX, triggeredAscension: true };
  }
  return { nextEnergy: sum, triggeredAscension: false };
}

export function computeThienCooldownTickRate({
  baseCdr = 0,
  isAscended = false,
  godMode = false,
}: {
  baseCdr?: number;
  isAscended?: boolean;
  godMode?: boolean;
}): number {
  const clampedCdr = Math.max(0, Math.min(0.7, Number.isFinite(baseCdr) ? baseCdr : 0));
  let rate = 1 / Math.max(0.3, 1 - clampedCdr);
  if (isAscended) rate *= 1.45;
  if (godMode) rate *= THIEN_GOD_MODE_CDR_MULT;
  return Number(rate.toFixed(4));
}

export function computeThienAscendedModifiers({
  isAscended = false,
  godMode = false,
}: {
  isAscended?: boolean;
  godMode?: boolean;
}): { dmgMult: number; cdrTickRate: number; regenPerSec: number } {
  const dmgMult = (isAscended ? 1.38 : 1.0) * (godMode ? THIEN_GOD_MODE_DMG_MULT : 1.0);
  const regenPerSec = (isAscended ? 160 : 0) + (godMode ? THIEN_GOD_MODE_REGEN_PER_SEC : 0);
  const cdrTickRate = computeThienCooldownTickRate({ baseCdr: 0, isAscended, godMode });
  return {
    dmgMult: Number(dmgMult.toFixed(4)),
    cdrTickRate,
    regenPerSec,
  };
}

export function computeThienC1SwordDamage({
  atk,
  ap,
  isBoss = false,
}: {
  atk: number;
  ap: number;
  isBoss?: boolean;
}): number {
  const safeAtk = Math.max(0, atk || 0);
  const safeAp = Math.max(0, ap || 0);
  const base = 75 + safeAtk * 0.65 + safeAp * 0.72;
  return Math.max(1, Math.round(isBoss ? base * 1.15 : base));
}

export function computeThienC2Detonation({
  storedDamage,
  atk,
  ap,
  maxHp,
}: {
  storedDamage: number;
  atk: number;
  ap: number;
  maxHp: number;
}): { damage: number; heal: number; shield: number } {
  const safeStored = Math.max(0, storedDamage || 0);
  const safeAtk = Math.max(0, atk || 0);
  const safeAp = Math.max(0, ap || 0);
  const safeMaxHp = Math.max(1, maxHp || 5000);
  const damage = Math.max(1, Math.round(240 + safeAtk * 1.1 + safeAp * 1.55 + safeStored * 1.45));
  const heal = Math.max(1, Math.round(safeMaxHp * 0.12 + safeAp * 0.8 + safeStored * 0.35));
  const shield = Math.max(1, Math.round(safeMaxHp * 0.14 + safeAp * 1.1 + safeStored * 0.45));
  return { damage, heal, shield };
}

export function computeThienC4JudgementDamage({
  atk,
  ap,
  targetMaxHp,
  isBoss = false,
}: {
  atk: number;
  ap: number;
  targetMaxHp: number;
  isBoss?: boolean;
}): { damage: number; executeRegular: boolean } {
  const safeAtk = Math.max(0, atk || 0);
  const safeAp = Math.max(0, ap || 0);
  const safeTargetMax = Math.max(1, targetMaxHp || 1);
  if (!isBoss) {
    return {
      damage: Math.max(Math.round(safeTargetMax * 1.2), Math.round(1200 + safeAtk * 2.5 + safeAp * 3.5)),
      executeRegular: true,
    };
  }
  return {
    damage: Math.max(1, Math.round(820 + safeAtk * 2.4 + safeAp * 3.4)),
    executeRegular: false,
  };
}

export function computeThienDamageBreakdownTotal(breakdown: Partial<Record<'atk' | 'c1' | 'c2' | 'c3' | 'c4', number>> | null | undefined): number {
  if (!breakdown) return 0;
  return (
    Math.max(0, Math.round(breakdown.atk || 0)) +
    Math.max(0, Math.round(breakdown.c1 || 0)) +
    Math.max(0, Math.round(breakdown.c2 || 0)) +
    Math.max(0, Math.round(breakdown.c3 || 0)) +
    Math.max(0, Math.round(breakdown.c4 || 0))
  );
}

// =====================================================================
// THANH (PHÁP SƯ MÃNG XÀ) & NHI (XẠ THỦ ĐỘC DƯỢC) COMBAT HELPERS
// =====================================================================

export const THANH_ECHO_DELAY = 0.8;
export const THANH_ECHO_DMG_RATIO = 0.35;
export const THANH_ECHO_MAX_QUEUE = 6;
export const THANH_PASSIVE_BURST_WINDOW = 1.5;
export const THANH_PASSIVE_BURST_THRESHOLD_RATIO = 0.16;
export const THANH_PASSIVE_SHIELD_RATIO = 0.12;
export const THANH_PASSIVE_HEAL_RATIO = 0.06;
export const THANH_PASSIVE_CD = 18;
export const THANH_C1_POISON_DURATION = 2.0;
export const THANH_C1_MULTI_HIT_BONUS = 0.4;
export const THANH_C1_HEAL_MAX_RATIO = 0.09;
export const THANH_C2_MAX_SWALLOW_PER_CAST = 4;
export const THANH_C2_ZONE_DURATION = 5.0;
export const THANH_C2_ZONE_SLOW = 0.3;
export const THANH_C2_HEAL_RATIO_PER_TICK = 0.028;
export const THANH_C3_GUARD_COUNT = 4;
export const THANH_C3_GUARD_DURATION = 7.0;
export const THANH_C3_GUARD_DR = 0.22;
export const THANH_C3_SACRIFICE_HP_THRESHOLD = 0.35;
export const THANH_C3_SACRIFICE_SHIELD_RATIO = 0.1;
export const THANH_C3_SACRIFICE_HEAL_RATIO = 0.08;
export const THANH_C3_SACRIFICE_ICD = 2.5;

export function evaluateThanhBurstPassive({
  events,
  now,
  incomingDamage,
  maxHp,
  passiveCd,
}: {
  events: ReadonlyArray<{ time: number; amount: number }>;
  now: number;
  incomingDamage: number;
  maxHp: number;
  passiveCd: number;
}): {
  recentEvents: Array<{ time: number; amount: number }>;
  burstSum: number;
  triggered: boolean;
  shield: number;
  heal: number;
  nextCooldown: number;
} {
  const safeMaxHp = Math.max(1, maxHp || 1050);
  const safeNow = Number.isFinite(now) ? now : 0;
  const cutoff = safeNow - THANH_PASSIVE_BURST_WINDOW;
  const recentEvents = Array.isArray(events)
    ? events.filter((ev) => ev && ev.time >= cutoff && ev.amount > 0).map((ev) => ({ time: ev.time, amount: ev.amount }))
    : [];
  const dmg = Math.max(0, Number.isFinite(incomingDamage) ? incomingDamage : 0);
  if (dmg > 0) recentEvents.push({ time: safeNow, amount: dmg });
  if (recentEvents.length > 24) recentEvents.splice(0, recentEvents.length - 24);
  const burstSum = recentEvents.reduce((acc, ev) => acc + ev.amount, 0);
  const threshold = Math.max(1, Math.round(safeMaxHp * THANH_PASSIVE_BURST_THRESHOLD_RATIO));
  const cd = Math.max(0, Number.isFinite(passiveCd) ? passiveCd : 0);
  if (cd <= 0 && burstSum >= threshold) {
    return {
      recentEvents: [],
      burstSum,
      triggered: true,
      shield: Math.max(1, Math.round(safeMaxHp * THANH_PASSIVE_SHIELD_RATIO)),
      heal: Math.max(1, Math.round(safeMaxHp * THANH_PASSIVE_HEAL_RATIO)),
      nextCooldown: THANH_PASSIVE_CD,
    };
  }
  return {
    recentEvents,
    burstSum,
    triggered: false,
    shield: 0,
    heal: 0,
    nextCooldown: cd,
  };
}

export function computeThanhC1SnakeDamage({
  ap,
  atk,
  priorHitsOnTarget = 0,
  isEcho = false,
}: {
  ap: number;
  atk: number;
  priorHitsOnTarget?: number;
  isEcho?: boolean;
}): number {
  const safeAp = Math.max(0, ap || 0);
  const safeAtk = Math.max(0, atk || 0);
  const base = 54 + safeAp * 0.92 + safeAtk * 0.35;
  const repeatMult = priorHitsOnTarget > 0 ? 1 + THANH_C1_MULTI_HIT_BONUS : 1;
  const echoMult = isEcho ? THANH_ECHO_DMG_RATIO : 1;
  return Math.max(1, Math.round(base * repeatMult * echoMult));
}

export function computeThanhC1BoundedHeal({
  maxHp,
  ap,
  alreadyHealed,
  isEcho = false,
}: {
  maxHp: number;
  ap: number;
  alreadyHealed: number;
  isEcho?: boolean;
}): number {
  const safeMax = Math.max(1, maxHp || 1050);
  const safeAp = Math.max(0, ap || 0);
  const capRatio = isEcho ? THANH_C1_HEAL_MAX_RATIO * THANH_ECHO_DMG_RATIO : THANH_C1_HEAL_MAX_RATIO;
  const cap = Math.max(10, Math.round(safeMax * capRatio + safeAp * (isEcho ? 0.16 : 0.45)));
  const remaining = Math.max(0, cap - Math.max(0, alreadyHealed || 0));
  if (remaining <= 0) return 0;
  const stepHeal = Math.max(6, Math.round((safeMax * 0.022 + safeAp * 0.14) * (isEcho ? THANH_ECHO_DMG_RATIO : 1)));
  return Math.min(remaining, stepHeal);
}

const THANH_LARGE_MONSTER_KINDS = new Set(['brute', 'shield_knight', 'boss']);

export function isThanhC2SwallowEligible({
  kind,
  radius = 16,
  isMiniBoss = false,
  swallowedCount = 0,
  isEcho = false,
}: {
  kind: string;
  radius?: number;
  isMiniBoss?: boolean;
  swallowedCount?: number;
  isEcho?: boolean;
}): boolean {
  if (isEcho) return false;
  if (!kind || kind === 'boss' || isMiniBoss || THANH_LARGE_MONSTER_KINDS.has(kind)) return false;
  if ((radius || 0) > 21) return false;
  return (swallowedCount || 0) < THANH_C2_MAX_SWALLOW_PER_CAST;
}

export function computeThanhC2Damage({
  ap,
  atk,
  isLargeOrBoss = false,
  isEcho = false,
}: {
  ap: number;
  atk: number;
  isLargeOrBoss?: boolean;
  isEcho?: boolean;
}): number {
  const safeAp = Math.max(0, ap || 0);
  const safeAtk = Math.max(0, atk || 0);
  const base = isLargeOrBoss ? 128 + safeAp * 1.95 + safeAtk * 0.65 : 88 + safeAp * 1.35 + safeAtk * 0.45;
  return Math.max(1, Math.round(base * (isEcho ? THANH_ECHO_DMG_RATIO : 1)));
}

export function computeThanhC3Sacrifice({
  currentHp,
  maxHp,
  guardCount,
  sacrificeIcd,
  hitDamage,
}: {
  currentHp: number;
  maxHp: number;
  guardCount: number;
  sacrificeIcd: number;
  hitDamage: number;
}): {
  shouldSacrifice: boolean;
  shield: number;
  heal: number;
  nextIcd: number;
} {
  const safeMax = Math.max(1, maxHp || 1050);
  const safeHp = Math.max(0, currentHp || 0);
  const inDanger =
    safeHp > 0 &&
    (safeHp <= safeMax * THANH_C3_SACRIFICE_HP_THRESHOLD || hitDamage >= safeMax * 0.14);
  if ((guardCount || 0) > 0 && (sacrificeIcd || 0) <= 0 && inDanger) {
    return {
      shouldSacrifice: true,
      shield: Math.max(1, Math.round(safeMax * THANH_C3_SACRIFICE_SHIELD_RATIO)),
      heal: Math.max(1, Math.round(safeMax * THANH_C3_SACRIFICE_HEAL_RATIO)),
      nextIcd: THANH_C3_SACRIFICE_ICD,
    };
  }
  return {
    shouldSacrifice: false,
    shield: 0,
    heal: 0,
    nextIcd: Math.max(0, sacrificeIcd || 0),
  };
}

export type NhiAmmoType = 'purple' | 'green' | 'life';
export const NHI_AMMO_TYPES: readonly NhiAmmoType[] = ['purple', 'green', 'life'] as const;

export const NHI_PASSIVE_HP_THRESHOLD = 0.5;
export const NHI_PASSIVE_HEAL_RATIO = 0.12;
export const NHI_PASSIVE_MIST_DURATION = 4.0;
export const NHI_PASSIVE_SLOW = 0.3;
export const NHI_PASSIVE_CD = 24;
export const NHI_C2_MAX_ZONES = 6;
export const NHI_C2_ZONE_DURATION = 5.0;
export const NHI_C2_TETHER_RANGE = 260;
export const NHI_C2_HEAL_INTERVAL = 0.5;
export const NHI_C2_HEAL_RATIO_PER_TICK = 0.026;
export const NHI_C3_FIRST_HIT_MULT = 1.35;
export const NHI_C3_BOSS_CURRENT_HP_PCT = 0.05;
export const NHI_C3_BOSS_PCT_CAP = 340;
export const NHI_C3_HEAL_RATIO = 0.18;
export const NHI_C3_HEAL_MAX_RATIO = 0.16;

export function cycleNhiAmmoType(current: NhiAmmoType | string = 'purple'): NhiAmmoType {
  const idx = NHI_AMMO_TYPES.indexOf(current as NhiAmmoType);
  if (idx < 0) return 'green';
  return NHI_AMMO_TYPES[(idx + 1) % NHI_AMMO_TYPES.length];
}

export function getNhiAmmoProfile(ammo: NhiAmmoType | string = 'purple'): {
  id: NhiAmmoType;
  labelVi: string;
  labelEn: string;
  color: string;
  dmgMult: number;
  pierceLeft: number;
  aoeRadius: number;
  slowFactor: number;
  slowDur: number;
  poisonDur: number;
  poisonMult: number;
  healRatio: number;
} {
  if (ammo === 'green') {
    return {
      id: 'green',
      labelVi: 'Lục Dược',
      labelEn: 'Green Venom',
      color: '#22C55E',
      dmgMult: 0.96,
      pierceLeft: 1,
      aoeRadius: 88,
      slowFactor: 0.3,
      slowDur: 2.0,
      poisonDur: 1.5,
      poisonMult: 0.65,
      healRatio: 0,
    };
  }
  if (ammo === 'life') {
    return {
      id: 'life',
      labelVi: 'Sinh Dược',
      labelEn: 'Vital Tonic',
      color: '#34D399',
      dmgMult: 0.92,
      pierceLeft: 3,
      aoeRadius: 0,
      slowFactor: 0,
      slowDur: 0,
      poisonDur: 1.5,
      poisonMult: 0.6,
      healRatio: 0.15,
    };
  }
  return {
    id: 'purple',
    labelVi: 'Tử Dược',
    labelEn: 'Purple Toxin',
    color: '#A855F7',
    dmgMult: 1.04,
    pierceLeft: 1,
    aoeRadius: 0,
    slowFactor: 0,
    slowDur: 0,
    poisonDur: 3.0,
    poisonMult: 1.35,
    healRatio: 0,
  };
}

export function computeNhiPoisonDps({
  stacks,
  ap,
  atk,
  isBoss = false,
}: {
  stacks: number;
  ap: number;
  atk: number;
  isBoss?: boolean;
}): number {
  const safeStacks = Math.max(1, Math.min(5, Math.floor(stacks || 1)));
  const safeAp = Math.max(0, ap || 0);
  const safeAtk = Math.max(0, atk || 0);
  const raw = (14 + safeAp * 0.42 + safeAtk * 0.2) * (1 + (safeStacks - 1) * 0.25);
  return Math.max(6, Math.round(isBoss ? Math.min(220, raw * 0.85) : raw));
}

export function computeNhiC1LifeHeal({
  damageDealt,
  maxHp,
  alreadyHealed,
  isSkillShot = false,
}: {
  damageDealt: number;
  maxHp: number;
  alreadyHealed: number;
  isSkillShot?: boolean;
}): number {
  const safeMax = Math.max(1, maxHp || 900);
  const cap = Math.max(14, Math.round(safeMax * (isSkillShot ? 0.08 : 0.045)));
  const rem = Math.max(0, cap - Math.max(0, alreadyHealed || 0));
  if (rem <= 0) return 0;
  const rawHeal = Math.max(4, Math.round(Math.max(0, damageDealt || 0) * 0.15));
  return Math.min(rem, rawHeal);
}

export function computeNhiPoisonZoneTethers<T extends { id: number; x: number; y: number }>(
  zones: readonly T[],
  maxRange: number = NHI_C2_TETHER_RANGE
): Array<{ a: T; b: T }> {
  const res: Array<{ a: T; b: T }> = [];
  if (!Array.isArray(zones) || zones.length < 2) return res;
  const r2 = maxRange * maxRange;
  for (let i = 0; i < zones.length; i++) {
    for (let j = i + 1; j < zones.length; j++) {
      const dx = zones[j].x - zones[i].x;
      const dy = zones[j].y - zones[i].y;
      if (dx * dx + dy * dy <= r2) {
        res.push({ a: zones[i], b: zones[j] });
        if (res.length >= 12) return res;
      }
    }
  }
  return res;
}

export function selectHighestHpTarget<T extends { id: number; x: number; y: number; hp: number; radius?: number }>(
  enemies: readonly T[],
  originX: number,
  originY: number,
  maxRange: number = 640
): T | null {
  if (!Array.isArray(enemies) || enemies.length === 0) return null;
  let best: T | null = null;
  let bestHp = -1;
  let bestDist = Infinity;
  for (const e of enemies) {
    if (!e || (e.hp || 0) <= 0) continue;
    const dist = Math.hypot(e.x - originX, e.y - originY) - (e.radius || 0);
    if (dist > maxRange) continue;
    if (e.hp > bestHp + 0.5 || (Math.abs(e.hp - bestHp) <= 0.5 && dist < bestDist)) {
      best = e;
      bestHp = e.hp;
      bestDist = dist;
    }
  }
  return best;
}

export function computeNhiC3ArrowDamage({
  atk,
  ap,
  targetCurrentHp,
  isFirstHit = false,
  isBoss = false,
}: {
  atk: number;
  ap: number;
  targetCurrentHp: number;
  isFirstHit?: boolean;
  isBoss?: boolean;
}): number {
  const safeAtk = Math.max(0, atk || 0);
  const safeAp = Math.max(0, ap || 0);
  const base = 105 + safeAtk * 1.45 + safeAp * 1.05;
  const mult = isFirstHit ? NHI_C3_FIRST_HIT_MULT : 1.0;
  const bossPctRaw = isBoss ? Math.round(Math.max(0, targetCurrentHp || 0) * NHI_C3_BOSS_CURRENT_HP_PCT) : 0;
  const bossBonus = isBoss ? Math.min(NHI_C3_BOSS_PCT_CAP, bossPctRaw) : 0;
  return Math.max(1, Math.round(base * mult + bossBonus));
}

export function computeNhiC3BoundedHeal({
  damageDealt,
  maxHp,
  alreadyHealed,
}: {
  damageDealt: number;
  maxHp: number;
  alreadyHealed: number;
}): number {
  const safeMax = Math.max(1, maxHp || 900);
  const cap = Math.max(24, Math.round(safeMax * NHI_C3_HEAL_MAX_RATIO));
  const rem = Math.max(0, cap - Math.max(0, alreadyHealed || 0));
  if (rem <= 0) return 0;
  const heal = Math.max(6, Math.round(Math.max(0, damageDealt || 0) * NHI_C3_HEAL_RATIO));
  return Math.min(rem, heal);
}

// =========================================================================
// PERFORMANCE, THERMAL STABILITY, FRUSTUM CULLING & ADAPTIVE SYNC HELPERS
// =========================================================================

export type QualityMode = "auto" | "high" | "balanced" | "saver";
export type FpsCapMode = "auto" | "60" | "45" | "30";
export type EffectivePerformanceTier = "high" | "balanced" | "saver";

export interface DeviceHardwareProfile {
  tier: EffectivePerformanceTier;
  isMobile: boolean;
  isInAppBrowser: boolean;
  isIOS: boolean;
  isWeakDevice?: boolean;
  cores: number;
  memoryGb: number;
  reducedMotion: boolean;
}

export interface PerformanceProfile {
  effectiveTier: EffectivePerformanceTier;
  targetFps: number;
  maxDpr: number;
  minDpr?: number;
  renderScale?: number;
  maxCanvasDim: number;
  maxCanvasPixels?: number;
  particleBudgetScale: number;
  ambientDensityScale?: number;
  maxParticles: number;
  maxFlames: number;
  maxBlood: number;
  maxCrystals: number;
  maxSmoke: number;
  maxFloatingTexts: number;
  maxCracks: number;
  maxScorch: number;
  maxCorpses: number;
  maxAfterimages: number;
  maxSlashes: number;
  maxLightnings: number;
  maxExplosions: number;
  maxImpactBursts: number;
  maxXpOrbs: number;
  enableRadialGlows: boolean;
  enableSecondaryGradients: boolean;
  enableTerrainChunkCache?: boolean;
  enableBackdropBlur?: boolean;
  gridStepPx: number;
  hudIntervalMs: number;
  audioMaxVoices: number;
  audioLowPower: boolean;
}

export interface WorldViewBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function normalizeQualityMode(raw: unknown): QualityMode {
  if (raw === "high" || raw === "balanced" || raw === "saver" || raw === "auto") {
    return raw;
  }
  return "auto";
}

export function normalizeFpsCapMode(raw: unknown): FpsCapMode {
  if (raw === "60" || raw === "45" || raw === "30" || raw === "auto") {
    return raw;
  }
  return "auto";
}

export function detectDeviceHardwareTier(env?: {
  userAgent?: string;
  cores?: number;
  memoryGb?: number;
  devicePixelRatio?: number;
  reducedMotion?: boolean;
}): DeviceHardwareProfile {
  const ua =
    typeof env?.userAgent === "string"
      ? env.userAgent
      : typeof navigator !== "undefined" && typeof navigator.userAgent === "string"
      ? navigator.userAgent
      : "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isMobile = isIOS || /Android|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua);
  const isInAppBrowser = /Zalo|FBAN|FBAV|Messenger|Instagram|Line|MicroMessenger|WebView/i.test(ua);

  const coresRaw =
    typeof env?.cores === "number"
      ? env.cores
      : typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number"
      ? navigator.hardwareConcurrency
      : 4;
  const cores = Math.max(1, Math.round(coresRaw || 4));

  const memRaw =
    typeof env?.memoryGb === "number"
      ? env.memoryGb
      : typeof navigator !== "undefined" &&
        typeof (navigator as unknown as { deviceMemory?: unknown }).deviceMemory === "number"
      ? Number((navigator as unknown as { deviceMemory: number }).deviceMemory)
      : isMobile
      ? 4
      : 8;
  const memoryGb = Math.max(0.5, memRaw || (isMobile ? 4 : 8));

  const reducedMotion =
    typeof env?.reducedMotion === "boolean"
      ? env.reducedMotion
      : typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        Boolean(window.matchMedia("(prefers-reduced-motion: reduce)")?.matches);

  let tier: EffectivePerformanceTier = "balanced";
  const isWeakDevice = Boolean(
    reducedMotion ||
      cores <= 2 ||
      memoryGb <= 2 ||
      (isInAppBrowser && isMobile) ||
      (isMobile && (cores <= 4 || memoryGb <= 3))
  );
  if (isWeakDevice) {
    tier = "saver";
  } else if (!isMobile && cores >= 6 && memoryGb >= 4) {
    tier = "high";
  } else if (isMobile && cores >= 6 && memoryGb >= 6 && !isInAppBrowser) {
    tier = "balanced";
  }

  return {
    tier,
    isMobile,
    isInAppBrowser,
    isIOS,
    isWeakDevice,
    cores,
    memoryGb,
    reducedMotion,
  };
}

export function resolvePerformanceProfile({
  qualityMode = "auto",
  fpsCapMode = "auto",
  hardware,
  adaptiveStep = 0,
  hidden = false,
}: {
  qualityMode?: QualityMode;
  fpsCapMode?: FpsCapMode;
  hardware?: DeviceHardwareProfile;
  adaptiveStep?: number;
  hidden?: boolean;
} = {}): PerformanceProfile {
  const hw = hardware || detectDeviceHardwareTier();
  const qMode = normalizeQualityMode(qualityMode);
  const fMode = normalizeFpsCapMode(fpsCapMode);
  const safeAdaptiveStep = Math.max(0, Math.min(3, Math.floor(Number(adaptiveStep) || 0)));

  let effectiveTier: EffectivePerformanceTier = qMode === "auto" ? hw.tier : qMode;

  if (qMode === "auto" && safeAdaptiveStep > 0) {
    if (safeAdaptiveStep >= 2) {
      effectiveTier = "saver";
    } else if (effectiveTier === "high") {
      effectiveTier = "balanced";
    } else {
      effectiveTier = "saver";
    }
  }

  // Never exceed 60 FPS on 120Hz panels, and keep auto mode locked at 60 FPS so 60Hz displays never hit 45fps frame-skip judder.
  let targetFps = 60;
  if (hidden) {
    targetFps = 10;
  } else if (fMode === "30") {
    targetFps = 30;
  } else if (fMode === "45") {
    targetFps = 45;
  } else {
    targetFps = 60;
  }

  if (effectiveTier === "saver") {
    const ultraSaver = qMode === "auto" && safeAdaptiveStep >= 3;
    return {
      effectiveTier,
      targetFps,
      maxDpr: hw.isIOS ? 1.25 : 1.15,
      minDpr: 1,
      renderScale: 1,
      maxCanvasDim: hw.isMobile ? 2560 : 2880,
      maxCanvasPixels: hw.isMobile ? 1650000 : 2100000,
      particleBudgetScale: ultraSaver ? 0.25 : 0.38,
      ambientDensityScale: ultraSaver ? 0.22 : 0.38,
      maxParticles: ultraSaver ? 36 : 56,
      maxFlames: ultraSaver ? 20 : 30,
      maxBlood: ultraSaver ? 16 : 26,
      maxCrystals: ultraSaver ? 16 : 24,
      maxSmoke: ultraSaver ? 14 : 22,
      maxFloatingTexts: ultraSaver ? 16 : 22,
      maxCracks: ultraSaver ? 10 : 14,
      maxScorch: ultraSaver ? 10 : 14,
      maxCorpses: ultraSaver ? 8 : 12,
      maxAfterimages: ultraSaver ? 10 : 16,
      maxSlashes: ultraSaver ? 16 : 24,
      maxLightnings: ultraSaver ? 12 : 18,
      maxExplosions: ultraSaver ? 5 : 8,
      maxImpactBursts: ultraSaver ? 10 : 14,
      maxXpOrbs: ultraSaver ? 60 : 85,
      enableRadialGlows: false,
      enableSecondaryGradients: false,
      enableTerrainChunkCache: true,
      enableBackdropBlur: false,
      gridStepPx: 200,
      hudIntervalMs: ultraSaver ? 130 : 110,
      audioMaxVoices: ultraSaver ? 10 : 14,
      audioLowPower: true,
    };
  }

  if (effectiveTier === "balanced") {
    return {
      effectiveTier,
      targetFps,
      maxDpr: hw.isMobile ? 1.45 : 1.6,
      minDpr: 1,
      renderScale: 1,
      maxCanvasDim: hw.isMobile ? 2880 : 3840,
      maxCanvasPixels: hw.isMobile ? 1900000 : 2350000,
      particleBudgetScale: 0.62,
      ambientDensityScale: 0.65,
      maxParticles: 84,
      maxFlames: 46,
      maxBlood: 38,
      maxCrystals: 36,
      maxSmoke: 30,
      maxFloatingTexts: 28,
      maxCracks: 22,
      maxScorch: 18,
      maxCorpses: 18,
      maxAfterimages: 22,
      maxSlashes: 32,
      maxLightnings: 22,
      maxExplosions: 11,
      maxImpactBursts: 18,
      maxXpOrbs: 130,
      enableRadialGlows: true,
      enableSecondaryGradients: !hw.isMobile,
      enableTerrainChunkCache: true,
      enableBackdropBlur: !hw.isMobile,
      gridStepPx: 100,
      hudIntervalMs: 85,
      audioMaxVoices: 20,
      audioLowPower: hw.isMobile,
    };
  }

  // high tier
  return {
    effectiveTier,
    targetFps,
    maxDpr: hw.isMobile ? 1.7 : 2,
    minDpr: 1,
    renderScale: 1,
    maxCanvasDim: 3840,
    maxCanvasPixels: hw.isMobile ? 2100000 : 2750000,
    particleBudgetScale: 0.78,
    ambientDensityScale: 1,
    maxParticles: 110,
    maxFlames: 60,
    maxBlood: 48,
    maxCrystals: 44,
    maxSmoke: 36,
    maxFloatingTexts: 34,
    maxCracks: 28,
    maxScorch: 24,
    maxCorpses: 22,
    maxAfterimages: 28,
    maxSlashes: 38,
    maxLightnings: 26,
    maxExplosions: 14,
    maxImpactBursts: 22,
    maxXpOrbs: 180,
    enableRadialGlows: true,
    enableSecondaryGradients: true,
    enableTerrainChunkCache: true,
    enableBackdropBlur: true,
    gridStepPx: 100,
    hudIntervalMs: 65,
    audioMaxVoices: 26,
    audioLowPower: false,
  };
}

export function computeCanvasBackingDpr({
  viewW,
  viewH,
  rawDpr,
  profile,
}: {
  viewW: number;
  viewH: number;
  rawDpr: number;
  profile: PerformanceProfile;
}): number {
  const w = Math.max(1, Number(viewW) || 1);
  const h = Math.max(1, Number(viewH) || 1);
  const dpr = Math.max(0.5, Number(rawDpr) || 1);
  const scale = profile.renderScale || 1;
  const sharpFloor = Math.min(dpr, 1);
  const minDpr = Math.max(sharpFloor, profile.minDpr || 1);
  const maxDpr = Math.max(minDpr, profile.maxDpr || 1.75);
  let a = Math.max(minDpr, Math.min(dpr, maxDpr) * scale);
  if (profile.maxCanvasPixels && profile.maxCanvasPixels > 0) {
    const curPixels = w * a * (h * a);
    if (curPixels > profile.maxCanvasPixels) {
      const pixelCapDpr = Math.sqrt(profile.maxCanvasPixels / (w * h));
      a = Math.max(minDpr, Math.min(a, pixelCapDpr));
    }
  }
  const maxDim = Math.max(w * a, h * a);
  const hardCap = Math.max(3840, profile.maxCanvasDim || 3840);
  if (profile.maxCanvasDim && maxDim > profile.maxCanvasDim) {
    const capped = a * (profile.maxCanvasDim / maxDim);
    a = Math.max(sharpFloor, Math.min(capped, a));
  }
  if (Math.max(w * a, h * a) > hardCap) {
    a = Math.max(0.5, a * (hardCap / Math.max(w * a, h * a)));
  }
  return a;
}

export function stepAdaptiveQualityGovernor({
  frameTimeEmaMs,
  currentStep,
  cooldownSec,
  dtSec,
}: {
  frameTimeEmaMs: number;
  currentStep: number;
  cooldownSec: number;
  dtSec: number;
}): { nextStep: number; nextCooldownSec: number; changed: boolean } {
  const safeCooldown = Math.max(0, cooldownSec - Math.max(0, dtSec));
  if (safeCooldown > 0) {
    return { nextStep: currentStep, nextCooldownSec: safeCooldown, changed: false };
  }
  if (frameTimeEmaMs > 23 && currentStep < 3) {
    return { nextStep: currentStep + 1, nextCooldownSec: 3.0, changed: true };
  }
  if (frameTimeEmaMs < 11.5 && currentStep > 0) {
    return { nextStep: currentStep - 1, nextCooldownSec: 5.0, changed: true };
  }
  return { nextStep: currentStep, nextCooldownSec: 0, changed: false };
}

export function computeWorldViewBounds(
  cameraX: number,
  cameraY: number,
  viewport: { visibleWorldW?: number; visibleWorldH?: number; viewW?: number; viewH?: number; zoom?: number },
  padding = 140
): WorldViewBounds {
  const zoom = Math.max(0.2, Number(viewport?.zoom) || 1);
  const w = Number(viewport?.visibleWorldW) || (Number(viewport?.viewW) || 1280) / zoom;
  const h = Number(viewport?.visibleWorldH) || (Number(viewport?.viewH) || 720) / zoom;
  const halfW = w * 0.5 + padding;
  const halfH = h * 0.5 + padding;
  return {
    minX: cameraX - halfW,
    maxX: cameraX + halfW,
    minY: cameraY - halfH,
    maxY: cameraY + halfH,
  };
}

export function isCircleInViewBounds(
  x: number,
  y: number,
  radius: number,
  bounds: WorldViewBounds | null | undefined
): boolean {
  if (!bounds) return true;
  const r = Math.max(0, radius || 0);
  return (
    x + r >= bounds.minX &&
    x - r <= bounds.maxX &&
    y + r >= bounds.minY &&
    y - r <= bounds.maxY
  );
}

export function isSegmentInViewBounds(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  padding: number,
  bounds: WorldViewBounds | null | undefined
): boolean {
  if (!bounds) return true;
  const minSegX = Math.min(x1, x2) - padding;
  const maxSegX = Math.max(x1, x2) + padding;
  const minSegY = Math.min(y1, y2) - padding;
  const maxSegY = Math.max(y1, y2) + padding;
  return (
    maxSegX >= bounds.minX &&
    minSegX <= bounds.maxX &&
    maxSegY >= bounds.minY &&
    minSegY <= bounds.maxY
  );
}

export function swapRemoveAt<T>(arr: T[], index: number): void {
  const last = arr.length - 1;
  if (index < 0 || index > last) return;
  if (index !== last) {
    arr[index] = arr[last];
  }
  arr.pop();
}

export function computeAdaptiveSyncIntervals({
  transportMode,
  isRelayMode,
  isActing,
  rttMs = 0,
  networkEffectiveType = "",
  effectiveTier = "balanced",
  throttled = false,
}: {
  transportMode: string | null | undefined;
  isRelayMode: boolean;
  isActing: boolean;
  rttMs?: number;
  networkEffectiveType?: string;
  effectiveTier?: EffectivePerformanceTier;
  throttled?: boolean;
}): { playerInterval: number; worldInterval: number; vfxInterval: number } {
  const isSlowNet = networkEffectiveType === "slow-2g" || networkEffectiveType === "2g" || rttMs > 260;
  const isModerateNet = networkEffectiveType === "3g" || (rttMs > 140 && rttMs <= 260);
  const isP2P = transportMode === "p2p_host" || transportMode === "p2p_peer";
  const isSaverPerf = effectiveTier === "saver" || Boolean(throttled);

  let playerInterval = isRelayMode
    ? isActing
      ? 0.055
      : 0.1
    : isP2P
    ? isActing
      ? (isSaverPerf ? 0.044 : 0.033)
      : (isSaverPerf ? 0.1 : 0.08)
    : isActing
    ? (isSaverPerf ? 0.05 : 0.04)
    : (isSaverPerf ? 0.105 : 0.085);
  let worldInterval = isRelayMode
    ? (isSaverPerf ? 0.072 : 0.06)
    : isP2P
    ? (isSaverPerf ? 0.052 : 0.038)
    : (isSaverPerf ? 0.056 : 0.042);
  let vfxInterval = isRelayMode
    ? (isSaverPerf ? 0.055 : 0.045)
    : (isSaverPerf ? 0.04 : 0.028);

  if (isSlowNet) {
    playerInterval = Math.min(0.16, playerInterval * 1.45);
    worldInterval = Math.min(0.11, worldInterval * 1.45);
    vfxInterval = Math.min(0.08, vfxInterval * 1.4);
  } else if (isModerateNet) {
    playerInterval = Math.min(0.13, playerInterval * 1.2);
    worldInterval = Math.min(0.08, worldInterval * 1.2);
    vfxInterval = Math.min(0.06, vfxInterval * 1.2);
  }

  return { playerInterval, worldInterval, vfxInterval };
}

export function shouldSkipFrameForTargetFps({
  rawMs,
  targetFps,
  hidden = false,
}: {
  rawMs: number;
  targetFps: number;
  hidden?: boolean;
}): boolean {
  if (!Number.isFinite(rawMs) || rawMs <= 0) return false;
  if (hidden) {
    const hiddenFps = Math.min(10, Math.max(1, Number(targetFps) || 10));
    const hiddenMinMs = 1000 / hiddenFps - 2;
    return rawMs < hiddenMinMs;
  }
  const fps = Math.max(10, Number(targetFps) || 60);
  // At 60Hz target, never skip normal vsync ticks (which jitter 14.8ms–18.5ms);
  // only skip alternate ticks on >90Hz/120Hz/144Hz ProMotion panels (<11.2ms) to lock smooth 60fps.
  if (fps >= 60) {
    return rawMs < 11.2;
  }
  const minFrameMs = 1000 / fps - 2.4;
  return rawMs < minFrameMs;
}

export function stepDeadReckoningEntity({
  x,
  y,
  targetX,
  targetY,
  vx = 0,
  vy = 0,
  syncAge = 0,
  dt = 0.016,
  minX = 36,
  maxX = 2000,
  minY = 36,
  maxY = 1400,
  maxSpeed = 880,
  maxLeadSec = 0.068,
  convergeRate = 18,
  snapDist = 280,
}: {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  vx?: number;
  vy?: number;
  syncAge?: number;
  dt: number;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
  maxSpeed?: number;
  maxLeadSec?: number;
  convergeRate?: number;
  snapDist?: number;
}): { x: number; y: number; snapped: boolean } {
  const safeVx = Number.isFinite(vx) ? vx : 0;
  const safeVy = Number.isFinite(vy) ? vy : 0;
  const speed = Math.hypot(safeVx, safeVy);
  let clampedVx = safeVx;
  let clampedVy = safeVy;
  if (speed > maxSpeed && speed > 0) {
    const scale = maxSpeed / speed;
    clampedVx *= scale;
    clampedVy *= scale;
  }
  const age = Math.max(0, Number.isFinite(syncAge) ? syncAge : 0);
  // Extrapolate smoothly up to maxLeadSec, then gently decay momentum if a packet is delayed
  const lead = Math.min(maxLeadSec, age);
  const decay = age > 0.09 ? Math.exp(-9 * (age - 0.09)) : 1;
  const tx = Math.max(minX, Math.min(maxX, targetX + clampedVx * lead * decay));
  const ty = Math.max(minY, Math.min(maxY, targetY + clampedVy * lead * decay));
  const dx = tx - x;
  const dy = ty - y;
  const dist = Math.hypot(dx, dy);
  if (dist > snapDist || dist < 0.05) {
    return { x: tx, y: ty, snapped: dist > snapDist };
  }
  const safeDt = Math.max(0, Math.min(0.05, Number.isFinite(dt) ? dt : 0.016));
  const lerp = 1 - Math.exp(-convergeRate * safeDt);
  return {
    x: x + dx * lerp,
    y: y + dy * lerp,
    snapped: false,
  };
}


// =====================================================================
// DŨNG YÊU SANY (CHIẾN THẦN SẤM SÉT) BUFF CONSTANTS & HELPERS
// =====================================================================

export const DUNG_BASE_CRIT = 0.16;
export const DUNG_MAX_CRIT = 0.65;
export const DUNG_BUFFED_MAX_CRIT = 0.78;
export const DUNG_BASE_CRIT_DMG_RATIO = 1.75;
export const DUNG_BASE_LIFESTEAL = 0.06;
export const DUNG_C1_COOLDOWN = 4.8;
export const DUNG_C2_COOLDOWN = 12.0;
export const DUNG_C3_COOLDOWN = 24.0;
export const DUNG_C2_DURATION = 5.5;
export const DUNG_C3_DURATION = 8.0;
export const DUNG_C2_CRIT_BONUS = 0.08;
export const DUNG_C2_CRIT_DMG_BONUS = 0.15;
export const DUNG_C3_CRIT_BONUS = 0.12;
export const DUNG_C3_CRIT_DMG_BONUS = 0.25;
export const DUNG_C3_BOSS_DMG_MULT = 1.15;

export function computeDungCritProfile({
  baseAndGearCrit = DUNG_BASE_CRIT,
  berserkActive = false,
  c3Active = false,
}: {
  baseAndGearCrit?: number;
  berserkActive?: boolean;
  c3Active?: boolean;
}): {
  critChance: number;
  critDmgRatio: number;
} {
  const safeBaseGear = Math.min(DUNG_MAX_CRIT, Math.max(DUNG_BASE_CRIT, Number.isFinite(baseAndGearCrit) ? baseAndGearCrit : DUNG_BASE_CRIT));
  const bonusCrit = (berserkActive ? DUNG_C2_CRIT_BONUS : 0) + (c3Active ? DUNG_C3_CRIT_BONUS : 0);
  const maxAllowed = bonusCrit > 0 ? DUNG_BUFFED_MAX_CRIT : DUNG_MAX_CRIT;
  const critChance = Math.min(maxAllowed, Number((safeBaseGear + bonusCrit).toFixed(4)));
  const critDmgRatio = Number(
    (
      DUNG_BASE_CRIT_DMG_RATIO +
      (berserkActive ? DUNG_C2_CRIT_DMG_BONUS : 0) +
      (c3Active ? DUNG_C3_CRIT_DMG_BONUS : 0)
    ).toFixed(4)
  );
  return { critChance, critDmgRatio };
}

export function computeDungHealValues({
  maxHp,
  c3Active = false,
}: {
  maxHp: number;
  c3Active?: boolean;
}): {
  passiveHeal: number;
  c1HitHeal: number;
  c2CastHeal: number;
  c2HitHeal: number;
  c3CastHeal: number;
  c3HitBonusHeal: number;
} {
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 1180);
  const passiveHeal = c3Active
    ? Math.round(95 + safeMaxHp * 0.025)
    : Math.round(45 + safeMaxHp * 0.02);
  const c1HitHeal = Math.round(28 + safeMaxHp * 0.018);
  const c2CastHeal = Math.round(50 + safeMaxHp * 0.035);
  const c2HitHeal = Math.round((22 + safeMaxHp * 0.016) * (c3Active ? 1.5 : 1));
  const c3CastHeal = Math.round(135 + safeMaxHp * 0.075);
  const c3HitBonusHeal = Math.round(55 + safeMaxHp * 0.022);
  return {
    passiveHeal,
    c1HitHeal,
    c2CastHeal,
    c2HitHeal,
    c3CastHeal,
    c3HitBonusHeal,
  };
}

// ===== MINH (THẦN KHỐNG CHẾ) & ĐỨC ANH (CỖ XE BẤT DIỆT) =====

export const BOSS_CC_IMMUNITY_WINDOW_SEC = 2.5;
export const HERO_SHIELD_CAP_RATIO = 0.65;

export type HardCcType = 'root' | 'freeze' | 'seal' | 'stun' | 'knockup' | 'knockback';

export function isBossHardCcImmune(enemy: { kind?: string; bossWave?: number } | null | undefined): boolean {
  return Boolean(enemy && enemy.kind === 'boss' && Number(enemy.bossWave) === 27);
}

export function evaluateEnemyHardCcApplication({
  enemy,
  duration = 0,
}: {
  enemy: { kind?: string; bossWave?: number; bossCcImmunityTimer?: number } | null | undefined;
  ccType?: HardCcType;
  duration?: number;
}): { applied: boolean; duration: number; immuneReason?: 'wave27' | 'post_cc_window' } {
  if (!enemy) return { applied: false, duration: 0 };
  if (isBossHardCcImmune(enemy)) {
    return { applied: false, duration: 0, immuneReason: 'wave27' };
  }
  if (enemy.kind === 'boss' && (enemy.bossCcImmunityTimer || 0) > 0) {
    return { applied: false, duration: 0, immuneReason: 'post_cc_window' };
  }
  return {
    applied: true,
    duration: Math.max(0, Number.isFinite(duration) ? duration : 0),
  };
}

export function computeBoundedShieldAdd({
  currentShield,
  maxHp,
  addShield,
  capRatio = HERO_SHIELD_CAP_RATIO,
}: {
  currentShield: number;
  maxHp: number;
  addShield: number;
  capRatio?: number;
}): { added: number; nextShield: number; cap: number } {
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 1000);
  const safeCurrent = Math.max(0, Number.isFinite(currentShield) ? currentShield : 0);
  const safeAdd = Math.max(0, Number.isFinite(addShield) ? addShield : 0);
  const cap = Math.round(safeMaxHp * Math.max(0, Math.min(1, capRatio)));
  const nextShield = Math.round(Math.min(cap, safeCurrent + safeAdd));
  const added = Math.max(0, Math.round(nextShield - safeCurrent));
  return { added, nextShield, cap };
}

export const MINH_PASSIVE_HEAL_RATIO = 0.05;
export const MINH_PASSIVE_SHIELD_RATIO = 0.08;
export const MINH_PASSIVE_SHIELD_DUR = 4;
export const MINH_PASSIVE_ICD = 1.2;

export const MINH_C1_MOB_ROOT = 3.5;
export const MINH_C1_BOSS_ROOT = 1.75;
export const MINH_C1_BOSS27_SLOW = 0.75;
export const MINH_C1_BOSS27_SLOW_DUR = 3;
export const MINH_C1_RANGE = 460;
export const MINH_C1_WIDTH = 220;
export const MINH_C1_CHAIN_COUNT = 5;
export const MINH_C1_HEAL_RATIO = 0.03;
export const MINH_C1_MAX_HEAL_RATIO = 0.18;

export const MINH_C2_MOB_FREEZE = 3;
export const MINH_C2_BOSS_FREEZE = 1;
export const MINH_C2_BOSS_SLOW = 0.5;
export const MINH_C2_BOSS_SLOW_DUR = 3;
export const MINH_C2_ALLY_HEAL_RATIO = 0.08;
export const MINH_C2_ALLY_SHIELD_RATIO = 0.12;

export const MINH_C3_MOB_SEAL = 4;
export const MINH_C3_BOSS_SEAL = 2;
export const MINH_C3_ALLY_HEAL_RATIO = 0.18;
export const MINH_C3_ALLY_SHIELD_RATIO = 0.20;

export function computeMinhBasicDamage({ atk, ap }: { atk: number; ap: number }): number {
  return Math.max(1, Math.round(20 + (atk || 0) * 0.44 + (ap || 0) * 0.74));
}

export function computeMinhC1Damage({ atk, ap }: { atk: number; ap: number }): number {
  return Math.max(1, Math.round(62 + (atk || 0) * 0.45 + (ap || 0) * 1.15));
}

export function computeMinhC1CcHeal({
  maxHp,
  ccCount,
}: {
  maxHp: number;
  ccCount: number;
}): { totalHeal: number; totalRatio: number } {
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 1000);
  const safeCount = Math.max(0, Math.floor(Number.isFinite(ccCount) ? ccCount : 0));
  if (safeCount <= 0) return { totalHeal: 0, totalRatio: 0 };
  const totalRatio = Math.min(MINH_C1_MAX_HEAL_RATIO, safeCount * MINH_C1_HEAL_RATIO);
  const totalHeal = Math.max(1, Math.round(safeMaxHp * totalRatio));
  return { totalHeal, totalRatio };
}

export function computeMinhC2TickDamage({ atk, ap }: { atk: number; ap: number }): number {
  return Math.max(1, Math.round(28 + (atk || 0) * 0.2 + (ap || 0) * 0.58));
}

export function computeMinhC3DetonateDamage({ atk, ap }: { atk: number; ap: number }): number {
  return Math.max(1, Math.round(145 + (atk || 0) * 0.65 + (ap || 0) * 2.15));
}

export const DUCANH_PASSIVE_DR = 0.12;
export const DUCANH_PASSIVE_HP_THRESHOLD = 0.5;
export const DUCANH_PASSIVE_REGEN_RATIO = 0.04;
export const DUCANH_PASSIVE_REGEN_DUR = 4;
export const DUCANH_PASSIVE_SHIELD_RATIO = 0.08;
export const DUCANH_PASSIVE_CD = 20;

export const DUCANH_C1_DURATION = 5;
export const DUCANH_C1_DR = 0.35;
export const DUCANH_C1_BOSS_STUN = 1;
export const DUCANH_C1_PER_HIT_PCT = 0.02;
export const DUCANH_C1_MAX_PCT = 0.10;

export const DUCANH_C2_DURATION = 5;
export const DUCANH_C2_SHIELD_RATIO = 0.40;
export const DUCANH_C2_DR = 0.60;
export const DUCANH_C2_REGEN_RATIO = 0.04;
export const DUCANH_C2_END_ALLY_HEAL = 0.12;
export const DUCANH_C2_END_ALLY_SHIELD = 0.10;

export const DUCANH_C3_MOB_KNOCKUP = 2;
export const DUCANH_C3_BOSS_STUN = 1.5;
export const DUCANH_C3_SELF_HEAL = 0.20;
export const DUCANH_C3_SELF_SHIELD = 0.20;
export const DUCANH_C3_ALLY_HEAL = 0.10;
export const DUCANH_C3_ALLY_SHIELD = 0.10;

export const DUCANH_MAX_DR_CAP = 0.72;

export function computeDucAnhDamageReduction({
  isRolling = false,
  isFortress = false,
}: {
  isRolling?: boolean;
  isFortress?: boolean;
}): number {
  let dr = DUCANH_PASSIVE_DR;
  if (isRolling) dr += DUCANH_C1_DR;
  if (isFortress) dr += DUCANH_C2_DR;
  return Math.min(DUCANH_MAX_DR_CAP, Number(dr.toFixed(4)));
}

export function computeDucAnhC1RollGain({
  currentGainPct,
}: {
  currentGainPct: number;
}): { delta: number; nextGainPct: number } {
  const safeCur = Math.max(0, Math.min(DUCANH_C1_MAX_PCT, Number.isFinite(currentGainPct) ? currentGainPct : 0));
  const nextGainPct = Math.min(DUCANH_C1_MAX_PCT, Number((safeCur + DUCANH_C1_PER_HIT_PCT).toFixed(4)));
  const delta = Math.max(0, Number((nextGainPct - safeCur).toFixed(4)));
  return { delta, nextGainPct };
}

export function computeDucAnhC1RollDamage({
  atk,
  ap,
  maxHp,
}: {
  atk: number;
  ap: number;
  maxHp: number;
}): number {
  return Math.max(1, Math.round(48 + (atk || 0) * 0.95 + (ap || 0) * 0.55 + (maxHp || 0) * 0.025));
}

export function computeDucAnhC2ExplosionDamage({
  atk,
  ap,
  maxHp,
}: {
  atk: number;
  ap: number;
  maxHp: number;
}): number {
  return Math.max(1, Math.round(95 + (atk || 0) * 1.15 + (ap || 0) * 1.1 + (maxHp || 0) * 0.06));
}

export function computeDucAnhC3ImpactDamage({
  atk,
  ap,
  maxHp,
}: {
  atk: number;
  ap: number;
  maxHp: number;
}): number {
  return Math.max(1, Math.round(140 + (atk || 0) * 1.55 + (ap || 0) * 1.35 + (maxHp || 0) * 0.08));
}

export const FOUNDER_PIN_CODE = "68920111";

export function verifyFounderPinInput(rawPin: unknown): boolean {
  if (typeof rawPin !== "string") return false;
  return rawPin.replace(/\D/g, "").trim() === FOUNDER_PIN_CODE;
}

// === BÁCH (Sát Thủ Cơ Động - Miễn Khống & Giảm Sát Thương Khi Lướt) ===
export const BACH_DASH_DR = 0.42;
export const BACH_ULT_DR = 0.58;
export const BACH_DASH_GRACE_SEC = 1.0;
export const BACH_PASSIVE_MAX_STACKS = 3;
export const BACH_C1_RECAST_WINDOW = 3.5;
export const BACH_C3_DURATION = 1.8;
export const BACH_C3_SLASH_COUNT = 5;

export function computeBachDashDefense({
  isDashing = false,
  dashProtectTimer = 0,
  ultFlurryTimer = 0,
}: {
  isDashing?: boolean;
  dashProtectTimer?: number;
  ultFlurryTimer?: number;
}): { ccImmune: boolean; drBonus: number } {
  const activeUlt = (ultFlurryTimer || 0) > 0;
  const activeDashOrGrace = Boolean(isDashing) || (dashProtectTimer || 0) > 0 || activeUlt;
  if (!activeDashOrGrace) {
    return { ccImmune: false, drBonus: 0 };
  }
  return {
    ccImmune: true,
    drBonus: activeUlt ? BACH_ULT_DR : BACH_DASH_DR,
  };
}

export function computeBachDashProtection({
  dashActive = false,
  dashGraceTimer = 0,
  ultActive = false,
}: {
  dashActive?: boolean;
  dashGraceTimer?: number;
  ultActive?: boolean;
}): { ccImmune: boolean; damageReduction: number; msBonus: number } {
  const def = computeBachDashDefense({
    isDashing: dashActive,
    dashProtectTimer: dashGraceTimer,
    ultFlurryTimer: ultActive ? 1 : 0,
  });
  return {
    ccImmune: def.ccImmune,
    damageReduction: def.drBonus,
    msBonus: def.ccImmune ? 0.18 : 0,
  };
}

export function computeBachWindMarkBurst({
  atk,
}: {
  atk: number;
}): { burstDmg: number; cdRefundSec: number } {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 51);
  return {
    burstDmg: Math.max(1, Math.round(118 + safeAtk * 1.30)),
    cdRefundSec: 0.5,
  };
}

export function computeBachHealOnHit({
  maxHp,
  atk,
  isPassiveProc = false,
  hitCount = 1,
}: {
  maxHp: number;
  atk: number;
  isPassiveProc?: boolean;
  hitCount?: number;
}): number {
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 950);
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 51);
  const safeHits = Math.max(1, Math.min(4, Math.floor(hitCount || 1)));
  if (isPassiveProc) {
    return Math.max(1, Math.round(safeMaxHp * 0.045 + safeAtk * 0.34));
  }
  return Math.max(1, Math.round(safeMaxHp * (0.024 + safeHits * 0.015) + safeAtk * 0.15));
}

// === THÁI (Đấu Sĩ Đấu Trường - Phá Giáp Bá Chủ, Kiên Cường & Nâng Cấp Chiêu Trong Đấu Trường) ===
export const THAI_ARENA_RADIUS = 445;
export const THAI_ARENA_DURATION = 11.5;
export const THAI_ARENA_ATK_MULT = 1.50;
export const THAI_ARENA_AS_BONUS = 0.55;
export const THAI_ARENA_MS_BONUS = 0.32;
export const THAI_ARENA_DR = 0.34;
export const THAI_ARENA_DR_BONUS = THAI_ARENA_DR;
export const THAI_ARENA_REGEN_PCT = 0.045;
export const THAI_ARENA_CDR_SCALE = 0.65;

export const THAI_SUNDER_MAX_STACKS = 5;
export const THAI_SUNDER_DURATION = 5.0;
export const THAI_SUNDER_VULN_PER_STACK = 0.05;

export function computeThaiArmorSunder({
  currentStacks = 0,
  addStacks = 1,
}: {
  currentStacks?: number;
  addStacks?: number;
}): { nextStacks: number; duration: number; vulnMult: number } {
  const prev = Math.max(0, Math.min(THAI_SUNDER_MAX_STACKS, Math.floor(Number.isFinite(currentStacks) ? currentStacks : 0)));
  const add = Math.max(0, Math.floor(Number.isFinite(addStacks) ? addStacks : 1));
  const nextStacks = Math.min(THAI_SUNDER_MAX_STACKS, prev + add);
  return {
    nextStacks,
    duration: nextStacks > 0 ? THAI_SUNDER_DURATION : 0,
    vulnMult: 1 + nextStacks * THAI_SUNDER_VULN_PER_STACK,
  };
}

export function isPointInThaiArena(
  px: number,
  py: number,
  arena: { x: number; y: number; radius?: number; timer?: number; life?: number; maxLife?: number; visualOnly?: boolean } | null | undefined
): boolean {
  if (!arena || arena.visualOnly) return false;
  if (typeof arena.life === 'number' && arena.life <= 0) return false;
  if (typeof arena.timer === 'number' && typeof arena.maxLife === 'number' && arena.timer >= arena.maxLife) return false;
  const rad = Math.max(40, arena.radius || THAI_ARENA_RADIUS);
  return Math.hypot((px || 0) - (arena.x || 0), (py || 0) - (arena.y || 0)) <= rad;
}

export function computeThaiArenaModifiers(insideArena: boolean): {
  insideArena: boolean;
  atkMult: number;
  asBonus: number;
  msBonus: number;
  drBonus: number;
  regenRatioPerSec: number;
  skillsUpgraded: boolean;
  cdScale: number;
} {
  if (!insideArena) {
    return {
      insideArena: false,
      atkMult: 1,
      asBonus: 0,
      msBonus: 0,
      drBonus: 0,
      regenRatioPerSec: 0,
      skillsUpgraded: false,
      cdScale: 1,
    };
  }
  return {
    insideArena: true,
    atkMult: THAI_ARENA_ATK_MULT,
    asBonus: THAI_ARENA_AS_BONUS,
    msBonus: THAI_ARENA_MS_BONUS,
    drBonus: THAI_ARENA_DR,
    regenRatioPerSec: THAI_ARENA_REGEN_PCT,
    skillsUpgraded: true,
    cdScale: THAI_ARENA_CDR_SCALE,
  };
}

export function computeThaiSkillDamage({
  skillKey,
  atk,
  ap,
  insideArena = false,
  targetCurrentHp = 1000,
  targetMaxHp = 1000,
  isBoss = false,
}: {
  skillKey: 'c1' | 'c2' | 'c3';
  atk: number;
  ap: number;
  insideArena?: boolean;
  targetCurrentHp?: number;
  targetMaxHp?: number;
  isBoss?: boolean;
}): number {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 56);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 32);
  const safeHp = Math.max(0, Number.isFinite(targetCurrentHp) ? targetCurrentHp : 0);
  const safeMaxHp = Math.max(safeHp, Number.isFinite(targetMaxHp) ? targetMaxHp : safeHp);
  if (skillKey === 'c1') {
    const base = Math.round(125 + safeAtk * 1.48 + safeAp * 0.60);
    if (!insideArena) return base;
    const hpPctBonus = Math.min(isBoss ? 280 : 220, Math.round(safeHp * 0.10));
    const missingBonus = Math.min(isBoss ? 240 : 180, Math.round(Math.max(0, safeMaxHp - safeHp) * 0.10));
    return Math.round(base * 1.65) + hpPctBonus + missingBonus;
  }
  if (skillKey === 'c2') {
    const base = Math.round(110 + safeAtk * 1.30 + safeAp * 0.75);
    return insideArena ? Math.round(base * 1.75) : base;
  }
  return Math.round(285 + safeAtk * 2.40 + safeAp * 1.35);
}

// === KHAIR (Xạ Thủ Bắn Tỉa - Tốc Bắn Chậm, C2 Mở Rộng Tầm Nhìn & Viễn Kích Xuyên Thấu) ===
export const KHAIR_BASE_ATTACK_INTERVAL = 1.18;
export const KHAIR_C1_DURATION = 7.0;
export const KHAIR_C1_RADIUS = 175;
export const KHAIR_C1_HEAL_PER_SEC = 0.032;
export const KHAIR_C1_AS_BONUS = 0.35;
export const KHAIR_C1_MS_BONUS = 0.16;
export const KHAIR_C1_ENEMY_SLOW = 0.30;
export const KHAIR_C2_MAX_CHARGES = 2;
export const KHAIR_C2_RECHARGE_SEC = 9.0;
export const KHAIR_C2_FULL_CHARGE_SEC = 0.85;
export const KHAIR_C2_MIN_ZOOM_MULT = 0.56;
export const KHAIR_C2_MAX_RANGE = 1480;
export const KHAIR_C3_IMMUNE_SEC = 0.85;
export const KHAIR_C3_BACKDASH_DIST = 190;

export function computeKhairSniperZoom({
  aimBlend = 0,
}: {
  aimBlend?: number;
}): { zoomMult: number; fovExpansionFactor: number; lookAheadPx: number } {
  const blend = Math.max(0, Math.min(1, Number.isFinite(aimBlend) ? aimBlend : 0));
  const zoomMult = Number((1 - (1 - KHAIR_C2_MIN_ZOOM_MULT) * blend).toFixed(4));
  const fovExpansionFactor = Number((1 / Math.max(0.25, zoomMult)).toFixed(4));
  const lookAheadPx = Math.round(170 * blend);
  return { zoomMult, fovExpansionFactor, lookAheadPx };
}

export function computeKhairC2Damage({
  atk,
  ap,
  chargeRatio = 1,
  distanceTraveled = 600,
}: {
  atk: number;
  ap: number;
  chargeRatio?: number;
  distanceTraveled?: number;
}): number {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 78);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 25);
  const chg = Math.max(0, Math.min(1, Number.isFinite(chargeRatio) ? chargeRatio : 0));
  const dist = Math.max(0, Math.min(KHAIR_C2_MAX_RANGE, Number.isFinite(distanceTraveled) ? distanceTraveled : 0));
  const base = 185 + safeAtk * 2.75 + safeAp * 0.85;
  const chargeScale = 0.65 + 1.55 * chg; // 0.65x quick tap -> 2.20x full sniper charge!
  const rangeBonus = 1 + Math.min(0.28, (dist / 1000) * 0.25);
  return Math.max(1, Math.round(base * chargeScale * rangeBonus));
}

export function computeKhairSniperHeal({
  maxHp,
  atk,
  piercedCount = 1,
  isCrit = false,
}: {
  maxHp: number;
  atk: number;
  piercedCount?: number;
  isCrit?: boolean;
}): number {
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 940);
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 78);
  const extra = Math.max(0, Math.floor(piercedCount || 1) - 1);
  const ratio = Math.min(0.26, 0.10 + extra * 0.04 + (isCrit ? 0.03 : 0));
  return Math.max(1, Math.round(safeMaxHp * ratio + safeAtk * 0.35));
}

// =========================================================================
// UYÊN — Thiên Cầm Mệnh Vận (Trợ Thủ Cộng Hưởng: Boomerang, Khiên Chắn Đạn & Ngăn Tử Thần)
// =========================================================================
export const UYEN_PASSIVE_CDR_RATE = 1.22;
export const UYEN_DEATH_SAVE_CD = 36.0;
export const UYEN_DEATH_SAVE_HP_FLOOR = 0.15;
export const UYEN_DEATH_SAVE_HEAL_RATIO = 0.22;
export const UYEN_DEATH_SAVE_SHIELD_RATIO = 0.18;
export const UYEN_DISCORD_DMG_REDUCE = 0.18;
export const UYEN_DISCORD_DURATION = 3.0;
export const UYEN_C1_OUT_RANGE = 460;
export const UYEN_C1_RETURN_REFUND_PER_HIT = 0.45;
export const UYEN_C1_RETURN_REFUND_CAP = 2.25;
export const UYEN_C2_DURATION = 4.5;
export const UYEN_C2_RADIUS = 175;
export const UYEN_C2_MELEE_DR = 0.35;
export const UYEN_C2_MAX_CHARGE = 6;
export const UYEN_C3_DURATION = 5.0;
export const UYEN_C3_RADIUS = 260;
export const UYEN_C3_BEAT_INTERVAL = 1.25;
export const UYEN_C3_TOTAL_BEATS = 4;

export function computeUyenCooldownTickRate({
  tethered = true,
  symphonyActive = false,
}: {
  tethered?: boolean;
  symphonyActive?: boolean;
}): number {
  let rate = tethered ? UYEN_PASSIVE_CDR_RATE : 1.0;
  if (symphonyActive) rate += 0.18;
  return Number(rate.toFixed(4));
}

export function evaluateUyenDeathSave({
  currentHp,
  incomingDamage,
  maxHp,
  deathSaveCd = 0,
  symphonyActive = false,
}: {
  currentHp: number;
  incomingDamage: number;
  maxHp: number;
  deathSaveCd?: number;
  symphonyActive?: boolean;
}): {
  triggered: boolean;
  survivingHp: number;
  healAmt: number;
  shieldAmt: number;
  nextCd: number;
} {
  const safeMax = Math.max(1, Number.isFinite(maxHp) ? maxHp : 1220);
  const safeHp = Math.max(0, Number.isFinite(currentHp) ? currentHp : 0);
  const safeDmg = Math.max(0, Number.isFinite(incomingDamage) ? incomingDamage : 0);
  const isLethal = safeHp - safeDmg <= 0;
  const cdReady = (deathSaveCd || 0) <= 0 || Boolean(symphonyActive);
  if (!isLethal || !cdReady) {
    return {
      triggered: false,
      survivingHp: Math.max(0, safeHp - safeDmg),
      healAmt: 0,
      shieldAmt: 0,
      nextCd: Math.max(0, deathSaveCd || 0),
    };
  }
  const survivingHp = Math.max(1, Math.round(safeMax * UYEN_DEATH_SAVE_HP_FLOOR));
  const healAmt = Math.max(1, Math.round(safeMax * UYEN_DEATH_SAVE_HEAL_RATIO));
  const shieldAmt = Math.max(1, Math.round(safeMax * UYEN_DEATH_SAVE_SHIELD_RATIO));
  return {
    triggered: true,
    survivingHp,
    healAmt,
    shieldAmt,
    nextCd: symphonyActive ? Math.max(0, deathSaveCd || 0) : UYEN_DEATH_SAVE_CD,
  };
}

export function computeUyenBoomerangStats({
  atk,
  ap,
  isReturn = false,
  returnHitCount = 0,
}: {
  atk: number;
  ap: number;
  isReturn?: boolean;
  returnHitCount?: number;
}): { damage: number; cdrRefundSec: number; healRatio: number } {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 26);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 44);
  const baseDmg = Math.max(1, Math.round((isReturn ? 82 : 68) + safeAp * (isReturn ? 1.05 : 0.85) + safeAtk * 0.35));
  const hits = Math.max(0, Math.floor(returnHitCount || 0));
  const refund = isReturn
    ? Math.min(UYEN_C1_RETURN_REFUND_CAP, Number((hits * UYEN_C1_RETURN_REFUND_PER_HIT).toFixed(2)))
    : 0;
  return {
    damage: baseDmg,
    cdrRefundSec: refund,
    healRatio: isReturn ? 0.045 : 0.025,
  };
}

export function computeUyenDomeBurst({
  ap,
  atk,
  maxHp,
  interceptCharge = 0,
}: {
  ap: number;
  atk: number;
  maxHp: number;
  interceptCharge?: number;
}): { burstDmg: number; healAmt: number; shieldAmt: number; msBonus: number; chargeUsed: number } {
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 44);
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 26);
  const safeMax = Math.max(1, Number.isFinite(maxHp) ? maxHp : 1220);
  const chargeUsed = Math.max(0, Math.min(UYEN_C2_MAX_CHARGE, Math.floor(interceptCharge || 0)));
  const mult = 1 + chargeUsed * 0.22;
  const burstDmg = Math.max(1, Math.round((95 + safeAp * 1.15 + safeAtk * 0.35) * mult));
  const healAmt = Math.max(1, Math.round(safeMax * (0.07 + chargeUsed * 0.022) + safeAp * 0.45));
  const shieldAmt = Math.max(1, Math.round(safeMax * (0.10 + chargeUsed * 0.025)));
  const msBonus = Number((0.15 + chargeUsed * 0.04).toFixed(3));
  return { burstDmg, healAmt, shieldAmt, msBonus, chargeUsed };
}

export const UYEN_CADENCE_INTERVAL = 3;

export function evaluateUyenBasicCadence({
  step = 0,
  ap = 44,
  atk = 26,
  maxHp = 1080,
}: {
  step?: number;
  ap?: number;
  atk?: number;
  maxHp?: number;
}): {
  isResonantChord: boolean;
  nextStep: number;
  noteDamage: number;
  healAmt: number;
  c1RefundSec: number;
  auraExtendSec: number;
} {
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 44);
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 26);
  const safeMax = Math.max(1, Number.isFinite(maxHp) ? maxHp : 1080);
  const baseDmg = Math.max(1, Math.round(safeAtk * 0.72 + safeAp * 0.55));
  const nextRaw = (Math.max(0, Math.floor(step || 0)) + 1);
  const isResonantChord = nextRaw >= UYEN_CADENCE_INTERVAL;
  return {
    isResonantChord,
    nextStep: isResonantChord ? 0 : nextRaw,
    noteDamage: isResonantChord ? Math.max(1, Math.round(baseDmg * 0.88)) : baseDmg,
    healAmt: isResonantChord ? Math.max(1, Math.round(safeMax * 0.035 + safeAp * 0.18)) : 0,
    c1RefundSec: isResonantChord ? 0.55 : 0,
    auraExtendSec: isResonantChord ? 0.35 : 0,
  };
}

// =========================================================================
// HẬU — Tử Đao Lưỡi Xích (Sát Thủ 4 Hướng Tử Huyệt, Móc Xích Kéo/Lao & Thế Thủ Phản Đao)
// =========================================================================
export const HAU_VITAL_HALF_ARC_RAD = (65 * Math.PI) / 180;
export const HAU_VITAL_RANGE = 620;
export const HAU_VITAL_BURST_MS_DUR = 1.6;
export const HAU_VITAL_BURST_MS_BONUS = 0.38;
export const HAU_C1_CHAIN_RANGE = 430;
export const HAU_C2_PARRY_WINDOW = 0.75;
export const HAU_C2_RIPOSTE_RADIUS = 165;
export const HAU_C2_PARRY_STUN_SEC = 1.5;
export const HAU_C3_DURATION = 6.0;
export const HAU_C3_RADIUS = 195;

export function normalizeAngleDiff(a: number, b: number): number {
  let diff = ((a - b) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return Math.abs(diff);
}

export function isHitOnVitalFlank({
  attackerX,
  attackerY,
  targetX,
  targetY,
  vitalAngle,
  allVitalsOpen = false,
  toleranceRad = HAU_VITAL_HALF_ARC_RAD,
}: {
  attackerX: number;
  attackerY: number;
  targetX: number;
  targetY: number;
  vitalAngle: number;
  allVitalsOpen?: boolean;
  toleranceRad?: number;
}): boolean {
  if (allVitalsOpen) return true;
  const dx = (attackerX || 0) - (targetX || 0);
  const dy = (attackerY || 0) - (targetY || 0);
  if (dx * dx + dy * dy <= 4) return true;
  const attackFromAngle = Math.atan2(dy, dx);
  return normalizeAngleDiff(attackFromAngle, vitalAngle || 0) <= toleranceRad;
}

export function rotateHauVitalAngle(currentAngle: number = 0, step: number = 1): number {
  const idx = Math.round(((currentAngle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 2)) % 4;
  const nextIdx = (idx + Math.max(1, Math.floor(step || 1))) % 4;
  return Number((nextIdx * (Math.PI / 2)).toFixed(4));
}

export function computeHauVitalShatter({
  atk,
  targetMaxHp,
  playerMaxHp,
  isBoss = false,
  isUltActive = false,
}: {
  atk: number;
  targetMaxHp: number;
  playerMaxHp: number;
  isBoss?: boolean;
  isUltActive?: boolean;
}): { trueBleedDmg: number; healAmt: number } {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 58);
  const safeTargetHp = Math.max(1, Number.isFinite(targetMaxHp) ? targetMaxHp : 500);
  const safePlayerHp = Math.max(1, Number.isFinite(playerMaxHp) ? playerMaxHp : 960);
  const pctRaw = Math.round(safeTargetHp * (isBoss ? 0.055 : 0.11));
  const pctCap = isBoss ? 280 : 210;
  const trueBleedDmg = Math.max(
    18,
    Math.min(pctCap + Math.round(safeAtk * 1.15), Math.round(42 + safeAtk * 0.95 + Math.min(pctCap, pctRaw))) *
      (isUltActive ? 1.25 : 1)
  );
  const healAmt = Math.max(1, Math.round(safePlayerHp * (isUltActive ? 0.06 : 0.045) + safeAtk * 0.30));
  return {
    trueBleedDmg: Math.round(trueBleedDmg),
    healAmt,
  };
}

export function evaluateHauC1HookOutcome({
  isBossOrMini = false,
  targetX,
  targetY,
  vitalAngle = 0,
  playerX,
  playerY,
}: {
  isBossOrMini?: boolean;
  targetX: number;
  targetY: number;
  vitalAngle?: number;
  playerX: number;
  playerY: number;
}): { mode: 'grapple_to_vital' | 'yank_mob'; destX: number; destY: number } {
  if (isBossOrMini) {
    const flankOffset = 72;
    return {
      mode: 'grapple_to_vital',
      destX: (targetX || 0) + Math.cos(vitalAngle || 0) * flankOffset,
      destY: (targetY || 0) + Math.sin(vitalAngle || 0) * flankOffset,
    };
  }
  const dx = (playerX || 0) - (targetX || 0);
  const dy = (playerY || 0) - (targetY || 0);
  const dist = Math.hypot(dx, dy) || 1;
  const pullDist = Math.max(0, dist - 56);
  return {
    mode: 'yank_mob',
    destX: (targetX || 0) + (dx / dist) * pullDist,
    destY: (targetY || 0) + (dy / dist) * pullDist,
  };
}

export function evaluateHauParryRiposte({
  atk,
  maxHp,
  wasStruckDuringParry = false,
}: {
  atk: number;
  maxHp: number;
  wasStruckDuringParry?: boolean;
}): {
  damage: number;
  stunDur: number;
  healAmt: number;
  shieldAmt: number;
  resetC1Cooldown: boolean;
} {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 58);
  const safeMax = Math.max(1, Number.isFinite(maxHp) ? maxHp : 960);
  const base = Math.round(85 + safeAtk * 1.45);
  return {
    damage: wasStruckDuringParry ? Math.round(base * 1.55) : base,
    stunDur: wasStruckDuringParry ? HAU_C2_PARRY_STUN_SEC : 0.4,
    healAmt: Math.max(1, Math.round(safeMax * (wasStruckDuringParry ? 0.11 : 0.05))),
    shieldAmt: Math.max(1, Math.round(safeMax * (wasStruckDuringParry ? 0.14 : 0.06))),
    resetC1Cooldown: Boolean(wasStruckDuringParry),
  };
}

export const HAU_MAX_BLOOD_SEALS = 3;
export const HAU_VITAL_C1_REFUND_SEC = 1.1;

export function computeHauVitalComboBonus({
  currentStacks = 0,
  maxStacks = HAU_MAX_BLOOD_SEALS,
  c1RefundSec = HAU_VITAL_C1_REFUND_SEC,
}: {
  currentStacks?: number;
  maxStacks?: number;
  c1RefundSec?: number;
}): {
  nextStacks: number;
  triggeredEmpowered: boolean;
  damageMult: number;
  extraHealRatio: number;
  c1RefundSec: number;
} {
  const cur = Math.max(0, Math.floor(currentStacks || 0));
  const cap = Math.max(1, Math.floor(maxStacks || HAU_MAX_BLOOD_SEALS));
  const triggeredEmpowered = cur >= cap;
  return {
    nextStacks: triggeredEmpowered ? 0 : cur + 1,
    triggeredEmpowered,
    damageMult: triggeredEmpowered ? 1.55 : 1.0,
    extraHealRatio: triggeredEmpowered ? 0.04 : 0,
    c1RefundSec: Math.max(0, Number.isFinite(c1RefundSec) ? c1RefundSec : HAU_VITAL_C1_REFUND_SEC),
  };
}

// =========================================================================
// LÂM — Bút Thánh Cổ Thư (Pháp Sư Tam Ấn Cộng Hưởng, Neo Chòm Sao & Bát Quái Khúc Xạ)
// =========================================================================
export type LamElementSeal = 'hoa' | 'loi' | 'huyen';
export const LAM_SEAL_ORDER: readonly LamElementSeal[] = ['hoa', 'loi', 'huyen'] as const;
export const LAM_MAX_ANCHORS = 3;
export const LAM_ANCHOR_DURATION = 8.0;
export const LAM_ANCHOR_LINK_RANGE = 440;
export const LAM_BAGUA_DURATION = 5.0;
export const LAM_BAGUA_RADIUS = 165;
export const LAM_SCROLL_DURATION = 5.0;
export const LAM_SCROLL_RADIUS = 250;
export const LAM_SCROLL_CDR_HASTE = 1.45;

export function cycleLamSeal(current: LamElementSeal | string = 'hoa'): LamElementSeal {
  const idx = LAM_SEAL_ORDER.indexOf(current as LamElementSeal);
  if (idx < 0) return 'loi';
  return LAM_SEAL_ORDER[(idx + 1) % LAM_SEAL_ORDER.length];
}

export type LamReactionKind = 'overload_blast' | 'thunder_web' | 'soul_scorch';

export function evaluateLamSealReaction({
  existingSeal,
  incomingSeal,
  ap,
  targetMaxHp,
  playerMaxHp,
  isBoss = false,
}: {
  existingSeal: LamElementSeal | null | undefined;
  incomingSeal: LamElementSeal;
  ap: number;
  targetMaxHp: number;
  playerMaxHp: number;
  isBoss?: boolean;
}): {
  triggered: boolean;
  reactionKind: LamReactionKind | null;
  nextSeal: LamElementSeal | null;
  damage: number;
  healAmt: number;
  stunDur: number;
  chainCount: number;
} {
  if (!existingSeal || existingSeal === incomingSeal) {
    return {
      triggered: false,
      reactionKind: null,
      nextSeal: incomingSeal,
      damage: 0,
      healAmt: 0,
      stunDur: 0,
      chainCount: 0,
    };
  }
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 48);
  const safeTargetHp = Math.max(1, Number.isFinite(targetMaxHp) ? targetMaxHp : 500);
  const safePlayerHp = Math.max(1, Number.isFinite(playerMaxHp) ? playerMaxHp : 910);
  const pair = [existingSeal, incomingSeal].sort().join('+');
  if (pair === 'hoa+loi') {
    return {
      triggered: true,
      reactionKind: 'overload_blast',
      nextSeal: null,
      damage: Math.max(1, Math.round(92 + safeAp * 1.45)),
      healAmt: Math.max(1, Math.round(safePlayerHp * 0.025)),
      stunDur: 0.45,
      chainCount: 0,
    };
  }
  if (pair === 'huyen+loi') {
    return {
      triggered: true,
      reactionKind: 'thunder_web',
      nextSeal: null,
      damage: Math.max(1, Math.round(78 + safeAp * 1.28)),
      healAmt: Math.max(1, Math.round(safePlayerHp * 0.025)),
      stunDur: 0.75,
      chainCount: 5,
    };
  }
  // hoa + huyen -> soul_scorch
  const pctShred = Math.min(isBoss ? 250 : 190, Math.round(safeTargetHp * (isBoss ? 0.045 : 0.09)));
  return {
    triggered: true,
    reactionKind: 'soul_scorch',
    nextSeal: null,
    damage: Math.max(1, Math.round(74 + safeAp * 1.2 + pctShred)),
    healAmt: Math.max(1, Math.round(safePlayerHp * 0.05 + safeAp * 0.35)),
    stunDur: 0,
    chainCount: 0,
  };
}

export function computeLamAnchorLinkPairs<T extends { id: number; x: number; y: number }>(
  anchors: readonly T[],
  maxRange: number = LAM_ANCHOR_LINK_RANGE
): Array<{ a: T; b: T }> {
  const res: Array<{ a: T; b: T }> = [];
  if (!Array.isArray(anchors) || anchors.length < 2) return res;
  const r2 = maxRange * maxRange;
  for (let i = 0; i < anchors.length; i++) {
    for (let j = i + 1; j < anchors.length; j++) {
      const dx = anchors[j].x - anchors[i].x;
      const dy = anchors[j].y - anchors[i].y;
      if (dx * dx + dy * dy <= r2) {
        res.push({ a: anchors[i], b: anchors[j] });
      }
    }
  }
  return res;
}

export function computeLamRefractedShardDamage({
  ap,
  baseProjDmg,
}: {
  ap: number;
  baseProjDmg: number;
}): number {
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 48);
  const safeBase = Math.max(1, Number.isFinite(baseProjDmg) ? baseProjDmg : 50);
  return Math.max(1, Math.round(safeBase * 0.62 + safeAp * 0.42));
}

export const LAM_BASIC_SURGE_INTERVAL = 3;

export function computeLamAnchorResonanceDmg({
  ap,
  baseDmg,
}: {
  ap: number;
  baseDmg: number;
}): number {
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 48);
  const safeBase = Math.max(1, Number.isFinite(baseDmg) ? baseDmg : 45);
  return Math.max(12, Math.round(safeBase * 0.65 + safeAp * 0.45));
}

export function computeLamTriangleCentroid<T extends { id: number; x: number; y: number }>(
  anchors: readonly T[],
  maxRange: number = LAM_ANCHOR_LINK_RANGE
): { valid: boolean; x: number; y: number; radius: number } {
  if (!Array.isArray(anchors) || anchors.length < 3) {
    return { valid: false, x: 0, y: 0, radius: 0 };
  }
  const a = anchors[0], b = anchors[1], c = anchors[2];
  const r2 = maxRange * maxRange;
  const d12 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
  const d23 = (b.x - c.x) ** 2 + (b.y - c.y) ** 2;
  const d13 = (a.x - c.x) ** 2 + (a.y - c.y) ** 2;
  if (d12 > r2 || d23 > r2 || d13 > r2) {
    return { valid: false, x: 0, y: 0, radius: 0 };
  }
  return {
    valid: true,
    x: Math.round(((a.x + b.x + c.x) / 3) * 10) / 10,
    y: Math.round(((a.y + b.y + c.y) / 3) * 10) / 10,
    radius: 135,
  };
}

export function computeLamBaguaEmpoweredStats({
  damage,
  speed,
  pierceLeft,
}: {
  damage: number;
  speed: number;
  pierceLeft: number;
}): { damage: number; speed: number; pierceLeft: number } {
  const safeDmg = Math.max(1, Number.isFinite(damage) ? damage : 40);
  const safeSpd = Math.max(100, Number.isFinite(speed) ? speed : 800);
  const safePierce = Math.max(0, Math.floor(pierceLeft || 0));
  return {
    damage: Math.round(safeDmg * 1.18),
    speed: Math.round(safeSpd * 1.22),
    pierceLeft: safePierce + 1,
  };
}

export const BACH_PHANTOM_REND_STACKS = 3;

export function computeBachPhantomCadence({
  stacks = 0,
  step = 0,
  dashEmpowered = false,
  atk = 54,
  ap = 18,
}: {
  stacks?: number;
  step?: number;
  dashEmpowered?: boolean;
  atk?: number;
  ap?: number;
}): {
  nextStacks: number;
  nextStep: number;
  fireGaleBlade: boolean;
  consumeDashEmpower: boolean;
  bonusWindMarks: number;
  galeDamage: number;
  atkSpeedBurst: number;
} {
  const safeStacks = Math.max(0, Math.min(BACH_PHANTOM_REND_STACKS, Math.floor(Number.isFinite(stacks) ? stacks : 0)));
  const safeStep = ((Math.floor(Number.isFinite(step) ? step : 0) % 3) + 3) % 3;
  const safeAtk = Math.max(1, Number.isFinite(atk) ? atk : 54);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 18);
  const isThird = safeStep === 2;
  const fireGaleBlade = isThird || Boolean(dashEmpowered) || safeStacks >= BACH_PHANTOM_REND_STACKS;
  const nextStacks = fireGaleBlade ? 0 : Math.min(BACH_PHANTOM_REND_STACKS, safeStacks + 1);
  const nextStep = (safeStep + 1) % 3;
  const galeDamage = Math.max(1, Math.round(safeAtk * (dashEmpowered ? 0.95 : 0.78) + safeAp * 0.25));
  return {
    nextStacks,
    nextStep,
    fireGaleBlade,
    consumeDashEmpower: Boolean(dashEmpowered),
    bonusWindMarks: dashEmpowered ? 2 : isThird ? 1 : 0,
    galeDamage,
    atkSpeedBurst: fireGaleBlade ? 0.22 : 0,
  };
}

export const THAI_FERVOR_MAX_STACKS = 6;
export const THAI_FERVOR_DURATION = 6.0;
export const THAI_FERVOR_ATK_PER_STACK = 0.05;
export const THAI_FERVOR_AS_PER_STACK = 0.06;
export const THAI_FERVOR_TENACITY_BONUS = 0.25;

export function computeThaiGladiatorFervor({
  stacks = 0,
  hitCount = 0,
  insideArena = false,
  isThirdStep = false,
  maxHp = 1380,
  atk = 56,
  targetMissingHp = 0,
}: {
  stacks?: number;
  hitCount?: number;
  insideArena?: boolean;
  isThirdStep?: boolean;
  maxHp?: number;
  atk?: number;
  targetMissingHp?: number;
}): {
  nextStacks: number;
  duration: number;
  atkMult: number;
  asBonus: number;
  tenacityBonus: number;
  triggerShockwave: boolean;
  twinWaves: boolean;
  waveDamage: number;
  shieldAmt: number;
  bonusHealAmt: number;
} {
  const safeStacks = Math.max(0, Math.min(THAI_FERVOR_MAX_STACKS, Math.floor(Number.isFinite(stacks) ? stacks : 0)));
  const safeHits = Math.max(0, Math.floor(Number.isFinite(hitCount) ? hitCount : 0));
  const safeMaxHp = Math.max(100, Number.isFinite(maxHp) ? maxHp : 1380);
  const safeAtk = Math.max(1, Number.isFinite(atk) ? atk : 56);
  const safeMissing = Math.max(0, Number.isFinite(targetMissingHp) ? targetMissingHp : 0);
  const gain = safeHits > 0 ? (insideArena ? 2 : 1) : 0;
  const nextStacks = Math.min(THAI_FERVOR_MAX_STACKS, safeStacks + gain);
  const triggerShockwave = safeHits > 0 && Boolean(isThirdStep) && nextStacks >= THAI_FERVOR_MAX_STACKS;
  const missingExecBonus = Math.min(220, Math.round(safeMissing * 0.08));
  return {
    nextStacks,
    duration: safeHits > 0 ? THAI_FERVOR_DURATION : 0,
    atkMult: 1 + nextStacks * THAI_FERVOR_ATK_PER_STACK,
    asBonus: nextStacks * THAI_FERVOR_AS_PER_STACK,
    tenacityBonus: nextStacks >= 3 ? THAI_FERVOR_TENACITY_BONUS : 0,
    triggerShockwave,
    twinWaves: Boolean(insideArena && triggerShockwave),
    waveDamage: triggerShockwave ? Math.max(1, Math.round(85 + safeAtk * 1.25 + missingExecBonus)) : 0,
    shieldAmt: triggerShockwave ? Math.max(1, Math.round(safeMaxHp * 0.06)) : 0,
    bonusHealAmt: triggerShockwave ? Math.max(1, Math.round(safeMaxHp * 0.035)) : 0,
  };
}

export const KHAIR_PRECISION_INTERVAL = 3;

export function evaluateKhairPrecisionCadence({
  shotCount = 0,
  inBeacon = false,
}: {
  shotCount?: number;
  inBeacon?: boolean;
}): {
  isOvercharged: boolean;
  nextShotCount: number;
  dmgMult: number;
  pierceCount: number;
  speed: number;
  slowFactor: number;
  slowDur: number;
  c2CooldownRefund: number;
} {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(shotCount) ? shotCount : 0));
  const nextRaw = safeCount + 1;
  const isOvercharged = nextRaw >= KHAIR_PRECISION_INTERVAL;
  return {
    isOvercharged,
    nextShotCount: isOvercharged ? 0 : nextRaw,
    dmgMult: isOvercharged ? 1.35 : 1.0,
    pierceCount: isOvercharged ? 3 : 2,
    speed: isOvercharged ? 1520 : 1240,
    slowFactor: isOvercharged ? 0.3 : 0,
    slowDur: isOvercharged ? 0.35 : 0,
    c2CooldownRefund: isOvercharged ? (inBeacon ? 0.9 : 0.6) : 0,
  };
}

// === REDESIGNED UNIQUE MECHANICS HELPERS (BÁCH, THÁI, KHẢI, UYÊN, HẬU, LÂM) ===

// 1. BÁCH — Wind Clones, Mirror Daggers & Cross-Clone Rift Swap
export const BACH_MAX_CLONES = 2;
export const BACH_CLONE_DURATION = 5.5;
export const BACH_C2_RECAST_WINDOW = 2.5;

export function computeBachCloneMirrorDamage({
  atk,
  ap,
  isC2Volley = false,
}: {
  atk: number;
  ap: number;
  isC2Volley?: boolean;
}): { mirrorDmg: number; cloneImplosionDmg: number } {
  const safeAtk = Math.max(1, Number.isFinite(atk) ? atk : 51);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 18);
  return {
    mirrorDmg: Math.max(1, Math.round(safeAtk * (isC2Volley ? 0.64 : 0.56) + safeAp * 0.20)),
    cloneImplosionDmg: Math.max(1, Math.round(88 + safeAtk * 1.20 + safeAp * 0.40)),
  };
}

// 2. THÁI — Colosseum Wall-Slam, Sky-Breaker Leap & Live Barrier Bounce
export const THAI_WALL_SLAM_STUN_SEC = 1.45;
export const THAI_C1_SHOVE_DIST = 260;
export const THAI_C1_ARENA_SHOVE_DIST = 325;
export const THAI_WALL_SLAM_CD_REFUND_RATIO = 0.40;
export const THAI_C2_CRATER_DURATION = 3.0;

export function computeThaiWallSlamOutcome({
  atk,
  ap,
  targetMaxHp,
  insideArena = false,
  isBoss = false,
}: {
  atk: number;
  ap: number;
  targetMaxHp: number;
  insideArena?: boolean;
  isBoss?: boolean;
}): { bonusDmg: number; stunDur: number; shieldAmt: number; quakeDmg: number; c1RefundRatio: number } {
  const safeAtk = Math.max(1, Number.isFinite(atk) ? atk : 56);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 32);
  const safeHp = Math.max(1, Number.isFinite(targetMaxHp) ? targetMaxHp : 600);
  const hpBonus = Math.min(isBoss ? 340 : 260, Math.round(safeHp * (insideArena ? 0.14 : 0.10)));
  return {
    bonusDmg: Math.max(1, Math.round(110 + safeAtk * 1.45 + safeAp * 0.55 + hpBonus)),
    stunDur: insideArena ? THAI_WALL_SLAM_STUN_SEC + 0.25 : THAI_WALL_SLAM_STUN_SEC,
    shieldAmt: insideArena ? Math.max(1, Math.round(safeAtk * 1.35 + 95)) : Math.max(1, Math.round(safeAtk * 0.95 + 60)),
    quakeDmg: Math.max(1, Math.round(75 + safeAtk * 0.95 + safeAp * 0.45)),
    c1RefundRatio: THAI_WALL_SLAM_CD_REFUND_RATIO,
  };
}

export function checkThaiArenaBoundaryBounce({
  enemyX,
  enemyY,
  enemyRadius = 20,
  arenaX,
  arenaY,
  arenaRadius = THAI_ARENA_RADIUS,
}: {
  enemyX: number;
  enemyY: number;
  enemyRadius?: number;
  arenaX: number;
  arenaY: number;
  arenaRadius?: number;
}): { bounced: boolean; nextX: number; nextY: number; inwardAngle: number } {
  const dx = (enemyX || 0) - (arenaX || 0);
  const dy = (enemyY || 0) - (arenaY || 0);
  const dist = Math.hypot(dx, dy);
  const rimLimit = Math.max(40, (arenaRadius || THAI_ARENA_RADIUS) - (enemyRadius || 20));
  if (dist <= rimLimit || dist > (arenaRadius || THAI_ARENA_RADIUS) + 65) {
    return { bounced: false, nextX: enemyX, nextY: enemyY, inwardAngle: 0 };
  }
  const nx = dx / Math.max(1, dist);
  const ny = dy / Math.max(1, dist);
  const pushInDist = Math.max(36, rimLimit - 32);
  return {
    bounced: true,
    nextX: (arenaX || 0) + nx * pushInDist,
    nextY: (arenaY || 0) + ny * pushInDist,
    inwardAngle: Math.atan2(-ny, -nx),
  };
}

// 3. KHẢI — Optical Prism Refraction & 3-Stage Orbital Lock-On Strike
export const KHAIR_PRISM_REFRACT_RANGE = 650;
export const KHAIR_ORBITAL_STRIKE_COUNT = 3;
export const KHAIR_ORBITAL_STRIKE_INTERVAL = 0.45;

export function computeKhairPrismRefraction({
  baseProjDmg,
  isC2Rail = false,
  targetAngles = [],
}: {
  baseProjDmg: number;
  isC2Rail?: boolean;
  targetAngles?: readonly number[];
}): { amplifiedMainDmg: number; splitAngles: number[]; splitDmg: number } {
  const safeBase = Math.max(1, Number.isFinite(baseProjDmg) ? baseProjDmg : 80);
  const validAngles = (targetAngles || []).filter((a) => Number.isFinite(a)).slice(0, 2);
  return {
    amplifiedMainDmg: Math.round(safeBase * (isC2Rail ? 1.25 : 1.18)),
    splitAngles: validAngles,
    splitDmg: Math.max(1, Math.round(safeBase * (isC2Rail ? 0.56 : 0.62))),
  };
}

export function computeKhairOrbitalStrikeDamage({
  atk,
  ap,
  strikeIndex = 0,
}: {
  atk: number;
  ap: number;
  strikeIndex?: number;
}): { dmg: number; radius: number; isFinal: boolean } {
  const safeAtk = Math.max(1, Number.isFinite(atk) ? atk : 78);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 25);
  const idx = Math.max(0, Math.min(KHAIR_ORBITAL_STRIKE_COUNT - 1, Math.floor(strikeIndex || 0)));
  const isFinal = idx === KHAIR_ORBITAL_STRIKE_COUNT - 1;
  const mult = isFinal ? 1.42 : 0.85 + idx * 0.15;
  return {
    dmg: Math.max(1, Math.round((115 + safeAtk * 1.35 + safeAp * 0.55) * mult)),
    radius: isFinal ? 185 : 140,
    isFinal,
  };
}

// 4. UYÊN — Soul-Link Harp Tethers & Projectile-to-Note Conversion
export const UYEN_SOUL_LINK_DURATION = 4.5;
export const UYEN_SOUL_LINK_SHARE_RATIO = 0.38;
export const UYEN_SOUL_LINK_MAX_TARGETS = 5;

export function computeUyenSoulLinkSplash({
  sourceDamage,
  linkedCount,
}: {
  sourceDamage: number;
  linkedCount: number;
}): number {
  const safeDmg = Math.max(0, Number.isFinite(sourceDamage) ? sourceDamage : 0);
  if (safeDmg <= 0 || (linkedCount || 0) < 2) return 0;
  return Math.max(1, Math.round(safeDmg * UYEN_SOUL_LINK_SHARE_RATIO));
}

export function computeUyenReflectedNoteDamage({
  ap,
  atk,
  incomingProjDmg = 25,
}: {
  ap: number;
  atk: number;
  incomingProjDmg?: number;
}): number {
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 68);
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 46);
  const safeInc = Math.max(0, Number.isFinite(incomingProjDmg) ? incomingProjDmg : 25);
  return Math.max(18, Math.round(28 + safeAp * 0.55 + safeAtk * 0.35 + Math.min(90, safeInc * 0.65)));
}

// 5. HẬU — Multi-Mob Chain Collision Slam & Behind-Attacker Shadow-Step Riposte
export const HAU_CHAIN_COLLISION_STUN_SEC = 0.85;

export function computeHauChainCollisionDamage({
  atk,
  collidedCount,
}: {
  atk: number;
  collidedCount: number;
}): { triggered: boolean; bonusDmg: number; stunDur: number } {
  const safeAtk = Math.max(1, Number.isFinite(atk) ? atk : 72);
  const count = Math.max(0, Math.floor(collidedCount || 0));
  if (count < 2) {
    return { triggered: false, bonusDmg: 0, stunDur: 0 };
  }
  const extraScale = Math.min(3, count - 1);
  return {
    triggered: true,
    bonusDmg: Math.max(1, Math.round((78 + safeAtk * 1.15) * (1 + (extraScale - 1) * 0.32))),
    stunDur: HAU_CHAIN_COLLISION_STUN_SEC,
  };
}

export function computeHauRiposteTeleportPos({
  attackerX,
  attackerY,
  vitalAngle = 0,
  flankDist = 56,
}: {
  attackerX: number;
  attackerY: number;
  vitalAngle?: number;
  flankDist?: number;
}): { x: number; y: number; facingAngle: number } {
  const tx = Number.isFinite(attackerX) ? attackerX : 0;
  const ty = Number.isFinite(attackerY) ? attackerY : 0;
  const va = Number.isFinite(vitalAngle) ? vitalAngle : 0;
  const dist = Math.max(28, Number.isFinite(flankDist) ? flankDist : 56);
  const x = tx + Math.cos(va) * dist;
  const y = ty + Math.sin(va) * dist;
  return {
    x,
    y,
    facingAngle: Math.atan2(ty - y, tx - x),
  };
}

// 6. LÂM — Curved Calligraphic Pincer Steering, Seal-Morphed Bagua & Constellation Lasers
export function evaluateLamBaguaMode(seal: LamElementSeal | string = 'hoa'): {
  seal: LamElementSeal;
  mode: 'furnace_vortex' | 'lightning_conduit' | 'stasis_mirror';
  pullStrength: number;
  slowFactor: number;
  weakenRatio: number;
  chainCount: number;
  asBonus: number;
  msBonus: number;
  refractHealRatio: number;
  color: string;
} {
  if (seal === 'loi') {
    return {
      seal: 'loi',
      mode: 'lightning_conduit',
      pullStrength: 0,
      slowFactor: 0.2,
      weakenRatio: 0,
      chainCount: 3,
      asBonus: 0.25,
      msBonus: 0.18,
      refractHealRatio: 0,
      color: '#38BDF8',
    };
  }
  if (seal === 'huyen') {
    return {
      seal: 'huyen',
      mode: 'stasis_mirror',
      pullStrength: 0,
      slowFactor: 0.55,
      weakenRatio: 0.25,
      chainCount: 0,
      asBonus: 0,
      msBonus: 0,
      refractHealRatio: 0.025,
      color: '#A855F7',
    };
  }
  return {
    seal: 'hoa',
    mode: 'furnace_vortex',
    pullStrength: 95,
    slowFactor: 0.15,
    weakenRatio: 0,
    chainCount: 0,
    asBonus: 0,
    msBonus: 0,
    refractHealRatio: 0,
    color: '#F97316',
  };
}

export function computeLamConstellationBeamDamage({
  ap,
  atk,
  anchorCount = 1,
}: {
  ap: number;
  atk: number;
  anchorCount?: number;
}): number {
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 76);
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 44);
  const cnt = Math.max(1, Math.min(3, Math.floor(anchorCount || 1)));
  return Math.max(1, Math.round((88 + safeAp * 1.18 + safeAtk * 0.35) * (1 + (cnt - 1) * 0.15)));
}

// --- SA NY: NỮ PHÁP SƯ THÔI MIÊN & HỘ VỆ TÌNH THỀ ---
export const SANY_C1_DURATION = 4.6;
export const SANY_C1_RADIUS = 170;
export const SANY_C2_RADIUS = 200;
export const SANY_C2_DURATION = 3.8;
export const SANY_C2_SLOW_FACTOR = 0.65;
export const SANY_C3_DURATION = 7.5;
export const SANY_PASSIVE_SHIELD_DUR = 2.2;
export const SANY_PASSIVE_HEAL_RATIO = 0.34;
export const SANY_PASSIVE_BONUS_HEAL_RATIO = 0.04;
export const SANY_PASSIVE_HOT_RATIO = 0.025;
export const SANY_PASSIVE_CD = 42;

export function computeSanyC2HealPerSec({
  maxHp,
  ap,
  affectedCount,
}: {
  maxHp: number;
  ap: number;
  affectedCount: number;
}): number {
  const cnt = Math.max(0, Math.floor(Number.isFinite(affectedCount) ? affectedCount : 0));
  if (cnt <= 0) return 0;
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 880);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 66);
  const basePerSec = safeMaxHp * 0.014 + safeAp * 0.22;
  const multiScale = 1 + (cnt - 1) * 0.28;
  return Math.max(1, Math.round(basePerSec * multiScale));
}

export function evaluateSanyPassiveSave({
  currentHp,
  incomingDamage,
  maxHp,
  passiveCd,
}: {
  currentHp: number;
  incomingDamage: number;
  maxHp: number;
  passiveCd: number;
}): {
  triggered: boolean;
  survivingHp: number;
  healAmt: number;
  bonusInstantHeal: number;
  totalInstantHeal: number;
  hotPerSec: number;
  shieldDur: number;
  nextCd: number;
} {
  const safeHp = Math.max(0, Number.isFinite(currentHp) ? currentHp : 0);
  const safeDmg = Math.max(0, Number.isFinite(incomingDamage) ? incomingDamage : 0);
  const safeMaxHp = Math.max(1, Number.isFinite(maxHp) ? maxHp : 880);
  const safeCd = Math.max(0, Number.isFinite(passiveCd) ? passiveCd : 0);

  if (safeHp > 0 && safeDmg > 0 && safeHp - safeDmg <= 0 && safeCd <= 0) {
    const healAmt = Math.max(1, Math.round(safeMaxHp * SANY_PASSIVE_HEAL_RATIO));
    const bonusInstantHeal = Math.max(1, Math.round(safeMaxHp * SANY_PASSIVE_BONUS_HEAL_RATIO));
    const hotPerSec = Math.max(1, Math.round(safeMaxHp * SANY_PASSIVE_HOT_RATIO));
    return {
      triggered: true,
      survivingHp: Math.max(1, Math.round(safeHp)),
      healAmt,
      bonusInstantHeal,
      totalInstantHeal: healAmt + bonusInstantHeal,
      hotPerSec,
      shieldDur: SANY_PASSIVE_SHIELD_DUR,
      nextCd: SANY_PASSIVE_CD,
    };
  }

  return {
    triggered: false,
    survivingHp: Math.max(0, safeHp - safeDmg),
    healAmt: 0,
    bonusInstantHeal: 0,
    totalInstantHeal: 0,
    hotPerSec: 0,
    shieldDur: 0,
    nextCd: safeCd,
  };
}

export function selectSanyHypnotizedTarget<
  T extends { id: number; kind?: string; hp: number }
>({
  selfId,
  candidates,
  randomFn = Math.random,
}: {
  selfId: number;
  candidates: T[];
  randomFn?: () => number;
}): { mode: 'boss' | 'random' | 'none'; target: T | null } {
  const living = (candidates || []).filter((e) => e && e.hp > 0);
  const boss = living.find((e) => e.kind === 'boss' && e.id !== selfId);
  if (boss) {
    return { mode: 'boss', target: boss };
  }
  const others = living.filter((e) => e.id !== selfId && e.kind !== 'boss');
  if (others.length === 0) {
    return { mode: 'none', target: null };
  }
  const r = Math.max(0, Math.min(0.999999, Number.isFinite(randomFn()) ? randomFn() : 0));
  const idx = Math.floor(r * others.length);
  return { mode: 'random', target: others[idx] };
}

export function computeSanyHypnotizedHitDamage({
  attackerDamage,
  targetIsBoss,
  ap,
}: {
  attackerDamage: number;
  targetIsBoss: boolean;
  ap: number;
}): number {
  const safeDmg = Math.max(1, Number.isFinite(attackerDamage) ? attackerDamage : 22);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 66);
  return Math.max(10, Math.round(safeDmg * (targetIsBoss ? 1.08 : 0.95) + safeAp * 0.16));
}

export function computeSanyDungSummonDamage({
  atk,
  ap,
  isFinisherHit = false,
}: {
  atk: number;
  ap: number;
  isFinisherHit?: boolean;
}): number {
  const safeAtk = Math.max(0, Number.isFinite(atk) ? atk : 38);
  const safeAp = Math.max(0, Number.isFinite(ap) ? ap : 66);
  return Math.max(20, Math.round((safeAtk * 0.85 + safeAp * 0.62) * (isFinisherHit ? 1.32 : 1.0)));
}

export const SHOP_SELL_REFUND_RATIO = 0.6;
export const STARTING_MATCH_COINS = 100;

export function computeItemSellValue(cost: number): number {
  const safeCost = Number.isFinite(cost) ? Math.max(0, cost) : 0;
  return Math.floor(safeCost * SHOP_SELL_REFUND_RATIO);
}

export interface ShopPurchaseItemLike {
  id: string;
  name: string;
  cost: number;
  slot: string;
}

export interface ShopAutoSellPurchaseResult<T extends ShopPurchaseItemLike = ShopPurchaseItemLike> {
  ok: boolean;
  reason: 'already_equipped' | 'already_in_inventory' | 'insufficient_gold' | 'purchased' | 'purchased_and_replaced';
  nextCoins: number;
  sellRefund: number;
  netCost: number;
  replacedItem: T | null;
}

export function evaluateShopAutoSellPurchase<T extends ShopPurchaseItemLike>({
  playerCoins,
  newItem,
  currentSlotItem,
  isAlreadyEquipped = false,
  isInInventory = false,
}: {
  playerCoins: number;
  newItem: T;
  currentSlotItem: T | null | undefined;
  isAlreadyEquipped?: boolean;
  isInInventory?: boolean;
}): ShopAutoSellPurchaseResult<T> {
  const coins = Math.max(0, Math.floor(Number.isFinite(playerCoins) ? playerCoins : 0));
  const itemCost = Math.max(0, Math.floor(Number.isFinite(newItem?.cost) ? newItem.cost : 0));
  const replacedItem = currentSlotItem && currentSlotItem.id !== newItem.id ? currentSlotItem : null;
  const sellRefund = replacedItem ? computeItemSellValue(replacedItem.cost) : 0;

  if (isAlreadyEquipped) {
    return {
      ok: false,
      reason: 'already_equipped',
      nextCoins: coins,
      sellRefund: 0,
      netCost: 0,
      replacedItem: null,
    };
  }
  if (isInInventory) {
    return {
      ok: false,
      reason: 'already_in_inventory',
      nextCoins: coins,
      sellRefund: 0,
      netCost: 0,
      replacedItem: null,
    };
  }

  const netCost = Math.max(0, itemCost - sellRefund);
  if (coins + sellRefund < itemCost) {
    return {
      ok: false,
      reason: 'insufficient_gold',
      nextCoins: coins,
      sellRefund,
      netCost,
      replacedItem,
    };
  }

  const nextCoins = Math.max(0, coins - itemCost + sellRefund);
  return {
    ok: true,
    reason: replacedItem ? 'purchased_and_replaced' : 'purchased',
    nextCoins,
    sellRefund,
    netCost,
    replacedItem,
  };
}

export const HERO_GLOBAL_ATTACK_PACE_MULT = 1;

export function computeEffectiveHeroAttackInterval({
  baseInterval,
  attackSpeedMultiplier = 1,
  minInterval = 0.048,
  paceMult = HERO_GLOBAL_ATTACK_PACE_MULT,
}: {
  baseInterval: number;
  attackSpeedMultiplier?: number;
  minInterval?: number;
  paceMult?: number;
}): number {
  const safeBase = Number.isFinite(baseInterval) && baseInterval > 0 ? baseInterval : 0.52;
  const safeMult = Number.isFinite(attackSpeedMultiplier) && attackSpeedMultiplier > 0.1 ? attackSpeedMultiplier : 1;
  const safeMin = Number.isFinite(minInterval) && minInterval > 0.02 ? minInterval : 0.048;
  const safePace = Number.isFinite(paceMult) && paceMult > 0.2 ? paceMult : HERO_GLOBAL_ATTACK_PACE_MULT;
  return Math.max(safeMin, (safeBase * safePace) / safeMult);
}

export const NHAT_PASSIVE_MAX_BONUS = 0.28;
export const NHAT_PASSIVE_MIN_DIST = 60;
export const NHAT_PASSIVE_MAX_DIST = 460;

export const NHAT_HIT_HEAL_BASE_RATIO = 0.012;
export const NHAT_HIT_HEAL_MISSING_RATIO = 0.028;
export const NHAT_C1_SPLIT_HEAL_MULT = 0.35;
export const NHAT_C2_CAST_HEAL_MAXHP_PCT = 0.10;
export const NHAT_C2_CAST_HEAL_MISSING_PCT = 0.12;
export const NHAT_C3_CAST_HEAL_MAXHP_PCT = 0.18;
export const NHAT_C3_CAST_HEAL_MISSING_PCT = 0.14;
export const NHAT_C3_REGEN_MAXHP_PER_SEC = 0.032;
export const NHAT_KILL_HEAL_RATIO = 0.04;

export const NHAT_C1_SPLIT_ANGLE_RAD = Math.PI / 6; // ±30 deg -> 60 deg separation between split javelins
export const NHAT_C1_STUN_SEC = 0.55;
export const NHAT_C1_MAX_SPLIT_DEPTH = 4;
export const NHAT_C1_MAX_CAST_SPAWNS = 30;

export const NHAT_C2_AS_BONUS = 0.42;
export const NHAT_C2_DURATION = 4.5;
export const NHAT_C2_PIERCE_TARGETS = 3;
export const NHAT_C2_DASH_DIST = 230;

export const NHAT_C3_DURATION = 9.0;
export const NHAT_C3_BASE_MAXHP_PCT = 0.025;
export const NHAT_C3_ATK_PER_PCT = 28;

export function computeNhatDistanceDamageMult(distance: number): number {
  const safeDist = Number.isFinite(distance) ? Math.max(0, distance) : 0;
  const span = Math.max(1, NHAT_PASSIVE_MAX_DIST - NHAT_PASSIVE_MIN_DIST);
  const t = Math.max(0, Math.min(1, (safeDist - NHAT_PASSIVE_MIN_DIST) / span));
  return 1 + NHAT_PASSIVE_MAX_BONUS * t;
}

export function computeNhatJavelinHitHeal({
  playerHp,
  playerMaxHp,
  dmgDealt,
  atk = 56,
  distance = 220,
  isC1Split = false,
  isC2Empowered = false,
  isC3Active = false,
}: {
  playerHp: number;
  playerMaxHp: number;
  dmgDealt: number;
  atk?: number;
  distance?: number;
  isC1Split?: boolean;
  isC2Empowered?: boolean;
  isC3Active?: boolean;
}): number {
  const safeMaxHp = Number.isFinite(playerMaxHp) ? Math.max(1, playerMaxHp) : 1;
  const safeHp = Number.isFinite(playerHp) ? Math.max(0, Math.min(safeMaxHp, playerHp)) : safeMaxHp;
  const missingHp = Math.max(0, safeMaxHp - safeHp);
  const safeDmg = Number.isFinite(dmgDealt) ? Math.max(0, dmgDealt) : 0;
  const safeAtk = Number.isFinite(atk) ? Math.max(0, atk) : 0;
  const distMult = computeNhatDistanceDamageMult(distance);

  const baseMaxHeal = safeMaxHp * NHAT_HIT_HEAL_BASE_RATIO;
  const missingHeal = missingHp * NHAT_HIT_HEAL_MISSING_RATIO;
  const atkHeal = safeAtk * 0.18 + safeDmg * 0.08;
  let total = (baseMaxHeal + missingHeal + atkHeal) * distMult;
  if (isC2Empowered) total *= 1.20;
  if (isC3Active) total *= 1.25;
  if (isC1Split) total *= NHAT_C1_SPLIT_HEAL_MULT;
  return Math.max(8, Math.round(total));
}

export function computeNhatC2ActivateHeal({
  playerHp,
  playerMaxHp,
  atk = 56,
}: {
  playerHp: number;
  playerMaxHp: number;
  atk?: number;
}): number {
  const safeMaxHp = Number.isFinite(playerMaxHp) ? Math.max(1, playerMaxHp) : 1;
  const safeHp = Number.isFinite(playerHp) ? Math.max(0, Math.min(safeMaxHp, playerHp)) : safeMaxHp;
  const missingHp = Math.max(0, safeMaxHp - safeHp);
  const safeAtk = Number.isFinite(atk) ? Math.max(0, atk) : 0;
  return Math.max(
    45,
    Math.round(
      safeMaxHp * NHAT_C2_CAST_HEAL_MAXHP_PCT +
        missingHp * NHAT_C2_CAST_HEAL_MISSING_PCT +
        safeAtk * 0.40
    )
  );
}

export function computeNhatC3ActivateHeal({
  playerHp,
  playerMaxHp,
  atk = 56,
}: {
  playerHp: number;
  playerMaxHp: number;
  atk?: number;
}): number {
  const safeMaxHp = Number.isFinite(playerMaxHp) ? Math.max(1, playerMaxHp) : 1;
  const safeHp = Number.isFinite(playerHp) ? Math.max(0, Math.min(safeMaxHp, playerHp)) : safeMaxHp;
  const missingHp = Math.max(0, safeMaxHp - safeHp);
  const safeAtk = Number.isFinite(atk) ? Math.max(0, atk) : 0;
  return Math.max(
    85,
    Math.round(
      safeMaxHp * NHAT_C3_CAST_HEAL_MAXHP_PCT +
        missingHp * NHAT_C3_CAST_HEAL_MISSING_PCT +
        safeAtk * 0.70
    )
  );
}

export function computeNhatC3TickHeal({
  playerMaxHp,
  atk = 56,
  dtSec = 0.5,
}: {
  playerMaxHp: number;
  atk?: number;
  dtSec?: number;
}): number {
  const safeMaxHp = Number.isFinite(playerMaxHp) ? Math.max(1, playerMaxHp) : 1;
  const safeAtk = Number.isFinite(atk) ? Math.max(0, atk) : 0;
  const safeDt = Number.isFinite(dtSec) ? Math.max(0.05, dtSec) : 0.5;
  return Math.max(
    8,
    Math.round((safeMaxHp * NHAT_C3_REGEN_MAXHP_PER_SEC + safeAtk * 0.25) * safeDt)
  );
}

export function computeNhatKillHeal({
  playerMaxHp,
  isBoss = false,
}: {
  playerMaxHp: number;
  isBoss?: boolean;
}): number {
  const safeMaxHp = Number.isFinite(playerMaxHp) ? Math.max(1, playerMaxHp) : 1;
  return Math.max(16, Math.round(safeMaxHp * (isBoss ? 0.14 : NHAT_KILL_HEAL_RATIO)));
}

export function computeNhatC1SplitAngles(baseAngle: number): [number, number] {
  const safeAngle = Number.isFinite(baseAngle) ? baseAngle : 0;
  return [safeAngle - NHAT_C1_SPLIT_ANGLE_RAD, safeAngle + NHAT_C1_SPLIT_ANGLE_RAD];
}

export function computeNhatC3BonusMaxHpRatio(atk: number): number {
  const safeAtk = Number.isFinite(atk) ? Math.max(0, atk) : 0;
  const extraSteps = Math.floor(safeAtk / NHAT_C3_ATK_PER_PCT);
  return NHAT_C3_BASE_MAXHP_PCT + extraSteps * 0.01;
}

export function computeNhatC3TargetBonusDamage({
  atk,
  targetMaxHp,
}: {
  atk: number;
  targetMaxHp: number;
}): number {
  const safeMaxHp = Number.isFinite(targetMaxHp) ? Math.max(1, targetMaxHp) : 1;
  const ratio = computeNhatC3BonusMaxHpRatio(atk);
  return Math.max(1, Math.round(safeMaxHp * ratio));
}

export const LONGHOI_FOXFIRE_MAX_PER_CAST = 3;

export function computeLongHoiFoxfireDamage({
  effectiveDamage,
  stacks = 0,
}: {
  effectiveDamage: number;
  stacks?: number;
}): number {
  const safeDmg = Number.isFinite(effectiveDamage) ? Math.max(1, effectiveDamage) : 41;
  const safeStacks = Number.isFinite(stacks) ? Math.max(0, Math.min(LONGHOI_MAX_BURN_STACKS, stacks)) : 0;
  return Math.max(24, Math.round(safeDmg * 0.75 + safeStacks * 1.95));
}

export function computeLongHoiC2BlastDamage({
  effectiveDamage,
}: {
  effectiveDamage: number;
}): number {
  const safeDmg = Number.isFinite(effectiveDamage) ? Math.max(1, effectiveDamage) : 41;
  return Math.max(50, Math.round(safeDmg * 1.85));
}

export const DUCCONG_WARP_ARRIVAL_RADIUS = 125;
export const DUCCONG_WARP_SHIELD_RATIO = 0.07;
export const DUCCONG_WARP_CD_REFUND_SEC = 0.5;

export function computeDucCongOrbResonance({
  baseExplodeDmg,
  baseRadius,
  resonanceTriggered,
}: {
  baseExplodeDmg: number;
  baseRadius: number;
  resonanceTriggered: boolean;
}): {
  damage: number;
  radius: number;
  vortexExtendSec: number;
  resonanceTriggered: boolean;
} {
  const safeDmg = Number.isFinite(baseExplodeDmg) ? Math.max(1, baseExplodeDmg) : 190;
  const safeRad = Number.isFinite(baseRadius) ? Math.max(40, baseRadius) : 145;
  if (!resonanceTriggered) {
    return {
      damage: Math.round(safeDmg),
      radius: Math.round(safeRad),
      vortexExtendSec: 0,
      resonanceTriggered: false,
    };
  }
  return {
    damage: Math.round(safeDmg * 1.32),
    radius: Math.min(175, Math.round(safeRad * 1.14)),
    vortexExtendSec: 0.6,
    resonanceTriggered: true,
  };
}

export function computeDucCongWarpArrival({
  skillIdx,
  effectiveDamage,
  maxHp,
}: {
  skillIdx: number;
  effectiveDamage: number;
  maxHp: number;
}): {
  damage: number;
  radius: number;
  shield: number;
  slowFactor: number;
  slowDur: number;
  otherCdRefundSec: number;
} {
  const safeDmg = Number.isFinite(effectiveDamage) ? Math.max(1, effectiveDamage) : 40;
  const safeMaxHp = Number.isFinite(maxHp) ? Math.max(100, maxHp) : 1010;
  const isUltPad = skillIdx === 2;
  return {
    damage: Math.round(safeDmg * (isUltPad ? 3.4 : 2.35)),
    radius: DUCCONG_WARP_ARRIVAL_RADIUS,
    shield: Math.max(40, Math.round(safeMaxHp * DUCCONG_WARP_SHIELD_RATIO)),
    slowFactor: 0.45,
    slowDur: 1.8,
    otherCdRefundSec: DUCCONG_WARP_CD_REFUND_SEC,
  };
}

export const EOHYEN_PILLAR_RESONANCE_RANGE = 260;
export const EOHYEN_PILLAR_RESONANCE_MAX = 4;
export const EOHYEN_PILLAR_SHARD_RANGE = 290;

export function computeEohyenPillarResonance({
  effectiveDamage,
  pillarCount,
}: {
  effectiveDamage: number;
  pillarCount: number;
}): {
  activePillars: number;
  pulseDamage: number;
  shardDamage: number;
  pulseRadius: number;
  slowFactor: number;
  slowDur: number;
} {
  const safeDmg = Number.isFinite(effectiveDamage) ? Math.max(1, effectiveDamage) : 41;
  const activePillars = Math.min(
    EOHYEN_PILLAR_RESONANCE_MAX,
    Math.max(0, Number.isFinite(pillarCount) ? Math.floor(pillarCount) : 0)
  );
  return {
    activePillars,
    pulseDamage: Math.round(safeDmg * 0.88),
    shardDamage: Math.round(safeDmg * 0.94),
    pulseRadius: 85,
    slowFactor: 0.35,
    slowDur: 1.8,
  };
}

export function computeEohyenC3DurationAndIcicles(pillarCount: number): {
  duration: number;
  totalIcicles: number;
} {
  const safeCount = Math.max(0, Math.min(30, Number.isFinite(pillarCount) ? Math.floor(pillarCount) : 0));
  const duration = Math.max(4.5, Math.min(18, 4.5 + (safeCount / 30) * 13.5));
  const totalIcicles = Math.max(36, safeCount * 10 + 24);
  return { duration, totalIcicles };
}

// ============================================================
// TUẤN — SÁT THỦ NHỊ GIỚI (HERO #30) PURE MECHANICS
// ============================================================
export const TUAN_C1_CD = 11.5;
export const TUAN_PORTAL_LIFE = 8.0;
export const TUAN_PORTAL_EFFECT_DUR = 2.0;
export const TUAN_PORTAL_RADIUS = 68;
export const TUAN_PORTAL_FORCE_RADIUS = 230;
export const TUAN_PORTAL_WARP_CD = 1.4;
export const TUAN_DIM_C1_CHARGES = 2;

export const TUAN_C2_CD = 6.5;
export const TUAN_C2_DIM_DUR = 3.0;
export const TUAN_C2_HEAL_BASE = 250;
export const TUAN_C2_HEAL_ATK_RATIO = 0.50;
export const TUAN_C2_C3_HEAL_BASE_MULT = 1.20;
export const TUAN_C2_C3_KNOCKUP_DUR = 0.75;

export const TUAN_C3_DURATION = 7.0;
export const TUAN_C3_RADIUS = 340;
export const TUAN_C3_DMG_MULT = 1.35;
export const TUAN_C3_DR_BONUS = 0.20;
export const TUAN_C3_MS_BONUS = 0.35;
export const TUAN_C3_ENEMY_VULN_MULT = 1.20;
export const TUAN_C3_ENEMY_SLOW = 0.20;
export const TUAN_C3_ENEMY_DMG_MULT = 0.80;

export const TUAN_PASSIVE_HEAL_PER_STACK = 150;
export const TUAN_PASSIVE_DMG_PER_STACK = 200;
export const TUAN_PASSIVE_AOE_RADIUS = 250;

export function computeTuanC2AmbushHeal({
  attackDamage,
  boostedByC3,
}: {
  attackDamage: number;
  boostedByC3: boolean;
}): number {
  const safeAtk = Number.isFinite(attackDamage) ? Math.max(0, attackDamage) : 0;
  const baseHeal = TUAN_C2_HEAL_BASE * (boostedByC3 ? TUAN_C2_C3_HEAL_BASE_MULT : 1.0);
  return Math.max(1, Math.round(baseHeal + safeAtk * TUAN_C2_HEAL_ATK_RATIO));
}

export function computeTuanC3EnemyModifiers({
  inTuanC3,
  isBoss,
}: {
  inTuanC3: boolean;
  isBoss: boolean;
}): {
  dmgTakenMult: number;
  moveSpeedMult: number;
  dmgDealtMult: number;
  nerfed: boolean;
} {
  if (!inTuanC3 || isBoss) {
    return {
      dmgTakenMult: 1.0,
      moveSpeedMult: 1.0,
      dmgDealtMult: 1.0,
      nerfed: false,
    };
  }
  return {
    dmgTakenMult: TUAN_C3_ENEMY_VULN_MULT,
    moveSpeedMult: 1.0 - TUAN_C3_ENEMY_SLOW,
    dmgDealtMult: TUAN_C3_ENEMY_DMG_MULT,
    nerfed: true,
  };
}

export function computeTuanSelfModifiers({
  inTuanC3,
}: {
  inTuanC3: boolean;
}): {
  dmgMult: number;
  drBonus: number;
  moveSpeedBonus: number;
} {
  if (!inTuanC3) {
    return { dmgMult: 1.0, drBonus: 0, moveSpeedBonus: 0 };
  }
  return {
    dmgMult: TUAN_C3_DMG_MULT,
    drBonus: TUAN_C3_DR_BONUS,
    moveSpeedBonus: TUAN_C3_MS_BONUS,
  };
}

export function evaluateTuanPassiveRevive({
  stacks,
  alreadyUsed,
  maxHp,
}: {
  stacks: number;
  alreadyUsed: boolean;
  maxHp: number;
}): {
  triggered: boolean;
  consumedStacks: number;
  healAmount: number;
  aoeDamage: number;
} {
  const safeStacks = Number.isFinite(stacks) ? Math.max(0, Math.floor(stacks)) : 0;
  if (alreadyUsed || safeStacks <= 0) {
    return { triggered: false, consumedStacks: 0, healAmount: 0, aoeDamage: 0 };
  }
  const safeMaxHp = Number.isFinite(maxHp) ? Math.max(1, maxHp) : 1200;
  return {
    triggered: true,
    consumedStacks: safeStacks,
    healAmount: Math.min(safeMaxHp, safeStacks * TUAN_PASSIVE_HEAL_PER_STACK),
    aoeDamage: safeStacks * TUAN_PASSIVE_DMG_PER_STACK,
  };
}

export function evaluateTuanDimensionVisibility({
  activeC3Exists,
  viewerInDim2,
  enemyInDim2,
  hasOutsidePlayers,
  globalC2FreezeActive,
}: {
  activeC3Exists: boolean;
  viewerInDim2: boolean;
  enemyInDim2: boolean;
  hasOutsidePlayers: boolean;
  globalC2FreezeActive: boolean;
}): {
  visibleToViewer: boolean;
  canHitByViewer: boolean;
  isFrozen: boolean;
} {
  if (!activeC3Exists) {
    return {
      visibleToViewer: true,
      canHitByViewer: true,
      isFrozen: Boolean(globalC2FreezeActive),
    };
  }
  const samePlane = Boolean(viewerInDim2) === Boolean(enemyInDim2);
  const frozenOutside = !enemyInDim2 && (!hasOutsidePlayers || Boolean(globalC2FreezeActive));
  return {
    visibleToViewer: samePlane,
    canHitByViewer: samePlane,
    isFrozen: frozenOutside,
  };
}

export function computeTuanPortalForce({
  portalX,
  portalY,
  portalMode,
  entityX,
  entityY,
  effectTimer,
  forceRadius = TUAN_PORTAL_FORCE_RADIUS,
  warpRadius = TUAN_PORTAL_RADIUS,
  entityWarpCd = 0,
  dt = 0.016,
}: {
  portalX: number;
  portalY: number;
  portalMode: 'push' | 'pull';
  entityX: number;
  entityY: number;
  effectTimer: number;
  forceRadius?: number;
  warpRadius?: number;
  entityWarpCd?: number;
  dt?: number;
}): {
  dx: number;
  dy: number;
  shouldWarp: boolean;
} {
  const rx = entityX - portalX;
  const ry = entityY - portalY;
  const dist = Math.hypot(rx, ry);
  const shouldWarp = dist <= warpRadius && entityWarpCd <= 0;

  if (effectTimer <= 0 || dist > forceRadius || dist < 0.001) {
    return { dx: 0, dy: 0, shouldWarp };
  }
  const nx = rx / dist;
  const ny = ry / dist;
  const falloff = Math.max(0.25, 1 - dist / Math.max(1, forceRadius));
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const speed = portalMode === 'push' ? 380 : -340;
  return {
    dx: nx * speed * falloff * safeDt,
    dy: ny * speed * falloff * safeDt,
    shouldWarp,
  };
}

export const TUAN_C3_CHAIN_BOLT_INTERVAL = 1.15;
export const TUAN_C3_OMNIVAMP = 0.15;
export const TUAN_PASSIVE_COMBAT_STACK_CAP = 12;

export function computeTuanPassiveStackBonuses({
  stacks = 0,
  passiveUsed = false,
}: {
  stacks?: number;
  passiveUsed?: boolean;
}): {
  effectiveStacks: number;
  atkMult: number;
  lifestealBonus: number;
} {
  if (passiveUsed || !Number.isFinite(stacks) || stacks <= 0) {
    return { effectiveStacks: 0, atkMult: 1.0, lifestealBonus: 0 };
  }
  const capped = Math.min(TUAN_PASSIVE_COMBAT_STACK_CAP, Math.floor(stacks));
  return {
    effectiveStacks: capped,
    atkMult: Math.round((1 + capped * 0.04) * 1000) / 1000,
    lifestealBonus: Math.round(capped * 0.006 * 1000) / 1000,
  };
}

export function computeTuanPortalWarpStrike({
  atk,
  maxHp,
}: {
  atk: number;
  maxHp: number;
}): {
  shieldAmt: number;
  slashDmg: number;
  msBonus: number;
  buffDuration: number;
  slowPct: number;
} {
  const safeAtk = Math.max(0, Number(atk) || 0);
  const safeHp = Math.max(100, Number(maxHp) || 1000);
  return {
    shieldAmt: Math.max(60, Math.round(safeHp * 0.10)),
    slashDmg: Math.round(105 + safeAtk * 0.90),
    msBonus: 0.30,
    buffDuration: 2.2,
    slowPct: 0.35,
  };
}

export function computeTuanDimC1StrikeDamage({
  atk,
  isSecond,
  targetHp,
  targetMaxHp,
  isBoss,
}: {
  atk: number;
  isSecond: boolean;
  targetHp: number;
  targetMaxHp: number;
  isBoss: boolean;
}): { totalDamage: number; executePct: number } {
  const safeAtk = Math.max(0, Number(atk) || 0);
  const base = isSecond ? 148 + safeAtk * 1.30 : 115 + safeAtk * 1.05;
  if (!isSecond) {
    return { totalDamage: Math.round(base), executePct: 0 };
  }
  const maxHp = Math.max(1, Number(targetMaxHp) || 1);
  const missing = Math.max(0, Math.min(1, 1 - Math.max(0, Number(targetHp) || 0) / maxHp));
  const maxExec = isBoss ? 0.25 : 0.40;
  const executePct = Math.round(missing * maxExec * 1000) / 1000;
  return {
    totalDamage: Math.round(base * (1 + executePct)),
    executePct,
  };
}

export function computeTuanC3CollapseDamage({
  atk,
  capturedCount,
}: {
  atk: number;
  capturedCount: number;
}): number {
  const safeAtk = Math.max(0, Number(atk) || 0);
  const countBonus = Math.min(6, Math.max(0, Math.floor(capturedCount || 0))) * 0.06;
  return Math.round((185 + safeAtk * 1.45) * (1 + countBonus));
}

/**
 * Zero-GC Spatial Hash Grid for O(N) enemy separation & AoE queries.
 * Uses integer packed cell keys and pooled bucket arrays so no objects or arrays are allocated during steady play.
 */
export class SpatialHashGrid<T extends { x: number; y: number }> {
  readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly buckets: Map<number, T[]> = new Map();
  private readonly activeBuckets: T[][] = [];
  private readonly pool: T[][] = [];
  private queryEpoch = 1;

  constructor(cellSize = 110) {
    this.cellSize = Math.max(32, Number(cellSize) || 110);
    this.invCellSize = 1 / this.cellSize;
  }

  private packKey(cx: number, cy: number): number {
    // Supports world coords well beyond [-32000..32000] cells cleanly as a 32-bit packed number
    return ((cx + 4096) & 0x1fff) * 8192 + ((cy + 4096) & 0x1fff);
  }

  clear(): void {
    for (let i = 0; i < this.activeBuckets.length; i++) {
      const b = this.activeBuckets[i];
      b.length = 0;
      if (this.pool.length < 512) {
        this.pool.push(b);
      }
    }
    this.activeBuckets.length = 0;
    this.buckets.clear();
  }

  insert(item: T): void {
    const cx = Math.floor((Number(item.x) || 0) * this.invCellSize);
    const cy = Math.floor((Number(item.y) || 0) * this.invCellSize);
    const key = this.packKey(cx, cy);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = this.pool.length > 0 ? (this.pool.pop() as T[]) : [];
      this.buckets.set(key, bucket);
      this.activeBuckets.push(bucket);
    }
    bucket.push(item);
  }

  build(items: readonly T[]): void {
    this.clear();
    for (let i = 0; i < items.length; i++) {
      this.insert(items[i]);
    }
  }

  query(x: number, y: number, radius: number, out: T[]): T[] {
    out.length = 0;
    const r = Math.max(0, radius || 0);
    const minCx = Math.floor((x - r) * this.invCellSize);
    const maxCx = Math.floor((x + r) * this.invCellSize);
    const minCy = Math.floor((y - r) * this.invCellSize);
    const maxCy = Math.floor((y + r) * this.invCellSize);
    const epoch = (this.queryEpoch = (this.queryEpoch + 1) & 0x7fffffff || 1);

    for (let cy = minCy; cy <= maxCy; cy++) {
      for (let cx = minCx; cx <= maxCx; cx++) {
        const bucket = this.buckets.get(this.packKey(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i] as T & { _shEpoch?: number };
          if (item._shEpoch !== epoch) {
            item._shEpoch = epoch;
            out.push(item);
          }
        }
      }
    }
    return out;
  }
}

function quantizeCooldownValue(val: number): number {
  const v = Number(val) || 0;
  if (v <= 0) return 0;
  if (v < 3) return Math.round(v * 10);
  if (v < 10) return Math.round(v * 4) + 100;
  return Math.ceil(v) + 1000;
}

function shallowEqualPrimitives(a: Record<string, unknown> | null | undefined, b: Record<string, unknown> | null | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    const va = a[k];
    const vb = b[k];
    if (va === vb) continue;
    if (Array.isArray(va) && Array.isArray(vb)) {
      if (va.length !== vb.length) return false;
      for (let j = 0; j < va.length; j++) {
        if (va[j] !== vb[j]) return false;
      }
      continue;
    }
    if (typeof va === "object" && typeof vb === "object" && va !== null && vb !== null) {
      if (JSON.stringify(va) !== JSON.stringify(vb)) return false;
      continue;
    }
    return false;
  }
  return true;
}

/**
 * Pure dirty-check for React HUD snapshots so idle 60fps/15Hz ticks don't force full UI reconciliation.
 */
export function hasHudSnapshotChanged(prev: Record<string, any> | null | undefined, next: Record<string, any> | null | undefined): boolean {
  if (!prev || !next) return prev !== next;

  const scalarKeys = [
    "heroName",
    "level",
    "hp",
    "maxHp",
    "shield",
    "wave",
    "kills",
    "waveTotal",
    "totalKilled",
    "totalDamage",
    "buffsText",
    "resourceText",
    "droneMode",
    "droneLabel",
    "chargeActive",
    "chargeLabel",
    "coopActive",
    "localDowned",
    "powerMultiplier",
    "mapId",
  ];
  for (let i = 0; i < scalarKeys.length; i++) {
    const k = scalarKeys[i];
    if (prev[k] !== next[k]) return true;
  }

  if (Math.round((Number(prev.xpPct) || 0) * 2) !== Math.round((Number(next.xpPct) || 0) * 2)) return true;
  if (Math.floor(Number(prev.waveElapsedTime) || 0) !== Math.floor(Number(next.waveElapsedTime) || 0)) return true;
  if (Math.round((Number(prev.chargeProgress) || 0) * 20) !== Math.round((Number(next.chargeProgress) || 0) * 20)) return true;

  // Cooldowns & skill states
  const pc = prev.cooldowns || [];
  const nc = next.cooldowns || [];
  if (pc.length !== nc.length) return true;
  for (let i = 0; i < nc.length; i++) {
    if (quantizeCooldownValue(pc[i]) !== quantizeCooldownValue(nc[i])) return true;
  }

  const ps = prev.skillStates || [];
  const ns = next.skillStates || [];
  if (ps.length !== ns.length) return true;
  for (let i = 0; i < ns.length; i++) {
    if (ps[i] !== ns[i]) return true;
  }

  const pp = prev.padTeleportCds || [];
  const np = next.padTeleportCds || [];
  if (pp.length !== np.length) return true;
  for (let i = 0; i < np.length; i++) {
    if (quantizeCooldownValue(pp[i]) !== quantizeCooldownValue(np[i])) return true;
  }

  // Boss & Combo
  if (Boolean(prev.boss) !== Boolean(next.boss)) return true;
  if (prev.boss && next.boss) {
    if (
      prev.boss.name !== next.boss.name ||
      prev.boss.hp !== next.boss.hp ||
      prev.boss.maxHp !== next.boss.maxHp ||
      prev.boss.phase !== next.boss.phase
    ) {
      return true;
    }
  }
  if ((prev.combo?.count || 0) !== (next.combo?.count || 0) || (prev.combo?.tier || 0) !== (next.combo?.tier || 0)) {
    return true;
  }

  // Active items & interactable & teammates
  const pai = prev.activeItems || [];
  const nai = next.activeItems || [];
  if (pai.length !== nai.length) return true;
  for (let i = 0; i < nai.length; i++) {
    if (
      pai[i]?.uid !== nai[i]?.uid ||
      quantizeCooldownValue(pai[i]?.cdRemaining) !== quantizeCooldownValue(nai[i]?.cdRemaining)
    ) {
      return true;
    }
  }
  if ((prev.nearbyInteractable?.id || null) !== (next.nearbyInteractable?.id || null)) return true;

  const pm = prev.teammates || [];
  const nm = next.teammates || [];
  if (pm.length !== nm.length) return true;
  for (let i = 0; i < nm.length; i++) {
    if (pm[i]?.id !== nm[i]?.id || pm[i]?.hp !== nm[i]?.hp || pm[i]?.alive !== nm[i]?.alive || pm[i]?.level !== nm[i]?.level) {
      return true;
    }
  }

  // Map-specific HUD sub-objects & Thien state
  if (!shallowEqualPrimitives(prev.thienState, next.thienState)) return true;
  const activeMap = next.mapId || "classic";
  if (activeMap === "blood_citadel" && !shallowEqualPrimitives(prev.citadelHud, next.citadelHud)) return true;
  if (activeMap === "inferno_ash" && !shallowEqualPrimitives(prev.infernoHud, next.infernoHud)) return true;
  if (activeMap === "frozen_tomb" && !shallowEqualPrimitives(prev.frozenTombHud, next.frozenTombHud)) return true;
  if (activeMap === "grudge_forest" && !shallowEqualPrimitives(prev.grudgeForestHud, next.grudgeForestHud)) return true;
  if (activeMap === "void_city" && !shallowEqualPrimitives(prev.voidCityHud, next.voidCityHud)) return true;

  return false;
}

export const SHOP_RARITY_ASC_ORDER = [
  "basic",
  "intermediate",
  "advanced",
  "rare",
  "epic",
  "mythic",
] as const;

export interface RarityColumnGroup<T = { id: string; tier: string; cost: number }> {
  tierKey: string;
  items: T[];
  totalMatched: number;
  columnCount: number;
  rowCount: number;
  truncated: boolean;
}

export function groupShopItemsByRarityColumns<T extends { id?: string; tier: string; cost: number }>(
  items: readonly T[],
  options: {
    tiersOrder?: readonly string[];
    maxColumnsPerTier?: number;
    maxRowsPerTier?: number;
  } = {}
): RarityColumnGroup<T>[] {
  const tiersOrder = options.tiersOrder && options.tiersOrder.length > 0 ? options.tiersOrder : SHOP_RARITY_ASC_ORDER;
  const maxCols = Math.max(1, Math.min(3, Math.floor(options.maxColumnsPerTier ?? 3)));
  const maxRows = Math.max(1, Math.min(40, Math.floor(options.maxRowsPerTier ?? 40)));
  const maxItemsPerTier = maxCols * maxRows;

  const buckets = new Map<string, T[]>();
  for (const t of tiersOrder) buckets.set(t, []);

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it) continue;
    const key = buckets.has(it.tier) ? it.tier : tiersOrder[0];
    buckets.get(key)!.push(it);
  }

  const columns: RarityColumnGroup<T>[] = [];
  for (const tierKey of tiersOrder) {
    const bucket = buckets.get(tierKey) || [];
    if (bucket.length === 0) continue;
    bucket.sort((a, b) => (a.cost || 0) - (b.cost || 0) || String(a.id || "").localeCompare(String(b.id || "")));
    const capped = bucket.length > maxItemsPerTier ? bucket.slice(0, maxItemsPerTier) : bucket;
    const columnCount = Math.min(maxCols, Math.max(1, capped.length));
    const rowCount = Math.ceil(capped.length / columnCount);
    columns.push({
      tierKey,
      items: capped,
      totalMatched: bucket.length,
      columnCount,
      rowCount,
      truncated: bucket.length > capped.length,
    });
  }
  return columns;
}

export type LobbyFlowBodyState =
  | "title"
  | "hero_select"
  | "skin_select"
  | "playing"
  | "paused"
  | "gameover";

export function mapScreenToBodyState(screen: string): LobbyFlowBodyState {
  switch (screen) {
    case "HERO_SELECT":
      return "hero_select";
    case "SKIN_SELECT":
      return "skin_select";
    case "PLAYING":
      return "playing";
    case "PAUSED":
      return "paused";
    case "GAME_OVER":
    case "VICTORY":
      return "gameover";
    case "MENU":
    default:
      return "title";
  }
}

export interface HeroSkinEntry {
  id: string;
  heroId: string;
  name: { vi: string; en: string };
  tier: { vi: string; en: string };
  description: { vi: string; en: string };
  unlocked: boolean;
  isDefault: boolean;
  comingSoon: boolean;
  swatch: string;
  accent: string;
  theme?: "default" | "christmas";
  badge?: { vi: string; en: string };
  weaponName?: { vi: string; en: string };
}

export function getHeroSkinsForHero(
  hero: { id?: string; name?: string; color?: string; accentColor?: string } | null | undefined
): HeroSkinEntry[] {
  const heroId = hero?.id || "eohyen";
  const shortName = String(hero?.name || "Chiến Binh").split("(")[0].trim();
  const swatch = hero?.color || "#38BDF8";
  const accent = hero?.accentColor || "#F59E0B";

  const baseDefault: HeroSkinEntry = {
    id: "default",
    heroId,
    name: {
      vi: "Nguyên Bản · Mặc Định",
      en: "Original · Default",
    },
    tier: {
      vi: "Mặc Định",
      en: "Default",
    },
    description: {
      vi: `Ngoại hình nguyên bản cùng toàn bộ hiệu ứng kỹ năng chuẩn của ${shortName}.`,
      en: `Original signature attire and combat VFX for ${shortName}.`,
    },
    unlocked: true,
    isDefault: true,
    comingSoon: false,
    swatch,
    accent,
    theme: "default",
  };

  if (heroId === "dung") {
    return [
      baseDefault,
      {
        id: "dung_christmas",
        heroId: "dung",
        name: {
          vi: "Thánh Kỵ Giáng Sinh · Bắc Cực Hào Quang",
          en: "Arctic Santa Paladin · North Star",
        },
        tier: {
          vi: "Giáng Sinh · Tuyệt Phẩm",
          en: "Christmas · Limited",
        },
        badge: {
          vi: "GIÁNG SINH · SS",
          en: "HOLIDAY · SS",
        },
        weaponName: {
          vi: "Thương Kẹo Bạc Hà & Sao Bắc Đẩu",
          en: "Candy-Cane Starlance",
        },
        description: {
          vi: "Khoác chiến bào nhung đỏ viền lông tuyết trắng, giáp lục bảo đính chuông vàng và Thánh Thương Kẹo Bạc Hà gắn Sao Bắc Đẩu. Chiêu cuối hóa Tam Đầu Tuần Lộc Bắc Cực rực rỡ hào quang.",
          en: "Crimson velvet cloak trimmed with snow-white fur, holly-emerald pauldrons with golden sleigh bells, and a Candy-Cane Bethlehem Lance. Ultimate awakens the Tri-Headed Arctic Reindeer Form.",
        },
        unlocked: true,
        isDefault: false,
        comingSoon: false,
        swatch: "#DC2626",
        accent: "#FBBF24",
        theme: "christmas",
      },
    ];
  }

  if (heroId === "tin") {
    return [
      baseDefault,
      {
        id: "tin_christmas",
        heroId: "tin",
        name: {
          vi: "Hắc Tinh Linh Đêm Thánh · Bóng Quà Đông",
          en: "Winter Gift-Reaper · Silent Night",
        },
        tier: {
          vi: "Giáng Sinh · Tuyệt Phẩm",
          en: "Christmas · Limited",
        },
        badge: {
          vi: "GIÁNG SINH · SS",
          en: "HOLIDAY · SS",
        },
        weaponName: {
          vi: "Song Đao Kẹo Băng & Hộp Quà Nguyền",
          en: "Peppermint Twin-Daggers & Gift Shards",
        },
        description: {
          vi: "Áo choàng sát thủ lục bảo-hồng ngọc kết ruy băng quà tặng, song đao kẹo băng đính chuông vàng. Ném hộp quà Giáng Sinh lấp lánh và trảm chiêu cuối Bát Giác Sao Đêm Thánh.",
          en: "Emerald and ruby gift-ribbon assassin coat with peppermint twin daggers and sleigh bells. Hurls wrapped Christmas gift boxes and carves an 8-point Bethlehem Star ultimate.",
        },
        unlocked: true,
        isDefault: false,
        comingSoon: false,
        swatch: "#059669",
        accent: "#F43F5E",
        theme: "christmas",
      },
    ];
  }

  return [
    baseDefault,
    {
      id: `${heroId}_coming_soon`,
      heroId,
      name: {
        vi: "Trang Phục Riêng · Tạm Thời Chưa Có",
        en: "Custom Skin · Not Yet Available",
      },
      tier: {
        vi: "Tạm Thời Chưa Có",
        en: "Coming Soon",
      },
      description: {
        vi: `Khu vực trang phục riêng cho ${shortName} tạm thời chưa có, sẽ mở khóa ở bản cập nhật sắp tới.`,
        en: `Dedicated custom skins for ${shortName} are not yet available and will arrive in a future update.`,
      },
      unlocked: false,
      isDefault: false,
      comingSoon: true,
      swatch: "#475569",
      accent: "#94A3B8",
      theme: "default",
    },
  ];
}

export function resolveHeroSkinId(heroId?: string | null, skinId?: string | null): string {
  const cleanHeroId = String(heroId || "").trim();
  const cleanSkinId = String(skinId || "").trim();
  if (!cleanHeroId || !cleanSkinId || cleanSkinId === "default") return "default";
  const skins = getHeroSkinsForHero({ id: cleanHeroId });
  const match = skins.find((s) => s.id === cleanSkinId && s.unlocked && !s.comingSoon);
  return match ? match.id : "default";
}

export interface LobbyFighterConfig {
  heroId: string;
  team: "left" | "right";
  laneIndex: 0 | 1 | 2;
  phaseOffset: number;
  baseNormX: number;
  baseNormY: number;
}

export interface LobbyFighterPose {
  normX: number;
  normY: number;
  facing: number;
  lunge: number;
  isAttacking: boolean;
  atkProg: number;
  isSkillBurst: boolean;
  skillProg: number;
}

export function computeLobbyBattlePose(
  elapsedSec: number,
  fighter: LobbyFighterConfig
): LobbyFighterPose {
  const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const dir = fighter.team === "left" ? 1 : -1;
  const phase = fighter.phaseOffset || 0;
  const cycleSec = 4.2;
  const localT = ((t + phase) % cycleSec) / cycleSec;

  // Surge forward toward center clash, clash mid-cycle, then weave back smoothly
  const surge = Math.sin(localT * Math.PI * 2);
  const clashPulse = Math.max(0, Math.sin((localT - 0.14) * Math.PI * 2));
  const weaveY = Math.sin(t * (1.35 + fighter.laneIndex * 0.22) + phase * 1.7) * 0.048;
  const weaveX = Math.cos(t * 0.95 + phase) * 0.018;

  const lunge = Math.max(0, Math.sin(localT * Math.PI * 2)) * 0.085;
  const rawX = fighter.baseNormX + dir * (lunge + surge * 0.032) + weaveX;
  const rawY = fighter.baseNormY + weaveY;

  const atkWindow = localT >= 0.22 && localT <= 0.44;
  const skillWindow = localT >= 0.48 && localT <= 0.72;
  const atkProg = atkWindow ? (localT - 0.22) / 0.22 : 0;
  const skillProg = skillWindow ? (localT - 0.48) / 0.24 : 0;

  const tiltY = Math.sin(t * 1.9 + phase) * 0.16;
  const facing = fighter.team === "left" ? tiltY : Math.PI - tiltY;

  return {
    normX: Math.max(0.08, Math.min(0.92, rawX)),
    normY: Math.max(0.14, Math.min(0.86, rawY)),
    facing,
    lunge: clashPulse,
    isAttacking: atkWindow,
    atkProg,
    isSkillBurst: skillWindow,
    skillProg,
  };
}

