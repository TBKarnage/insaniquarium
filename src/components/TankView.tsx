import React, { useEffect, useRef, useState } from 'react';
import {
  ALL_PET_IDS,
  getLevelConfig,
  PET_CATALOG,
  TANK_THEMES,
  type VirtualStoreItem
} from '../game/data';
import {
  applyCoinVacuum,
  buyShopAction,
  createGameState,
  getShopSlots,
  handleTankTap,
  morphPresto,
  spawnDrop,
  spawnFish,
  spawnPet,
  stepGame,
  stopCoinVacuum,
  TANK_HEIGHT,
  TANK_WIDTH
} from '../game/engine';
import { renderGame } from '../game/renderer';
import type { GameMode, GameState, PetId, ShopSlot } from '../game/types';
import { navigateBackToHub } from '../utils/hubNavigation';
import type { SaveProfile } from '../utils/storage';
import { FishBadge, ItemIcon, PetBadge, ShopActionIcon } from './PetPortrait';
import { VirtualStoreModal } from './VirtualStoreModal';

interface TankViewProps {
  mode: GameMode;
  tank: number;
  level: number;
  selectedPets: PetId[];
  profile: SaveProfile;
  onOpenSettings: () => void;
  onOpenHowTo: () => void;
  modalPaused?: boolean;
  onExitToMenu: (shellsDelta?: number) => void;
  onLevelWon: (info: { tank: number; level: number; unlockedPet: PetId; shellsEarned: number; goBonus: boolean }) => void;
  onBonusDone: (shellsEarned: number) => void;
  onTimeTrialDone: (tank: number, finalMoney: number, shellsEarned: number) => void;
  onVirtualUpdateProfile: (next: SaveProfile) => void;
  onToggleVacuum: () => void;
}

interface HudSnapshot {
  money: number;
  shellsEarned: number;
  slots: ShopSlot[];
  status: GameState['status'];
  loseReason?: string;
  paused: boolean;
  modeTimer: number;
  prestoPickerOpen: boolean;
  fishCount: number;
  alienCount: number;
  eggPieces: number;
}

