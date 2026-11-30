import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Briefcase,
  Check,
  Coins,
  HeartPulse,
  Layers,
  LayoutGrid,
  Lightbulb,
  PackageCheck,
  RotateCcw,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Sword,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { Mi, Si, zr } from "./gameData";
import { R } from "./soundEngine";
import {
  STARTING_MATCH_COINS,
  computeEffectiveHeroAttackInterval,
  computeItemSellValue,
  evaluateShopAutoSellPurchase,
  sortItemsByRarityAsc,
  sortItemsByRarityDesc,
} from "./combatLogic";

export const SHOP_TIERS = {
  basic: {
    key: "basic",
    label: "Thường · Cơ Bản",
    shortLabel: "Thường",
    rank: 1,
    color: "#94A3B8",
    border: "rgba(148, 163, 184, 0.36)",
    glow: "rgba(148, 163, 184, 0.14)",
    bgTint: "rgba(148, 163, 184, 0.08)",
  },
  intermediate: {
    key: "intermediate",
    label: "Trung Cấp · Tinh Luyện",
    shortLabel: "Trung Cấp",
    rank: 2,
    color: "#60A5FA",
    border: "rgba(59, 130, 246, 0.55)",
    glow: "rgba(59, 130, 246, 0.22)",
    bgTint: "rgba(59, 130, 246, 0.10)",
  },
  advanced: {
    key: "advanced",
    label: "Cao Cấp · Tinh Anh",
    shortLabel: "Cao Cấp",
    rank: 3,
    color: "#34D399",
    border: "rgba(16, 185, 129, 0.55)",
    glow: "rgba(16, 185, 129, 0.22)",
    bgTint: "rgba(16, 185, 129, 0.10)",
  },
  rare: {
    key: "rare",
    label: "Hiếm · Lam Bảo",
    shortLabel: "Hiếm",
    rank: 4,
    color: "#38BDF8",
    border: "rgba(6, 182, 212, 0.65)",
    glow: "rgba(6, 182, 212, 0.26)",
    bgTint: "rgba(6, 182, 212, 0.12)",
  },
  epic: {
    key: "epic",
    label: "Sử Thi · Tử Quang",
    shortLabel: "Sử Thi",
    rank: 5,
    color: "#C084FC",
    border: "rgba(168, 85, 247, 0.70)",
    glow: "rgba(168, 85, 247, 0.30)",
    bgTint: "rgba(168, 85, 247, 0.14)",
  },
  mythic: {
    key: "mythic",
    label: "Thần Thoại · Chí Tôn",
    shortLabel: "Thần Thoại",
    rank: 6,
    color: "#FBBF24",
    border: "rgba(245, 158, 11, 0.85)",
    glow: "rgba(245, 158, 11, 0.38)",
    bgTint: "linear-gradient(135deg, rgba(245, 158, 11, 0.16), rgba(220, 38, 38, 0.12))",
  },
};

export const SHOP_SLOT_LABELS = {
  weapon: "Vũ Khí",
  armor: "Giáp Trụ",
  boots: "Giày Chiến",
  gloves: "Găng Tay",
  necklace: "Trang Sức",
  relic: "Thánh Vật",
};

const SHOP_SLOT_SHORT = {
  weapon: "V.Khí",
  armor: "Giáp",
  boots: "Giày",
  gloves: "Găng",
  necklace: "T.Sức",
  relic: "T.Vật",
};

const SHOP_SLOT_ORDER = ["weapon", "armor", "boots", "gloves", "necklace", "relic"];

const CATEGORIES = [
  { key: "all", label: "Tất Cả", Icon: LayoutGrid },
  { key: "attack", label: "Công Kích", Icon: Sword },
  { key: "defense", label: "Phòng Thủ", Icon: Shield },
  { key: "magic", label: "Phép Thuật", Icon: Sparkles },
  { key: "speed", label: "Tốc Độ", Icon: Zap },
  { key: "recovery", label: "Hồi Phục", Icon: HeartPulse },
  { key: "utility", label: "Đa Dụng", Icon: Layers },
  { key: "owned", label: "Đã Sở Hữu", Icon: PackageCheck },
];

const SLOT_FILTERS = [
  { key: "all", label: "Mọi Ô" },
  { key: "weapon", label: "Vũ Khí" },
  { key: "armor", label: "Giáp" },
  { key: "boots", label: "Giày" },
  { key: "gloves", label: "Găng" },
  { key: "necklace", label: "Trang Sức" },
  { key: "relic", label: "Thánh Vật" },
];

const TIER_FILTERS = [
  { key: "all", label: "Mọi Phẩm", color: "#E5DDD0" },
  { key: "basic", label: "Thường", color: SHOP_TIERS.basic.color },
  { key: "intermediate", label: "Trung Cấp", color: SHOP_TIERS.intermediate.color },
  { key: "advanced", label: "Cao Cấp", color: SHOP_TIERS.advanced.color },
  { key: "rare", label: "Hiếm", color: SHOP_TIERS.rare.color },
  { key: "epic", label: "Sử Thi", color: SHOP_TIERS.epic.color },
  { key: "mythic", label: "Thần Thoại", color: SHOP_TIERS.mythic.color },
];

const BATCH_SIZE = 48;

function classifyItemCategories(item) {
  const s = item.stats || {};
  const cats = new Set();
  if (
    s.atk ||
    s.crit ||
    s.critExtraDmg ||
    s.as ||
    s.attackRampAs ||
    s.lightningChance ||
    s.chainLightningCount ||
    s.flyingSwordChance ||
    s.meteorChance ||
    s.orbitalBladeCount ||
    s.executeThreshold ||
    s.bossDmgBonus ||
    s.bossShredPct ||
    s.hitProcCount ||
    s.skillBurstChance ||
    s.bossSkillExtraDmg ||
    s.bleedDps ||
    s.burnOnHitDps ||
    s.rangeBonus ||
    s.pierceBonus ||
    s.splitCount ||
    s.ricochetCount ||
    s.boomerangDmg ||
    s.markPursuitDmg ||
    [
      "blood_frenzy",
      "emperor_ascension",
      "flying_swords_volley",
      "blade_cyclone",
      "berserk_overdrive",
      "doom_mark",
      "blood_pact_strike",
      "phantom_slash",
      "holy_judgement",
      "void_breaker",
      "execution_edge",
      "shadow_ambush",
      "starfall_barrage",
      "sky_splitter",
      "thunder_god_avatar",
      "phantom_clone",
    ].includes(item.activeSkill?.kind)
  ) {
    cats.add("attack");
  }
  if (
    s.hp ||
    s.dmgRed ||
    s.ccReduce ||
    s.reflect ||
    s.frostThornsChance ||
    s.thornsBurstDmg ||
    s.lowHpDmgRed ||
    s.autoShield20 ||
    s.autoShield25 ||
    s.autoShield30 ||
    s.waveStartShield ||
    s.skillHitShield ||
    s.excessHealShield ||
    s.critShieldAmt ||
    s.shieldExplodeDmg ||
    s.parryChance ||
    s.revivePct ||
    [
      "aegis_barrier",
      "frost_stasis",
      "crimson_phase",
      "immortal_dome",
      "frost_nova_ward",
      "titan_fortress",
      "time_freeze_field",
      "mirage_decoy",
      "reflect_mirror",
      "void_shield_pulse",
      "earth_shatter",
      "void_swap",
    ].includes(item.activeSkill?.kind)
  ) {
    cats.add("defense");
  }
  if (
    s.matk ||
    s.aoeAmp ||
    s.skillDmgAmp ||
    s.skillBurstChance ||
    s.bossSkillExtraDmg ||
    s.lightningChance ||
    s.chainLightningCount ||
    s.meteorChance ||
    s.spiritWispCount ||
    s.burnOnHitDps ||
    s.cdr ||
    [
      "storm_wrath",
      "chain_lightning_burst",
      "meteor_apocalypse",
      "soul_burn_nova",
      "arcane_overcharge",
      "gravity_vortex",
      "nova_explosion",
      "arcane_beam",
      "thunder_god_avatar",
    ].includes(item.activeSkill?.kind)
  ) {
    cats.add("magic");
  }
  if (
    s.ms ||
    s.as ||
    s.attackRampAs ||
    s.cdr ||
    s.killCdrRefund ||
    s.dashAttackSpeed ||
    s.skillMoveSpeedBonus ||
    s.projSpeedBonus ||
    s.timeSlowAura ||
    [
      "shadow_blink_haste",
      "wind_step_burst",
      "time_warp_reset",
      "time_freeze_field",
      "blood_frenzy",
      "crimson_phase",
      "berserk_overdrive",
      "phantom_slash",
      "shadow_ambush",
    ].includes(item.activeSkill?.kind)
  ) {
    cats.add("speed");
  }
  if (
    s.hpRegen ||
    s.lifesteal ||
    s.lowHpLifesteal ||
    s.critLifestealHeal ||
    s.killHeal ||
    s.healAmp ||
    s.autoHeal20 ||
    s.autoShield20 ||
    s.autoShield25 ||
    s.autoShield30 ||
    s.excessHealShield ||
    s.revivePct ||
    [
      "soul_surge",
      "phoenix_rebirth",
      "sacred_sanctuary",
      "blood_drain_field",
      "mana_health_spring",
      "immortal_dome",
      "void_shield_pulse",
    ].includes(item.activeSkill?.kind)
  ) {
    cats.add("recovery");
  }
  const hasUtility = !!(
    item.activeSkill ||
    s.lightningChance ||
    s.chainLightningCount ||
    s.flyingSwordChance ||
    s.meteorChance ||
    s.orbitalBladeCount ||
    s.spiritWispCount ||
    s.cloneOnHitChance ||
    s.timeSlowAura ||
    s.frostThornsChance ||
    s.thornsBurstDmg ||
    s.killHeal ||
    s.reflect ||
    s.ccReduce ||
    s.lowHpDmgRed ||
    s.autoShield20 ||
    s.autoShield25 ||
    s.autoShield30 ||
    s.dashAttackSpeed ||
    s.skillBurstChance ||
    s.bossDmgBonus ||
    s.bossShredPct ||
    s.executeThreshold ||
    s.hitProcCount ||
    s.healAmp ||
    s.bossSkillExtraDmg ||
    s.aoeAmp ||
    s.skillDmgAmp ||
    s.autoHeal20 ||
    s.waveStartShield ||
    s.skillMoveSpeedBonus ||
    s.excessHealShield ||
    s.skillHitShield ||
    s.critShieldAmt ||
    s.shieldExplodeDmg ||
    s.revivePct ||
    s.bleedDps ||
    s.burnOnHitDps ||
    s.killCdrRefund ||
    s.lowHpLifesteal ||
    s.attackRampAs ||
    s.critLifestealHeal ||
    s.rangeBonus ||
    s.pierceBonus ||
    s.projSpeedBonus ||
    s.splitCount ||
    s.ricochetCount ||
    s.parryChance ||
    s.boomerangDmg ||
    s.markPursuitDmg
  );
  if (cats.size >= 2 || hasUtility) cats.add("utility");
  return Array.from(cats);
}

