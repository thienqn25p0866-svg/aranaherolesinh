// [AI_AUTO_VERSION_RULE]: Bất kỳ AI nào đọc hoặc sửa mã nguồn PHẢI tăng GAME_VERSION trong src/arena/gameVersion.ts thêm +0.1 so với bản trước đó (vd: 21.7 -> 21.8) và ghi chi tiết các thay đổi vào GAME_CHANGELOG.
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Check,
  Coins,
  HeartPulse,
  Layers,
  LayoutGrid,
  Lightbulb,
  PackageCheck,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Sword,
  X,
  Zap,
} from "lucide-react";
import { Mi, Si, zr } from "./gameData";
import { R } from "./soundEngine";
import {
  SHOP_RARITY_ASC_ORDER,
  STARTING_MATCH_COINS,
  computeItemSellValue,
  evaluateShopAutoSellPurchase,
  groupShopItemsByRarityColumns,
  sortItemsByRarityAsc,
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
  { key: "owned", label: "Đã Có", Icon: PackageCheck },
];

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

// Stateless icon widget — clean frame without corner-bracket noise
const ShopItemIcon = memo(function ShopItemIcon({ item, sizeClass = "w-12 h-12", showActiveMark = false }) {
  const tier = SHOP_TIERS[item.tier] || SHOP_TIERS.basic;
  return (
    <div
      className={`${sizeClass} relative rounded-lg overflow-hidden shrink-0 flex items-center justify-center bg-[#09070F]`}
      style={{
        border: `1.5px solid ${tier.border}`,
      }}
    >
      {item.icon ? (
        <img
          src={item.icon}
          alt={item.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain block p-0.5"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <Sword className="w-5 h-5 text-[#C49A48]" />
      )}
      {showActiveMark && item.activeSkill && (
        <span
          title={`Kỹ năng chủ động: ${item.activeSkill.label}`}
          className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded bg-[#081222]/95 border border-cyan-400/80 flex items-center justify-center text-cyan-300"
        >
          <Zap className="w-2 h-2" />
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
  const primaryStat = meta.topChips[0];

  return (
    <button
      type="button"
      title={item.name}
      onClick={() => onSelect(item)}
      className={`df-shop-card group relative flex flex-col items-center text-center p-1.5 rounded-lg border focus-visible:outline-2 focus-visible:outline-amber-400 ${
        isSelected ? "is-selected" : ""
      }`}
      style={{
        borderColor: isSelected ? "#F3CD74" : tier.border,
        backgroundImage: item.tier === "mythic" ? tier.bgTint : undefined,
      }}
    >
      {(isEquipped || isOwned) && (
        <span
          title={isEquipped ? "Đang trang bị" : "Trong kho chiến lợi phẩm"}
          className={`absolute top-1 right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center z-10 ${
            isEquipped ? "bg-emerald-500 text-[#04130B]" : "bg-sky-400 text-[#04101D]"
          }`}
        >
          <Check className="w-2.5 h-2.5 stroke-[3]" />
        </span>
      )}

      <ShopItemIcon item={item} sizeClass="w-11 h-11 sm:w-12 sm:h-12" showActiveMark />

      <div className="text-[10.5px] font-moba font-semibold text-[#FBF6EA] leading-[1.15] mt-1 line-clamp-2 min-h-[1.52rem] flex items-center justify-center w-full">
        {item.name}
      </div>

      {primaryStat ? (
        <div
          className="text-[9.5px] font-mono-numbers font-bold tabular-nums leading-tight truncate max-w-full mt-0.5"
          style={{ color: primaryStat.color }}
        >
          {primaryStat.short}
        </div>
      ) : item.activeSkill ? (
        <div className="text-[9.5px] font-moba font-bold text-cyan-300 leading-tight truncate max-w-full mt-0.5">
          Kích hoạt
        </div>
      ) : (
        <div className="text-[9.5px] font-moba font-semibold text-[#A89B89] leading-tight truncate max-w-full mt-0.5">
          {SHOP_SLOT_SHORT[item.slot]}
        </div>
      )}

      <div
        className={`mt-auto pt-0.5 w-full flex items-center justify-center gap-0.5 font-mono-numbers text-[10.5px] font-extrabold tabular-nums ${
          isOwned ? "text-emerald-400" : canAfford ? "text-[#F3CD74]" : "text-rose-400"
        }`}
      >
        {isEquipped ? (
          <span className="text-[9.5px] font-moba">Đang mặc</span>
        ) : isOwned ? (
          <span className="text-[9.5px] font-moba">Trong kho</span>
        ) : (
          <>
            <Coins className="w-3 h-3 shrink-0" />
            <span>{netCost.toLocaleString()}</span>
          </>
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
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTierJump, setActiveTierJump] = useState("basic");
  const [selectedEntry, setSelectedEntry] = useState(() => ({
    item: sortItemsByRarityAsc(zr)[0] || zr[0],
    source: "shop",
  }));
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [, bumpLocalRevision] = useState(0);
  const buyLockRef = useRef(false);
  const boardScrollRef = useRef(null);
  const tierColRefs = useRef({});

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
    if (boardScrollRef.current) {
      boardScrollRef.current.scrollLeft = 0;
    }
    setActiveTierJump(SHOP_RARITY_ASC_ORDER[0]);
  }, [catFilter, searchQuery]);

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

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return zr.filter((item) => {
      const isOwned = equippedIds.has(item.id) || inventoryIds.has(item.id);
      if (catFilter === "owned") {
        if (!isOwned) return false;
      } else if (catFilter !== "all") {
        if (!getItemMeta(item).categories.includes(catFilter)) return false;
      }
      if (q && !getItemMeta(item).searchText.includes(q)) return false;
      return true;
    });
  }, [catFilter, searchQuery, equippedIds, inventoryIds]);

  const rarityColumns = useMemo(
    () =>
      groupShopItemsByRarityColumns(filteredItems, {
        tiersOrder: SHOP_RARITY_ASC_ORDER,
        maxColumnsPerTier: 3,
        maxRowsPerTier: 40,
      }),
    [filteredItems]
  );

  const jumpToRarityColumn = useCallback((tierKey) => {
    R.playClick();
    setActiveTierJump(tierKey);
    const scroller = boardScrollRef.current;
    const colEl = tierColRefs.current[tierKey];
    if (scroller && colEl) {
      const targetLeft = Math.max(0, colEl.offsetLeft - 8);
      scroller.scrollTo({ left: targetLeft, behavior: "smooth" });
    }
  }, []);

  const handleBoardScroll = useCallback(() => {
    const scroller = boardScrollRef.current;
    if (!scroller || rarityColumns.length === 0) return;
    const probeX = scroller.scrollLeft + scroller.clientWidth * 0.25;
    let bestTier = rarityColumns[0].tierKey;
    for (const col of rarityColumns) {
      const el = tierColRefs.current[col.tierKey];
      if (el && el.offsetLeft <= probeX) {
        bestTier = col.tierKey;
      }
    }
    setActiveTierJump((prev) => (prev === bestTier ? prev : bestTier));
  }, [rarityColumns]);

  const handleSelectShopItem = useCallback((item) => {
    R.playClick();
    setSelectedEntry({ item, source: "shop" });
    if (typeof window !== "undefined" && window.innerWidth < 520) setMobileDetailOpen(true);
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

  const heroShortName = heroObj.name.split("(")[0].trim();

  const Z = selectedEntry.item || zr[0];
  const tt = SHOP_TIERS[Z.tier] || SHOP_TIERS.basic;
  const zMeta = getItemMeta(Z);
  const re = zMeta?.statsList || [];
  const passivesList = zMeta?.passives || [];
  const activeSkillInfo = zMeta?.activeSkill || null;

  const equippedCount = equippedIds.size;
  const invCount = s?.inventory?.length || 0;
  const equippedSelected = equippedIds.has(Z.id);
  const ownedSelected = isOwnedAny(Z.id);
  const equippedSlotOfSelected =
    Object.entries(s?.heroGear?.[l] || {}).find(([, entry]) => entry?.itemId === Z.id)?.[0] || null;
  const invEntryOfSelected = s?.inventory?.find((entry) => entry?.itemId === Z.id) || null;
  const existingSameSlotEntry = s?.heroGear?.[l]?.[Z.slot];
  const equippedSameSlot = existingSameSlotEntry?.itemId ? Si[existingSameSlotEntry.itemId] || null : null;
  const replaceRefund = !ownedSelected && equippedSameSlot ? computeItemSellValue(equippedSameSlot.cost) : 0;
  const netBuyCost = Math.max(0, Z.cost - replaceRefund);
  const canAffordSelected = a + replaceRefund >= Z.cost;
  const sellValue = computeItemSellValue(Z.cost);
  const slotDeltas = equippedSameSlot ? computeItemStatDeltas(Z, equippedSameSlot) : [];

  const renderDetailPanel = (isMobileOverlay = false) => (
    <div className="flex flex-col h-full min-h-0 df-shop-detail-pane">
      <div className="p-2.5 sm:p-3 df-shop-detail-head shrink-0">
        <div className="flex items-start gap-2.5">
          <ShopItemIcon item={Z} sizeClass="w-12 h-12 sm:w-14 sm:h-14" showActiveMark key={Z.id} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold truncate">
                <span style={{ color: tt.color }}>{tt.shortLabel}</span>
                <span className="text-[#C49A48]/55">·</span>
                <span className="text-[#D6C7B2]">{SHOP_SLOT_LABELS[Z.slot]}</span>
              </div>
              {isMobileOverlay && (
                <button
                  type="button"
                  onClick={() => setMobileDetailOpen(false)}
                  className="min-w-[34px] min-h-[34px] rounded-lg df-iron-btn flex items-center justify-center shrink-0"
                  aria-label="Đóng bảng chi tiết"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <h4 className="font-title text-xs sm:text-sm font-bold text-[#FBF6EA] leading-snug mt-0.5 line-clamp-2">
              {Z.name}
            </h4>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <div className="flex items-center gap-1 font-mono-numbers text-xs font-black text-[#F3CD74] tabular-nums">
                <Coins className="w-3.5 h-3.5 text-[#D99E32] shrink-0" />
                <span>{Z.cost.toLocaleString()} Xu</span>
              </div>
              {equippedSelected ? (
                <span className="text-[10px] font-bold text-emerald-400">· Đang mặc</span>
              ) : ownedSelected ? (
                <span className="text-[10px] font-bold text-sky-300">· Trong kho</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 space-y-2.5 df-shop-scroll">
        <div>
          <div className="text-[10px] font-title font-bold uppercase tracking-[0.1em] text-[#D8B467] mb-1">
            Chỉ Số
          </div>
          {re.length > 0 ? (
            <div className="space-y-1">
              {re.map((stat, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-[11.5px] py-1 px-2 rounded bg-[#120E19] border border-[#C49A48]/20"
                >
                  <span className="text-[#E5DDD0] truncate pr-2">{stat.label}</span>
                  <span className="font-mono-numbers font-extrabold tabular-nums shrink-0" style={{ color: stat.color }}>
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-[#D6C7B2] bg-[#120E19] border border-[#C49A48]/20 rounded px-2.5 py-2">
              {Z.desc || "Trang bị kích hoạt hiệu ứng đặc biệt"}
            </div>
          )}
        </div>

        {passivesList.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-title font-bold uppercase tracking-[0.1em] text-[#F3CD74]">
              Nội Tại
            </div>
            {passivesList.map((ps, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-[#14101D] border border-[#C49A48]/35 p-2 space-y-0.5"
              >
                <div className="text-[11px] font-moba font-extrabold text-[#F9E4A8]">{ps.name}</div>
                <div className="text-[10.5px] text-[#BFB39F]">{ps.trigger}</div>
                <p className="text-[11px] text-[#F4EFE4] leading-snug">{ps.effect}</p>
                {ps.cooldown && (
                  <div className="text-[10.5px] font-mono-numbers font-bold text-cyan-300 tabular-nums">
                    {ps.cooldown}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {activeSkillInfo && (
          <div className="space-y-1">
            <div className="text-[10px] font-title font-bold uppercase tracking-[0.1em] text-cyan-300 flex items-center gap-1">
              <Zap className="w-3 h-3 text-cyan-300" />
              <span>Kỹ Năng Chủ Động</span>
            </div>
            <div className="rounded-lg bg-[#0D1727] border border-cyan-400/45 p-2 space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-moba font-extrabold text-white">
                  {activeSkillInfo.label}
                </span>
                <div className="flex items-center gap-1.5 font-mono-numbers text-[10.5px] font-bold tabular-nums">
                  {activeSkillInfo.duration ? <span className="text-amber-300">{activeSkillInfo.duration}s</span> : null}
                  {activeSkillInfo.cooldown ? <span className="text-cyan-300">Hồi {activeSkillInfo.cooldown}s</span> : null}
                </div>
              </div>
              <p className="text-[11px] text-cyan-50/95 leading-snug">{activeSkillInfo.effect}</p>
            </div>
          </div>
        )}

        {selectedEntry.source === "shop" && !ownedSelected && equippedSameSlot && (
          <div className="df-swap-panel rounded-lg p-2 space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px] font-moba font-bold text-[#F6DB9C] gap-1">
              <span className="truncate">Thay: {equippedSameSlot.name}</span>
              <span className="font-mono-numbers text-emerald-300 tabular-nums shrink-0">
                +{replaceRefund.toLocaleString()} Xu
              </span>
            </div>
            {slotDeltas.length > 0 && (
              <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] font-mono-numbers tabular-nums">
                {slotDeltas.map((dt) => (
                  <span key={dt.key} className={dt.positive ? "text-emerald-400" : "text-rose-400"}>
                    {dt.label} {dt.text}
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-center justify-between text-[10.5px] pt-1 border-t border-[#C49A48]/22">
              <span className="text-[#D6C7B2]">Thực chi:</span>
              <span className="font-mono-numbers font-black text-[#F3CD74] tabular-nums">
                {netBuyCost.toLocaleString()} Xu
              </span>
            </div>
          </div>
        )}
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
                  Vào trận bắt đầu với {STARTING_MATCH_COINS} Xu & 0/6 ô đồ.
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
        {/* TOP BAR — Single slim minimal bar */}
        <header className="df-shop-header px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1A1224] border border-[#C49A48]/65 flex items-center justify-center text-[#F6DB9C] shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <h2 className="font-title text-xs sm:text-sm font-black tracking-[0.08em] text-[#F6DB9C] whitespace-nowrap">
              LÒ RÈN
            </h2>
            <div
              className="hidden min-[460px]:flex items-center gap-1.5 bg-[#0A0810] border border-[#C49A48]/38 rounded-md px-2 py-0.5 min-w-0"
              title={`Trang bị cho ${heroShortName}`}
            >
              {HeroCrestIcon ? (
                <HeroCrestIcon
                  heroId={heroObj.id}
                  skillId={heroObj.skills?.length >= 4 ? "c4" : "c3"}
                  size={18}
                  roundedClass="rounded"
                />
              ) : (
                <span
                  className="w-2 h-2 rotate-45 shrink-0 border border-white/40"
                  style={{ backgroundColor: heroObj.color }}
                />
              )}
              <span className="text-[11px] font-moba font-bold text-[#F7F1E3] truncate max-w-[84px] sm:max-w-[140px]">
                {heroShortName}
              </span>
              <span className="text-[10px] text-[#C49A48] font-mono-numbers tabular-nums shrink-0">
                {equippedCount}/6
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="relative w-[112px] min-[520px]:w-[150px] sm:w-[190px]">
              <Search className="w-3.5 h-3.5 text-[#C49A48]/80 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm trang bị..."
                aria-label="Tìm trang bị"
                className="w-full min-h-[34px] bg-[#09070D] border border-[#C49A48]/35 focus:border-[#F3CD74] rounded-lg pl-7 pr-6 py-1 text-[11px] sm:text-xs text-[#FBF6EA] placeholder-[#7B7064] outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#9E9282] hover:text-white p-0.5"
                  aria-label="Xóa tìm kiếm"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                R.playClick();
                p();
              }}
              className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-lg df-iron-btn text-[11px] sm:text-xs font-moba font-bold flex items-center gap-1 whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[#F3CD74] shrink-0" />
              <span>Gợi Ý</span>
            </button>
            <button
              type="button"
              onClick={g}
              className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3.5 rounded-lg bg-[#21131D] hover:bg-[#4B1420] border border-[#C49A48]/50 hover:border-rose-400/80 text-[#FBF6EA] font-moba text-[11px] sm:text-xs font-extrabold flex items-center gap-1 shrink-0 transition-colors"
              aria-label="Đóng cửa hàng"
            >
              <X className="w-4 h-4 text-rose-300 shrink-0" />
              <span>ĐÓNG</span>
            </button>
          </div>
        </header>

        {/* INTEGRATED POST-WAVE REWARD SUMMARY BAR */}
        {waveReward && (
          <div className="df-shop-wave-banner px-2.5 sm:px-4 py-1 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 sm:gap-3 text-[11px] font-mono-numbers tabular-nums min-w-0 truncate">
              <span className="text-emerald-300 font-moba font-black whitespace-nowrap">
                ✓ Màn {waveReward.wave}
              </span>
              <span className="text-cyan-200 font-bold whitespace-nowrap">
                ⚡ {waveReward.speedText} ({waveReward.elapsedFormatted})
              </span>
              <span className="text-[#F3CD74] font-black whitespace-nowrap">
                +{waveReward.totalEarned.toLocaleString()} Xu
              </span>
            </div>
            {onNextWave && (
              <button
                type="button"
                onClick={onNextWave}
                className="min-h-[30px] px-2.5 rounded-md df-forged-btn font-moba text-[11px] font-black whitespace-nowrap shrink-0"
              >
                {waveReward.isFinalWave ? "Chinh Phục!" : "Màn Tiếp Theo →"}
              </button>
            )}
          </div>
        )}

        {/* LIÊN QUÂN WORKSPACE: LEFT CATEGORY RAIL + ASCENDING RARITY COLUMNS + RIGHT DETAIL PANE */}
        <div className="flex-1 min-h-0 flex flex-col min-[520px]:flex-row overflow-hidden relative">
          {/* LEFT CATEGORY RAIL */}
          <aside
            aria-label="Danh mục trang bị"
            className="w-full min-[520px]:w-[106px] lg:w-[126px] df-shop-sidebar px-1.5 py-1 min-[520px]:p-1.5 flex flex-row min-[520px]:flex-col gap-1 overflow-x-auto min-[520px]:overflow-y-auto min-h-0 shrink-0 df-shop-scroll df-shop-hscroll border-b min-[520px]:border-b-0 min-[520px]:border-r"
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
                  className={`df-shop-cat-btn w-auto min-[520px]:w-full min-h-[34px] min-[520px]:min-h-[36px] flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-moba font-bold transition-colors border text-left whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-[#C49A48]/22 text-[#F9E4A8] border-[#C49A48]/75"
                      : "bg-[#110D18]/75 text-[#B5A996] border-transparent hover:bg-[#191324] hover:text-[#FBF6EA]"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[#F3CD74]" : "text-[#8E8272]"}`} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </aside>

          {/* CENTER RARITY COLUMNS BOARD (Lowest left -> Highest right, <=3 cols x <=40 rows each) */}
          <section className="flex-1 min-w-0 min-h-0 flex flex-col df-shop-grid-pane">
            {/* Ultra-slim Rarity Quick-Jump Strip */}
            {rarityColumns.length > 1 && (
              <nav
                aria-label="Nhảy nhanh theo độ hiếm"
                className="px-2 py-1 border-b border-[#C49A48]/20 bg-[#0B0811] flex items-center gap-1 overflow-x-auto df-shop-hscroll shrink-0"
              >
                {rarityColumns.map((col) => {
                  const tier = SHOP_TIERS[col.tierKey] || SHOP_TIERS.basic;
                  const isActive = activeTierJump === col.tierKey;
                  return (
                    <button
                      key={col.tierKey}
                      type="button"
                      onClick={() => jumpToRarityColumn(col.tierKey)}
                      className={`px-1.5 lg:px-2 py-0.5 text-[10px] lg:text-[11px] font-moba font-bold whitespace-nowrap shrink-0 flex items-center gap-1 border-b-2 transition-colors ${
                        isActive ? "bg-[#191324]/80" : "border-transparent opacity-80 hover:opacity-100"
                      }`}
                      style={{
                        color: tier.color,
                        borderBottomColor: isActive ? tier.color : "transparent",
                      }}
                    >
                      <span
                        className="hidden min-[520px]:inline-block w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: tier.color }}
                      />
                      <span>{tier.shortLabel}</span>
                      <span className="df-shop-tier-count hidden lg:inline text-[#8E8272] font-mono-numbers text-[10px] tabular-nums">
                        {col.items.length}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}

            {/* Horizontal Ascending Rarity Columns */}
            <div
              ref={boardScrollRef}
              onScroll={handleBoardScroll}
              className="flex-1 min-h-0 flex flex-row items-stretch gap-2 p-1.5 sm:p-2 overflow-x-auto overflow-y-hidden df-shop-scroll-xy"
            >
              {rarityColumns.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 text-[#9B8F7E]">
                  <Search className="w-6 h-6 text-[#C49A48]/55 mb-1.5" />
                  <p className="text-xs sm:text-sm font-semibold text-[#F4EFE4]">
                    Không có trang bị phù hợp
                  </p>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mt-2 px-3 py-1.5 rounded-md df-iron-btn text-xs font-moba font-bold"
                    >
                      Xóa từ khóa
                    </button>
                  )}
                </div>
              ) : (
                rarityColumns.map((col) => {
                  const tier = SHOP_TIERS[col.tierKey] || SHOP_TIERS.basic;
                  const laneWidthClass =
                    col.columnCount === 1
                      ? "w-[88px] lg:w-[104px]"
                      : col.columnCount === 2
                        ? "w-[164px] lg:w-[196px]"
                        : "w-[238px] lg:w-[286px] xl:w-[304px]";
                  return (
                    <div
                      key={col.tierKey}
                      ref={(el) => {
                        if (el) tierColRefs.current[col.tierKey] = el;
                        else delete tierColRefs.current[col.tierKey];
                      }}
                      data-testid={`rarity-column-${col.tierKey}`}
                      className={`${laneWidthClass} h-full shrink-0 flex flex-col rounded-lg bg-[#0D0A14]/90 border border-[#C49A48]/22 overflow-hidden`}
                    >
                      <div
                        className="px-2 py-1 border-b border-[#C49A48]/20 bg-[#140F1F] flex items-center justify-between gap-1 shrink-0"
                        style={{ borderTop: `2px solid ${tier.color}` }}
                      >
                        <span className="text-[11px] font-title font-bold truncate" style={{ color: tier.color }}>
                          {tier.shortLabel}
                        </span>
                        <span className="text-[10px] font-mono-numbers font-bold text-[#9E9282] tabular-nums shrink-0">
                          {col.items.length}
                        </span>
                      </div>

                      <div className="flex-1 min-h-0 overflow-y-auto p-1.5 df-shop-scroll-y">
                        <div
                          className="grid gap-1.5 content-start"
                          style={{
                            gridTemplateColumns: `repeat(${col.columnCount}, minmax(0, 1fr))`,
                          }}
                        >
                          {col.items.map((item) => {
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
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* RIGHT DETAIL PANEL */}
          <aside
            role="complementary"
            aria-label="Chi tiết trang bị"
            className="moba-detail-docked w-[214px] lg:w-[288px] xl:w-[310px] shrink-0 min-h-0 flex-col border-l border-[#C49A48]/38 shadow-[-10px_0_24px_rgba(0,0,0,0.45)]"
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
                          if (typeof window !== "undefined" && window.innerWidth < 520) setMobileDetailOpen(true);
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

        {/* BOTTOM BAR — Compact 6 equipped slots + Bag + Coins */}
        <footer className="df-shop-footer px-2.5 sm:px-4 py-1.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 overflow-x-auto">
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
                    title={eqItem ? `${SHOP_SLOT_LABELS[slotKey]}: ${eqItem.name}` : `Ô ${SHOP_SLOT_LABELS[slotKey]} đang trống`}
                    onClick={() => {
                      R.playClick();
                      if (eqItem) {
                        setSelectedEntry({ item: eqItem, source: "gear", slotKey });
                        setBagOpen(false);
                        if (typeof window !== "undefined" && window.innerWidth < 520) setMobileDetailOpen(true);
                      } else {
                        f(`Ô ${SHOP_SLOT_LABELS[slotKey]} đang trống`);
                      }
                    }}
                    className={`df-slot-forge-btn w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center shrink-0 transition-transform ${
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
                      <span className="text-[8.5px] font-moba font-bold text-[#7A6F62] leading-none text-center px-0.5">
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
                className={`min-h-[36px] sm:min-h-[40px] px-2.5 rounded-lg font-moba text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  bagOpen ? "df-forged-btn" : "df-iron-btn"
                }`}
              >
                <Briefcase className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">Túi ({invCount})</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="min-h-[36px] sm:min-h-[40px] flex items-center gap-1.5 px-2.5 sm:px-3 rounded-lg bg-[#08060C] border border-[#C49A48]/65">
              <Coins className="w-4 h-4 text-[#F3CD74] shrink-0" />
              <span className="font-mono-numbers text-xs sm:text-sm font-black text-[#F3CD74] tabular-nums whitespace-nowrap">
                {a.toLocaleString()} Xu
              </span>
            </div>

            {waveReward && onNextWave && (
              <button
                type="button"
                onClick={onNextWave}
                className="min-h-[36px] sm:min-h-[40px] px-3 rounded-lg df-forged-btn font-moba text-[11px] sm:text-xs font-black whitespace-nowrap shrink-0"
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
