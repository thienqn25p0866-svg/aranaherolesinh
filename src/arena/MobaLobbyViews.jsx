// [AI_AUTO_VERSION_RULE]: Bất kỳ AI nào đọc hoặc sửa mã nguồn PHẢI tăng GAME_VERSION trong src/arena/gameVersion.ts thêm +0.1 so với bản trước đó (vd: 21.7 -> 21.8) và ghi chi tiết các thay đổi vào GAME_CHANGELOG.
import React, { useMemo, useState } from "react";
import HeroPreviewCanvas from "./HeroPreviewCanvas.jsx";
import LobbyBattleBackdrop from "./LobbyBattleBackdrop.jsx";
import PlayerAvatarBadge from "./PlayerAvatarBadge.jsx";
import AuthErrorBanner from "./AuthErrorBanner.jsx";
import { DAILY_CHECKIN_REWARD } from "./playerAccount.ts";
import { R } from "./soundEngine.js";
import {
  HERO_ROLE_LABELS,
  HERO_ROLE_ORDER,
  filterHeroesByRole,
  getHeroRoleKey,
  getHeroSkinsForHero,
  resolveHeroSkinId,
} from "./combatLogic.ts";
import { ARENA_MAP_LIST, getMapUnlockRequirement, isMapUnlocked } from "./bloodCitadelMap.ts";
import { HERO_CHRONICLES } from "./darkFantasyLore.ts";
import { CitadelBlueprintEmblem } from "./CitadelVisuals.jsx";
import { InfernoBlueprintEmblem } from "./InfernoVisuals.jsx";
import { FrozenTombBlueprintEmblem } from "./FrozenTombVisuals.jsx";
import { GrudgeForestBlueprintEmblem } from "./GrudgeForestVisuals.jsx";
import { VoidCityBlueprintEmblem } from "./VoidCityVisuals.jsx";
import { countVoidCityRelics } from "./voidCityMap";
import { GAME_TITLE, GAME_VERSION, formatVersionBadge } from "./gameVersion.ts";

function renderMapEmblem(mapId, { citadelSecrets, infernoProgress, unlocked, active }) {
  if (mapId === "blood_citadel") {
    return (
      <CitadelBlueprintEmblem
        secrets={citadelSecrets}
        unlocked={unlocked}
        active={active}
        className="w-8 h-8 shrink-0"
      />
    );
  }
  if (mapId === "inferno_ash") {
    return (
      <InfernoBlueprintEmblem
        progress={infernoProgress}
        active={active}
        className="w-8 h-8 shrink-0"
      />
    );
  }
  if (mapId === "frozen_tomb") {
    return <FrozenTombBlueprintEmblem className="w-8 h-8 shrink-0" />;
  }
  if (mapId === "grudge_forest") {
    return <GrudgeForestBlueprintEmblem className="w-8 h-8 shrink-0" />;
  }
  if (mapId === "void_city") {
    return <VoidCityBlueprintEmblem className="w-8 h-8 shrink-0" />;
  }
  return (
    <div
      className={`w-8 h-8 rounded-md border flex items-center justify-center text-sm shrink-0 ${
        active
          ? "bg-amber-950/75 border-amber-400/75 text-amber-200"
          : "bg-slate-900/90 border-slate-700/75 text-slate-300"
      }`}
    >
      ⚔
    </div>
  );
}