function buildStatsList(item) {
  const s = item.stats || {};
  const list = [];
  if (s.atk) list.push({ label: "Sức mạnh công kích", short: `+${s.atk} Công`, value: `+${s.atk}`, color: "#FB7185" });
  if (s.matk) list.push({ label: "Sức mạnh phép thuật", short: `+${s.matk} Phép`, value: `+${s.matk}`, color: "#A78BFA" });
  if (s.hp) list.push({ label: "Máu tối đa", short: `+${s.hp} HP`, value: `+${s.hp} HP`, color: "#34D399" });
  if (s.as) list.push({ label: "Tốc độ đánh", short: `+${Math.round(s.as * 100)}% TĐ`, value: `+${Math.round(s.as * 100)}%`, color: "#FBBF24" });
  if (s.hpRegen) list.push({ label: "Hồi máu cơ bản", short: `+${s.hpRegen}% Hồi`, value: `+${s.hpRegen}%`, color: "#4ADE80" });
  if (s.lifesteal) list.push({ label: "Hút máu", short: `+${Math.round(s.lifesteal * 100)}% Hút`, value: `+${Math.round(s.lifesteal * 100)}%`, color: "#F43F5E" });
  if (s.healAmp) list.push({ label: "Hiệu quả hồi phục", short: `+${Math.round(s.healAmp * 100)}% HP`, value: `+${Math.round(s.healAmp * 100)}%`, color: "#6EE7B7" });
  if (s.crit) list.push({ label: "Tỷ lệ chí mạng", short: `+${Math.round(s.crit * 100)}% CM`, value: `+${Math.round(s.crit * 100)}%`, color: "#F97316" });
  if (s.ms) list.push({ label: "Tốc độ di chuyển", short: `+${Math.round(s.ms * 100)}% TC`, value: `+${Math.round(s.ms * 100)}%`, color: "#38BDF8" });
  if (s.cdr) list.push({ label: "Giảm hồi chiêu", short: `+${Math.round(s.cdr * 100)}% GH`, value: `+${Math.round(s.cdr * 100)}%`, color: "#60A5FA" });
  if (s.dmgRed) list.push({ label: "Giảm sát thương nhận", short: `+${Math.round(s.dmgRed * 100)}% MT`, value: `+${Math.round(s.dmgRed * 100)}%`, color: "#94A3B8" });
  if (s.ccReduce) list.push({ label: "Kháng khống chế", short: `+${Math.round(s.ccReduce * 100)}% KC`, value: `+${Math.round(s.ccReduce * 100)}%`, color: "#2DD4BF" });
  if (s.reflect) list.push({ label: "Phản sát thương", short: `${Math.round(s.reflect * 100)}% Phản`, value: `${Math.round(s.reflect * 100)}%`, color: "#FDBA74" });
  if (s.bossDmgBonus) list.push({ label: "Sát thương lên Boss", short: `+${Math.round(s.bossDmgBonus * 100)}% Boss`, value: `+${Math.round(s.bossDmgBonus * 100)}%`, color: "#FCA5A5" });
  if (s.aoeAmp) list.push({ label: "Phạm vi nổ kỹ năng", short: `+${Math.round(s.aoeAmp * 100)}% AoE`, value: `+${Math.round(s.aoeAmp * 100)}%`, color: "#C084FC" });
  if (s.skillDmgAmp) list.push({ label: "Sát thương kỹ năng", short: `+${Math.round(s.skillDmgAmp * 100)}% KN`, value: `+${Math.round(s.skillDmgAmp * 100)}%`, color: "#818CF8" });
  if (s.bossShredPct) list.push({ label: "Xuyên máu Boss mỗi đòn", short: `+${(s.bossShredPct * 100).toFixed(1)}% HP`, value: `+${(s.bossShredPct * 100).toFixed(1)}% HP`, color: "#F87171" });
  if (s.executeThreshold) list.push({ label: "Kết liễu mục tiêu thấp máu", short: `<${Math.round(s.executeThreshold * 100)}% Kết`, value: `<${Math.round(s.executeThreshold * 100)}% HP (+${Math.round((s.executeBonusPct || 0.3) * 100)}%)`, color: "#EF4444" });
  if (s.rangeBonus) list.push({ label: "Tầm đánh cộng thêm", short: `+${s.rangeBonus} Tầm`, value: `+${s.rangeBonus}px`, color: "#38BDF8" });
  if (s.pierceBonus) list.push({ label: "Đạn xuyên mục tiêu", short: `+${s.pierceBonus} Xuyên`, value: `+${s.pierceBonus}`, color: "#E879F9" });
  if (s.projSpeedBonus) list.push({ label: "Tốc độ đạn", short: `+${Math.round(s.projSpeedBonus * 100)}% Đạn`, value: `+${Math.round(s.projSpeedBonus * 100)}%`, color: "#67E8F9" });
  return list;
}

function buildItemPassives(item) {
  const s = item.stats || {};
  const list = [];
  if (s.revivePct) list.push({ name: "Nội tại · Phượng Hoàng Tái Sinh", trigger: "Khi nhận sát thương chí tử", effect: `Hồi sinh với ${Math.round(s.revivePct * 100)}% HP tối đa & bất tử tạm thời.`, cooldown: `Hồi chiêu: ${s.reviveCd || 120}s` });
  if (s.lightningChance) list.push({ name: "Nội tại · Sấm Sét Dẫn Truyền", trigger: "Khi đánh thường trúng mục tiêu", effect: `Có ${Math.round(s.lightningChance * 100)}% cơ hội giật tia sét gây thêm ${s.lightningDmg || 35} sát thương.` });
  if (s.chainLightningCount) list.push({ name: "Nội tại · Lôi Điện Nhảy Mạch", trigger: "Khi đánh thường trúng mục tiêu", effect: `Phóng tia sét nảy ${s.chainLightningCount} mục tiêu lân cận gây ${s.chainLightningDmg || 45} sát thương.` });
  if (s.flyingSwordChance) list.push({ name: "Nội tại · Ngự Kiếm Phi Thiên", trigger: "Khi đánh thường hoặc tung chiêu", effect: `Có ${Math.round(s.flyingSwordChance * 100)}% xác suất phóng phi kiếm truy kích gây ${s.flyingSwordDmg || 55} sát thương.` });
  if (s.meteorChance) list.push({ name: "Nội tại · Thiên Thạch Giáng Lâm", trigger: "Khi đánh trúng mục tiêu", effect: `Có ${Math.round(s.meteorChance * 100)}% cơ hội triệu hồi thiên thạch nổ gây ${s.meteorDmg || 90} sát thương diện rộng.` });
  if (s.orbitalBladeCount) list.push({ name: "Nội tại · Kiếm Khí Hộ Thể", trigger: "Thường trực quanh bản thân", effect: `Duy trì ${s.orbitalBladeCount} thanh kiếm/luân bay xoay quanh chém kẻ địch gây ${s.orbitalBladeDmg || 28} sát thương.` });
  if (s.spiritWispCount) list.push({ name: "Nội tại · Tinh Linh Hộ Vệ", trigger: "Thường trực quanh bản thân", effect: `Triệu hồi ${s.spiritWispCount} tinh linh bay quanh tự bắn mục tiêu lân cận.` });
  if (s.cloneOnHitChance) list.push({ name: "Nội tại · Phân Thân Huyễn Ảnh", trigger: "Khi tấn công kẻ địch", effect: `Có ${Math.round(s.cloneOnHitChance * 100)}% cơ hội tạo phân thân ảnh giả tấn công hỗ trợ.` });
  if (s.ricochetCount) list.push({ name: "Nội tại · Đạn Nảy Truy Kích", trigger: "Khi đạn bắn trúng mục tiêu", effect: `Đạn tự nảy thêm ${s.ricochetCount} lần sang kẻ địch kế tiếp.` });
  if (s.splitCount) list.push({ name: "Nội tại · Tán Xạ Phân Tách", trigger: "Khi đạn bắn trúng mục tiêu", effect: `Tách thành ${s.splitCount} tia năng lượng phụ quét ngang.` });
  if (s.boomerangDmg) list.push({ name: "Nội tại · Hồi Hoàn Phi Tiêu", trigger: "Khi đánh trúng mục tiêu", effect: `Phóng luân xoáy gây ${s.boomerangDmg} sát thương và bay ngược về.` });
  if (s.markPursuitDmg) list.push({ name: "Nội tại · Dấu Ấn Truy Sát", trigger: "Khi đánh mục tiêu đã trúng dấu ấn", effect: `Kích nổ dấu ấn gây thêm ${s.markPursuitDmg} sát thương chuẩn.` });
  if (s.parryChance) list.push({ name: "Nội tại · Hóa Giải Đòn Đánh", trigger: "Khi bị kẻ địch tấn công", effect: `Có ${Math.round(s.parryChance * 100)}% cơ hội đỡ hoàn toàn đòn đánh và phản chấn.` });
  if (s.timeSlowAura) list.push({ name: "Nội tại · Trường Thời Gian Ngưng Đọng", trigger: "Thường trực quanh bản thân", effect: `Làm chậm ${Math.round(s.timeSlowAura * 100)}% tốc độ của mọi kẻ địch lân cận.` });
  if (s.frostThornsChance) list.push({ name: "Nội tại · Gai Băng Phản Chấn", trigger: "Khi chịu đòn tấn công từ kẻ địch", effect: `Có ${Math.round(s.frostThornsChance * 100)}% cơ hội làm chậm kẻ tấn công${s.frostSlowDur ? ` trong ${s.frostSlowDur.toFixed(1)} giây` : ""}.` });
  if (s.thornsBurstDmg) list.push({ name: "Nội tại · Phản Chấn Bùng Nổ", trigger: "Khi chịu sát thương từ kẻ địch", effect: `Phát nổ xung kích gây ${s.thornsBurstDmg} sát thương xung quanh.` });
  if (s.shieldExplodeDmg) list.push({ name: "Nội tại · Khiên Năng Lượng Tự Nổ", trigger: "Khi lá chắn bị phá vỡ hoặc hết hạn", effect: `Kích nổ gây ${s.shieldExplodeDmg} sát thương diện rộng.` });
  if (s.skillHitShield) list.push({ name: "Nội tại · Hộ Thuẫn Kỹ Năng", trigger: "Khi kỹ năng đánh trúng kẻ địch", effect: `Tạo ngay lá chắn hấp thụ ${s.skillHitShield} HP.`, cooldown: `Hồi chiêu: ${s.skillHitShieldCd || 8}s` });
  if (s.critShieldAmt) list.push({ name: "Nội tại · Khiên Ánh Sáng Chí Mạng", trigger: "Khi đòn đánh kích hoạt chí mạng", effect: `Nhận ngay lá chắn bảo vệ ${s.critShieldAmt} HP.` });
  if (s.excessHealShield) list.push({ name: "Nội tại · Sinh Lực Tràn Đầy", trigger: "Khi nhận hồi máu vượt quá HP tối đa", effect: `Chuyển hóa ${Math.round(s.excessHealShield * 100)}% lượng hồi vượt mức thành lá chắn.` });
  if (s.lowHpDmgRed) list.push({ name: "Nội tại · Ý Chí Bất Khuất", trigger: "Khi HP giảm xuống dưới 40%", effect: `Nhận thêm +${Math.round(s.lowHpDmgRed * 100)}% miễn thương.` });
  if (s.lowHpLifesteal) list.push({ name: "Nội tại · Khát Máu Sinh Tồn", trigger: "Khi HP giảm xuống dưới 45%", effect: `Nhận thêm +${Math.round(s.lowHpLifesteal * 100)}% hút máu.` });
  if (s.bleedDps) list.push({ name: "Nội tại · Vết Thương Sâu", trigger: "Khi đòn đánh trúng mục tiêu", effect: `Gây xuất huyết ${s.bleedDps} sát thương/giây trong 3 giây.` });
  if (s.burnOnHitDps) list.push({ name: "Nội tại · Lửa Địa Ngục Thiêu Đốt", trigger: "Khi đánh trúng mục tiêu", effect: `Thiêu đốt mục tiêu ${s.burnOnHitDps} sát thương/giây trong 3 giây.` });
  if (s.killCdrRefund) list.push({ name: "Nội tại · Đoạt Mệnh Hồi Chiêu", trigger: "Khi hạ gục kẻ địch", effect: `Giảm ngay ${Number(s.killCdrRefund).toFixed(1)}s thời gian hồi chiêu.` });
  if (s.attackRampAs) list.push({ name: "Nội tại · Cuồng Phong Liên Kích", trigger: "Mỗi đòn đánh trúng mục tiêu", effect: `Tăng +${Math.round(s.attackRampAs * 100)}% tốc độ đánh (tối đa 5 tầng).` });
  if (s.critLifestealHeal) list.push({ name: "Nội tại · Huyết Ảnh Chí Mạng", trigger: "Khi kích hoạt đòn đánh chí mạng", effect: `Hồi phục thêm ${s.critLifestealHeal} HP.` });
  if (s.killHeal) list.push({ name: "Nội tại · Thu Hoạch Linh Hồn", trigger: "Khi hạ gục quái vật", effect: `Lập tức hồi phục ${s.killHeal} HP cho bản thân.` });
  if (s.autoShield20) list.push({ name: "Nội tại · Hộ Mệnh Sinh Tử", trigger: "Khi HP giảm xuống dưới 20%", effect: `Tự động kích hoạt lá chắn hấp thụ ${s.autoShield20} sát thương.`, cooldown: `Hồi chiêu: ${s.autoShield20Cd || 45}s` });
  if (s.autoShield25) list.push({ name: "Nội tại · Kết Giới Sinh Mệnh", trigger: "Khi HP giảm xuống dưới 25%", effect: `Tạo lá chắn ${s.autoShield25} HP duy trì trong ${s.autoShield25Dur || 3} giây.`, cooldown: `Hồi chiêu: ${s.autoShield25Cd || 45}s` });
  if (s.autoShield30) list.push({ name: "Nội tại · Linh Hồn Bất Khuất", trigger: "Khi HP giảm xuống dưới 30%", effect: `Tạo lá chắn ${s.autoShield30} HP${s.autoShield30Dur ? ` trong ${s.autoShield30Dur} giây` : ""}.`, cooldown: `Hồi chiêu: ${s.autoShield30Cd || 40}s` });
  if (s.autoHeal20) list.push({ name: "Nội tại · Tái Sinh Bất Diệt", trigger: "Khi HP giảm xuống dưới 20%", effect: `Lập tức hồi phục ${s.autoHeal20} HP sinh lực.`, cooldown: `Hồi chiêu: ${s.autoHeal20Cd || 60}s` });
  if (s.dashAttackSpeed) list.push({ name: "Nội tại · Lôi Ảnh Truy Kích", trigger: "Sau khi sử dụng kỹ năng lướt", effect: `Tăng thêm ${Math.round(s.dashAttackSpeed * 100)}% tốc độ đánh trong ${s.dashBuffDur || 2} giây.` });
  if (s.skillBurstChance) list.push({ name: "Nội tại · Tinh Vân Bùng Nổ", trigger: "Khi kỹ năng đánh trúng kẻ địch", effect: `Có ${Math.round(s.skillBurstChance * 100)}% xác suất kích nổ năng lượng gây thêm ${s.skillBurstDmg || 40} sát thương.` });
  if (s.critExtraDmg) list.push({ name: "Nội tại · Xuyên Thấu Chí Mạng", trigger: "Khi kích hoạt đòn đánh chí mạng", effect: `Gây thêm ${s.critExtraDmg} sát thương cộng thêm lên mục tiêu.` });
  if (s.hitProcCount) list.push({ name: "Nội tại · Tích Tụ Liên Kích", trigger: `Mỗi ${s.hitProcCount} đòn đánh thường trúng đích`, effect: `Giải phóng xung lực gây thêm ${s.hitProcDmg || 30} sát thương trực diện.` });
  if (s.bossSkillExtraDmg) list.push({ name: "Nội tại · Thiên Hà Trừng Phạt", trigger: "Khi tung kỹ năng trúng Boss", effect: `Gây thêm ${s.bossSkillExtraDmg} sát thương chuẩn xác lên Trùm.` });
  if (s.bossDmgBonus) list.push({ name: "Nội tại · Sát Thủ Diệt Trùm", trigger: "Thường trực khi tấn công Boss", effect: `Gia tăng thêm ${Math.round(s.bossDmgBonus * 100)}% tổng sát thương lên mục tiêu Boss.` });
  if (s.waveStartShield) list.push({ name: "Nội tại · Thần Vực Khai Trận", trigger: "Khi bắt đầu mỗi màn đấu mới", effect: `Tự động ban tặng lá chắn bảo hộ ${s.waveStartShield} HP.` });
  if (s.skillMoveSpeedBonus) list.push({ name: "Nội tại · Thần Hành Bộ Pháp", trigger: "Sau khi thi triển kỹ năng bất kỳ", effect: `Tăng ${Math.round(s.skillMoveSpeedBonus * 100)}% tốc độ di chuyển trong ${s.skillMoveSpeedDur || 2} giây.` });
  if (s.reflect) list.push({ name: "Nội tại · Gai Giáp Phản Đòn", trigger: "Khi nhận sát thương từ kẻ địch", effect: `Phản lại ${Math.round(s.reflect * 100)}% lượng sát thương nhận vào lên mục tiêu tấn công.` });
  if (s.aoeAmp) list.push({ name: "Nội tại · Khuếch Đại Trường Năng", trigger: "Thường trực khi dùng kỹ năng diện rộng", effect: `Mở rộng ${Math.round(s.aoeAmp * 100)}% bán kính nổ kỹ năng.` });
  return list;
}

