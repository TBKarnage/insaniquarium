import React, { useEffect, useRef, useState } from 'react';
import { HowToPlayModal } from './components/HowToPlayModal';
import { FishBadge, PetBadge } from './components/PetPortrait';
import { PetSelectModal } from './components/PetSelectModal';
import { SettingsModal } from './components/SettingsModal';
import { TankView } from './components/TankView';
import { soundEngine } from './game/audio';
import { ALL_PET_IDS, TANK_THEMES } from './game/data';
import { createGameState, spawnFish, stepGame, TANK_HEIGHT, TANK_WIDTH } from './game/engine';
import { renderGame } from './game/renderer';
import type { GameMode, PetId } from './game/types';
import { navigateBackToHub } from './utils/hubNavigation';
import {
  createDefaultSave,
  loadSaveProfile,
  saveSaveProfile,
  type SaveProfile
} from './utils/storage';

type ActiveScreen =
  | { kind: 'menu' }
  | { kind: 'play'; mode: GameMode; tank: number; level: number; pets: PetId[] };

export const App: React.FC = () => {
  const [profile, setProfile] = useState<SaveProfile>(() => loadSaveProfile());
  const [screen, setScreen] = useState<ActiveScreen>({ kind: 'menu' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [pendingLaunch, setPendingLaunch] = useState<{
    mode: GameMode;
    tank: number;
    level: number;
  } | null>(null);
  const [selectedMenuTank, setSelectedMenuTank] = useState<number>(1);
  const [selectedMenuLevel, setSelectedMenuLevel] = useState<number>(1);
  const [toastMsg, setToastMsg] = useState<string>('');

  const menuCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    soundEngine.setEnabled(profile.settings.soundEnabled);
    saveSaveProfile(profile);
  }, [profile]);

  useEffect(() => {
    setSelectedMenuTank(profile.adventureTank);
    setSelectedMenuLevel(profile.adventureLevel);
  }, [profile.adventureTank, profile.adventureLevel]);

  // Live animated underwater aquarium backdrop on the Main Menu!
  useEffect(() => {
    if (screen.kind !== 'menu') return;
    const bgState = createGameState({
      mode: 'virtual',
      tank: selectedMenuTank,
      level: 1,
      selectedPets: [],
      virtualTank: {
        fish: [],
        pets: ['stinky', 'zorf', 'clyde', 'meryl'],
        backdrop: selectedMenuTank,
        bubbulator: true,
        alienAttractor: false,
        foodQuality: 1,
        foodMaxCount: 3
      }
    });
    bgState.bannerTimer = 0;
    spawnFish(bgState, 'guppy', { stage: 2, tint: '#ff9d00' });
    spawnFish(bgState, 'guppy', { stage: 3, tint: '#9333ea' });
    spawnFish(bgState, 'guppy', { stage: 1, starGuppy: true });
    spawnFish(bgState, 'carnivore', {});
    spawnFish(bgState, 'beetlemuncher', {});

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      stepGame(bgState, dt);
      const canvas = menuCanvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) renderGame(ctx, bgState);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [screen.kind, selectedMenuTank]);

  const unlockedPets: PetId[] = profile.settings.unlockAll
    ? ALL_PET_IDS
    : profile.unlockedPets;

  const isTankUnlocked = (t: number) =>
    profile.settings.unlockAll || t <= profile.highestTank;

  const requestStartMode = (mode: GameMode, tank: number, level: number) => {
    soundEngine.unlock();
    if (mode === 'virtual') {
      setScreen({ kind: 'play', mode: 'virtual', tank: profile.virtualTank.backdrop, level: 1, pets: profile.virtualTank.pets });
      return;
    }
    if (tank === 5) {
      const bossPets = unlockedPets.length > 0 ? unlockedPets.slice(0, 12) : (['stinky', 'niko', 'itchy', 'prego', 'zorf', 'wadsworth'] as PetId[]);
      setScreen({ kind: 'play', mode: 'adventure', tank: 5, level: 1, pets: bossPets });
      return;
    }
    if (unlockedPets.length === 0) {
      setScreen({ kind: 'play', mode, tank, level, pets: [] });
      return;
    }
    setPendingLaunch({ mode, tank, level });
  };

  const handleConfirmPets = (chosen: PetId[]) => {
    if (!pendingLaunch) return;
    setProfile((prev) => ({ ...prev, selectedPets: chosen }));
    setScreen({
      kind: 'play',
      mode: pendingLaunch.mode,
      tank: pendingLaunch.tank,
      level: pendingLaunch.level,
      pets: chosen
    });
    setPendingLaunch(null);
  };

  const handleLevelWon = (info: {
    tank: number;
    level: number;
    unlockedPet: PetId;
    shellsEarned: number;
    goBonus: boolean;
  }) => {
    const nextPets = profile.unlockedPets.includes(info.unlockedPet)
      ? profile.unlockedPets
      : [...profile.unlockedPets, info.unlockedPet];

    let nextTank = info.tank;
    let nextLevel = info.level + 1;
    let completed = profile.adventureCompleted;

    if (info.tank === 5) {
      completed = true;
      nextTank = 1;
      nextLevel = 1;
    } else if (nextLevel > 5) {
      nextTank = info.tank + 1;
      nextLevel = 1;
    }

    const highestScore = profile.highestTank * 10 + profile.highestLevel;
    const candidateScore = nextTank * 10 + nextLevel;

    const updated: SaveProfile = {
      ...profile,
      unlockedPets: nextPets,
      shells: profile.shells + info.shellsEarned,
      adventureTank: nextTank,
      adventureLevel: nextLevel,
      highestTank: candidateScore > highestScore ? nextTank : profile.highestTank,
      highestLevel: candidateScore > highestScore ? nextLevel : profile.highestLevel,
      adventureCompleted: completed
    };
    setProfile(updated);

    if (info.goBonus) {
      setScreen({
        kind: 'play',
        mode: 'bonus',
        tank: info.tank,
        level: 5,
        pets: updated.selectedPets.length > 0 ? updated.selectedPets : nextPets.slice(0, 3)
      });
    } else if (info.tank === 4 && info.level === 5) {
      setScreen({
        kind: 'play',
        mode: 'adventure',
        tank: 5,
        level: 1,
        pets: nextPets.slice(0, 12)
      });
    } else if (info.tank === 5) {
      setToastMsg('🏆 Congratulations! You defeated Dr. Cyrax and unlocked Presto!');
      setScreen({ kind: 'menu' });
    } else {
      setPendingLaunch({ mode: 'adventure', tank: nextTank, level: nextLevel });
      setScreen({ kind: 'menu' });
    }
  };

  const handleBonusDone = (shellsEarned: number) => {
    setProfile((prev) => ({ ...prev, shells: prev.shells + shellsEarned }));
    setToastMsg(`🐚 Bonus Round Complete! You collected ${shellsEarned} Shells!`);
    setScreen({ kind: 'menu' });
  };

  const handleTimeTrialDone = (tank: number, finalMoney: number, shellsEarned: number) => {
    setProfile((prev) => ({
      ...prev,
      shells: prev.shells + shellsEarned,
      bestTimeTrial: {
        ...prev.bestTimeTrial,
        [tank]: Math.max(prev.bestTimeTrial[tank] ?? 0, finalMoney)
      }
    }));
    setToastMsg(`⏱ Time Trial Complete! Earned $${finalMoney.toLocaleString()} (+${shellsEarned} Shells)!`);
    setScreen({ kind: 'menu' });
  };

  const handleResetAll = () => {
    const fresh = createDefaultSave();
    fresh.settings = { ...profile.settings };
    setProfile(fresh);
    setScreen({ kind: 'menu' });
  };

  if (screen.kind === 'play') {
    return (
      <>
        <TankView
          mode={screen.mode}
          tank={screen.tank}
          level={screen.level}
          selectedPets={screen.pets}
          profile={profile}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenHowTo={() => setHowToOpen(true)}
          modalPaused={settingsOpen || howToOpen}
          onExitToMenu={(shellsDelta = 0) => {
            if (shellsDelta > 0) {
              setProfile((prev) => ({ ...prev, shells: prev.shells + shellsDelta }));
            }
            setScreen({ kind: 'menu' });
          }}
          onLevelWon={handleLevelWon}
          onBonusDone={handleBonusDone}
          onTimeTrialDone={handleTimeTrialDone}
          onVirtualUpdateProfile={(next) => setProfile(next)}
          onToggleVacuum={() =>
            setProfile((prev) => ({
              ...prev,
              settings: { ...prev.settings, coinVacuum: !prev.settings.coinVacuum }
            }))
          }
        />
        {howToOpen && <HowToPlayModal onClose={() => setHowToOpen(false)} />}
        {settingsOpen && (
          <SettingsModal
            profile={profile}
            onUpdateProfile={setProfile}
            onResetAll={handleResetAll}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="app-shell">
      <canvas
        ref={menuCanvasRef}
        width={TANK_WIDTH}
        height={TANK_HEIGHT}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.42,
          pointerEvents: 'none'
        }}
      />

      <div className="menu-screen">
        <div className="menu-topbar">
          <button type="button" className="hud-btn" onClick={navigateBackToHub}>
            ← Hub
          </button>

          <div className="menu-shell-pill">
            <span>🐚 {profile.shells.toLocaleString()} Shells</span>
            <span style={{ opacity: 0.5 }}>|</span>
            <span>🐾 {unlockedPets.length}/24 Pets</span>
          </div>

          <div className="hud-group">
            <button
              type="button"
              className="hud-btn gold"
              onClick={() => setHowToOpen(true)}
              aria-label="How to Play"
            >
              ❓ How to Play
            </button>
            <button
              type="button"
              className="hud-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
            >
              ⚙ Settings
            </button>
          </div>
        </div>

        <div className="menu-hero">
          <h1 className="logo-title">INSANIQUARIUM!</h1>
          <div className="logo-sub">DELUXE EDITION • FEED FISH • HATCH PETS • ZAP ALIENS</div>

          {toastMsg && (
            <div
              className="panel-box"
              style={{
                width: '100%',
                marginBottom: 10,
                borderColor: '#fde047',
                background: 'rgba(12, 42, 82, 0.92)',
                fontWeight: 800,
                fontSize: 13
              }}
            >
              {toastMsg}
            </div>
          )}

          <div className="menu-modes-grid">
            <button
              type="button"
              className="mode-card-btn primary"
              onClick={() => requestStartMode('adventure', selectedMenuTank, selectedMenuLevel)}
            >
              <span className="mode-card-title">
                <FishBadge species="guppy" size={26} /> Adventure Mode —{' '}
                {selectedMenuTank === 5
                  ? 'Tank 5: Dr. Cyrax'
                  : `Tank ${selectedMenuTank}-${selectedMenuLevel}`}
              </span>
              <span className="mode-card-desc">
                {TANK_THEMES[selectedMenuTank]?.name} • Buy 3 Egg Pieces to hatch new pets!
              </span>
            </button>

            <button
              type="button"
              className="mode-card-btn teal"
              onClick={() => requestStartMode('virtual', profile.virtualTank.backdrop, 1)}
            >
              <span className="mode-card-title">🐚 Virtual Tank</span>
              <span className="mode-card-desc">
                Spend Shells on exotic fish, Bonus Pets (Brinkley, Stanley, Walter), & upgrades!
              </span>
            </button>

            <button
              type="button"
              className="mode-card-btn"
              onClick={() => requestStartMode('timetrial', Math.min(4, selectedMenuTank), 5)}
            >
              <span className="mode-card-title">⏱ Time Trial</span>
              <span className="mode-card-desc">
                5-minute cash rush on Tank {Math.min(4, selectedMenuTank)} — convert profits to Shells!
              </span>
            </button>

            <button
              type="button"
              className="mode-card-btn purple"
              onClick={() => requestStartMode('challenge', Math.min(4, selectedMenuTank), 5)}
            >
              <span className="mode-card-title">🔥 Challenge Mode</span>
              <span className="mode-card-desc">
                Escalating prices & fierce multi-alien waves on Tank {Math.min(4, selectedMenuTank)}!
              </span>
            </button>

            <button
              type="button"
              className="mode-card-btn"
              onClick={() => setEncyclopediaOpen(true)}
            >
              <span className="mode-card-title">
                <PetBadge petId="zorf" size={26} /> Hall of Pets ({unlockedPets.length}/24)
              </span>
              <span className="mode-card-desc">
                Inspect Stinky, Niko, Itchy, Prego, Zorf, Wadsworth, Amp, Gash, Angie, Presto & more!
              </span>
            </button>
          </div>

          {/* Quick Tank Selector Pills */}
          <div className="tank-jump-row" aria-label="Tank selector">
            {[1, 2, 3, 4, 5].map((t) => {
              const unlocked = isTankUnlocked(t);
              return (
                <button
                  key={t}
                  type="button"
                  disabled={!unlocked}
                  className={`tank-pill ${selectedMenuTank === t ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedMenuTank(t);
                    setSelectedMenuLevel(
                      t === profile.adventureTank ? profile.adventureLevel : 1
                    );
                  }}
                >
                  {unlocked ? (t === 5 ? '👾 Tank 5 Boss' : `Tank ${t}`) : `🔒 Tank ${t}`}
                </button>
              );
            })}
          </div>

          {selectedMenuTank <= 4 && (
            <div className="tank-jump-row" style={{ marginTop: 6 }} aria-label="Level selector">
              {[1, 2, 3, 4, 5].map((lvl) => {
                const unlocked =
                  profile.settings.unlockAll ||
                  selectedMenuTank < profile.highestTank ||
                  (selectedMenuTank === profile.highestTank && lvl <= profile.highestLevel);
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={!unlocked}
                    className={`tank-pill ${selectedMenuLevel === lvl ? 'active' : ''}`}
                    onClick={() => setSelectedMenuLevel(lvl)}
                  >
                    {selectedMenuTank}-{lvl}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ fontSize: 11.5, color: 'rgba(186,230,253,0.75)', zIndex: 5, textAlign: 'center', marginTop: 8 }}>
          Tap tank to drop food • Tap or hold &amp; swipe to vacuum coins/gems • Tap or hold aliens to zap!
        </div>
      </div>

      {pendingLaunch && (
        <PetSelectModal
          title="🐾 Choose Up To 3 Pets!"
          subtitle={`${TANK_THEMES[pendingLaunch.tank]?.name} (${pendingLaunch.mode.toUpperCase()})`}
          unlockedPets={unlockedPets}
          initialSelected={profile.selectedPets.length > 0 ? profile.selectedPets : unlockedPets.slice(0, 3)}
          maxSelect={3}
          onConfirm={handleConfirmPets}
          onClose={() => setPendingLaunch(null)}
        />
      )}

      {encyclopediaOpen && (
        <PetSelectModal
          title="🐾 Hall of Pets"
          subtitle="All 24 iconic Insaniquarium! Deluxe Pets"
          unlockedPets={unlockedPets}
          initialSelected={[]}
          maxSelect={0}
          encyclopediaOnly
          onClose={() => setEncyclopediaOpen(false)}
        />
      )}

      {howToOpen && <HowToPlayModal onClose={() => setHowToOpen(false)} />}

      {settingsOpen && (
        <SettingsModal
          profile={profile}
          onUpdateProfile={setProfile}
          onResetAll={handleResetAll}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
};