export function MobaLobbyMenu({
  lang,
  strings,
  heroes,
  selectedHero,
  coins,
  sfxEnabled,
  musicEnabled,
  isFullscreen,
  mpRoom,
  envInfo,
  onOpenHeroSelect,
  onOpenCoop,
  onOpenShop,
  onOpenGuide,
  onOpenSettings,
  onOpenPatchNotes,
  onOpenShareGuide,
  onDownloadOrShare,
  onToggleSfx,
  onToggleMusic,
  onToggleFullscreen,
  onToggleLang,
  founderUnlocked = false,
  playerProfile,
  googleUser = null,
  highestWave = 0,
  canDailyCheckIn = false,
  onClaimDailyCheckIn,
  onOpenAccountModal,
  onSignInGoogle,
  authError = "",
  authDetails = null,
  onClearAuthError,
  onCopyText,
  selectedMapId = "classic",
  unlockedMaps = ["classic"],
  citadelSecrets = null,
  infernoProgress = null,
  frozenTombProgress = null,
  grudgeForestProgress = null,
  voidCityProgress = null,
  onSelectMap,
  onOpenChronicles,
  onOpenVoidCityRelics,
  resumableRun = null,
  onResumeRun,
  selectedSkins = {},
}) {
  const [mapDrawerOpen, setMapDrawerOpen] = useState(false);
  const isVi = lang === "vi";

  const profileHero = selectedHero || heroes[0];
  const effectiveBestWave = Math.max(Number(highestWave) || 0, Number(playerProfile?.highestWave) || 0);
  const activeMap = useMemo(
    () => ARENA_MAP_LIST.find((m) => m.id === selectedMapId) || ARENA_MAP_LIST[0],
    [selectedMapId]
  );
  const activeMapName = activeMap?.name?.[lang] || activeMap?.name?.vi || "Đấu Trường Cổ Điển";

  const resumeHero = useMemo(
    () => (resumableRun?.active ? heroes.find((h) => h.id === resumableRun.heroId) || null : null),
    [resumableRun, heroes]
  );
  const resumeMap = useMemo(
    () => (resumableRun?.active ? ARENA_MAP_LIST.find((m) => m.id === resumableRun.mapId) || ARENA_MAP_LIST[0] : null),
    [resumableRun]
  );
  const resumeHeroName = ((resumeHero?.name || resumableRun?.heroId || "Anh Hùng") + "").split("(")[0].trim();
  const resumeMapName = resumeMap?.name?.[lang] || resumeMap?.name?.vi || resumableRun?.mapId || "Classic";

  return (
    <div className="screen lq-lobby-screen">
      {/* Full-bleed live animated skirmish scene behind the lobby */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <LobbyBattleBackdrop selectedSkins={selectedSkins} />
        {/* Edge contrast scrims (no backdrop-filter over canvas) */}
        <div
          className="absolute inset-x-0 top-0 h-28"
          style={{
            background:
              "linear-gradient(180deg, rgba(4, 7, 17, 0.86) 0%, rgba(4, 7, 17, 0.42) 55%, rgba(4, 7, 17, 0) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-44"
          style={{
            background:
              "linear-gradient(0deg, rgba(4, 7, 17, 0.90) 0%, rgba(4, 7, 17, 0.52) 52%, rgba(4, 7, 17, 0) 100%)",
          }}
        />
        <div
          className="hidden sm:block absolute bottom-0 right-0 w-[480px] h-[260px]"
          style={{
            background:
              "radial-gradient(ellipse at 90% 90%, rgba(5, 9, 20, 0.78) 0%, rgba(5, 9, 20, 0) 72%)",
          }}
        />
      </div>

      {/* Top Liên Quân Header Bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 pb-1">
        {/* Left: Player Profile Hub + Check-in / Google */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              R.playModalOpen();
              onOpenAccountModal?.("profile");
            }}
            className="lq-glass-bar pl-1.5 pr-3 py-1 flex items-center gap-2.5 cursor-pointer hover:border-amber-400/70 transition-colors min-h-[44px]"
            title={isVi ? "Mở Hồ Sơ, Lưu Trữ & Bạn Bè" : "Open Profile, Save & Friends"}
          >
            <PlayerAvatarBadge
              avatarType={playerProfile?.avatarType || "hero"}
              avatarValue={playerProfile?.avatarValue || profileHero?.id || "eohyen"}
              avatarFrame={playerProfile?.avatarFrame || "bronze_recruit"}
              displayName={playerProfile?.displayName || "Chiến Binh"}
              heroes={heroes}
              size={34}
            />
            <div className="min-w-0 text-left">
              <div className="font-moba text-xs sm:text-sm font-black text-white truncate max-w-[140px]">
                {playerProfile?.displayName || "Chiến Binh"}
              </div>
              <div className="text-[10px] font-mono-numbers text-amber-300/90 tabular-nums truncate">
                {playerProfile?.titleBadge || "Tân Binh"} ·{" "}
                {isVi ? `Màn ${effectiveBestWave}/27` : `Wave ${effectiveBestWave}/27`}
              </div>
            </div>
          </button>

          {canDailyCheckIn ? (
            <button
              type="button"
              onClick={() => {
                R.playCoinPickup();
                onClaimDailyCheckIn?.();
              }}
              className="moba-bronze-btn min-h-[40px] px-3 rounded-xl font-moba text-xs font-black shrink-0 whitespace-nowrap"
            >
              +{DAILY_CHECKIN_REWARD} Xu
            </button>
          ) : !googleUser ? (
            <button
              type="button"
              onClick={() => {
                R.playClick();
                onSignInGoogle?.();
              }}
              className="lq-glass-bar min-h-[40px] px-3 text-xs font-moba font-bold text-cyan-200 hover:border-cyan-400/70 shrink-0 whitespace-nowrap"
            >
              Google
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenAccountModal?.("friends");
              }}
              className="lq-glass-bar min-h-[40px] px-3 text-xs font-moba font-bold text-cyan-200 hover:border-cyan-400/70 shrink-0 whitespace-nowrap"
            >
              {isVi ? "Bạn Bè" : "Friends"}
            </button>
          )}
        </div>

        {/* Center Brand Crest */}
        <div className="hidden lg:flex items-center gap-2 lq-glass-bar px-3.5 py-1.5 border-amber-500/40">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FBBF24" strokeWidth="2.3">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span className="font-title text-sm font-black tracking-wider text-white whitespace-nowrap">
            {GAME_TITLE}
          </span>
          <button
            type="button"
            onClick={() => {
              R.playModalOpen();
              onOpenPatchNotes();
            }}
            className="ml-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/45 text-[10px] font-mono-numbers font-bold text-amber-200 hover:bg-amber-500/35 cursor-pointer whitespace-nowrap"
          >
            {formatVersionBadge(GAME_VERSION, isVi)}
          </button>
        </div>

        {/* Right: Currency, Co-op Status & Audio / Screen Controls */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => {
              R.playModalOpen();
              onOpenShop();
            }}
            className="lq-glass-bar min-h-[40px] px-3 text-xs font-mono-numbers font-extrabold text-amber-300 border-amber-500/45 hover:border-amber-400 whitespace-nowrap shrink-0 tabular-nums"
            title={isVi ? "Mở Kho Trang Bị" : "Open Armory"}
          >
            🪙 {coins.toLocaleString()} Xu
          </button>

          <div className="moba-utility-group shrink-0">
            <button
              type="button"
              onClick={() => {
                R.playClick();
                onToggleSfx();
              }}
              className={`moba-utility-btn ${sfxEnabled ? "text-emerald-300" : "text-slate-500"}`}
              title={isVi ? "Bật/Tắt Hiệu Ứng Âm Thanh" : "Toggle SFX"}
            >
              {sfxEnabled ? "SFX" : "SFX×"}
            </button>
            <button
              type="button"
              onClick={() => {
                R.playClick();
                onToggleMusic();
              }}
              className={`moba-utility-btn border-l border-slate-700/80 ${
                musicEnabled ? "text-cyan-300" : "text-slate-500"
              }`}
              title={isVi ? "Bật/Tắt Nhạc Nền" : "Toggle Music"}
            >
              {musicEnabled ? "BGM" : "BGM×"}
            </button>
            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? (isVi ? "Thu nhỏ màn hình" : "Exit fullscreen") : (isVi ? "Phóng to màn hình" : "Fullscreen")}
              title={isFullscreen ? (isVi ? "Thu nhỏ màn hình" : "Exit fullscreen") : (isVi ? "Phóng to màn hình" : "Fullscreen")}
              className="moba-utility-btn border-l border-slate-700/80 text-emerald-300"
            >
              {isFullscreen ? "⤢" : "⛶"}
            </button>
            <button
              type="button"
              onClick={() => {
                R.playTabSwitch();
                onToggleLang();
              }}
              className="moba-utility-btn border-l border-slate-700/80 text-slate-200"
              title={isVi ? "Chuyển ngôn ngữ" : "Switch Language"}
            >
              {isVi ? "VI" : "EN"}
            </button>
          </div>
        </div>
      </header>

      {/* Optional compact auth warning bar if Google login fails */}
      {!googleUser && authError && (
        <div className="relative z-20 max-w-md mt-1">
          <AuthErrorBanner
            lang={lang}
            authError={authError}
            authDetails={authDetails}
            onClear={onClearAuthError}
            onCopyText={onCopyText}
            compact
          />
        </div>
      )}

      {/* Open Center Stage — Live Hero Clash Backdrop (no hero roster clutter in lobby) */}
      <div className="relative z-10 flex-1 min-h-0 flex items-end justify-between pointer-events-none">
        <div className="hidden md:flex flex-col gap-1 pb-3 pointer-events-none select-none">
          <div className="text-[11px] font-moba font-extrabold uppercase tracking-[0.22em] text-amber-300/90">
            {isVi ? "ĐẤU TRƯỜNG HUYỀN THOẠI · 27 MÀN · 9 ĐẠI TRÙM" : "LEGENDARY ARENA · 27 WAVES · 9 BOSSES"}
          </div>
          <div className="text-xs font-moba text-slate-200/85">
            {isVi
              ? "30 Vị Tướng · 320 Trang Bị · Tổ Đội Co-op 4 Người"
              : "30 Champions · 320 Items · 4-Player Co-op"}
          </div>
        </div>
      </div>

      {/* Bottom Liên Quân Action Bar (Left Tools · Right Corner Map & PLAY CTA) */}
      <footer className="relative z-20 flex flex-col-reverse md:flex-row md:items-end justify-between gap-3 pt-1">
        {/* Bottom-Left System Navigation Strip + Optional Resume Saved Run */}
        <div className="flex flex-col items-start gap-2 min-w-0">
          {resumableRun?.active && (
            <button
              type="button"
              onClick={() => {
                R.playHeroLockIn();
                onResumeRun?.();
              }}
              className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-emerald-400/80 bg-[#071D1B]/92 hover:bg-[#0B2B28] text-left shadow-lg transition-colors cursor-pointer flex items-center gap-3"
            >
              <span className="font-moba text-xs font-black text-emerald-200 whitespace-nowrap">
                {resumableRun.heroId === "thien" && !founderUnlocked ? "🔒 " : "▶ "}
                {isVi
                  ? `CHƠI TIẾP · MÀN ${resumableRun.wave}/27`
                  : `RESUME · WAVE ${resumableRun.wave}/27`}
              </span>
              <span className="text-[11px] font-mono-numbers text-cyan-200/90 truncate max-w-[200px]">
                {resumeHeroName} · Lv.{resumableRun.level} · {resumeMapName}
              </span>
            </button>
          )}

          <nav className="lq-bottom-dock" aria-label={isVi ? "Thanh công cụ sảnh" : "Lobby navigation"}>
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenShop();
              }}
              className="lq-dock-btn text-amber-200"
            >
              <span>⚔</span>
              <span>{isVi ? "Trang Bị" : "Armory"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenAccountModal?.("leaderboard");
              }}
              className="lq-dock-btn text-violet-200"
            >
              <span>🏆</span>
              <span>{isVi ? "Xếp Hạng" : "Rank"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenChronicles?.("world");
              }}
              className="lq-dock-btn text-rose-200"
            >
              <span>📜</span>
              <span>{isVi ? "Biên Niên Sử" : "Lore"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenGuide();
              }}
              className="lq-dock-btn text-slate-200"
            >
              <span>📖</span>
              <span>{strings.guide}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenSettings();
              }}
              className="lq-dock-btn text-slate-200"
            >
              <span>⚙</span>
              <span>{strings.settings}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenPatchNotes();
              }}
              className="lq-dock-btn text-amber-300 lg:hidden"
            >
              <span>🏷</span>
              <span>{formatVersionBadge(GAME_VERSION, isVi)}</span>
            </button>
            <button
              type="button"
              onClick={onDownloadOrShare}
              className="lq-dock-btn text-sky-200"
            >
              <span>⬇</span>
              <span>
                {envInfo?.isInAppBrowser || envInfo?.isIOS
                  ? isVi
                    ? "Chia Sẻ"
                    : "Share"
                  : isVi
                  ? "Tải HTML"
                  : "HTML"}
              </span>
            </button>
            {!(envInfo?.isInAppBrowser || envInfo?.isIOS) && (
              <button
                type="button"
                onClick={() => {
                  R.playModalOpen();
                  onOpenShareGuide();
                }}
                className="lq-dock-btn text-cyan-300 hidden sm:inline-flex"
              >
                <span>📱</span>
                <span>Zalo/iOS</span>
              </button>
            )}
          </nav>
        </div>

        {/* Bottom-Right Liên Quân Command Corner: Map Selector + Co-op + VÀO CHƠI */}
        <div className="relative flex flex-col items-end gap-2 shrink-0 self-end">
          {/* Anchored Battleground Map Selector Popover */}
          {mapDrawerOpen && (
            <div
              className="absolute bottom-full right-0 mb-2 w-[min(92vw,420px)] rounded-2xl border border-amber-400/55 bg-[#070C1A]/96 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.85)] z-30"
              role="dialog"
              aria-label={isVi ? "Chọn Bản Đồ Chiến Trường" : "Select Battleground Map"}
            >
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-800">
                <span className="font-moba text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  {isVi ? "Chọn Bản Đồ Chiến Trường" : "Select Battleground"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    R.playModalClose();
                    setMapDrawerOpen(false);
                  }}
                  className="min-h-[30px] px-2.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[46dvh] overflow-y-auto pr-0.5">
                {ARENA_MAP_LIST.map((m) => {
                  const unlocked = isMapUnlocked(m.id, unlockedMaps, founderUnlocked);
                  const active = selectedMapId === m.id;
                  const mapName = m.name?.[lang] || m.name?.vi || m.id;
                  const mapSub = m.subtitle?.[lang] || m.subtitle?.vi || "";
                  let secretSummary = "";
                  if (unlocked && m.id === "blood_citadel") {
                    const cnt = [citadelSecrets?.tinClue, citadelSecrets?.baoClue, citadelSecrets?.combinedUnlocked].filter(Boolean).length;
                    secretSummary = isVi ? `Bí mật ${cnt}/3` : `Secrets ${cnt}/3`;
                  } else if (unlocked && m.id === "inferno_ash") {
                    const cnt = [infernoProgress?.dungClue, infernoProgress?.danhClue, infernoProgress?.longhoiClue, infernoProgress?.fourChairsUnlocked || infernoProgress?.trungTriggered].filter(Boolean).length;
                    secretSummary = isVi ? `Bí mật ${cnt}/4` : `Secrets ${cnt}/4`;
                  } else if (unlocked && m.id === "frozen_tomb") {
                    const cnt = [frozenTombProgress?.eohyenPaintingSeen, frozenTombProgress?.phongMirrorClue, frozenTombProgress?.minhSealClue, frozenTombProgress?.thanhVialClue, frozenTombProgress?.linkedDeviceTriggered].filter(Boolean).length;
                    secretSummary = isVi ? `Bí mật ${cnt}/5` : `Secrets ${cnt}/5`;
                  } else if (unlocked && m.id === "grudge_forest") {
                    const cnt = [
                      grudgeForestProgress?.ee1SecretHouseSeen,
                      grudgeForestProgress?.ee2MirrorLakeSeen,
                      grudgeForestProgress?.ee3DuyLaughHeard || grudgeForestProgress?.ee3MaThachStoneSeen,
                      grudgeForestProgress?.ee5TrungRoomSeen,
                      grudgeForestProgress?.ee6FourMapSecretSeen,
                    ].filter(Boolean).length;
                    secretSummary = isVi ? `Bí mật ${cnt}/5` : `Secrets ${cnt}/5`;
                  } else if (unlocked && m.id === "void_city") {
                    const cnt = countVoidCityRelics(voidCityProgress);
                    secretSummary = isVi ? `Di tích ${cnt}/6` : `Relics ${cnt}/6`;
                  }

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        if (!unlocked) {
                          R.playError();
                          onSelectMap?.(m.id);
                          return;
                        }
                        R.playTabSwitch();
                        onSelectMap?.(m.id);
                        setMapDrawerOpen(false);
                      }}
                      className={`text-left rounded-xl p-2 border transition cursor-pointer flex items-center gap-2 ${
                        active
                          ? "bg-amber-950/55 border-amber-400 text-amber-50"
                          : unlocked
                          ? "bg-slate-900/90 border-slate-700/80 hover:border-amber-400/50 text-slate-200"
                          : "bg-slate-950/65 border-slate-800/70 text-slate-500 opacity-80"
                      }`}
                    >
                      {renderMapEmblem(m.id, { citadelSecrets, infernoProgress, unlocked, active })}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-moba font-extrabold leading-tight truncate">
                          {unlocked ? "" : "🔒 "}
                          {mapName}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 truncate">
                          {unlocked ? secretSummary || mapSub : getMapUnlockRequirement(m.id, lang)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {onOpenVoidCityRelics && isMapUnlocked("void_city", unlockedMaps, founderUnlocked) && (
                <button
                  type="button"
                  onClick={() => {
                    R.playModalOpen?.();
                    setMapDrawerOpen(false);
                    onOpenVoidCityRelics();
                  }}
                  className="mt-2 w-full px-2.5 py-2 rounded-lg bg-[#13172C] border border-sky-400/45 hover:border-amber-300/75 text-[11px] font-moba font-bold text-amber-200 flex items-center justify-between cursor-pointer"
                >
                  <span>❖ {isVi ? "Xưởng Di Tích Vạn Không" : "Void City Relics"}</span>
                  <span className="font-mono-numbers text-sky-300">{countVoidCityRelics(voidCityProgress)}/6 ↗</span>
                </button>
              )}
            </div>
          )}

          {/* Compact Map & Co-op Pill Strip */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <button
              type="button"
              onClick={() => {
                R.playTabSwitch();
                setMapDrawerOpen((v) => !v);
              }}
              className="lq-glass-bar min-h-[40px] px-3 py-1.5 flex items-center gap-2 border-amber-500/45 hover:border-amber-400 cursor-pointer"
              aria-expanded={mapDrawerOpen}
            >
              {renderMapEmblem(selectedMapId, {
                citadelSecrets,
                infernoProgress,
                unlocked: true,
                active: true,
              })}
              <div className="text-left min-w-0">
                <div className="text-[9.5px] font-moba uppercase tracking-wider text-amber-300/90 leading-none">
                  {isVi ? "Bản Đồ" : "Battleground"}
                </div>
                <div className="text-xs font-moba font-extrabold text-white truncate max-w-[160px] mt-0.5">
                  {activeMapName} ▾
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                R.playModalOpen();
                onOpenCoop();
              }}
              className="lq-glass-bar min-h-[40px] px-3.5 text-xs font-moba font-extrabold border-cyan-400/50 text-cyan-200 hover:border-cyan-300 cursor-pointer whitespace-nowrap"
            >
              {mpRoom
                ? `Co-op ${mpRoom.roomId} (${mpRoom.playerCount}/4)`
                : isVi
                ? "Tổ Đội Co-op 4P"
                : "4P Co-op"}
            </button>
          </div>

          {/* Primary Corner Play CTA ("nút vào chơi ở góc") */}
          <button
            type="button"
            data-testid="lobby-play-btn"
            onClick={() => {
              R.playHeroLockIn();
              setMapDrawerOpen(false);
              onOpenHeroSelect();
            }}
            onMouseEnter={() => R.playHover()}
            className="lq-corner-play-btn cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#2B1206]/85 border border-amber-300/70 flex items-center justify-center shrink-0 text-amber-200">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              </div>
              <div className="text-left">
                <div className="font-title text-lg sm:text-xl font-black tracking-wider text-[#0B0F1A] leading-none whitespace-nowrap">
                  {isVi ? "VÀO CHƠI" : "PLAY NOW"}
                </div>
                <div className="font-moba text-[10px] font-extrabold uppercase tracking-widest text-[#3B1804] mt-1 whitespace-nowrap">
                  {isVi ? `CHỌN TƯỚNG · ${heroes.length} ANH HÙNG` : `HERO DRAFT · ${heroes.length} CHAMPIONS`}
                </div>
              </div>
            </div>
          </button>
        </div>
      </footer>
    </div>
  );
}