function buildActiveSkillInfo(item) {
  const ak = item?.activeSkill;
  if (!ak) return null;
  const descText = item.desc || "";
  const idx = descText.indexOf("KÍCH HOẠT:");
  let effect = idx >= 0 ? descText.slice(idx + "KÍCH HOẠT:".length).trim() : "";
  if (!effect) {
    const parts = [];
    if (ak.invuln) parts.push(`Bất tử ${ak.duration}s`);
    if (ak.ccImmune) parts.push("Miễn khống chế");
    if (ak.shield) parts.push(`Khiên ${ak.shield} HP`);
    if (ak.heal) parts.push(`Hồi ${ak.heal} HP`);
    if (ak.dmg) parts.push(`Gây ${ak.dmg} ST xung quanh`);
    if (ak.stun) parts.push(`Choáng ${ak.stun}s`);
    if (ak.atkBonus) parts.push(`+${ak.atkBonus} Công`);
    if (ak.asBonus) parts.push(`+${Math.round(ak.asBonus * 100)}% Tốc đánh`);
    if (ak.msBonus) parts.push(`+${Math.round(ak.msBonus * 100)}% Tốc chạy`);
    if (ak.lifestealBonus) parts.push(`+${Math.round(ak.lifestealBonus * 100)}% Hút máu`);
    if (ak.dr || ak.drBonus) parts.push(`+${Math.round((ak.dr || ak.drBonus) * 100)}% Miễn thương`);
    if (ak.healAmpBonus) parts.push(`+${Math.round(ak.healAmpBonus * 100)}% Hiệu quả hồi máu`);
    effect = parts.join(", ");
  }
  return {
    label: ak.label || "Kích Hoạt",
    duration: ak.duration,
    cooldown: ak.cooldown,
    color: ak.color || "#38BDF8",
    effect,
  };
}

function formatItemLore(item) {
  const slotDesc = {
    weapon: "Trang bị vũ khí chủ lực giúp gia tăng hỏa lực trong giao tranh.",
    armor: "Giáp trụ gia cố sinh lực và khả năng đứng vững trước đợt tấn công dồn dập.",
    boots: "Giày chiến cải thiện độ cơ động, giúp né chiêu và giữ vị trí tối ưu.",
    gloves: "Găng chiến cường hóa nhịp ra đòn và uy lực từng phát đánh.",
    necklace: "Trang sức tinh xảo bổ trợ nhịp hồi chiêu, chí mạng và duy trì sinh tồn.",
    relic: "Thánh vật cổ đại mang lại hiệu ứng chiến đấu đặc thù ở giai đoạn giữa và cuối trận.",
  }[item.slot];
  return `${item.desc}. ${slotDesc || ""}`;
}

const ITEM_META_CACHE = new Map();
function getItemMeta(item) {
  if (!item) return null;
  let cached = ITEM_META_CACHE.get(item.id);
  if (cached) return cached;
  const categories = classifyItemCategories(item);
  const statsList = buildStatsList(item);
  const passives = buildItemPassives(item);
  const activeSkill = buildActiveSkillInfo(item);
  const searchText = [
    item.name,
    item.desc,
    SHOP_SLOT_LABELS[item.slot] || "",
    SHOP_TIERS[item.tier]?.label || "",
    statsList.map((st) => `${st.label} ${st.value}`).join(" "),
    passives.map((ps) => `${ps.name} ${ps.trigger} ${ps.effect}`).join(" "),
    activeSkill ? `${activeSkill.label} ${activeSkill.effect}` : "",
  ]
    .join(" ")
    .toLowerCase();
  cached = {
    categories,
    statsList,
    topChips: statsList.slice(0, 2),
    passives,
    activeSkill,
    searchText,
  };
  ITEM_META_CACHE.set(item.id, cached);
  return cached;
}
for (const item of zr) getItemMeta(item);