export const TankView: React.FC<TankViewProps> = ({
  mode,
  tank,
  level,
  selectedPets,
  profile,
  onOpenSettings,
  onOpenHowTo,
  modalPaused = false,
  onExitToMenu,
  onLevelWon,
  onBonusDone,
  onTimeTrialDone,
  onVirtualUpdateProfile,
  onToggleVacuum
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const isPointerDownRef = useRef(false);
  const pointerDownTimeRef = useRef(0);
  const pointerDownPosRef = useRef<{ x: number; y: number }>({ x: 480, y: 300 });
  const pointerDraggedRef = useRef(false);
  const lastFireTimeRef = useRef(0);
  const pointerPosRef = useRef<{ x: number; y: number }>({ x: 480, y: 300 });
  const coinVacuumRef = useRef(profile.settings.coinVacuum);
  const reportedEndRef = useRef(false);
  const [storeOpen, setStoreOpen] = useState(false);

  useEffect(() => {
    coinVacuumRef.current = profile.settings.coinVacuum;
    if (!profile.settings.coinVacuum && stateRef.current) {
      stopCoinVacuum(stateRef.current);
    }
  }, [profile.settings.coinVacuum]);

  const [hud, setHud] = useState<HudSnapshot>({
    money: 200,
    shellsEarned: 0,
    slots: [],
    status: 'playing',
    paused: false,
    modeTimer: 0,
    prestoPickerOpen: false,
    fishCount: 2,
    alienCount: 0,
    eggPieces: 0
  });

  // Initialize simulation state whenever tank/level/mode changes
  useEffect(() => {
    reportedEndRef.current = false;
    const gs = createGameState({
      mode,
      tank,
      level,
      selectedPets,
      virtualTank: profile.virtualTank,
      initialShells: profile.shells
    });
    stateRef.current = gs;
    setHud({
      money: gs.money,
      shellsEarned: gs.shellsEarned,
      slots: getShopSlots(gs),
      status: gs.status,
      loseReason: gs.loseReason,
      paused: gs.paused,
      modeTimer: gs.modeTimer,
      prestoPickerOpen: gs.prestoPickerOpen,
      fishCount: gs.fish.filter((f) => f.alive).length,
      alienCount: gs.aliens.length,
      eggPieces: gs.eggPieces
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tank, level]);

  // 60 FPS animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const gs = stateRef.current;
      const canvas = canvasRef.current;

      if (gs && canvas) {
        const pointerHeldMs = now - pointerDownTimeRef.current;
        const shouldRapidFire =
          isPointerDownRef.current && gs.aliens.length > 0 && now - lastFireTimeRef.current > 110;

        // Hold-to-rapid-fire lasers against aliens on iPad/touch/mouse!
        if (shouldRapidFire) {
          lastFireTimeRef.current = now;
          handleTankTap(gs, pointerPosRef.current.x, pointerPosRef.current.y, {
            coinVacuum: coinVacuumRef.current
          });
        }

        // Hold-and-swipe (or press-and-hold) Coin & Gem Vacuum!
        if (
          !storeOpen &&
          !modalPaused &&
          isPointerDownRef.current &&
          coinVacuumRef.current &&
          (pointerDraggedRef.current || pointerHeldMs >= 160)
        ) {
          applyCoinVacuum(gs, pointerPosRef.current.x, pointerPosRef.current.y, dt);
        } else {
          stopCoinVacuum(gs);
        }

        if (!storeOpen && !modalPaused) {
          stepGame(gs, dt);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGame(ctx, gs);
        }

        hudTimer += dt;
        if (hudTimer >= 0.08 || gs.status !== 'playing') {
          hudTimer = 0;
          setHud({
            money: gs.money,
            shellsEarned: gs.shellsEarned,
            slots: getShopSlots(gs),
            status: gs.status,
            loseReason: gs.loseReason,
            paused: gs.paused,
            modeTimer: gs.modeTimer,
            prestoPickerOpen: gs.prestoPickerOpen,
            fishCount: gs.fish.filter((f) => f.alive).length,
            alienCount: gs.aliens.length,
            eggPieces: gs.eggPieces
          });
        }

        if (gs.status !== 'playing' && !reportedEndRef.current) {
          reportedEndRef.current = true;
          if (gs.status === 'bonus_done') {
            onBonusDone(gs.shellsEarned);
          } else if (gs.status === 'timetrial_done') {
            onTimeTrialDone(gs.tank, gs.money, gs.shellsEarned);
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [storeOpen, modalPaused, onBonusDone, onTimeTrialDone]);

  const toTankCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 480, y: 300 };
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * TANK_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * TANK_HEIGHT;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pos = toTankCoords(e);
    pointerPosRef.current = pos;
    pointerDownPosRef.current = pos;
    pointerDownTimeRef.current = performance.now();
    pointerDraggedRef.current = false;
    isPointerDownRef.current = true;
    lastFireTimeRef.current = performance.now();
    if (stateRef.current) {
      handleTankTap(stateRef.current, pos.x, pos.y, {
        coinVacuum: coinVacuumRef.current
      });
      setHud((prev) => ({
        ...prev,
        money: stateRef.current?.money ?? prev.money,
        shellsEarned: stateRef.current?.shellsEarned ?? prev.shellsEarned,
        prestoPickerOpen: stateRef.current?.prestoPickerOpen ?? false
      }));
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    const pos = toTankCoords(e);
    pointerPosRef.current = pos;
    if (!pointerDraggedRef.current) {
      const moved = Math.hypot(
        pos.x - pointerDownPosRef.current.x,
        pos.y - pointerDownPosRef.current.y
      );
      if (moved > 10) {
        pointerDraggedRef.current = true;
      }
    }
  };

  const handlePointerUp = () => {
    isPointerDownRef.current = false;
    pointerDraggedRef.current = false;
    if (stateRef.current) {
      stopCoinVacuum(stateRef.current);
    }
  };

  const handleSlotBuy = (slot: ShopSlot) => {
    const gs = stateRef.current;
    if (!gs) return;
    const ttPets = profile.settings.unlockAll ? ALL_PET_IDS : profile.unlockedPets;
    buyShopAction(gs, slot.action, ttPets);
    setHud((prev) => ({
      ...prev,
      money: gs.money,
      slots: getShopSlots(gs),
      status: gs.status,
      eggPieces: gs.eggPieces
    }));
  };

  const togglePause = () => {
    if (!stateRef.current) return;
    stateRef.current.paused = !stateRef.current.paused;
    setHud((prev) => ({ ...prev, paused: stateRef.current?.paused ?? false }));
  };

  const handleRetry = () => {
    reportedEndRef.current = false;
    const gs = createGameState({
      mode,
      tank,
      level,
      selectedPets,
      virtualTank: profile.virtualTank,
      initialShells: profile.shells
    });
    stateRef.current = gs;
    setHud({
      money: gs.money,
      shellsEarned: gs.shellsEarned,
      slots: getShopSlots(gs),
      status: gs.status,
      paused: false,
      modeTimer: gs.modeTimer,
      prestoPickerOpen: false,
      fishCount: gs.fish.filter((f) => f.alive).length,
      alienCount: gs.aliens.length,
      eggPieces: 0
    });
  };

  // Virtual Tank Store purchases
  const handleVirtualBuy = (item: VirtualStoreItem) => {
    const gs = stateRef.current;
    if (!gs || gs.money < item.cost) return;
    gs.money -= item.cost;

    const nextProfile: SaveProfile = {
      ...profile,
      shells: gs.money,
      unlockedPets: [...profile.unlockedPets],
      virtualTank: {
        ...profile.virtualTank,
        fish: [...profile.virtualTank.fish],
        pets: [...profile.virtualTank.pets]
      }
    };

    if (item.kind === 'fish' && item.species) {
      const rec = {
        id: `vt_${Date.now()}`,
        species: item.species,
        name: item.label.split(' ')[0],
        tint: item.tint ?? '#ff9d00',
        stage: item.species === 'guppy' ? 1 : 0
      };
      nextProfile.virtualTank.fish.push(rec);
      spawnFish(gs, rec.species, { tint: rec.tint, name: rec.name, stage: rec.stage, virtualRecordId: rec.id });
    } else if (item.kind === 'pet' && item.petId) {
      if (!nextProfile.unlockedPets.includes(item.petId)) {
        nextProfile.unlockedPets.push(item.petId);
      }
      if (
        !nextProfile.virtualTank.pets.includes(item.petId) &&
        nextProfile.virtualTank.pets.length < nextProfile.virtualTank.maxPets
      ) {
        nextProfile.virtualTank.pets.push(item.petId);
        spawnPet(gs, item.petId, gs.pets.length);
      }
    } else if (item.kind === 'backdrop' && item.backdropId) {
      nextProfile.virtualTank.backdrop = item.backdropId;
      gs.tank = item.backdropId;
    } else if (item.kind === 'upgrade') {
      if (item.upgradeKey === 'pet_slot') {
        nextProfile.virtualTank.maxPets = Math.min(11, nextProfile.virtualTank.maxPets + 1);
      } else if (item.upgradeKey === 'bubbulator') {
        nextProfile.virtualTank.bubbulator = true;
        gs.bubbulator = true;
      } else if (item.upgradeKey === 'alien_attractor') {
        nextProfile.virtualTank.alienAttractor = true;
        gs.alienAttractor = true;
        gs.nextAlienTimer = 14;
      } else if (item.upgradeKey === 'food_quality') {
        nextProfile.virtualTank.foodQuality = Math.min(3, nextProfile.virtualTank.foodQuality + 1);
        gs.foodQuality = nextProfile.virtualTank.foodQuality;
      } else if (item.upgradeKey === 'food_count') {
        nextProfile.virtualTank.foodMaxCount = Math.min(10, nextProfile.virtualTank.foodMaxCount + 1);
        gs.foodMaxCount = nextProfile.virtualTank.foodMaxCount;
      }
    }

    onVirtualUpdateProfile(nextProfile);
    setHud((prev) => ({ ...prev, money: gs.money }));
  };

  const handleToggleVirtualPet = (petId: PetId) => {
    const gs = stateRef.current;
    if (!gs) return;
    const exists = profile.virtualTank.pets.includes(petId);
    let nextPets: PetId[];
    if (exists) {
      nextPets = profile.virtualTank.pets.filter((p) => p !== petId);
      gs.pets = gs.pets.filter((p) => p.petId !== petId);
    } else {
      if (profile.virtualTank.pets.length >= profile.virtualTank.maxPets) return;
      nextPets = [...profile.virtualTank.pets, petId];
      spawnPet(gs, petId, gs.pets.length);
    }
    onVirtualUpdateProfile({
      ...profile,
      shells: gs.money,
      virtualTank: { ...profile.virtualTank, pets: nextPets }
    });
  };

  const handleVirtualExoticFeed = (kind: 'guppy' | 'star' | 'beetle' | 'carnivore') => {
    const gs = stateRef.current;
    if (!gs) return;
    if (kind === 'guppy') spawnFish(gs, 'guppy', { y: 72, stage: 0 });
    else if (kind === 'carnivore') spawnFish(gs, 'carnivore', { y: 80 });
    else if (kind === 'star') spawnDrop(gs, 'star', 160 + Math.random() * 640, 72, { edibleOnly: true });
    else if (kind === 'beetle') spawnDrop(gs, 'beetle', 160 + Math.random() * 640, TANK_HEIGHT - 80, { edibleOnly: true, vy: -58 });
  };

  const cfg = getLevelConfig(tank, level);
  const unlockedPetMeta = PET_CATALOG[cfg.unlockPet];
  const formatClock = (sec: number) => {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  };

  const exitWithVirtualSave = () => {
    if (mode === 'virtual' && stateRef.current) {
      onVirtualUpdateProfile({ ...profile, shells: stateRef.current.money });
    }
    onExitToMenu(mode === 'virtual' ? 0 : stateRef.current?.shellsEarned ?? 0);
  };

  return (
    <div className="app-shell">
      {/* AUTHENTIC POPCAP METALLIC TOP HUD BAR */}
      <header className="top-hud">
        <div className="hud-group hud-left">
          <button
            type="button"
            className="hud-btn"
            onClick={navigateBackToHub}
            title="Return to Games Hub"
          >
            ← Hub
          </button>

          <button type="button" className="hud-btn" onClick={exitWithVirtualSave}>
            Menu
          </button>
        </div>

        {mode === 'virtual' ? (
          <div className="shop-strip">
            <button type="button" className="hud-btn gold" onClick={() => setStoreOpen(true)}>
              🛒 Store
            </button>
            <button type="button" className="hud-btn" onClick={() => handleVirtualExoticFeed('guppy')}>
              <FishBadge species="guppy" size={18} /> +Guppy
            </button>
            <button type="button" className="hud-btn" onClick={() => handleVirtualExoticFeed('star')}>
              <ItemIcon kind="star" size={16} alt="Star" /> +Star
            </button>
            <button type="button" className="hud-btn" onClick={() => handleVirtualExoticFeed('beetle')}>
              <ItemIcon kind="beetle" size={16} alt="Beetle" /> +Beetle
            </button>
            <button type="button" className="hud-btn" onClick={() => handleVirtualExoticFeed('carnivore')}>
              <FishBadge species="carnivore" size={18} /> +Carnivore
            </button>
          </div>
        ) : mode === 'bonus' ? (
          <div className="shop-strip shop-banner" style={{ color: '#fde047' }}>
            🐚 BONUS SHELL ROUND — ⏱ {formatClock(hud.modeTimer)} — +{hud.shellsEarned} Shells
          </div>
        ) : tank === 5 ? (
          <div className="shop-strip shop-banner" style={{ color: '#fda4af' }}>
            👾 FINAL BOSS: DR. CYRAX — Tap rapidly to blast Cyrax &amp; Mini-Sylvesters!
          </div>
        ) : (
          <div className="shop-strip" aria-label="Tank Shop">
            {hud.slots.map((slot) => {
              const affordable = !slot.locked && !slot.maxed && hud.money >= slot.cost;
              return (
                <button
                  key={slot.action}
                  type="button"
                  disabled={slot.locked || slot.maxed}
                  className={`shop-slot ${affordable ? 'affordable' : ''} ${slot.locked ? 'locked' : ''} ${
                    slot.maxed ? 'maxed' : ''
                  }`}
                  onClick={() => handleSlotBuy(slot)}
                  title={`${slot.label} ($${slot.cost})`}
                >
                  {slot.badge && <span className="shop-slot-badge">{slot.badge}</span>}
                  <span className="shop-slot-icon">
                    <ShopActionIcon action={slot.action} size={20} label={slot.label} />
                  </span>
                  <span className="shop-slot-label">{slot.shortLabel}</span>
                  <span className="shop-slot-price">
                    {slot.maxed ? 'MAX' : slot.locked ? 'LOCKED' : `$${slot.cost}`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="hud-group hud-right">
          <div className="money-box" aria-label="Money Counter">
            <span className="money-val">
              {mode === 'virtual' ? `🐚 ${hud.money.toLocaleString()}` : `$${hud.money.toLocaleString()}`}
            </span>
            <span className="money-sub">
              {mode === 'timetrial'
                ? `⏱ ${formatClock(hud.modeTimer)}`
                : mode === 'challenge'
                ? `CHALLENGE T${tank}`
                : mode === 'virtual'
                ? 'VIRTUAL TANK'
                : tank === 5
                ? 'TANK 5 BOSS'
                : `TANK ${tank}-${level}`}
            </span>
          </div>

          <button
            type="button"
            className={`hud-btn hud-icon-btn ${profile.settings.coinVacuum ? 'gold' : ''}`}
            onClick={onToggleVacuum}
            aria-label={profile.settings.coinVacuum ? 'Coin Vacuum ON' : 'Coin Vacuum OFF'}
            aria-pressed={profile.settings.coinVacuum}
            title={
              profile.settings.coinVacuum
                ? 'Coin & Gem Vacuum: ON (Hold & swipe to magnet-collect!)'
                : 'Coin & Gem Vacuum: OFF (Tap to turn on)'
            }
          >
            🧲
          </button>

          <button type="button" className="hud-btn hud-icon-btn" onClick={togglePause} title="Pause">
            {hud.paused ? '▶' : '⏸'}
          </button>

          <button
            type="button"
            className="hud-btn hud-icon-btn"
            onClick={onOpenHowTo}
            aria-label="How to Play"
            title="How to Play"
          >
            ❓
          </button>

          <button
            type="button"
            className="hud-btn hud-icon-btn"
            onClick={onOpenSettings}
            aria-label="Settings"
            title="Settings"
          >
            ⚙
          </button>
        </div>
      </header>

      {/* LIVE UNDERWATER AQUARIUM CANVAS */}
      <main className="tank-stage">
        <canvas
          ref={canvasRef}
          width={TANK_WIDTH}
          height={TANK_HEIGHT}
          className="tank-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />

        {/* Pause Overlay */}
        {hud.paused && hud.status === 'playing' && (
          <div className="modal-backdrop">
            <div className="modal-card" style={{ maxWidth: 360 }}>
              <div className="modal-header">
                <h2 className="modal-title">⏸ Paused</h2>
              </div>
              <div className="modal-body" style={{ textAlign: 'center' }}>
                <div style={{ fontWeight: 800 }}>
                  {TANK_THEMES[tank]?.name ?? `Tank ${tank}`}
                </div>
                <button type="button" className="hud-btn gold" style={{ padding: 12, fontSize: 15 }} onClick={togglePause}>
                  ▶ Resume Tank
                </button>
                <button type="button" className="hud-btn" style={{ padding: 10 }} onClick={exitWithVirtualSave}>
                  🏠 Back to Main Menu
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Presto Shapeshift Picker */}
        {hud.prestoPickerOpen && stateRef.current && (
          <div className="modal-backdrop">
            <div className="modal-card" style={{ maxWidth: 520 }}>
              <div className="modal-header">
                <h2 className="modal-title">🧙 Morph Presto Into Any Pet!</h2>
                <button
                  type="button"
                  className="hud-btn"
                  onClick={() => {
                    if (stateRef.current) stateRef.current.prestoPickerOpen = false;
                    setHud((p) => ({ ...p, prestoPickerOpen: false }));
                  }}
                >
                  ✕
                </button>
              </div>
              <div className="modal-body">
                <div className="pet-grid">
                  {(profile.settings.unlockAll ? ALL_PET_IDS : profile.unlockedPets)
                    .filter((id) => id !== 'presto')
                    .map((pid) => (
                      <button
                        key={pid}
                        type="button"
                        className="pet-card"
                        onClick={() => {
                          if (stateRef.current) morphPresto(stateRef.current, pid);
                          setHud((p) => ({ ...p, prestoPickerOpen: false }));
                        }}
                      >
                        <PetBadge petId={pid} size={42} />
                        <div style={{ fontWeight: 900, fontSize: 12, marginTop: 4 }}>
                          {PET_CATALOG[pid].name}
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY / EGG HATCH CELEBRATION MODAL */}
        {hud.status === 'won' && (
          <div className="modal-backdrop">
            <div className="modal-card" style={{ maxWidth: 460 }}>
              <div className="modal-header">
                <h2 className="modal-title">
                  {tank === 5 ? '🏆 DR. CYRAX DEFEATED!' : '🥚 EGG HATCHED!'}
                </h2>
              </div>
              <div className="modal-body" style={{ alignItems: 'center', textAlign: 'center' }}>
                <PetBadge petId={cfg.unlockPet} size={82} />
                <div style={{ fontSize: 22, fontWeight: 900, color: '#fde047' }}>
                  {unlockedPetMeta.name} the {unlockedPetMeta.species}!
                </div>
                <div className="panel-box" style={{ fontSize: 13.5 }}>
                  {unlockedPetMeta.description}
                </div>
                {mode === 'adventure' && (
                  <div style={{ fontSize: 13, color: '#a5f3fc', fontWeight: 800 }}>
                    +{tank === 5 ? 5000 : tank * 200} Bonus Shells Earned!
                  </div>
                )}
                <button
                  type="button"
                  className="hud-btn gold"
                  style={{ fontSize: 15, padding: '10px 22px' }}
                  onClick={() =>
                    onLevelWon({
                      tank,
                      level,
                      unlockedPet: cfg.unlockPet,
                      shellsEarned: (stateRef.current?.shellsEarned ?? 0) + (tank === 5 ? 5000 : tank * 200),
                      goBonus: mode === 'adventure' && level === 5 && tank <= 3
                    })
                  }
                >
                  {mode === 'adventure' && level === 5 && tank <= 3
                    ? '🐚 Play Bonus Shell Round!'
                    : tank === 4 && level === 5 && mode === 'adventure'
                    ? '👾 Face Dr. Cyrax (Tank 5)!'
                    : '➡ Continue Adventure'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER MODAL */}
        {hud.status === 'lost' && (
          <div className="modal-backdrop">
            <div className="modal-card" style={{ maxWidth: 420 }}>
              <div className="modal-header">
                <h2 className="modal-title">💀 Game Over</h2>
              </div>
              <div className="modal-body" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>
                  {hud.loseReason ?? 'Oops! All of your fish have died!'}
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                  <button type="button" className="hud-btn gold" style={{ padding: '10px 18px' }} onClick={handleRetry}>
                    🔄 Try Again
                  </button>
                  <button type="button" className="hud-btn" style={{ padding: '10px 18px' }} onClick={exitWithVirtualSave}>
                    🏠 Main Menu
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {storeOpen && stateRef.current && (
        <VirtualStoreModal
          profile={profile}
          shells={stateRef.current.money}
          onBuyItem={handleVirtualBuy}
          onToggleVirtualPet={handleToggleVirtualPet}
          onClose={() => setStoreOpen(false)}
        />
      )}
    </div>
  );
};