export function MobaHeroSelect({
  lang,
  strings,
  heroes,
  selectedHero,
  selectedMapId = "classic",
  coins,
  equippedCount,
  isFullscreen,
  SkillIcon,
  getSkillAimMeta,
  onSelectHero,
  onConfirmHero,
  onOpenShop,
  onBack,
  onToggleFullscreen,
  founderUnlocked = false,
  onRequireFounderAuth,
  onOpenChronicles,
  selectedSkins = {},
}) {
  const [roleFilter, setRoleFilter] = useState("all");
  const [attackTrigger, setAttackTrigger] = useState(0);
  const [previewSkillKey, setPreviewSkillKey] = useState("c3");
  const isVi = lang === "vi";

  const filteredHeroes = useMemo(
    () => filterHeroesByRole(heroes, roleFilter),
    [heroes, roleFilter]
  );

  const hero = selectedHero || heroes[0];
  const isSelectedLocked = Boolean(hero?.isSecretFounder && !founderUnlocked);
  const roleLabels = HERO_ROLE_LABELS[lang] || HERO_ROLE_LABELS.vi;
  const activeMap = useMemo(
    () => ARENA_MAP_LIST.find((m) => m.id === selectedMapId) || ARENA_MAP_LIST[0],
    [selectedMapId]
  );
  const activeMapName = activeMap?.name?.[lang] || activeMap?.name?.vi || "Classic";

  const skillEntries = useMemo(() => {
    if (!hero) return [];
    return [
      {
        key: "passive",
        label: isVi ? "Nội tại" : "Passive",
        name: isVi ? "Nội Tại" : "Passive",
        desc: hero.passive?.[lang] || "",
      },
      {
        key: "atk",
        label: isVi ? "Đánh" : "ATK",
        name: hero.weapon?.[lang] || (isVi ? "Đánh Thường" : "Basic Attack"),
        desc: isVi
          ? `Tầm ${hero.stats.range}px · ${(1 / hero.stats.attackInterval).toFixed(2)} đòn/s · Chí mạng ${Math.round((hero.baseCrit || 0.1) * 100)}%`
          : `Range ${hero.stats.range}px · ${(1 / hero.stats.attackInterval).toFixed(2)}/s · Crit ${Math.round((hero.baseCrit || 0.1) * 100)}%`,
      },
      ...(hero.skills || []).map((sk) => ({
        key: sk.key,
        label: sk.label,
        name: sk.name?.[lang] || sk.label,
        desc: sk.description?.[lang] || "",
        cooldown: sk.cooldown,
        aimMeta: getSkillAimMeta(hero.id, sk.key, lang),
      })),
    ];
  }, [hero, lang, isVi, getSkillAimMeta]);

  const activeSkill =
    skillEntries.find((s) => s.key === previewSkillKey) || skillEntries[skillEntries.length - 1];

  const handlePickHero = (candidate) => {
    if (candidate?.isSecretFounder && !founderUnlocked) {
      R.playModalOpen();
      onRequireFounderAuth?.(candidate);
      return;
    }
    R.playHeroSelect(candidate.id);
    setAttackTrigger((n) => n + 1);
    onSelectHero(candidate);
  };

  const handlePreviewSkill = (key) => {
    setPreviewSkillKey(key);
    setAttackTrigger((n) => n + 1);
    R.playHeroSkillPreview(hero.id, key);
  };

  return (
    <div className="screen moba-hero-select-screen">
      {/* Top Draft Header */}
      <header className="flex flex-wrap justify-between items-center border-b border-slate-800/90 pb-2 gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="btn-secondary min-h-[38px] text-xs px-3 shrink-0 whitespace-nowrap"
            onClick={() => {
              R.playModalClose();
              onBack();
            }}
          >
            ← {isVi ? "Về Sảnh" : strings.back}
          </button>
          <div className="min-w-0">
            <h2 className="font-title text-sm sm:text-base font-black text-white truncate">
              {isVi ? "CHỌN TƯỚNG" : "CHAMPION SELECT"}
            </h2>
            <div className="text-[10.5px] font-moba text-amber-300/90 truncate">
              {activeMapName} · {heroes.length} {isVi ? "Tướng" : "Heroes"}
            </div>
          </div>
        </div>

        <div className="moba-utility-group shrink-0">
          <button
            type="button"
            className="moba-utility-btn text-amber-300 font-mono-numbers tabular-nums px-2.5"
            onClick={() => {
              R.playModalOpen();
              onOpenShop();
            }}
          >
            {isVi ? `Trang Bị (${coins.toLocaleString()} Xu)` : `Armory (${coins.toLocaleString()})`}
          </button>
          <button
            type="button"
            className="moba-utility-btn border-l border-slate-700/80 text-emerald-300 px-2.5"
            onClick={onToggleFullscreen}
            title={isFullscreen ? (isVi ? "Thu nhỏ màn hình" : "Exit fullscreen") : (isVi ? "Phóng to màn hình" : "Fullscreen")}
          >
            {isFullscreen ? "⤢" : "⛶"}
          </button>
        </div>
      </header>

      {/* Liên Quân Left-Docked Roster + Center-Right Live Showcase */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 pt-2 overflow-hidden">
        {/* LEFT SIDEBAR: Heroes packed densely on the left like Liên Quân */}
        <aside
          data-testid="hero-roster-left"
          className="lq-draft-left-panel w-full lg:w-[348px] xl:w-[396px] h-[34dvh] lg:h-full shrink-0 flex flex-col overflow-hidden"
        >
          {/* Role filter pills inside left panel */}
          <div className="flex flex-wrap items-center gap-1 p-2 border-b border-slate-800/80 shrink-0">
            {HERO_ROLE_ORDER.map((rKey) => {
              const active = roleFilter === rKey;
              const count = filterHeroesByRole(heroes, rKey).length;
              return (
                <button
                  key={rKey}
                  type="button"
                  onClick={() => {
                    R.playTabSwitch();
                    setRoleFilter(rKey);
                  }}
                  className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[10.5px] font-moba font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? "bg-amber-500/25 border-amber-400 text-amber-200"
                      : "bg-slate-900/90 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-600"
                  }`}
                >
                  {roleLabels[rKey]} ({count})
                </button>
              );
            })}
          </div>

          {/* Tight Portrait Grid packed on Left */}
          <div className="flex-1 min-h-0 overflow-y-auto p-2 grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-3 xl:grid-cols-4 gap-2 content-start">
            {filteredHeroes.map((candidate) => {
              const isSel = candidate.id === hero.id;
              const cName = candidate.name.split("(")[0].trim();
              const isLocked = Boolean(candidate.isSecretFounder && !founderUnlocked);
              const isFounderUnlocked = Boolean(candidate.isSecretFounder && founderUnlocked);
              const tileSkinId = resolveHeroSkinId(candidate.id, selectedSkins[candidate.id]);
              const hasFestiveSkin = candidate.id === "dung" || candidate.id === "tin";
              return (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => handlePickHero(candidate)}
                  onMouseEnter={() => R.playHover()}
                  aria-pressed={isSel}
                  className={`lq-hero-tile ${isSel ? "is-selected" : ""}`}
                >
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-[#060B16]">
                    <HeroPreviewCanvas hero={candidate} skinId={tileSkinId} compact interactive={false} locked={isLocked} />
                    {hasFestiveSkin && !isLocked && (
                      <span
                        title={isVi ? "Có trang phục Giáng Sinh" : "Christmas skin available"}
                        className="absolute top-1 left-1 px-1 py-0.5 rounded bg-rose-950/90 border border-rose-400/60 text-[9px] font-moba font-bold text-rose-200 leading-none"
                      >
                        ❄
                      </span>
                    )}
                    {isLocked && (
                      <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-slate-950/90 border border-amber-400/60 text-[9px] font-moba font-bold text-amber-300 leading-none">
                        🔒
                      </span>
                    )}
                    {isFounderUnlocked && (
                      <span className="absolute top-1 right-1 px-1 py-0.5 rounded bg-sky-950/90 border border-sky-400/60 text-[9px] font-moba font-bold text-sky-300 leading-none">
                        ★
                      </span>
                    )}
                  </div>
                  <span
                    className={`mt-1 text-[11px] font-moba font-bold truncate w-full text-center leading-tight ${
                      isSel ? "text-amber-200" : "text-slate-200"
                    }`}
                  >
                    {cName}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* CENTER-RIGHT STAGE: Selected Hero Spotlight + Skills + Lock Hero CTA */}
        <section className="flex-1 min-h-0 flex flex-col justify-between gap-2.5 overflow-y-auto lq-draft-stage p-3 sm:p-4">
          {/* Top Identity & Live Hero Canvas */}
          <div className="relative flex-1 min-h-[190px] rounded-xl border border-slate-800/80 bg-[#060B18] overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-0">
              <HeroPreviewCanvas
                hero={hero}
                skinId={resolveHeroSkinId(hero?.id, selectedSkins[hero?.id])}
                attackTrigger={attackTrigger}
                locked={isSelectedLocked}
              />
            </div>

            {/* Overlay Identity Header (Left) & Stats (Right) */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-2 p-3 pointer-events-none">
              <div className="min-w-0 max-w-md pointer-events-auto">
                <div className="text-[11px] font-moba font-bold text-amber-300 truncate">
                  {hero.role?.[lang]} · {hero.title?.[lang]} · {hero.weapon?.[lang]}
                </div>
                <h3 className="font-title text-xl sm:text-2xl font-black text-white leading-tight mt-0.5 truncate">
                  {(hero.name || "").replace(/\s*\(Danh hiệu:[^)]*\)/i, "").trim()}
                </h3>
                {HERO_CHRONICLES[hero.id] && onOpenChronicles && (
                  <button
                    type="button"
                    onClick={() => {
                      R.playModalOpen();
                      onOpenChronicles("heroes", hero.id);
                    }}
                    className="mt-1.5 inline-flex items-center gap-1.5 text-[10.5px] font-moba font-bold px-2.5 py-1 rounded-lg border border-rose-400/45 bg-[#120A16]/90 text-rose-200 hover:text-white cursor-pointer"
                  >
                    <span>📜</span>
                    <span>{isVi ? "Tiểu Sử & Cốt Truyện" : "Lore & Story"}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2.5 px-3 py-2 rounded-xl bg-[#070C1A]/90 border border-slate-700/75 text-center font-mono-numbers tabular-nums pointer-events-auto">
                <div>
                  <div className="text-[10px] text-slate-400">{strings.hp}</div>
                  <div className="text-xs sm:text-sm font-black text-emerald-400">{hero.stats.hp}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{strings.damage}</div>
                  <div className="text-xs sm:text-sm font-black text-rose-400">{hero.stats.damage}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{hero.stats.ap > 0 ? "AP" : strings.range}</div>
                  <div className="text-xs sm:text-sm font-black text-violet-300">
                    {hero.stats.ap > 0 ? hero.stats.ap : hero.stats.range}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">{strings.speed}</div>
                  <div className="text-xs sm:text-sm font-black text-cyan-300">{hero.stats.speed}</div>
                </div>
              </div>
            </div>

            {/* Preview Skill / Attack Floating Controls */}
            <div className="relative z-10 flex items-center justify-between gap-2 p-2.5 pointer-events-none">
              {hero.levelScaling ? (
                <div className="hidden sm:block px-2.5 py-1 rounded-lg bg-[#070C1A]/85 border border-slate-800 text-[10.5px] font-mono-numbers text-slate-300 tabular-nums">
                  {isVi ? "Mỗi cấp:" : "Per lv:"} +{hero.levelScaling.hp} HP · +{hero.levelScaling.atk} ATK
                  {hero.levelScaling.ap > 0 ? ` · +${hero.levelScaling.ap} AP` : ""} · +{hero.levelScaling.armor}{" "}
                  {isVi ? "Giáp" : "Armor"}
                </div>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-1.5 pointer-events-auto ml-auto">
                <button
                  type="button"
                  onClick={() => handlePreviewSkill(hero.skills?.length >= 4 ? "c4" : "c3")}
                  className="btn-secondary min-h-[34px] px-2.5 text-[11px] text-cyan-200 border-cyan-500/45 bg-[#091224]/92"
                >
                  {isVi ? "Thử Chiêu Cuối" : "Ult SFX"}
                </button>
                <button
                  type="button"
                  onClick={() => handlePreviewSkill("atk")}
                  className="btn-secondary min-h-[34px] px-2.5 text-[11px] text-amber-200 border-amber-500/45 bg-[#091224]/92"
                >
                  {isVi ? "Thử Đánh" : "Test ATK"}
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Skill Selector Strip & Active Skill Details */}
          <div className="flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {skillEntries.map((sk) => {
                const isSelected = activeSkill?.key === sk.key;
                return (
                  <button
                    key={sk.key}
                    type="button"
                    onClick={() => handlePreviewSkill(sk.key)}
                    onMouseEnter={() => R.playHover()}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-colors shrink-0 min-h-[42px] cursor-pointer ${
                      isSelected
                        ? "bg-slate-800/95 border-amber-400 text-white shadow-[0_0_12px_rgba(245,158,11,0.22)]"
                        : "bg-slate-900/85 border-slate-800 text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <SkillIcon heroId={hero.id} skillId={sk.key} size={28} roundedClass="rounded-md" />
                    <span className="font-mono-numbers text-xs font-bold whitespace-nowrap">{sk.label}</span>
                  </button>
                );
              })}
            </div>

            {activeSkill && (
              <div className="text-xs text-slate-200 leading-relaxed bg-[#080E1E] border border-slate-800 rounded-xl px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-moba font-extrabold text-amber-300">{activeSkill.name}</span>
                    {activeSkill.aimMeta && (
                      <span className="text-[11px] font-semibold" style={{ color: activeSkill.aimMeta.color }}>
                        · {activeSkill.aimMeta.label}
                      </span>
                    )}
                  </div>
                  {activeSkill.cooldown ? (
                    <span className="font-mono-numbers text-[11px] text-cyan-300 tabular-nums">
                      {isVi ? `Hồi chiêu: ${activeSkill.cooldown}s` : `CD: ${activeSkill.cooldown}s`}
                    </span>
                  ) : null}
                </div>
                <p className="text-slate-300 text-[11.5px] leading-snug">{activeSkill.desc}</p>
              </div>
            )}
          </div>

          {/* Bottom Confirmation Footer -> Locks Hero & Proceeds to Skin Select */}
          <div className="pt-2 border-t border-slate-800/90 flex flex-wrap justify-between items-center gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-moba tabular-nums">
                {isVi
                  ? `Trang bị sẵn sàng: ${equippedCount || 0}/6 món`
                  : `Gear ready: ${equippedCount || 0}/6`}
              </span>
              <button
                type="button"
                onClick={() => {
                  R.playModalOpen();
                  onOpenShop();
                }}
                className="text-xs font-moba font-bold text-amber-300 hover:text-amber-200 cursor-pointer underline underline-offset-2"
              >
                {isVi ? "Chỉnh Trang Bị" : "Edit Gear"}
              </button>
            </div>

            <button
              type="button"
              data-testid="hero-lock-btn"
              className="btn-primary min-h-[46px] text-xs sm:text-sm px-6 whitespace-nowrap"
              onClick={() => {
                if (isSelectedLocked) {
                  R.playError();
                  onRequireFounderAuth?.(hero);
                  return;
                }
                R.playHeroLockIn();
                onConfirmHero(hero);
              }}
            >
              {isSelectedLocked
                ? isVi
                  ? "🔒 XÁC THỰC ĐỂ MỞ KHÓA THIÊN"
                  : "🔒 VERIFY TO UNLOCK THIÊN"
                : isVi
                ? "KHÓA TƯỚNG · CHỌN TRANG PHỤC →"
                : "LOCK IN · SELECT SKIN →"}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

export function MobaSkinSelect({
  lang,
  strings,
  hero,
  selectedSkinId = "default",
  onSelectSkin,
  selectedMapId = "classic",
  coins,
  equippedCount,
  isFullscreen,
  SkillIcon,
  onEnterArena,
  onOpenShop,
  onBack,
  onToggleFullscreen,
}) {
  const [attackTrigger, setAttackTrigger] = useState(0);
  const [skinNotice, setSkinNotice] = useState("");
  const isVi = lang === "vi";

  const skins = useMemo(() => getHeroSkinsForHero(hero), [hero]);
  const activeSkin = skins.find((s) => s.id === selectedSkinId && s.unlocked) || skins[0];
  const activeMap = useMemo(
    () => ARENA_MAP_LIST.find((m) => m.id === selectedMapId) || ARENA_MAP_LIST[0],
    [selectedMapId]
  );
  const activeMapName = activeMap?.name?.[lang] || activeMap?.name?.vi || "Classic";
  const heroShortName = (hero?.name || "").split("(")[0].trim();

  const handleSelectSkinCard = (skin) => {
    if (skin.comingSoon || !skin.unlocked) {
      R.playTabSwitch();
      setSkinNotice(
        isVi
          ? "Trang phục riêng của tướng này tạm thời chưa có!"
          : "Custom skins for this hero are not yet available!"
      );
      return;
    }
    R.playClick();
    setSkinNotice("");
    onSelectSkin?.(skin.id);
    setAttackTrigger((n) => n + 1);
  };

  return (
    <div className="screen lq-skin-select-screen" data-testid="skin-select-screen">
      {/* Header */}
      <header className="flex flex-wrap justify-between items-center border-b border-slate-800/90 pb-2 gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            className="btn-secondary min-h-[38px] text-xs px-3 shrink-0 whitespace-nowrap"
            onClick={() => {
              R.playModalClose();
              onBack();
            }}
          >
            ← {isVi ? "Đổi Tướng" : "Change Hero"}
          </button>
          <div className="min-w-0">
            <h2 className="font-title text-sm sm:text-base font-black text-white truncate">
              {isVi ? `KHU VỰC TRANG PHỤC · ${heroShortName.toUpperCase()}` : `SKINS · ${heroShortName.toUpperCase()}`}
            </h2>
            <div className="text-[10.5px] font-moba text-cyan-300 truncate">
              {activeMapName} · {hero?.role?.[lang]}
            </div>
          </div>
        </div>

        <div className="moba-utility-group shrink-0">
          <button
            type="button"
            className="moba-utility-btn text-amber-300 font-mono-numbers tabular-nums px-2.5"
            onClick={() => {
              R.playModalOpen();
              onOpenShop();
            }}
          >
            {isVi ? `Trang Bị (${coins.toLocaleString()} Xu)` : `Armory (${coins.toLocaleString()})`}
          </button>
          <button
            type="button"
            className="moba-utility-btn border-l border-slate-700/80 text-emerald-300 px-2.5"
            onClick={onToggleFullscreen}
            title={isFullscreen ? (isVi ? "Thu nhỏ màn hình" : "Exit fullscreen") : (isVi ? "Phóng to màn hình" : "Fullscreen")}
          >
            {isFullscreen ? "⤢" : "⛶"}
          </button>
        </div>
      </header>

      {/* Main Skin Pedestal (Left/Center) + Skin Selector & Enter Match CTA (Right) */}
      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-3 pt-2.5 overflow-y-auto">
        {/* Dramatic Hero Skin Pedestal */}
        <section className="lg:col-span-8 relative min-h-[240px] flex-1 rounded-2xl border border-amber-500/35 bg-[#060B18] overflow-hidden flex flex-col justify-between p-4">
          <div className="absolute inset-0">
            <HeroPreviewCanvas hero={hero} skinId={activeSkin.id} attackTrigger={attackTrigger} />
          </div>

          <div className="relative z-10 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#091224]/92 border border-amber-400/50 text-[10.5px] font-moba font-extrabold uppercase tracking-wider text-amber-300">
                  <span>{activeSkin.theme === "christmas" ? "❄" : "✦"}</span>
                  <span>{activeSkin.tier[lang] || activeSkin.tier.vi}</span>
                </div>
                {activeSkin.badge?.[lang] && (
                  <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-rose-950/85 border border-rose-400/50 text-[10.5px] font-moba font-extrabold text-rose-200">
                    {activeSkin.badge[lang]}
                  </div>
                )}
              </div>
              <h3 className="font-title text-2xl sm:text-3xl font-black text-white mt-1.5 leading-tight">
                {heroShortName}
              </h3>
              <p className="font-moba text-sm font-bold text-cyan-200 mt-0.5">
                {activeSkin.name[lang] || activeSkin.name.vi}
              </p>
              {activeSkin.weaponName?.[lang] && (
                <p className="text-[11px] font-moba text-amber-200/90 mt-0.5">
                  ⚔ {activeSkin.weaponName[lang]}
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  setAttackTrigger((n) => n + 1);
                  R.playHeroSkillPreview(hero.id, hero.skills?.length >= 4 ? "c4" : "c3");
                }}
                className="btn-secondary min-h-[36px] px-3 text-xs text-cyan-200 border-cyan-500/45 bg-[#091224]/92"
              >
                {isVi ? "Thử Chiêu Cuối" : "Ult SFX"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAttackTrigger((n) => n + 1);
                  R.playHeroSkillPreview(hero.id, "atk");
                }}
                className="btn-secondary min-h-[36px] px-3 text-xs text-amber-200 border-amber-500/45 bg-[#091224]/92"
              >
                {isVi ? "Thử Đánh" : "Test ATK"}
              </button>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-1.5 pointer-events-none">
            {["passive", "atk", ...(hero?.skills || []).map((sk) => sk.key)].map((skId) => (
              <SkillIcon key={skId} heroId={hero.id} skillId={skId} size={30} roundedClass="rounded-lg" />
            ))}
          </div>
        </section>

        {/* Skin Carousel & Match Confirmation */}
        <aside className="lg:col-span-4 hud-card flex flex-col justify-between gap-3 p-3.5 sm:p-4">
          <div className="space-y-3 overflow-y-auto pr-0.5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
              <h3 className="font-moba text-sm font-extrabold uppercase tracking-wider text-amber-300">
                {isVi ? "Chọn Trang Phục (Skin)" : "Select Hero Skin"}
              </h3>
              <span className="text-[11px] font-mono-numbers text-slate-400">
                {skins.filter((s) => s.unlocked).length}/{skins.length} {isVi ? "Khả dụng" : "Available"}
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {skins.map((skin) => {
                const isSelected = activeSkin.id === skin.id;
                const isComingSoon = skin.comingSoon || !skin.unlocked;
                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => handleSelectSkinCard(skin)}
                    aria-pressed={isSelected}
                    className={`w-full text-left rounded-xl p-3 border transition flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? "bg-gradient-to-br from-[#172546] to-[#0B1224] border-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.22)]"
                        : isComingSoon
                        ? "bg-slate-950/75 border-slate-800/80 text-slate-400 hover:border-slate-600"
                        : "bg-slate-900/90 border-slate-700 hover:border-amber-400/60"
                    }`}
                  >
                    <div
                      className="w-12 h-12 rounded-xl border shrink-0 flex items-center justify-center relative overflow-hidden"
                      style={{
                        borderColor: isSelected ? "#FBBF24" : "rgba(100,116,139,0.5)",
                        background: isComingSoon
                          ? "linear-gradient(135deg, #0F172A, #1E293B)"
                          : `radial-gradient(circle at 35% 30%, ${skin.accent}44, ${skin.swatch}33 55%, #070B14 100%)`,
                      }}
                    >
                      {isComingSoon ? (
                        <span className="text-lg">🔒</span>
                      ) : (
                        <div className="w-11 h-11">
                          <HeroPreviewCanvas hero={hero} skinId={skin.id} compact interactive={false} />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`font-moba text-xs sm:text-sm font-extrabold leading-snug ${
                            isSelected ? "text-amber-200" : isComingSoon ? "text-slate-300" : "text-white"
                          }`}
                        >
                          {skin.name[lang] || skin.name.vi}
                        </span>
                        {isSelected ? (
                          <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/60 text-[9.5px] font-moba font-black text-amber-200 shrink-0">
                            {isVi ? "ĐANG CHỌN" : "EQUIPPED"}
                          </span>
                        ) : isComingSoon ? (
                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[9.5px] font-moba font-bold text-slate-400 shrink-0">
                            {isVi ? "CHƯA MỞ" : "LOCKED"}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {skin.description[lang] || skin.description.vi}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {skinNotice && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-[11px] font-moba text-amber-200">
                {skinNotice}
              </div>
            )}

            {/* Pre-match Gear & Arena Summary */}
            <div className="rounded-xl border border-slate-800 bg-[#070B16]/90 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] font-moba text-slate-400">
                  {isVi ? "Chuẩn bị trước trận" : "Pre-Match Prep"}
                </div>
                <div className="text-xs font-moba font-bold text-slate-100 truncate mt-0.5">
                  {activeMapName} ·{" "}
                  <span className="font-mono-numbers text-amber-300">{equippedCount || 0}/6</span>{" "}
                  {isVi ? "trang bị" : "items"}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  R.playModalOpen();
                  onOpenShop();
                }}
                className="btn-secondary min-h-[34px] px-3 text-[11px] border-amber-500/45 text-amber-200 shrink-0"
              >
                {isVi ? "Trang Bị" : "Armory"}
              </button>
            </div>
          </div>

          {/* Final Enter Match Button */}
          <div className="pt-2 border-t border-slate-800 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                R.playModalClose();
                onBack();
              }}
              className="btn-secondary min-h-[48px] px-4 text-xs whitespace-nowrap shrink-0"
            >
              ← {strings.back}
            </button>
            <button
              type="button"
              data-start="true"
              data-testid="skin-enter-arena-btn"
              onClick={() => {
                R.playHeroLockIn();
                R.playMatchStart();
                onEnterArena(hero, activeSkin.id);
              }}
              className="btn-primary flex-1 min-h-[50px] text-sm sm:text-base tracking-wider whitespace-nowrap"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>
                {isVi ? `VÀO TRẬN · ${heroShortName.toUpperCase()}` : `ENTER MATCH · ${heroShortName.toUpperCase()}`}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