const DELTA_STAT_DEFS = [
  { key: "atk", label: "Công", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d)}` },
  { key: "matk", label: "Phép", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d)}` },
  { key: "hp", label: "Máu", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d)}` },
  { key: "as", label: "Tốc Đánh", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
  { key: "crit", label: "Chí Mạng", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
  { key: "cdr", label: "Giảm Hồi", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
  { key: "ms", label: "Tốc Chạy", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
  { key: "lifesteal", label: "Hút Máu", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
  { key: "healAmp", label: "Hồi Phục", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
  { key: "dmgRed", label: "Miễn Thương", fmt: (d) => `${d > 0 ? "+" : ""}${Math.round(d * 100)}%` },
];

function computeItemStatDeltas(newItem, oldItem) {
  if (!newItem || !oldItem) return [];
  const ns = newItem.stats || {};
  const os = oldItem.stats || {};
  const out = [];
  for (const def of DELTA_STAT_DEFS) {
    const diff = (ns[def.key] || 0) - (os[def.key] || 0);
    if (Math.abs(diff) > 1e-4) {
      out.push({ key: def.key, label: def.label, text: def.fmt(diff), positive: diff > 0 });
    }
  }
  return out.slice(0, 6);
}

// Stateless icon widget — zero per-card useState overhead for 320-item catalog
const ShopItemIcon = memo(function ShopItemIcon({ item, sizeClass = "w-14 h-14", showActiveMark = false }) {
  const tier = SHOP_TIERS[item.tier] || SHOP_TIERS.basic;
  return (
    <div
      className={`${sizeClass} relative rounded-lg overflow-hidden shrink-0 flex items-center justify-center bg-[#09070F]`}
      style={{
        border: `1.5px solid ${tier.border}`,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-[#F6DB9C]/40"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#F6DB9C]/40"
      />
      {item.icon ? (
        <img
          src={item.icon}
          alt={item.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain block p-1"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <Sword className="w-6 h-6 text-[#C49A48]" />
      )}
      {showActiveMark && item.activeSkill && (
        <span
          title={`Kỹ năng chủ động: ${item.activeSkill.label}`}
          className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded bg-[#081222]/95 border border-cyan-400/80 flex items-center justify-center text-cyan-300"
        >
          <Zap className="w-2.5 h-2.5" />
        </span>
      )}
    </div>
  );
});

const ShopItemCard = memo(function ShopItemCard({
  item,
  isEquipped,
  isOwned,
  canAfford,
  netCost,
  isSelected,
  onSelect,
}) {
  const tier = SHOP_TIERS[item.tier] || SHOP_TIERS.basic;
  const meta = getItemMeta(item);
  const hasDiscount = !isOwned && netCost < item.cost;

  return (
    <button
      type="button"
      title={item.name}
      onClick={() => onSelect(item)}
      className={`df-shop-card group relative flex flex-col items-center text-center p-2 sm:p-2.5 rounded-lg border focus-visible:outline-2 focus-visible:outline-amber-400 ${
        isSelected ? "is-selected -translate-y-0.5" : ""
      }`}
      style={{
        borderColor: isSelected ? "#F3CD74" : tier.border,
        backgroundImage: item.tier === "mythic" ? tier.bgTint : undefined,
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-3 right-3 h-[2px] opacity-85"
        style={{ backgroundColor: tier.color }}
      />
      <div className="w-full flex items-center justify-between text-[10px] font-bold mb-1 px-0.5 gap-1">
        <span className="truncate" style={{ color: tier.color }}>
          {tier.shortLabel}
        </span>
        {isEquipped ? (
          <span className="text-emerald-400 shrink-0">Đang mặc</span>
        ) : isOwned ? (
          <span className="text-sky-300 shrink-0">Chiến lợi phẩm</span>
        ) : (
          <span className="text-[#9E9282] shrink-0">{SHOP_SLOT_SHORT[item.slot]}</span>
        )}
      </div>

      <div className="my-0.5">
        <ShopItemIcon item={item} sizeClass="w-12 h-12 sm:w-14 sm:h-14" showActiveMark />
      </div>

      <div className="text-[11px] sm:text-xs font-moba font-bold text-[#FBF6EA] leading-tight mt-1.5 line-clamp-2 min-h-[2rem] flex items-center justify-center">
        {item.name}
      </div>

      {meta.topChips.length > 0 && (
        <div className="w-full flex items-center justify-center gap-1 mt-1 flex-wrap">
          {meta.topChips.map((chip, idx) => (
            <span
              key={idx}
              className="px-1.5 py-0.5 rounded bg-[#0A0810] border border-[#C49A48]/20 text-[9.5px] font-mono-numbers font-bold tabular-nums leading-none"
              style={{ color: chip.color }}
            >
              {chip.short}
            </span>
          ))}
        </div>
      )}

      <div
        className={`mt-auto pt-1.5 w-full border-t border-[#C49A48]/20 flex items-center justify-center gap-1 font-mono-numbers text-xs font-extrabold tabular-nums ${
          isOwned ? "text-emerald-400" : canAfford ? "text-[#F3CD74]" : "text-rose-400"
        }`}
      >
        <Coins className="w-3.5 h-3.5 shrink-0" />
        <span>{(isOwned ? item.cost : netCost).toLocaleString()}</span>
        {hasDiscount && (
          <span className="text-[9.5px] text-[#8E8272] line-through font-semibold">
            {item.cost.toLocaleString()}
          </span>
        )}
      </div>
    </button>
  );
});

export default function ShopModal({
  engine: s,
  coins: a,
  shopHeroId: l,
  buildRevision: m = 0,
  waveReward = null,
  onNextWave = null,
  onClose: g,
  onOpenBuilds: p,
  onCoinsChange: h,
  onShowToast: f,
  SkillIcon: HeroCrestIcon = null,
}) {
  const [catFilter, setCatFilter] = useState("all");
  const [slotFilter, setSlotFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [onlyAffordable, setOnlyAffordable] = useState(false);
  const [onlyActive, setOnlyActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("default");
  const [visibleLimit, setVisibleLimit] = useState(BATCH_SIZE);
  const [selectedEntry, setSelectedEntry] = useState(() => ({
    item: sortItemsByRarityAsc(zr)[0] || zr[0],
    source: "shop",
  }));
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [, bumpLocalRevision] = useState(0);
  const buyLockRef = useRef(false);
  const gridScrollRef = useRef(null);

  const forceRefresh = () => bumpLocalRevision((n) => n + 1);

  useEffect(() => {
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") {
        if (bagOpen) setBagOpen(false);
        else if (mobileDetailOpen) setMobileDetailOpen(false);
        else g();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDetailOpen, bagOpen, g]);

  useEffect(() => {
    setVisibleLimit(BATCH_SIZE);
    if (gridScrollRef.current) gridScrollRef.current.scrollTop = 0;
  }, [catFilter, slotFilter, tierFilter, onlyAffordable, onlyActive, searchQuery, sortOrder]);

  const heroObj = useMemo(() => Mi.find((hero) => hero.id === l) || Mi[0], [l]);
  const isLobbyPreview = Boolean(
    !s || (!s.multiplayer?.active && s.gameState !== "PLAYING" && s.gameState !== "PAUSED" && !s.hasResumableRun?.())
  );

  const equippedIds = useMemo(() => {
    const set = new Set();
    const gear = s?.heroGear?.[l];
    if (gear) {
      for (const entry of Object.values(gear)) {
        if (entry?.itemId) set.add(entry.itemId);
      }
    }
    return set;
  }, [s, l, a, selectedEntry, m]);

  const inventoryIds = useMemo(() => {
    const set = new Set();
    if (s?.inventory) {
      for (const entry of s.inventory) {
        if (entry?.itemId) set.add(entry.itemId);
      }
    }
    return set;
  }, [s, a, selectedEntry, m]);

  const isOwnedAny = (id) => equippedIds.has(id) || inventoryIds.has(id);

  const catCounts = useMemo(() => {
    const counts = { all: zr.length, attack: 0, defense: 0, magic: 0, speed: 0, recovery: 0, utility: 0, owned: 0 };
    for (const item of zr) {
      const meta = getItemMeta(item);
      for (const c of meta.categories) counts[c]++;
      if (equippedIds.has(item.id) || inventoryIds.has(item.id)) counts.owned++;
    }
    return counts;
  }, [equippedIds, inventoryIds]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = zr.filter((item) => {
      const isOwned = equippedIds.has(item.id) || inventoryIds.has(item.id);
      if (catFilter === "owned") {
        if (!isOwned) return false;
      } else if (catFilter !== "all") {
        if (!getItemMeta(item).categories.includes(catFilter)) return false;
      }
      if (slotFilter !== "all" && item.slot !== slotFilter) return false;
      if (tierFilter !== "all" && item.tier !== tierFilter) return false;
      if (onlyActive && !item.activeSkill) return false;
      if (onlyAffordable) {
        const eq = s?.heroGear?.[l]?.[item.slot]?.itemId ? Si[s.heroGear[l][item.slot].itemId] : null;
        const refund = !isOwned && eq ? computeItemSellValue(eq.cost) : 0;
        if (a + refund < item.cost) return false;
      }
      if (q && !getItemMeta(item).searchText.includes(q)) return false;
      return true;
    });

    if (sortOrder === "price_asc") list.sort((x, y) => x.cost - y.cost);
    else if (sortOrder === "price_desc") list.sort((x, y) => y.cost - x.cost);
    else if (sortOrder === "rarity_desc") list = sortItemsByRarityDesc(list);
    else if (sortOrder === "newest") {
      list.sort(
        (x, y) =>
          (parseInt(y.id.replace("item_", ""), 10) || 0) -
          (parseInt(x.id.replace("item_", ""), 10) || 0)
      );
    } else if (sortOrder === "owned_first") {
      list.sort(
        (x, y) =>
          +(equippedIds.has(y.id) || inventoryIds.has(y.id)) -
            +(equippedIds.has(x.id) || inventoryIds.has(x.id)) || x.cost - y.cost
      );
    } else {
      list = sortItemsByRarityAsc(list);
    }
    return list;
  }, [
    catFilter,
    slotFilter,
    tierFilter,
    onlyAffordable,
    onlyActive,
    searchQuery,
    sortOrder,
    equippedIds,
    inventoryIds,
    s,
    l,
    a,
  ]);

  const visibleItems = useMemo(() => filteredItems.slice(0, visibleLimit), [filteredItems, visibleLimit]);
  const hasMoreItems = visibleItems.length < filteredItems.length;

  const handleGridScroll = useCallback(
    (ev) => {
      if (!hasMoreItems) return;
      const el = ev.currentTarget;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 240) {
        setVisibleLimit((prev) => Math.min(filteredItems.length, prev + BATCH_SIZE));
      }
    },
    [hasMoreItems, filteredItems.length]
  );

  const handleSelectShopItem = useCallback((item) => {
    R.playClick();
    setSelectedEntry({ item, source: "shop" });
    if (typeof window !== "undefined" && window.innerWidth < 560) setMobileDetailOpen(true);
  }, []);

  const handleBuyItem = (item) => {
    if (!s || buyLockRef.current) return;
    if (isLobbyPreview) {
      R.playError();
      f("Vào trận đấu để rèn mua trang bị cho tướng!");
      return;
    }
    buyLockRef.current = true;
    setTimeout(() => {
      buyLockRef.current = false;
    }, 180);

    const existingEntry = s.heroGear?.[l]?.[item.slot];
    const currentSlotItem = existingEntry?.itemId ? Si[existingEntry.itemId] || null : null;
    const res = evaluateShopAutoSellPurchase({
      playerCoins: s.playerCoins,
      newItem: item,
      currentSlotItem,
      isAlreadyEquipped: equippedIds.has(item.id),
      isInInventory: inventoryIds.has(item.id),
    });

    if (!res.ok) {
      if (
        res.reason === "already_owned" ||
        res.reason === "already_equipped" ||
        res.reason === "already_in_inventory"
      ) {
        R.playClick();
        f(`Bạn đã sở hữu ${item.name}!`);
      } else {
        R.playError();
        f(`Không đủ vàng! Cần ${res.netCost.toLocaleString()} Xu`);
      }
      return;
    }

    s.playerCoins = res.nextCoins;
    h(s.playerCoins);
    if (!s.heroGear[l]) s.heroGear[l] = {};
    s.heroGear[l][item.slot] = { uid: s.nextUid++, itemId: item.id };
    s.saveGame();
    s.computeHeroStats();
    s.onStateChange?.();
    R.playBuy();
    if (res.replacedItem) {
      f(`Đã mua ${item.name} & tự bán ${res.replacedItem.name} (+${res.sellRefund.toLocaleString()} Xu)!`);
    } else {
      f(`Đã mua & trang bị ${item.name}!`);
    }
    setSelectedEntry({ item, source: "gear", slotKey: item.slot });
    forceRefresh();
  };

  const handleEquipInventoryItem = (item, uid) => {
    if (!s) return;
    if (isLobbyPreview) {
      R.playError();
      f("Vào trận đấu để trang bị chiến lợi phẩm!");
      return;
    }
    const existingEntry = s.heroGear?.[l]?.[item.slot];
    const oldItem = existingEntry?.itemId ? Si[existingEntry.itemId] || null : null;
    const sellRefund = oldItem && oldItem.id !== item.id ? computeItemSellValue(oldItem.cost) : 0;
    s.inventory = s.inventory.filter((entry) => entry.uid !== uid);
    if (!s.heroGear[l]) s.heroGear[l] = {};
    s.heroGear[l][item.slot] = { uid: s.nextUid++, itemId: item.id };
    if (sellRefund > 0) {
      s.playerCoins += sellRefund;
      h(s.playerCoins);
    }
    s.saveGame();
    s.computeHeroStats();
    s.onStateChange?.();
    R.playEquip();
    f(
      sellRefund > 0 && oldItem
        ? `Đã trang bị ${item.name} & tự bán ${oldItem.name} (+${sellRefund.toLocaleString()} Xu)!`
        : `Đã trang bị ${item.name}!`
    );
    setSelectedEntry({ item, source: "gear", slotKey: item.slot });
    forceRefresh();
  };

  const handleSellItem = (item, source, slotKey, invUid) => {
    if (!s || isLobbyPreview) return;
    const sellValue = computeItemSellValue(item.cost);
    if (source === "inventory" && invUid) {
      s.inventory = s.inventory.filter((entry) => entry.uid !== invUid);
    } else if (source === "gear" && slotKey) {
      s.heroGear[l][slotKey] = null;
      s.computeHeroStats();
    }
    s.playerCoins += sellValue;
    h(s.playerCoins);
    s.saveGame();
    s.onStateChange?.();
    R.playCoin();
    f(`Đã bán ${item.name} (+${sellValue.toLocaleString()} Xu)!`);
    setSelectedEntry({ item, source: "shop" });
    forceRefresh();
  };

  const resetAllFilters = () => {
    R.playClick();
    setCatFilter("all");
    setSlotFilter("all");
    setTierFilter("all");
    setOnlyAffordable(false);
    setOnlyActive(false);
    setSearchQuery("");
    setSortOrder("default");
  };

  const Z = selectedEntry.item;
  const tt = SHOP_TIERS[Z.tier] || SHOP_TIERS.basic;
  const zMeta = getItemMeta(Z);
  const re = zMeta.statsList;
  const passivesList = zMeta.passives;
  const activeSkillInfo = zMeta.activeSkill;
  const ownedSelected = isOwnedAny(Z.id);
  const equippedSelected = equippedIds.has(Z.id);
  const equippedSameSlot = s?.heroGear?.[l]?.[Z.slot] ? Si[s.heroGear[l][Z.slot].itemId] : null;
  const sellValue = computeItemSellValue(Z.cost);
  const replaceRefund =
    selectedEntry.source === "shop" && !ownedSelected && equippedSameSlot
      ? computeItemSellValue(equippedSameSlot.cost)
      : 0;
  const netBuyCost = Math.max(0, Z.cost - replaceRefund);
  const canAffordSelected = !isLobbyPreview && a + replaceRefund >= Z.cost;
  const slotDeltas =
    selectedEntry.source === "shop" && !ownedSelected && equippedSameSlot && equippedSameSlot.id !== Z.id
      ? computeItemStatDeltas(Z, equippedSameSlot)
      : [];
  const equippedCount = s ? Object.values(s.heroGear?.[l] || {}).filter(Boolean).length : 0;
  const invCount = s?.inventory?.length || 0;
  const equippedSlotOfSelected = useMemo(() => {
    const gear = s?.heroGear?.[l];
    if (gear) return Object.keys(gear).find((k) => gear[k]?.itemId === Z.id);
  }, [s, l, Z.id, equippedIds]);
  const invEntryOfSelected = useMemo(() => {
    if (s?.inventory) return s.inventory.find((entry) => entry.itemId === Z.id);
  }, [s, Z.id, inventoryIds]);

  const heroShortName = heroObj.name.split("(")[0].trim();
  const heroGearStats = s?.getHeroGearStats
    ? s.getHeroGearStats(l)
    : { hp: 0, atk: 0, matk: 0, as: 0, crit: 0, cdr: 0, ms: 0, lifesteal: 0, healAmp: 0 };
  const isLiveActiveMatch = Boolean(
    s && (s.gameState === "PLAYING" || s.gameState === "PAUSED") && s.currentHero?.id === l
  );
  const liveHeroHp = Math.round(
    isLiveActiveMatch && s.player ? s.player.maxHp : heroObj.stats.hp + (heroGearStats.hp || 0)
  );
  const liveHeroAtk = Math.round(
    heroObj.stats.damage +
      (isLiveActiveMatch && s.player ? s.player.bonusLevelAtk || 0 : 0) +
      (heroGearStats.atk || 0)
  );
  const liveHeroAp = Math.round((heroObj.stats.ap || 0) + (heroGearStats.matk || 0));
  const liveHeroAtkPerSec =
    s?.getEffectiveAttackInterval && isLiveActiveMatch
      ? (1 / Math.max(0.048, s.getEffectiveAttackInterval())).toFixed(2)
      : (
          1 /
          computeEffectiveHeroAttackInterval({
            baseInterval: heroObj.stats.attackInterval || 0.5,
            attackSpeedMultiplier: 1 + (heroGearStats.as || 0),
            minInterval: l === "khair" ? 1 / (heroObj.maxAtkRate || 3.0) : 0.048,
          })
        ).toFixed(2);
  const liveHeroAsPct = Math.round((heroGearStats.as || 0) * 100);
  const liveHeroCritPct = Math.round(
    Math.min(heroObj.maxCrit || 1, (heroObj.baseCrit || 0) + (heroGearStats.crit || 0)) * 100
  );
  const liveHeroCdrPct = Math.round(Math.min(0.45, heroGearStats.cdr || 0) * 100);
  const liveHeroLifestealPct = Math.round(
    ((isLiveActiveMatch && s?.player?.lifesteal) || heroGearStats.lifesteal || 0) * 100
  );
  const liveHeroHealAmpPct = Math.round((heroGearStats.healAmp || 0) * 100);

  // Quick Before -> After preview deltas for previewed non-owned item
  const beforeAfterStats = useMemo(() => {
    if (selectedEntry.source !== "shop" || ownedSelected) return [];
    const oldSt = equippedSameSlot?.stats || {};
    const newSt = Z.stats || {};
    const rows = [];
    const hpDiff = (newSt.hp || 0) - (oldSt.hp || 0);
    if (hpDiff) rows.push({ label: "Máu Tối Đa", before: liveHeroHp, after: Math.max(1, liveHeroHp + hpDiff), suffix: "" });
    const atkDiff = (newSt.atk || 0) - (oldSt.atk || 0);
    if (atkDiff) rows.push({ label: "Công Kích", before: liveHeroAtk, after: Math.max(1, liveHeroAtk + atkDiff), suffix: "" });
    const apDiff = (newSt.matk || 0) - (oldSt.matk || 0);
    if (apDiff) rows.push({ label: "Phép Thuật", before: liveHeroAp, after: Math.max(0, liveHeroAp + apDiff), suffix: "" });
    const asDiff = Math.round(((newSt.as || 0) - (oldSt.as || 0)) * 100);
    if (asDiff) rows.push({ label: "Tốc Đánh", before: `+${liveHeroAsPct}`, after: `+${Math.max(0, liveHeroAsPct + asDiff)}`, diffNum: asDiff, suffix: "%" });
    const lsDiff = Math.round(((newSt.lifesteal || 0) - (oldSt.lifesteal || 0)) * 100);
    if (lsDiff) rows.push({ label: "Hút Máu", before: liveHeroLifestealPct, after: Math.max(0, liveHeroLifestealPct + lsDiff), suffix: "%" });
    const haDiff = Math.round(((newSt.healAmp || 0) - (oldSt.healAmp || 0)) * 100);
    if (haDiff) rows.push({ label: "Hồi Phục", before: `+${liveHeroHealAmpPct}`, after: `+${Math.max(0, liveHeroHealAmpPct + haDiff)}`, diffNum: haDiff, suffix: "%" });
    return rows.slice(0, 4);
  }, [
    selectedEntry.source,
    ownedSelected,
    equippedSameSlot,
    Z,
    liveHeroHp,
    liveHeroAtk,
    liveHeroAp,
    liveHeroAsPct,
    liveHeroLifestealPct,
    liveHeroHealAmpPct,
  ]);

  const hasActiveFilters =
    catFilter !== "all" ||
    slotFilter !== "all" ||
    tierFilter !== "all" ||
    onlyAffordable ||
    onlyActive ||
    searchQuery.trim() !== "";

  const renderDetailPanel = (isMobileOverlay = false) => (
    <div className="flex flex-col h-full min-h-0 df-shop-detail-pane">
      <div className="p-2.5 sm:p-3.5 df-shop-detail-head shrink-0">
        <div className="flex items-start gap-2.5 sm:gap-3">
          <ShopItemIcon item={Z} sizeClass="w-14 h-14 sm:w-16 sm:h-16" showActiveMark key={Z.id} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold truncate">
                <span style={{ color: tt.color }}>{tt.shortLabel}</span>
                <span className="text-[#C49A48]/55">◆</span>
                <span className="text-[#D6C7B2]">{SHOP_SLOT_LABELS[Z.slot]}</span>
              </div>
              {isMobileOverlay && (
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="min-w-[36px] min-h-[36px] rounded-lg df-iron-btn flex items-center justify-center shrink-0"
                  aria-label="Đóng bảng chi tiết"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <h4 className="font-title text-sm sm:text-base font-bold text-[#FBF6EA] leading-snug mt-0.5 line-clamp-2 tracking-wide">
              {Z.name}
            </h4>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <div className="flex items-center gap-1 font-mono-numbers text-xs sm:text-sm font-black text-[#F3CD74] tabular-nums">
                <Coins className="w-3.5 h-3.5 text-[#D99E32] shrink-0" />
                <span>{Z.cost.toLocaleString()} Xu</span>
              </div>
              {equippedSelected ? (
                <span className="text-[10px] font-bold text-emerald-400">· Đang trang bị</span>
              ) : ownedSelected ? (
                <span className="text-[10px] font-bold text-sky-300">· Chiến lợi phẩm</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3.5 space-y-3 df-shop-scroll">
        {beforeAfterStats.length > 0 && (
          <div className="rounded-lg bg-[#120E1C] border border-[#C49A48]/35 p-2.5 space-y-1.5">
            <div className="text-[10px] font-title font-bold uppercase tracking-[0.1em] text-[#F3CD74]">
              Dự Kiến Chỉ Số Khi Trang Bị
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {beforeAfterStats.map((row) => {
                const isUp = row.diffNum !== undefined ? row.diffNum > 0 : row.after > row.before;
                return (
                  <div
                    key={row.label}
                    className="px-2 py-1 rounded bg-[#0A0810] border border-[#2C2338] text-[10.5px] font-mono-numbers tabular-nums"
                  >
                    <div className="text-[#9E9282] text-[9.5px]">{row.label}</div>
                    <div className="flex items-center gap-1 font-bold">
                      <span className="text-[#BEB29E]">
                        {row.before}
                        {row.suffix}
                      </span>
                      <span className="text-[#6E6356]">→</span>
                      <span className={isUp ? "text-emerald-400" : "text-rose-400"}>
                        {row.after}
                        {row.suffix}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <div className="text-[10.5px] font-title font-bold uppercase tracking-[0.12em] text-[#D8B467] mb-1.5 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rotate-45 bg-[#C49A48]" />
            <span>Chỉ Số Rèn Đúc</span>
          </div>
          {re.length > 0 ? (
            <div className="space-y-1">
              {re.map((stat, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-md bg-[#120E19] border border-[#C49A48]/22"
                >
                  <span className="text-[#E5DDD0]">{stat.label}</span>
                  <span className="font-mono-numbers font-extrabold tabular-nums" style={{ color: stat.color }}>
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-[#D6C7B2] bg-[#120E19] border border-[#C49A48]/22 rounded-md px-2.5 py-2">
              Thánh khí kích hoạt hiệu ứng chiến đấu chuyên biệt
            </div>
          )}
        </div>

        {passivesList.length > 0 && (
          <div className="space-y-2">
            <div className="text-[10.5px] font-title font-bold uppercase tracking-[0.12em] text-[#F3CD74] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rotate-45 bg-[#F3CD74]" />
              <span>Nội Tại Khắc Ấn</span>
            </div>
            {passivesList.map((ps, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-gradient-to-br from-[#C49A48]/12 via-[#15101D] to-[#0D0A13] border border-[#C49A48]/45 p-2.5 space-y-1"
              >
                <div className="text-xs font-moba font-extrabold text-[#F9E4A8]">{ps.name}</div>
                <div className="text-[11px] text-[#C9BDA8]">
                  <span className="text-[#D8B467] font-semibold">Điều kiện:</span> {ps.trigger}
                </div>
                <p className="text-xs text-[#F4EFE4] leading-relaxed">{ps.effect}</p>
                {ps.cooldown && (
                  <div className="text-[11px] font-mono-numbers font-bold text-cyan-300 tabular-nums pt-0.5">
                    {ps.cooldown}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeSkillInfo && (
          <div className="space-y-1.5">
            <div className="text-[10.5px] font-title font-bold uppercase tracking-[0.12em] text-cyan-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-cyan-300" />
              <span>Kỹ Năng Chủ Động</span>
            </div>
            <div className="rounded-lg bg-gradient-to-br from-cyan-500/12 via-[#0D1727] to-[#171120] border border-cyan-400/50 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-moba font-extrabold text-white">
                  Kích hoạt · {activeSkillInfo.label}
                </span>
                <div className="flex items-center gap-2 font-mono-numbers text-[11px] font-bold tabular-nums">
                  {activeSkillInfo.duration ? <span className="text-amber-300">{activeSkillInfo.duration}s</span> : null}
                  {activeSkillInfo.cooldown ? <span className="text-cyan-300">Hồi {activeSkillInfo.cooldown}s</span> : null}
                </div>
              </div>
              <p className="text-xs text-cyan-50/95 leading-relaxed">{activeSkillInfo.effect}</p>
            </div>
          </div>
        )}

        {selectedEntry.source === "shop" && !ownedSelected && equippedSameSlot && (
          <div className="df-swap-panel rounded-lg p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10.5px] font-title font-bold uppercase tracking-[0.1em] text-[#F6DB9C]">
              <span>Thay Thế Ô {SHOP_SLOT_LABELS[Z.slot]}</span>
              <span className="font-mono-numbers text-emerald-300 tabular-nums">
                Tự bán +{replaceRefund.toLocaleString()} Xu
              </span>
            </div>
            <div className="flex items-center gap-2 bg-[#0A0710]/85 border border-[#C49A48]/28 rounded-md p-2">
              <ShopItemIcon item={equippedSameSlot} sizeClass="w-9 h-9" />
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-moba font-bold text-[#E5DDD0] truncate">
                  {equippedSameSlot.name}
                </div>
                <div className="text-[10px] text-[#9E9282] font-mono-numbers tabular-nums">
                  Đang mặc · Thu hồi 60%: +{replaceRefund.toLocaleString()} Xu
                </div>
              </div>
            </div>
            {slotDeltas.length > 0 && (
              <div className="grid grid-cols-2 gap-1">
                {slotDeltas.map((dt) => (
                  <div
                    key={dt.key}
                    className="flex items-center justify-between text-[11px] px-2 py-1 rounded bg-[#0D0A14] border border-[#2C2338]"
                  >
                    <span className="text-[#C9BDA8] truncate">{dt.label}</span>
                    <span
                      className={`font-mono-numbers font-extrabold tabular-nums ${
                        dt.positive ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {dt.text}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#C49A48]/22">
              <span className="text-[#D6C7B2]">Thực chi sau tự bán:</span>
              <span className="font-mono-numbers font-black text-[#F3CD74] tabular-nums">
                {netBuyCost.toLocaleString()} Xu
              </span>
            </div>
          </div>
        )}

        <div>
          <div className="text-[10.5px] font-title font-bold uppercase tracking-[0.12em] text-[#9C9080] mb-1">
            Biên Niên & Công Dụng
          </div>
          <p className="text-xs text-[#CFC4B2] leading-relaxed bg-[#100C17] border border-[#2C2338] rounded-md p-2.5">
            {formatItemLore(Z)}
          </p>
        </div>
      </div>

      <div className="p-2.5 sm:p-3 border-t border-[#C49A48]/38 bg-[#0A080F] shrink-0 space-y-2">
        {selectedEntry.source === "shop" && (
          <>
            {ownedSelected ? (
              <div className="space-y-1.5">
                <div className="w-full py-2 px-3 rounded-lg bg-emerald-950/55 text-emerald-300 border border-emerald-500/45 font-moba text-[11px] font-extrabold flex items-center justify-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{equippedSelected ? "ĐANG TRANG BỊ TRÊN TƯỚNG" : "CHIẾN LỢI PHẨM TRONG KHO"}</span>
                </div>
                {equippedSlotOfSelected ? (
                  <button
                    type="button"
                    onClick={() => handleSellItem(Z, "gear", equippedSlotOfSelected)}
                    className="w-full min-h-[42px] df-crimson-btn rounded-lg text-xs font-extrabold tabular-nums px-3 flex items-center justify-center gap-1.5"
                  >
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    <span>Bán Trang Bị (+{sellValue.toLocaleString()} Xu)</span>
                  </button>
                ) : invEntryOfSelected ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleEquipInventoryItem(Z, invEntryOfSelected.uid)}
                      className="min-h-[42px] df-forged-btn rounded-lg font-moba text-xs font-black px-2"
                    >
                      Trang Bị Ngay
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSellItem(Z, "inventory", undefined, invEntryOfSelected.uid)}
                      className="min-h-[42px] df-crimson-btn rounded-lg text-xs font-extrabold tabular-nums px-2"
                    >
                      <span>Bán (+{sellValue.toLocaleString()} Xu)</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : isLobbyPreview ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => handleBuyItem(Z)}
                  className="w-full min-h-[44px] px-3 rounded-lg df-iron-btn font-moba text-xs font-bold flex items-center justify-center gap-1.5 opacity-90"
                >
                  <ShoppingBag className="w-4 h-4 text-[#F3CD74] shrink-0" />
                  <span className="tabular-nums">VÀO TRẬN ĐỂ MUA · {Z.cost.toLocaleString()} Xu</span>
                </button>
                <div className="text-[10px] text-center text-[#A89B89] leading-snug">
                  Mỗi trận đấu mới khởi đầu với {STARTING_MATCH_COINS} Xu & 0/6 ô trang bị.
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canAffordSelected}
                onClick={() => handleBuyItem(Z)}
                className={`w-full min-h-[44px] sm:min-h-[46px] px-3 rounded-lg font-moba text-xs sm:text-sm font-black tracking-wide flex flex-col items-center justify-center transition-transform ${
                  !canAffordSelected
                    ? "bg-[#241016] text-rose-200/85 border border-rose-800/70 cursor-not-allowed"
                    : "df-forged-btn"
                }`}
              >
                {!canAffordSelected ? (
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Coins className="w-4 h-4 shrink-0" />
                    <span>THIẾU VÀNG · Cần {netBuyCost.toLocaleString()} Xu</span>
                  </span>
                ) : equippedSameSlot ? (
                  <>
                    <span className="flex items-center gap-1.5 tabular-nums leading-tight">
                      <ShoppingBag className="w-4 h-4 shrink-0" />
                      <span>MUA & TỰ BÁN ĐỒ CŨ · {netBuyCost.toLocaleString()} Xu</span>
                    </span>
                    <span className="text-[10px] font-bold opacity-80 tabular-nums leading-tight">
                      Giá {Z.cost.toLocaleString()} · Hoàn {equippedSameSlot.name} (+
                      {replaceRefund.toLocaleString()} Xu)
                    </span>
                  </>
                ) : (
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span>MUA & TRANG BỊ · {Z.cost.toLocaleString()} Xu</span>
                  </span>
                )}
              </button>
            )}
          </>
        )}

        {selectedEntry.source === "gear" && selectedEntry.slotKey && (
          <button
            type="button"
            onClick={() => handleSellItem(Z, "gear", selectedEntry.slotKey)}
            className="w-full min-h-[44px] df-crimson-btn rounded-lg text-xs font-extrabold tabular-nums px-3 flex items-center justify-center gap-1.5"
          >
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span>Bán Trang Bị (+{sellValue.toLocaleString()} Xu)</span>
          </button>
        )}

        {selectedEntry.source === "inventory" && selectedEntry.invUid && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleEquipInventoryItem(Z, selectedEntry.invUid)}
              className="min-h-[44px] df-forged-btn rounded-lg font-moba text-xs font-black px-2"
            >
              Trang Bị Ngay
            </button>
            <button
              type="button"
              onClick={() => handleSellItem(Z, "inventory", undefined, selectedEntry.invUid)}
              className="min-h-[44px] df-crimson-btn rounded-lg text-xs font-extrabold tabular-nums px-2"
            >
              <span>Bán (+{sellValue.toLocaleString()} Xu)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="df-shop-backdrop p-0 sm:p-2 lg:p-4"
      style={{ zIndex: 10010 }}
      role="dialog"
      aria-modal="true"
      aria-label="Lò Rèn Hắc Ám Arena Hero"
    >
      <div className="relative w-full h-full sm:h-[95dvh] max-w-[1440px] df-shop-shell sm:rounded-xl flex flex-col overflow-hidden">
        {/* TOP BAR */}
        <header className="df-shop-header px-2.5 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-gradient-to-br from-[#C49A48]/28 via-[#5D1826]/35 to-[#120E19] border border-[#C49A48]/75 flex items-center justify-center text-[#F6DB9C] shrink-0">
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 flex items-center gap-2 sm:gap-3">
              <h2 className="font-title text-xs sm:text-base font-black tracking-[0.08em] text-[#F6DB9C] whitespace-nowrap">
                <span className="sm:hidden">LÒ RÈN</span>
                <span className="hidden sm:inline">LÒ RÈN HẮC ÁM</span>
              </h2>
              <div
                className="flex items-center gap-2 bg-[#0A0810] border border-[#C49A48]/42 rounded-md px-2 py-1 min-w-0"
                title={`Trang bị trực tiếp cho tướng hiện tại: ${heroShortName}`}
              >
                {HeroCrestIcon ? (
                  <HeroCrestIcon
                    heroId={heroObj.id}
                    skillId={heroObj.skills?.length >= 4 ? "c4" : "c3"}
                    size={20}
                    roundedClass="rounded"
                  />
                ) : (
                  <span
                    className="w-2.5 h-2.5 rotate-45 shrink-0 border border-white/40"
                    style={{ backgroundColor: heroObj.color }}
                  />
                )}
                <span className="text-[11px] sm:text-xs font-moba font-bold text-[#F7F1E3] truncate max-w-[110px] sm:max-w-[180px]">
                  {heroShortName}
                </span>
                <span className="hidden md:inline text-[10px] text-[#C49A48] font-mono-numbers tabular-nums shrink-0">
                  · {equippedCount}/6
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                R.playClick();
                p();
              }}
              className="min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-3.5 rounded-lg df-iron-btn text-xs font-moba font-bold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#F3CD74] shrink-0" />
              <span className="hidden sm:inline">Gợi Ý Lên Đồ</span>
              <span className="sm:hidden">Gợi Ý</span>
            </button>
            <button
              type="button"
              onClick={g}
              className="min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-lg bg-[#21131D] hover:bg-[#4B1420] border border-[#C49A48]/50 hover:border-rose-400/80 text-[#FBF6EA] font-moba text-xs font-extrabold flex items-center gap-1.5 shrink-0 transition-colors"
              aria-label="Đóng cửa hàng"
            >
              <X className="w-4 h-4 text-rose-300 shrink-0" />
              <span>ĐÓNG</span>
            </button>
          </div>
        </header>

        {/* INTEGRATED POST-WAVE REWARD SUMMARY BAR */}
        {waveReward && (
          <div className="df-shop-wave-banner px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap text-xs font-mono-numbers tabular-nums min-w-0">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/55 text-emerald-300 font-moba font-black text-[11px] whitespace-nowrap">
                ✓ HOÀN THÀNH MÀN {waveReward.wave}
              </span>
              <span className="text-cyan-200 font-bold text-[11px] whitespace-nowrap">
                ⚡ {waveReward.speedText} ({waveReward.elapsedFormatted})
              </span>
              <span className="text-[#F3CD74] font-black text-xs whitespace-nowrap">
                +{waveReward.totalEarned.toLocaleString()} Xu
                {waveReward.bossCoins > 0 ? ` (Boss +${waveReward.bossCoins})` : ""}
              </span>
            </div>
            {onNextWave && (
              <button
                type="button"
                onClick={onNextWave}
                className="min-h-[32px] px-3 rounded-md df-forged-btn font-moba text-[11px] font-black whitespace-nowrap shrink-0"
              >
                {waveReward.isFinalWave ? "Chinh Phục!" : "Màn Tiếp Theo →"}
              </button>
            )}
          </div>
        )}

        {/* HERO LIVE TELEMETRY BAR */}
        <div className="df-hero-statbar px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center flex-wrap sm:flex-nowrap gap-x-3 gap-y-1 sm:gap-4 text-[10.5px] sm:text-[11px] font-mono-numbers tabular-nums sm:overflow-x-auto no-scrollbar">
            <span className="text-[#D8B467] font-title font-bold uppercase tracking-wider hidden sm:inline shrink-0">
              {isLobbyPreview ? "Xem Trước" : "Chỉ Số Trận"}
            </span>
            <span className="text-[#C9BDA8] whitespace-nowrap">
              HP <b className="text-emerald-400">{liveHeroHp.toLocaleString()}</b>
            </span>
            <span className="text-[#C9BDA8] whitespace-nowrap">
              Công <b className="text-rose-400">{liveHeroAtk.toLocaleString()}</b>
            </span>
            {liveHeroAp > 0 && (
              <span className="text-[#C9BDA8] whitespace-nowrap">
                Phép <b className="text-violet-300">{liveHeroAp.toLocaleString()}</b>
              </span>
            )}
            <span className="text-[#C9BDA8] whitespace-nowrap">
              Tốc Đánh <b className="text-amber-300">{liveHeroAtkPerSec}/s (+{liveHeroAsPct}%)</b>
            </span>
            {liveHeroLifestealPct > 0 && (
              <span className="text-[#C9BDA8] whitespace-nowrap">
                Hút Máu <b className="text-rose-300">{liveHeroLifestealPct}%</b>
              </span>
            )}
            {liveHeroHealAmpPct > 0 && (
              <span className="text-[#C9BDA8] whitespace-nowrap">
                Hồi Phục <b className="text-emerald-300">+{liveHeroHealAmpPct}%</b>
              </span>
            )}
            <span className="text-[#C9BDA8] whitespace-nowrap">
              Chí Mạng <b className="text-orange-400">{liveHeroCritPct}%</b>
            </span>
            <span className="text-[#C9BDA8] whitespace-nowrap">
              Giảm Hồi <b className="text-sky-300">{liveHeroCdrPct}%</b>
            </span>
          </div>
          <span className="text-[10px] font-moba font-semibold text-[#D8B467]/90 whitespace-nowrap shrink-0 hidden xl:inline">
            Mua đồ trùng ô tự động bán món cũ (+60% Xu)
          </span>
        </div>

        {/* 3-COLUMN WORKSPACE (mobile converts left rail to crisp horizontal category strip) */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden relative">
          {/* CATEGORY RAIL / STRIP */}
          <aside
            aria-label="Danh mục trang bị"
            className="w-full sm:w-[146px] md:w-[162px] lg:w-[184px] df-shop-sidebar px-2 py-1.5 sm:p-2 flex flex-row sm:flex-col gap-1.5 sm:gap-1 overflow-x-auto sm:overflow-y-auto min-h-0 shrink-0 df-shop-scroll df-shop-hscroll"
          >
            {CATEGORIES.map(({ key, label, Icon }) => {
              const active = catFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    R.playTabSwitch();
                    setCatFilter(key);
                  }}
                  className={`w-auto sm:w-full min-h-[34px] sm:min-h-[42px] flex items-center justify-between gap-1.5 sm:gap-2 px-2.5 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-moba font-bold transition-colors border text-left whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-gradient-to-r from-[#C49A48]/28 via-[#8B2936]/18 to-transparent text-[#F9E4A8] border-[#C49A48]/80"
                      : "bg-[#110D18]/80 text-[#BEB29E] border-[#261E34] sm:border-transparent hover:bg-[#191324] hover:text-[#FBF6EA] hover:border-[#C49A48]/28"
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${active ? "text-[#F3CD74]" : "text-[#8E8272]"}`} />
                    <span className="sm:truncate">{label}</span>
                  </span>
                  <span
                    className={`font-mono-numbers text-[10px] tabular-nums shrink-0 ${
                      active ? "text-[#F9E4A8]" : "text-[#766A5D]"
                    }`}
                  >
                    {catCounts[key]}
                  </span>
                </button>
              );
            })}
          </aside>

          {/* CENTER CATALOG */}
          <section className="flex-1 min-w-0 min-h-0 flex flex-col df-shop-grid-pane">
            {/* Compact Filter Toolbar */}
            <div className="px-2 sm:px-3 pt-2 pb-1.5 df-shop-toolbar flex flex-col gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <div className="relative flex-1 min-w-[140px]">
                  <Search className="w-3.5 h-3.5 text-[#C49A48]/85 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên thánh khí, chỉ số, nội tại..."
                    className="w-full bg-[#09070D] border border-[#C49A48]/35 focus:border-[#F3CD74] rounded-md pl-8 pr-7 py-1.5 text-xs text-[#FBF6EA] placeholder-[#7B7064] outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9E9282] hover:text-white"
                      aria-label="Xóa tìm kiếm"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Quick Toggles */}
                <button
                  type="button"
                  onClick={() => {
                    R.playClick();
                    setOnlyAffordable((prev) => !prev);
                  }}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-moba font-bold flex items-center gap-1 border whitespace-nowrap shrink-0 transition-colors ${
                    onlyAffordable
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/75"
                      : "bg-[#09070D] text-[#C9BDA8] border-[#C49A48]/30 hover:border-[#F3CD74]"
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5 shrink-0" />
                  <span>Đủ Vàng</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    R.playClick();
                    setOnlyActive((prev) => !prev);
                  }}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-moba font-bold flex items-center gap-1 border whitespace-nowrap shrink-0 transition-colors ${
                    onlyActive
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/75"
                      : "bg-[#09070D] text-[#C9BDA8] border-[#C49A48]/30 hover:border-cyan-400"
                  }`}
                >
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>Kích Hoạt</span>
                </button>

                <div className="flex items-center gap-1 bg-[#09070D] border border-[#C49A48]/35 rounded-md px-2 py-1.5 shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5 text-[#F3CD74] shrink-0" />
                  <select
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    aria-label="Sắp xếp trang bị"
                    className="bg-transparent text-[11px] sm:text-xs text-[#F4EFE4] outline-none cursor-pointer max-w-[110px] sm:max-w-none"
                  >
                    <option value="default" className="bg-[#0F0B16]">
                      Hiếm dần (Mặc định)
                    </option>
                    <option value="price_asc" className="bg-[#0F0B16]">
                      Giá thấp → cao
                    </option>
                    <option value="price_desc" className="bg-[#0F0B16]">
                      Giá cao → thấp
                    </option>
                    <option value="rarity_desc" className="bg-[#0F0B16]">
                      Độ hiếm giảm dần
                    </option>
                    <option value="newest" className="bg-[#0F0B16]">
                      Mới nhất
                    </option>
                    <option value="owned_first" className="bg-[#0F0B16]">
                      Đã sở hữu
                    </option>
                  </select>
                </div>
              </div>

              {/* Slot Filter Row */}
              <div className="flex items-center gap-1.5">
                <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto df-shop-hscroll pr-2">
                  {SLOT_FILTERS.map((sf) => {
                    const active = slotFilter === sf.key;
                    return (
                      <button
                        key={sf.key}
                        type="button"
                        onClick={() => {
                          R.playClick();
                          setSlotFilter(sf.key);
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-moba font-bold whitespace-nowrap shrink-0 transition-colors border ${
                          active
                            ? "bg-[#C49A48]/24 text-[#F9E4A8] border-[#C49A48]/75"
                            : "bg-[#120E19] text-[#9B8F7E] border-[#292034] hover:text-[#F4EFE4] hover:border-[#C49A48]/35"
                        }`}
                      >
                        {sf.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-[#D8B467]/95 font-mono-numbers tabular-nums whitespace-nowrap shrink-0 pl-1">
                  {filteredItems.length} món
                </span>
              </div>

              {/* Rarity Tier Filter Row */}
              <div className="flex items-center gap-1.5">
                <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto df-shop-hscroll pr-2">
                  {TIER_FILTERS.map((tf) => {
                    const active = tierFilter === tf.key;
                    return (
                      <button
                        key={tf.key}
                        type="button"
                        onClick={() => {
                          R.playClick();
                          setTierFilter(tf.key);
                        }}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-moba font-bold whitespace-nowrap shrink-0 flex items-center gap-1 border transition-colors ${
                          active
                            ? "bg-[#221A2E] border-[#F3CD74] text-[#FBF6EA]"
                            : "bg-[#0D0A13] border-[#241C30] text-[#9E9282] hover:text-[#F4EFE4]"
                        }`}
                      >
                        {tf.key !== "all" && (
                          <span className="w-1.5 h-1.5 rounded-sm shrink-0" style={{ backgroundColor: tf.color }} />
                        )}
                        <span style={active ? { color: tf.color } : undefined}>{tf.label}</span>
                      </button>
                    );
                  })}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="ml-auto px-2 py-0.5 rounded bg-[#21131D] border border-rose-500/45 text-[10.5px] font-moba font-bold text-rose-200 flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Progressive Grid */}
            <div
              ref={gridScrollRef}
              onScroll={handleGridScroll}
              className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-3 df-shop-scroll"
            >
              {filteredItems.length === 0 ? (
                <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-4 text-[#9B8F7E]">
                  <Search className="w-7 h-7 text-[#C49A48]/55 mb-2" />
                  <p className="text-sm font-semibold text-[#F4EFE4]">Không tìm thấy trang bị phù hợp</p>
                  <p className="text-xs text-[#9B8F7E] mt-1">Thử đổi bộ lọc phẩm chất hoặc từ khóa khác.</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-2.5 pb-2">
                    {visibleItems.map((item) => {
                      const owned = equippedIds.has(item.id) || inventoryIds.has(item.id);
                      const equipped = equippedIds.has(item.id);
                      const slotEq = s?.heroGear?.[l]?.[item.slot]
                        ? Si[s.heroGear[l][item.slot].itemId]
                        : null;
                      const slotRefund = !owned && slotEq ? computeItemSellValue(slotEq.cost) : 0;
                      const netCost = Math.max(0, item.cost - slotRefund);
                      const canAfford = a + slotRefund >= item.cost;
                      const isSel = selectedEntry.source === "shop" && selectedEntry.item.id === item.id;
                      return (
                        <ShopItemCard
                          key={item.id}
                          item={item}
                          isEquipped={equipped}
                          isOwned={owned}
                          canAfford={canAfford}
                          netCost={netCost}
                          isSelected={isSel}
                          onSelect={handleSelectShopItem}
                        />
                      );
                    })}
                  </div>
                  {hasMoreItems && (
                    <div className="flex items-center justify-center gap-2 pt-2 pb-3">
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((prev) => Math.min(filteredItems.length, prev + BATCH_SIZE))}
                        className="px-4 py-2 rounded-lg df-iron-btn text-xs font-moba font-bold"
                      >
                        Hiện thêm ({Math.min(BATCH_SIZE, filteredItems.length - visibleItems.length)} /{" "}
                        {filteredItems.length - visibleItems.length} món)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleLimit(filteredItems.length)}
                        className="px-3 py-2 rounded-lg bg-[#120E19] border border-[#C49A48]/35 text-[#D8B467] hover:text-[#F9E4A8] text-xs font-moba font-bold"
                      >
                        Tất cả ({filteredItems.length})
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>

          {/* RIGHT DETAIL PANEL */}
          <aside
            role="complementary"
            aria-label="Chi tiết trang bị"
            className="moba-detail-docked w-[228px] sm:w-[256px] md:w-[290px] lg:w-[336px] shrink-0 min-h-0 flex-col border-l border-[#C49A48]/38 shadow-[-10px_0_24px_rgba(0,0,0,0.45)]"
          >
            {renderDetailPanel(false)}
          </aside>

          {/* MOBILE PORTRAIT DETAIL SHEET */}
          {mobileDetailOpen && (
            <div className="moba-detail-mobile-overlay fixed inset-0 z-[80] flex flex-col justify-end bg-black/75">
              <div className="flex-1" onClick={() => setMobileDetailOpen(false)} aria-hidden="true" />
              <div className="h-[78dvh] w-full rounded-t-xl border-t-2 border-[#C49A48]/75 overflow-hidden shadow-2xl">
                {renderDetailPanel(true)}
              </div>
            </div>
          )}

          {/* DROPPED LOOT DRAWER */}
          {bagOpen && invCount > 0 && (
            <div className="absolute inset-x-0 bottom-0 z-[70] bg-[#0B0810]/98 border-t-2 border-[#C49A48]/70 shadow-[0_-16px_38px_rgba(0,0,0,0.88)] max-h-[58%] flex flex-col">
              <div className="px-3 sm:px-4 py-2 border-b border-[#C49A48]/30 flex items-center justify-between gap-2 bg-[#140F1D] shrink-0">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#F3CD74]" />
                  <span className="font-title text-xs sm:text-sm font-bold text-[#F6DB9C] tracking-wide">
                    CHIẾN LỢI PHẨM ({invCount})
                  </span>
                  <span className="text-[11px] text-[#A89B89] hidden sm:inline">
                    · Trang bị đè lên ô cũ sẽ tự động bán món cũ (+60% Xu)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  className="min-h-[34px] px-3 rounded-lg df-iron-btn text-xs font-moba font-bold flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Đóng</span>
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 df-shop-scroll">
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                  {s.inventory.map((entry) => {
                    const invItem = Si[entry.itemId];
                    if (!invItem) return null;
                    const sel = selectedEntry.source === "inventory" && selectedEntry.invUid === entry.uid;
                    return (
                      <button
                        key={entry.uid}
                        type="button"
                        onClick={() => {
                          R.playClick();
                          setSelectedEntry({ item: invItem, source: "inventory", invUid: entry.uid });
                          setBagOpen(false);
                          if (typeof window !== "undefined" && window.innerWidth < 560) setMobileDetailOpen(true);
                        }}
                        className={`flex flex-col items-center p-2 rounded-lg border text-center transition-colors ${
                          sel ? "bg-[#22192B] border-[#F3CD74]" : "bg-[#120E19] border-[#C49A48]/28 hover:border-[#F3CD74]"
                        }`}
                      >
                        <ShopItemIcon item={invItem} sizeClass="w-11 h-11" showActiveMark />
                        <span className="text-[11px] font-moba font-bold text-[#FBF6EA] mt-1 line-clamp-1 w-full">
                          {invItem.name}
                        </span>
                        <span className="text-[10px] text-[#D8B467]">{SHOP_SLOT_LABELS[invItem.slot]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM BAR */}
        <footer className="df-shop-footer px-2 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-x-auto py-0.5">
            <div className="hidden md:flex flex-col pr-2 border-r border-[#C49A48]/28 shrink-0">
              <span className="text-[10px] font-title font-bold uppercase tracking-wider text-[#D8B467]">
                Trang Bị Tướng
              </span>
              <span className="text-[11px] font-mono-numbers font-bold text-[#FBF6EA] tabular-nums">
                {equippedCount}/6 Ô
              </span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {SHOP_SLOT_ORDER.map((slotKey) => {
                const eq = s?.heroGear?.[l]?.[slotKey];
                const eqItem = eq ? Si[eq.itemId] : null;
                const isSlotSelected = selectedEntry.source === "gear" && selectedEntry.slotKey === slotKey;
                const tierStyle = eqItem ? SHOP_TIERS[eqItem.tier] : null;
                return (
                  <button
                    key={slotKey}
                    type="button"
                    title={eqItem ? `${SHOP_SLOT_LABELS[slotKey]}: ${eqItem.name}` : `Lọc ô ${SHOP_SLOT_LABELS[slotKey]}`}
                    onClick={() => {
                      if (eqItem) {
                        R.playClick();
                        setSelectedEntry({ item: eqItem, source: "gear", slotKey });
                        setBagOpen(false);
                        if (typeof window !== "undefined" && window.innerWidth < 560) setMobileDetailOpen(true);
                      } else {
                        R.playClick();
                        setSlotFilter(slotKey);
                      }
                    }}
                    className={`df-slot-forge-btn w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center shrink-0 transition-transform ${
                      eqItem
                        ? isSlotSelected
                          ? "bg-[#251B2E] ring-2 ring-[#F3CD74] scale-105"
                          : "bg-[#14101C] hover:bg-[#1E1729]"
                        : "bg-[#09070D] border border-dashed border-[#C49A48]/35 hover:border-[#C49A48]/75"
                    }`}
                    style={
                      eqItem && tierStyle
                        ? {
                            border: `1.5px solid ${isSlotSelected ? "#F3CD74" : tierStyle.border}`,
                          }
                        : undefined
                    }
                  >
                    {eqItem ? (
                      <img
                        src={eqItem.icon}
                        alt={eqItem.name}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-0.5 rounded-lg"
                      />
                    ) : (
                      <span className="text-[9px] font-moba font-bold text-[#7A6F62] leading-none text-center px-0.5">
                        {SHOP_SLOT_SHORT[slotKey]}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {invCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  R.playClick();
                  setBagOpen((prev) => !prev);
                }}
                className={`min-h-[40px] sm:min-h-[44px] px-2.5 sm:px-3 rounded-lg font-moba text-[11px] sm:text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  bagOpen ? "df-forged-btn" : "df-iron-btn"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">Chiến Lợi Phẩm ({invCount})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="min-h-[40px] sm:min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3.5 rounded-lg bg-[#08060C] border border-[#C49A48]/65">
              <Coins className="w-4 h-4 text-[#F3CD74] shrink-0" />
              <span className="font-mono-numbers text-xs sm:text-sm font-black text-[#F3CD74] tabular-nums whitespace-nowrap">
                {a.toLocaleString()} Xu
              </span>
            </div>

            <button
              type="button"
              onClick={g}
              className="hidden sm:inline-flex min-h-[44px] px-4 rounded-lg bg-[#21131D] hover:bg-[#4B1420] border border-[#C49A48]/50 hover:border-rose-400/80 text-[#FBF6EA] font-moba text-xs font-extrabold items-center gap-1.5 shrink-0 transition-colors"
            >
              <X className="w-4 h-4 text-rose-300" />
              <span>ĐÓNG</span>
            </button>
            {waveReward && onNextWave && (
              <button
                type="button"
                onClick={onNextWave}
                className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 rounded-lg df-forged-btn font-moba text-[11px] sm:text-xs font-black whitespace-nowrap shrink-0"
              >
                {waveReward.isFinalWave ? "Chinh Phục!" : "Màn Tiếp Theo →"}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
