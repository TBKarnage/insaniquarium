import { soundEngine } from './audio';
import { ALIEN_STATS, getLevelConfig } from './data';
import type {
  AlienEntity,
  AlienKind,
  DropEntity,
  DropKind,
  FishEntity,
  FishSpecies,
  FoodKind,
  GameMode,
  GameState,
  PetEntity,
  PetId,
  ShopActionId,
  ShopSlot
} from './types';
import type { VirtualTankFishRecord } from '../utils/storage';

export const TANK_WIDTH = 960;
export const TANK_HEIGHT = 600;
const TOP_MARGIN = 46;
const FLOOR_Y = TANK_HEIGHT - 56;

function uid(state: GameState, prefix: string): string {
  state.nextId += 1;
  return `${prefix}_${state.nextId}`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function getEffectivePetIds(state: GameState): PetId[] {
  return state.pets.filter((p) => p.alive).map((p) => p.activeForm);
}

export function hasActivePet(state: GameState, petId: PetId): boolean {
  return state.pets.some((p) => p.alive && p.activeForm === petId);
}

export function spawnFish(
  state: GameState,
  species: FishSpecies,
  opts?: { x?: number; y?: number; stage?: number; starGuppy?: boolean; tint?: string; name?: string; virtualRecordId?: string }
): FishEntity {
  const x = opts?.x ?? 140 + Math.random() * (state.width - 280);
  const defaultY =
    species === 'starcatcher' || species === 'guppycruncher'
      ? FLOOR_Y - 12
      : TOP_MARGIN + 60 + Math.random() * (state.height - 230);
  const y = opts?.y ?? defaultY;
  const fish: FishEntity = {
    id: uid(state, 'fish'),
    species,
    x,
    y,
    vx: (Math.random() < 0.5 ? -1 : 1) * (42 + Math.random() * 25),
    vy: (Math.random() - 0.5) * 20,
    facing: Math.random() < 0.5 ? 1 : -1,
    stage: opts?.stage ?? 0,
    starGuppy: opts?.starGuppy ?? false,
    hunger: 15,
    mealsEaten: (opts?.stage ?? 0) * 3,
    dropTimer: 5 + Math.random() * 4,
    breedTimer: 12,
    alive: true,
    deathTimer: 0,
    shelteredByWadsworth: false,
    swimPhase: Math.random() * Math.PI * 2,
    chompTimer: 0,
    tint: opts?.tint,
    name: opts?.name,
    virtualRecordId: opts?.virtualRecordId
  };
  state.fish.push(fish);
  return fish;
}

export function spawnPet(state: GameState, petId: PetId, index: number): PetEntity {
  const isFloor =
    petId === 'stinky' || petId === 'niko' || petId === 'rufus' || petId === 'rhubarb';
  const x =
    petId === 'niko'
      ? 120
      : 160 + ((index * 137) % Math.max(200, state.width - 320));
  const y = isFloor ? FLOOR_Y - 6 : TOP_MARGIN + 90 + ((index * 83) % 280);
  const pet: PetEntity = {
    id: uid(state, 'pet'),
    petId,
    activeForm: petId,
    x,
    y,
    vx: (Math.random() < 0.5 ? -1 : 1) * 45,
    vy: 0,
    facing: 1,
    actionTimer: 4 + (index % 4),
    phase: Math.random() * Math.PI * 2,
    state: 'idle',
    chargeCount: 0,
    hp: 30,
    maxHp: 30,
    alive: true,
    morphCooldown: 0,
    punchTimer: 0
  };
  state.pets.push(pet);
  return pet;
}

export function spawnDrop(
  state: GameState,
  kind: DropKind,
  x: number,
  y: number,
  opts?: { edibleOnly?: boolean; vy?: number }
): DropEntity {
  const valueMap: Record<DropKind, { value: number; isShell: boolean }> = {
    silver: { value: 15, isShell: false },
    gold: { value: 35, isShell: false },
    star: { value: 40, isShell: false },
    beetle: { value: 150, isShell: false },
    bomb: { value: 150, isShell: false },
    diamond: { value: 200, isShell: false },
    niko_pearl: { value: 250, isShell: false },
    pearl: { value: 500, isShell: false },
    chest: { value: 2000, isShell: false },
    snot: { value: 1, isShell: false },
    shell_silver: { value: 5, isShell: true },
    shell_gold: { value: 10, isShell: true },
    shell_star: { value: 20, isShell: true },
    shell_diamond: { value: 40, isShell: true },
    shell_pearl: { value: 100, isShell: true },
    shell_chest: { value: 200, isShell: true }
  };

  let finalKind = kind;
  if (state.mode === 'virtual' && !opts?.edibleOnly) {
    if (kind === 'silver') finalKind = 'shell_silver';
    else if (kind === 'gold') finalKind = 'shell_gold';
    else if (kind === 'diamond') finalKind = 'shell_diamond';
    else if (kind === 'pearl' || kind === 'niko_pearl') finalKind = 'shell_pearl';
    else if (kind === 'chest') finalKind = 'shell_chest';
  }

  const meta = valueMap[finalKind];
  const drop: DropEntity = {
    id: uid(state, 'drop'),
    kind: finalKind,
    value: meta.value,
    isShell: meta.isShell,
    x: clamp(x, 36, state.width - 36),
    y: clamp(y, TOP_MARGIN + 10, FLOOR_Y),
    vx: (Math.random() - 0.5) * 18,
    vy: opts?.vy ?? (finalKind === 'beetle' ? -56 : 52),
    life: 0,
    maxLife: finalKind === 'bomb' ? 8 : 13,
    phase: Math.random() * Math.PI * 2,
    edibleOnly: opts?.edibleOnly
  };
  state.drops.push(drop);
  return drop;
}

export function addFloatingText(
  state: GameState,
  text: string,
  x: number,
  y: number,
  color = '#ffe066',
  scale = 1
): void {
  state.floatingTexts.push({
    id: uid(state, 'txt'),
    text,
    x,
    y,
    color,
    life: 0,
    maxLife: 1.15,
    scale
  });
}

export function spawnBurst(
  state: GameState,
  x: number,
  y: number,
  color: string,
  count = 12,
  kind: 'bubble' | 'spark' | 'ring' | 'note' | 'bolt' | 'confetti' = 'spark'
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 35 + Math.random() * 115;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 3 + Math.random() * 5,
      color,
      life: 0,
      maxLife: 0.45 + Math.random() * 0.45,
      kind
    });
  }
}

export function createGameState(opts: {
  mode: GameMode;
  tank: number;
  level: number;
  selectedPets: PetId[];
  virtualTank?: {
    fish: VirtualTankFishRecord[];
    pets: PetId[];
    backdrop: number;
    bubbulator: boolean;
    alienAttractor: boolean;
    foodQuality: number;
    foodMaxCount: number;
  };
  initialShells?: number;
}): GameState {
  const cfg = getLevelConfig(opts.tank, opts.level);
  const startMoney =
    opts.mode === 'virtual'
      ? opts.initialShells ?? 250
      : opts.mode === 'bonus'
      ? 0
      : opts.tank === 4
      ? 400
      : 200;

  const state: GameState = {
    mode: opts.mode,
    tank: opts.mode === 'virtual' ? opts.virtualTank?.backdrop ?? 1 : opts.tank,
    level: opts.level,
    width: TANK_WIDTH,
    height: TANK_HEIGHT,
    time: 0,
    money: startMoney,
    shellsEarned: 0,
    foodQuality: opts.mode === 'virtual' ? opts.virtualTank?.foodQuality ?? 1 : 1,
    foodMaxCount: opts.mode === 'virtual' ? opts.virtualTank?.foodMaxCount ?? 3 : 1,
    laserLevel: opts.tank === 5 ? 10 : 1,
    eggPieces: 0,
    eggPrice: opts.mode === 'timetrial' ? 250 : cfg.eggPrice,
    hasBoughtRequiredFish:
      opts.mode !== 'adventure' ||
      (opts.tank === 1 && opts.level < 3) ||
      (opts.tank === 2 && opts.level < 2) ||
      (opts.tank === 3 && opts.level < 2) ||
      opts.tank === 5,
    fish: [],
    pets: [],
    aliens: [],
    projectiles: [],
    foods: [],
    drops: [],
    lasers: [],
    particles: [],
    floatingTexts: [],
    alienWarningTimer: 0,
    nextAlienTimer:
      opts.mode === 'bonus'
        ? 999
        : opts.mode === 'virtual'
        ? opts.virtualTank?.alienAttractor
          ? 38
          : 999
        : opts.tank === 5
        ? 3
        : cfg.aliens.length > 0
        ? Math.max(24, cfg.alienInterval - 6)
        : 999,
    alienSpawnX: TANK_WIDTH * 0.5,
    alienSpawnY: TANK_HEIGHT * 0.4,
    nextAlienPreview: cfg.aliens[0] ?? 'sylvester',
    alienWavesSurvived: 0,
    challengePriceBump: 1,
    modeTimer: opts.mode === 'timetrial' ? 300 : opts.mode === 'bonus' ? 30 : 0,
    paused: false,
    status: 'playing',
    bannerText:
      opts.mode === 'bonus'
        ? 'BONUS SHELL ROUND! Tap falling shells as fast as you can for 30 seconds!'
        : opts.mode === 'timetrial'
        ? 'TIME TRIAL! Earn as much cash as possible in 5 minutes — cash converts into Shells!'
        : opts.mode === 'challenge'
        ? 'CHALLENGE MODE! Prices rise over time and alien waves grow fiercer!'
        : opts.mode === 'virtual'
        ? 'VIRTUAL TANK! Care for your permanent fish & pets and collect Shells!'
        : cfg.startsWithMessage,
    bannerTimer: 6.5,
    screenShake: 0,
    bubbulator: opts.mode === 'virtual' ? opts.virtualTank?.bubbulator ?? false : false,
    alienAttractor: opts.mode === 'virtual' ? opts.virtualTank?.alienAttractor ?? false : false,
    prestoPickerOpen: false,
    vacuumActive: false,
    vacuumX: TANK_WIDTH * 0.5,
    vacuumY: TANK_HEIGHT * 0.5,
    nextId: 1
  };

  if (opts.mode === 'virtual' && opts.virtualTank) {
    opts.virtualTank.fish.forEach((f) => {
      spawnFish(state, f.species, {
        stage: f.stage,
        starGuppy: f.starGuppy,
        tint: f.tint,
        name: f.name,
        virtualRecordId: f.id
      });
    });
    opts.virtualTank.pets.forEach((p, idx) => spawnPet(state, p, idx));
  } else if (opts.mode === 'bonus') {
    opts.selectedPets.forEach((p, idx) => spawnPet(state, p, idx));
  } else if (opts.tank === 5) {
    const bossPets = opts.selectedPets.length > 0 ? opts.selectedPets : (['stinky', 'niko', 'itchy', 'prego', 'zorf', 'wadsworth'] as PetId[]);
    bossPets.forEach((p, idx) => spawnPet(state, p, idx));
    spawnAlien(state, 'cyrax', state.width * 0.5, 165);
  } else {
    // Classic starting fish
    if (opts.tank === 4) {
      spawnFish(state, 'breeder', { x: state.width * 0.48, y: 210, stage: 1 });
    } else {
      spawnFish(state, 'guppy', { x: state.width * 0.36, y: 210, stage: 0 });
      spawnFish(state, 'guppy', { x: state.width * 0.62, y: 260, stage: 0 });
    }
    opts.selectedPets.slice(0, 3).forEach((p, idx) => spawnPet(state, p, idx));
  }

  // Blip automatically unlocks all shop slots
  if (hasActivePet(state, 'blip')) {
    state.hasBoughtRequiredFish = true;
  }

  return state;
}

export function getShopSlots(state: GameState): ShopSlot[] {
  if (state.mode === 'bonus' || state.mode === 'virtual' || state.tank === 5) {
    return [];
  }
  const cfg = getLevelConfig(state.tank, state.level);
  const bump = state.mode === 'challenge' ? state.challengePriceBump : 1;
  const price = (base: number) => Math.min(99999, Math.round(base * bump));
  const blipUnlocked = hasActivePet(state, 'blip');
  const allowAll = state.mode === 'timetrial' || state.mode === 'challenge' || blipUnlocked;

  const laserBase = state.tank === 4 ? 5000 : state.tank === 3 ? 2000 : 1000;
  const eggLabel =
    state.mode === 'timetrial'
      ? 'Random Pet'
      : `Egg ${state.eggPieces + 1}/3`;

  const eggLocked =
    state.mode === 'adventure' && !state.hasBoughtRequiredFish && !blipUnlocked;

  if (state.tank === 1) {
    return [
      {
        slotIndex: 0,
        action: 'buy_guppy',
        label: 'Guppy',
        shortLabel: 'Guppy',
        cost: price(100),
        locked: false,
        maxed: false
      },
      {
        slotIndex: 1,
        action: 'upgrade_food_quality',
        label: 'Food Quality',
        shortLabel: 'Food+',
        cost: price(200),
        locked: !allowAll && !cfg.hasFoodUpgrades,
        maxed: state.foodQuality >= 3,
        badge: `Lv${state.foodQuality}`
      },
      {
        slotIndex: 2,
        action: 'upgrade_food_count',
        label: 'Food Qty',
        shortLabel: 'Max Food',
        cost: price(300),
        locked: !allowAll && !cfg.hasFoodUpgrades,
        maxed: state.foodMaxCount >= 10,
        badge: `x${state.foodMaxCount}`
      },
      {
        slotIndex: 3,
        action: 'buy_carnivore',
        label: 'Carnivore',
        shortLabel: 'Carnivore',
        cost: price(1000),
        locked: !allowAll && !cfg.hasTier1Special,
        maxed: false
      },
      {
        slotIndex: 4,
        action: 'upgrade_laser',
        label: 'Laser Gun',
        shortLabel: 'Laser',
        cost: price(laserBase),
        locked: !allowAll && !cfg.hasLaserUpgrade,
        maxed: state.laserLevel >= 10,
        badge: `Lv${state.laserLevel}`
      },
      {
        slotIndex: 5,
        action: 'buy_egg_piece',
        label: eggLabel,
        shortLabel: eggLabel,
        cost: price(state.eggPrice),
        locked: eggLocked,
        maxed: state.mode !== 'timetrial' && state.eggPieces >= 3,
        badge: state.mode === 'timetrial' ? 'PET' : `${state.eggPieces}/3`
      }
    ];
  }

  if (state.tank === 2) {
    return [
      {
        slotIndex: 0,
        action: 'buy_guppy',
        label: 'Guppy',
        shortLabel: 'Guppy',
        cost: price(100),
        locked: false,
        maxed: false
      },
      {
        slotIndex: 1,
        action: 'upgrade_food_quality',
        label: 'Food Quality',
        shortLabel: 'Food+',
        cost: price(200),
        locked: false,
        maxed: state.foodQuality >= 3,
        badge: `Lv${state.foodQuality}`
      },
      {
        slotIndex: 2,
        action: 'upgrade_food_count',
        label: 'Food Qty',
        shortLabel: 'Max Food',
        cost: price(300),
        locked: false,
        maxed: state.foodMaxCount >= 10,
        badge: `x${state.foodMaxCount}`
      },
      {
        slotIndex: 3,
        action: 'buy_star_potion',
        label: 'Star Potion',
        shortLabel: 'Star Pot.',
        cost: price(250),
        locked: false,
        maxed: false
      },
      {
        slotIndex: 4,
        action: 'buy_starcatcher',
        label: 'Starcatcher',
        shortLabel: 'StarCatch',
        cost: price(750),
        locked: !allowAll && !cfg.hasTier2Special,
        maxed: false
      },
      {
        slotIndex: 5,
        action: 'upgrade_laser',
        label: 'Laser Gun',
        shortLabel: 'Laser',
        cost: price(laserBase),
        locked: !allowAll && !cfg.hasLaserUpgrade,
        maxed: state.laserLevel >= 10,
        badge: `Lv${state.laserLevel}`
      },
      {
        slotIndex: 6,
        action: 'buy_egg_piece',
        label: eggLabel,
        shortLabel: eggLabel,
        cost: price(state.eggPrice),
        locked: eggLocked,
        maxed: state.mode !== 'timetrial' && state.eggPieces >= 3,
        badge: state.mode === 'timetrial' ? 'PET' : `${state.eggPieces}/3`
      }
    ];
  }

  if (state.tank === 3) {
    return [
      {
        slotIndex: 0,
        action: 'buy_guppy',
        label: 'Guppy',
        shortLabel: 'Guppy',
        cost: price(100),
        locked: false,
        maxed: false
      },
      {
        slotIndex: 1,
        action: 'upgrade_food_quality',
        label: 'Food Quality',
        shortLabel: 'Food+',
        cost: price(200),
        locked: false,
        maxed: state.foodQuality >= 3,
        badge: `Lv${state.foodQuality}`
      },
      {
        slotIndex: 2,
        action: 'upgrade_food_count',
        label: 'Food Qty',
        shortLabel: 'Max Food',
        cost: price(300),
        locked: false,
        maxed: state.foodMaxCount >= 10,
        badge: `x${state.foodMaxCount}`
      },
      {
        slotIndex: 3,
        action: 'buy_guppycruncher',
        label: 'Guppycruncher',
        shortLabel: 'Cruncher',
        cost: price(750),
        locked: false,
        maxed: false
      },
      {
        slotIndex: 4,
        action: 'buy_beetlemuncher',
        label: 'Beetlemuncher',
        shortLabel: 'BeetleM.',
        cost: price(2000),
        locked: !allowAll && !cfg.hasTier2Special,
        maxed: false
      },
      {
        slotIndex: 5,
        action: 'upgrade_laser',
        label: 'Laser Gun',
        shortLabel: 'Laser',
        cost: price(laserBase),
        locked: !allowAll && !cfg.hasLaserUpgrade,
        maxed: state.laserLevel >= 10,
        badge: `Lv${state.laserLevel}`
      },
      {
        slotIndex: 6,
        action: 'buy_egg_piece',
        label: eggLabel,
        shortLabel: eggLabel,
        cost: price(state.eggPrice),
        locked: eggLocked,
        maxed: state.mode !== 'timetrial' && state.eggPieces >= 3,
        badge: state.mode === 'timetrial' ? 'PET' : `${state.eggPieces}/3`
      }
    ];
  }

  // Tank 4
  return [
    {
      slotIndex: 0,
      action: 'buy_breeder',
      label: 'Breeder',
      shortLabel: 'Breeder',
      cost: price(200),
      locked: false,
      maxed: false
    },
    {
      slotIndex: 1,
      action: 'upgrade_food_quality',
      label: 'Food Quality',
      shortLabel: 'Food+',
      cost: price(200),
      locked: false,
      maxed: state.foodQuality >= 3,
      badge: `Lv${state.foodQuality}`
    },
    {
      slotIndex: 2,
      action: 'upgrade_food_count',
      label: 'Food Qty',
      shortLabel: 'Max Food',
      cost: price(300),
      locked: false,
      maxed: state.foodMaxCount >= 10,
      badge: `x${state.foodMaxCount}`
    },
    {
      slotIndex: 3,
      action: 'buy_carnivore',
      label: 'Carnivore',
      shortLabel: 'Carnivore',
      cost: price(1000),
      locked: false,
      maxed: false
    },
    {
      slotIndex: 4,
      action: 'buy_ultravore',
      label: 'Ultravore',
      shortLabel: 'Ultravore',
      cost: price(10000),
      locked: !allowAll && !cfg.hasTier2Special,
      maxed: false
    },
    {
      slotIndex: 5,
      action: 'upgrade_laser',
      label: 'Laser Gun',
      shortLabel: 'Laser',
      cost: price(laserBase),
      locked: !allowAll && !cfg.hasLaserUpgrade,
      maxed: state.laserLevel >= 10,
      badge: `Lv${state.laserLevel}`
    },
    {
      slotIndex: 6,
      action: 'buy_egg_piece',
      label: eggLabel,
      shortLabel: eggLabel,
      cost: price(state.eggPrice),
      locked: eggLocked,
      maxed: state.mode !== 'timetrial' && state.eggPieces >= 3,
      badge: state.mode === 'timetrial' ? 'PET' : `${state.eggPieces}/3`
    }
  ];
}

export function buyShopAction(
  state: GameState,
  action: ShopActionId,
  availableTimeTrialPets?: PetId[]
): boolean {
  if (state.status !== 'playing' || state.paused) return false;
  const slots = getShopSlots(state);
  const slot = slots.find((s) => s.action === action);
  if (!slot || slot.locked || slot.maxed) {
    soundEngine.error();
    return false;
  }
  if (state.money < slot.cost) {
    soundEngine.error();
    addFloatingText(state, 'Need more $!', state.width * 0.5, 92, '#ff6b6b');
    return false;
  }

  state.money -= slot.cost;

  switch (action) {
    case 'buy_guppy':
      spawnFish(state, 'guppy', { y: TOP_MARGIN + 40 });
      soundEngine.buy();
      break;
    case 'buy_breeder':
      spawnFish(state, 'breeder', { y: TOP_MARGIN + 50 });
      soundEngine.buy();
      break;
    case 'upgrade_food_quality':
      state.foodQuality = Math.min(3, state.foodQuality + 1);
      addFloatingText(state, `Food Quality Lv.${state.foodQuality}!`, state.width * 0.5, 95, '#4ade80', 1.15);
      soundEngine.grow();
      break;
    case 'upgrade_food_count':
      state.foodMaxCount = Math.min(10, state.foodMaxCount + 1);
      addFloatingText(state, `Max Food x${state.foodMaxCount}!`, state.width * 0.5, 95, '#38bdf8', 1.15);
      soundEngine.grow();
      break;
    case 'buy_carnivore':
      spawnFish(state, 'carnivore', { y: TOP_MARGIN + 55 });
      state.hasBoughtRequiredFish = true;
      soundEngine.buy();
      break;
    case 'buy_star_potion': {
      state.foods.push({
        id: uid(state, 'food'),
        kind: 'star_potion',
        x: 180 + Math.random() * (state.width - 360),
        y: TOP_MARGIN + 22,
        vx: 0,
        vy: 54,
        phase: 0
      });
      soundEngine.buy();
      break;
    }
    case 'buy_starcatcher':
      spawnFish(state, 'starcatcher', { y: FLOOR_Y - 12 });
      state.hasBoughtRequiredFish = true;
      soundEngine.buy();
      break;
    case 'buy_guppycruncher':
      spawnFish(state, 'guppycruncher', { y: FLOOR_Y - 12 });
      soundEngine.buy();
      break;
    case 'buy_beetlemuncher':
      spawnFish(state, 'beetlemuncher', { y: TOP_MARGIN + 60 });
      state.hasBoughtRequiredFish = true;
      soundEngine.buy();
      break;
    case 'buy_ultravore':
      spawnFish(state, 'ultravore', { y: TOP_MARGIN + 80 });
      state.hasBoughtRequiredFish = true;
      soundEngine.buy();
      break;
    case 'upgrade_laser':
      state.laserLevel = Math.min(10, state.laserLevel + 1);
      addFloatingText(state, `Laser Lv.${state.laserLevel}!`, state.width * 0.5, 95, '#facc15', 1.2);
      soundEngine.laser(state.laserLevel);
      break;
    case 'buy_egg_piece': {
      if (state.mode === 'timetrial') {
        const pool = (availableTimeTrialPets ?? ['stinky', 'niko', 'itchy', 'prego', 'zorf', 'clyde', 'vert', 'meryl']).filter(
          (id) => !state.pets.some((p) => p.petId === id)
        );
        if (pool.length > 0) {
          const picked = pool[Math.floor(Math.random() * pool.length)];
          spawnPet(state, picked, state.pets.length);
          addFloatingText(state, `${picked.toUpperCase()} joined!`, state.width * 0.5, 130, '#fde047', 1.3);
        }
        state.eggPrice = Math.min(99999, state.eggPrice * 2);
        soundEngine.eggPiece();
      } else {
        state.eggPieces += 1;
        soundEngine.eggPiece();
        spawnBurst(state, state.width * 0.5, state.height * 0.45, '#fde047', 22, 'confetti');
        if (state.eggPieces >= 3) {
          state.status = 'won';
          soundEngine.victory();
        } else {
          addFloatingText(
            state,
            `Egg Piece ${state.eggPieces}/3!`,
            state.width * 0.5,
            130,
            '#fde047',
            1.35
          );
        }
      }
      break;
    }
  }
  return true;
}

export function spawnAlien(state: GameState, kind: AlienKind, x?: number, y?: number): AlienEntity {
  const stats = ALIEN_STATS[kind];
  const challengeScale = state.mode === 'challenge' ? 1 + state.alienWavesSurvived * 0.14 : 1;
  const maxHp = Math.round(stats.hp * challengeScale);
  const alien: AlienEntity = {
    id: uid(state, 'alien'),
    kind,
    x: x ?? clamp(state.alienSpawnX, 90, state.width - 90),
    y: y ?? clamp(state.alienSpawnY, TOP_MARGIN + 55, FLOOR_Y - 70),
    vx: (Math.random() < 0.5 ? -1 : 1) * stats.speed,
    vy: (Math.random() - 0.5) * 35,
    facing: 1,
    hp: maxHp,
    maxHp,
    phase: 0,
    hitFlash: 0,
    attackTimer: 2.5,
    modeTimer: 5.5,
    psychoRed: false,
    bilaterusHead2Alive: kind === 'bilaterus',
    bilaterusHead1Hp: Math.round(maxHp * 0.5),
    bilaterusHead2Hp: Math.round(maxHp * 0.5),
    gusFoodEaten: 0,
    gusFoodToBurst: 9,
    invincibleTimer: kind === 'minisylvester' ? 0.55 : 0,
    summonTimer: 5.5
  };
  state.aliens.push(alien);
  spawnBurst(state, alien.x, alien.y, stats.accent, 20, 'ring');
  return alien;
}

function collectDrop(state: GameState, drop: DropEntity, collectorX?: number, collectorY?: number): void {
  if (drop.kind === 'bomb') {
    state.money += drop.value;
    addFloatingText(state, `+$${drop.value}`, drop.x, drop.y, '#fb923c', 1.15);
    spawnBurst(state, drop.x, drop.y, '#fb923c', 10, 'spark');
    soundEngine.coin(true);
    return;
  }

  if (drop.isShell) {
    state.shellsEarned += drop.value;
    if (state.mode === 'virtual') {
      state.money += drop.value;
    }
    addFloatingText(state, `+${drop.value} Shells`, collectorX ?? drop.x, collectorY ?? drop.y, '#a5f3fc', 1.1);
    soundEngine.diamond();
  } else {
    state.money = Math.min(9999999, state.money + drop.value);
    const color =
      drop.value >= 2000
        ? '#fde047'
        : drop.value >= 200
        ? '#67e8f9'
        : drop.value >= 35
        ? '#facc15'
        : '#e2e8f0';
    addFloatingText(
      state,
      `+$${drop.value}`,
      collectorX ?? drop.x,
      collectorY ?? drop.y,
      color,
      drop.value >= 200 ? 1.2 : 1
    );
    if (drop.value >= 2000) soundEngine.chest();
    else if (drop.value >= 200) soundEngine.diamond();
    else soundEngine.coin(drop.value >= 35);
  }
  spawnBurst(state, drop.x, drop.y, '#fff59d', 7, 'spark');
}

export function triggerFishDrop(state: GameState, fish: FishEntity): void {
  if (!fish.alive) return;
  if (fish.species === 'guppy') {
    if (fish.starGuppy) {
      spawnDrop(state, 'star', fish.x, fish.y);
    } else if (fish.stage === 1) {
      spawnDrop(state, 'silver', fish.x, fish.y);
    } else if (fish.stage === 2) {
      spawnDrop(state, 'gold', fish.x, fish.y);
    } else if (fish.stage >= 3) {
      spawnDrop(state, 'diamond', fish.x, fish.y);
    }
  } else if (fish.species === 'carnivore') {
    spawnDrop(state, 'diamond', fish.x, fish.y);
  } else if (fish.species === 'starcatcher') {
    spawnDrop(state, 'diamond', fish.x, fish.y);
  } else if (fish.species === 'guppycruncher') {
    spawnDrop(state, 'beetle', fish.x, fish.y - 16, { vy: -58 });
  } else if (fish.species === 'beetlemuncher') {
    spawnDrop(state, 'pearl', fish.x, fish.y);
  } else if (fish.species === 'ultravore') {
    spawnDrop(state, 'chest', fish.x, fish.y);
  } else if (fish.species === 'breeder' && fish.stage >= 1) {
    spawnFish(state, 'guppy', { x: fish.x, y: fish.y + 8, stage: 0 });
    spawnBurst(state, fish.x, fish.y, '#fbcfe8', 8, 'bubble');
  }
}

export function handleTankTap(
  state: GameState,
  x: number,
  y: number,
  opts?: { coinVacuum?: boolean }
): void {
  if (state.status !== 'playing' || state.paused) return;
  soundEngine.unlock();

  // 1. Check Alien Projectiles (Destructor missiles & Ulysses orbs)
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    if (dist(x, y, p.x, p.y) <= 36) {
      p.hp -= 1;
      fireLaserVisual(state, x, y, p.x, p.y);
      soundEngine.laser(state.laserLevel);
      if (p.hp <= 0) {
        spawnBurst(state, p.x, p.y, '#fb923c', 14, 'spark');
        state.projectiles.splice(i, 1);
        soundEngine.explosion();
      }
      return;
    }
  }

  // 2. Check Aliens (laser zap!)
  let hitAlien = false;
  for (let i = state.aliens.length - 1; i >= 0; i--) {
    const alien = state.aliens[i];
    const stats = ALIEN_STATS[alien.kind];
    if (dist(x, y, alien.x, alien.y) <= stats.radius + 24) {
      // Gus in regular tanks is immune to lasers — feed him instead!
      if (alien.kind === 'gus' && state.tank !== 5) {
        dropFoodAt(state, x, y, true);
        addFloatingText(state, 'Feed Gus!', alien.x, alien.y - 45, '#fde047');
        return;
      }
      hitAlien = true;
      fireLaserVisual(state, x, y, alien.x, alien.y);
      soundEngine.laser(state.laserLevel);
      if (alien.invincibleTimer > 0) return;

      // Psychosquid heals if shot while red!
      if (alien.kind === 'psychosquid' && alien.psychoRed) {
        alien.hp = Math.min(alien.maxHp, alien.hp + 6);
        addFloatingText(state, '+HEAL!', alien.x, alien.y - 40, '#ef4444', 1.15);
        return;
      }

      const dmg = 1.6 + state.laserLevel * 1.15;
      damageAlien(state, alien, dmg, x, y);
      break;
    }
  }
  if (hitAlien) return;

  // 3. Check Interactive Pets (Niko pearl, Amp shock, Walter punch, Presto morph)
  for (const pet of state.pets) {
    if (!pet.alive) continue;
    if (dist(x, y, pet.x, pet.y) <= 42) {
      if (pet.activeForm === 'niko' && pet.state === 'pearl_ready') {
        pet.state = 'idle';
        pet.actionTimer = 14;
        const val = state.mode === 'virtual' ? 100 : 250;
        if (state.mode === 'virtual') {
          state.money += val;
          state.shellsEarned += val;
          addFloatingText(state, `+${val} Shells`, pet.x, pet.y - 26, '#fff6d6', 1.25);
        } else {
          state.money += val;
          addFloatingText(state, `+$${val} Pearl!`, pet.x, pet.y - 26, '#fff6d6', 1.25);
        }
        spawnBurst(state, pet.x, pet.y - 10, '#fff6d6', 16, 'spark');
        soundEngine.diamond();
        return;
      }
      if (pet.activeForm === 'amp' && pet.state === 'charging') {
        triggerAmpShock(state, pet);
        return;
      }
      if (pet.activeForm === 'walter' && pet.state !== 'sleeping') {
        triggerWalterPunch(state, pet);
        return;
      }
      if (pet.petId === 'presto' && pet.morphCooldown <= 0) {
        state.prestoPickerOpen = true;
        return;
      }
    }
  }

  // 4. Check Collectible Drops (generous touch radius for iPad/phone; vacuum grabs nearby cluster!)
  const tapRadius = opts?.coinVacuum ? 58 : 44;
  let collectedAny = false;
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const drop = state.drops[i];
    if (drop.edibleOnly) continue;
    if (dist(x, y, drop.x, drop.y) <= tapRadius) {
      collectDrop(state, drop);
      state.drops.splice(i, 1);
      collectedAny = true;
      if (!opts?.coinVacuum) {
        return;
      }
    }
  }
  if (collectedAny) {
    // Also nudge nearby drops slightly toward the tap point when vacuum is enabled
    for (const drop of state.drops) {
      if (drop.edibleOnly || drop.kind === 'bomb') continue;
      const d = dist(x, y, drop.x, drop.y);
      if (d <= 150 && d > 1) {
        const ang = Math.atan2(y - drop.y, x - drop.x);
        drop.vx = Math.cos(ang) * 180;
        drop.vy = Math.sin(ang) * 180;
      }
    }
    return;
  }

  // 5. Otherwise, drop fish food (if not Bonus round or Tank 5)
  if (state.mode !== 'bonus' && state.tank !== 5) {
    dropFoodAt(state, x, y, false);
  }
}

export function applyCoinVacuum(
  state: GameState,
  x: number,
  y: number,
  dt: number
): number {
  if (state.status !== 'playing' || state.paused) {
    state.vacuumActive = false;
    return 0;
  }
  state.vacuumActive = true;
  state.vacuumX = clamp(x, 0, state.width);
  state.vacuumY = clamp(y, 0, state.height);

  const VACUUM_RADIUS = 190;
  const COLLECT_RADIUS = 42;
  let collected = 0;

  for (let i = state.drops.length - 1; i >= 0; i--) {
    const d = state.drops[i];
    if (d.edibleOnly || d.kind === 'bomb') continue;
    const distance = dist(x, y, d.x, d.y);
    if (distance <= COLLECT_RADIUS) {
      collectDrop(state, d, x, y);
      state.drops.splice(i, 1);
      collected += 1;
    } else if (distance <= VACUUM_RADIUS) {
      const pullStrength = 340 + (1 - distance / VACUUM_RADIUS) * 280;
      const ang = Math.atan2(y - d.y, x - d.x);
      d.x = clamp(d.x + Math.cos(ang) * pullStrength * dt, 24, state.width - 24);
      d.y = clamp(d.y + Math.sin(ang) * pullStrength * dt, TOP_MARGIN + 8, FLOOR_Y);
      // Pause expiration while actively being vacuumed in
      d.life = Math.max(0, d.life - dt);
    }
  }

  return collected;
}

export function stopCoinVacuum(state: GameState): void {
  state.vacuumActive = false;
}

export function dropFoodAt(state: GameState, x: number, y: number, free = false): boolean {
  const playerFoods = state.foods.filter((f) => !f.fromZorf && f.kind !== 'star_potion').length;
  if (playerFoods >= state.foodMaxCount) return false;
  const cost = free || state.mode === 'virtual' ? 0 : 5;
  if (state.money < cost) {
    soundEngine.error();
    return false;
  }
  state.money -= cost;
  const kind: FoodKind =
    state.foodQuality >= 3 ? 'pellet_3' : state.foodQuality === 2 ? 'pellet_2' : 'pellet_1';
  state.foods.push({
    id: uid(state, 'food'),
    kind,
    x: clamp(x, 28, state.width - 28),
    y: clamp(y, TOP_MARGIN + 8, FLOOR_Y - 12),
    vx: 0,
    vy: 56,
    phase: Math.random() * Math.PI * 2
  });
  soundEngine.plop();
  spawnBurst(state, x, y, '#bae6fd', 4, 'bubble');
  return true;
}

function fireLaserVisual(state: GameState, fromX: number, fromY: number, toX: number, toY: number): void {
  const colors = ['#38bdf8', '#4ade80', '#facc15', '#fb923c', '#f43f5e', '#c084fc'];
  const color = colors[Math.min(colors.length - 1, Math.floor((state.laserLevel - 1) / 2))];
  state.lasers.push({
    id: uid(state, 'laser'),
    x1: fromX + (Math.random() - 0.5) * 18,
    y1: fromY + 34,
    x2: toX,
    y2: toY,
    color,
    width: 3 + state.laserLevel * 0.5,
    life: 0,
    maxLife: 0.14
  });
}

function damageAlien(
  state: GameState,
  alien: AlienEntity,
  dmg: number,
  hitX: number,
  hitY: number
): void {
  alien.hitFlash = 0.16;
  // Knockback away from tap
  const angle = Math.atan2(alien.y - hitY, alien.x - hitX);
  alien.vx += Math.cos(angle) * 95;
  alien.vy += Math.sin(angle) * 75;
  spawnBurst(state, alien.x, alien.y, '#fef08a', 6, 'spark');

  if (alien.kind === 'bilaterus') {
    if (alien.bilaterusHead1Hp > 0) {
      alien.bilaterusHead1Hp -= dmg;
      if (alien.bilaterusHead1Hp <= 0) {
        addFloatingText(state, 'HEAD 1 DESTROYED!', alien.x, alien.y - 36, '#fde047', 1.1);
        spawnBurst(state, alien.x, alien.y, '#ef4444', 18, 'spark');
      }
    } else {
      alien.bilaterusHead2Hp -= dmg;
    }
    alien.hp = Math.max(0, alien.bilaterusHead1Hp) + Math.max(0, alien.bilaterusHead2Hp);
  } else {
    alien.hp -= dmg;
  }

  if (alien.hp <= 0) {
    killAlien(state, alien);
  }
}

function killAlien(state: GameState, alien: AlienEntity): void {
  const idx = state.aliens.findIndex((a) => a.id === alien.id);
  if (idx !== -1) state.aliens.splice(idx, 1);

  soundEngine.explosion();
  state.screenShake = 0.32;
  spawnBurst(state, alien.x, alien.y, '#fb923c', 26, 'spark');
  spawnBurst(state, alien.x, alien.y, '#fde047', 12, 'ring');

  if (alien.kind === 'cyrax') {
    state.status = 'won';
    state.shellsEarned += 5000;
    addFloatingText(state, 'DR. CYRAX DEFEATED!', state.width * 0.5, state.height * 0.4, '#fde047', 1.6);
    soundEngine.victory();
    return;
  }

  if (alien.kind !== 'minisylvester') {
    const reward: DropKind = alien.kind === 'bilaterus' ? 'chest' : 'diamond';
    spawnDrop(state, reward, alien.x, alien.y);
  }

  // If all aliens cleared, release Wadsworth's sheltered fish
  if (state.aliens.length === 0) {
    state.alienWavesSurvived += 1;
    state.fish.forEach((f) => {
      if (f.shelteredByWadsworth) {
        f.shelteredByWadsworth = false;
      }
    });
  }
}

function triggerAmpShock(state: GameState, amp: PetEntity): void {
  amp.state = 'idle';
  amp.actionTimer = 22;
  soundEngine.zap();
  state.screenShake = 0.25;
  spawnBurst(state, amp.x, amp.y, '#facc15', 26, 'bolt');
  let count = 0;
  for (let i = state.fish.length - 1; i >= 0; i--) {
    const f = state.fish[i];
    if (f.alive && f.species === 'guppy') {
      spawnDrop(state, 'diamond', f.x, f.y);
      spawnBurst(state, f.x, f.y, '#38bdf8', 10, 'bolt');
      state.fish.splice(i, 1);
      count += 1;
      if (count >= 22) break;
    }
  }
  addFloatingText(
    state,
    count > 0 ? `AMP ZAP! ${count} Diamonds!` : 'AMP ZAP!',
    amp.x,
    amp.y - 34,
    '#facc15',
    1.25
  );
}

function triggerWalterPunch(state: GameState, walter: PetEntity): void {
  walter.punchTimer = 0.4;
  walter.chargeCount += 1;
  soundEngine.punch();
  spawnBurst(state, walter.x + walter.facing * 42, walter.y, '#ef4444', 10, 'spark');

  // Punch nearby fish to drop currency immediately
  let hits = 0;
  state.fish.forEach((f) => {
    if (f.alive && dist(walter.x, walter.y, f.x, f.y) < 170) {
      triggerFishDrop(state, f);
      hits += 1;
    }
  });
  // Punch nearby Niko/Vert/Prego to trigger ability
  state.pets.forEach((p) => {
    if (p.id !== walter.id && p.alive && dist(walter.x, walter.y, p.x, p.y) < 170) {
      if (p.activeForm === 'vert') spawnDrop(state, 'gold', p.x, p.y);
      if (p.activeForm === 'niko') p.state = 'pearl_ready';
      if (p.activeForm === 'prego') spawnFish(state, 'guppy', { x: p.x, y: p.y });
      hits += 1;
    }
  });
  addFloatingText(state, hits > 0 ? 'POW!' : 'WHIFF!', walter.x, walter.y - 34, '#fb7185', 1.2);
  if (state.mode !== 'virtual' && walter.chargeCount >= 5) {
    walter.state = 'sleeping';
    walter.actionTimer = 10;
    walter.chargeCount = 0;
  }
}

export function morphPresto(state: GameState, targetPet: PetId): void {
  const presto = state.pets.find((p) => p.petId === 'presto' && p.alive);
  if (!presto) return;
  presto.activeForm = targetPet;
  presto.morphCooldown = 12;
  presto.state = 'idle';
  state.prestoPickerOpen = false;
  spawnBurst(state, presto.x, presto.y, '#c084fc', 20, 'spark');
  addFloatingText(state, `Presto -> ${targetPet.toUpperCase()}!`, presto.x, presto.y - 36, '#e879f9', 1.2);
  soundEngine.grow();
}

export function stepGame(state: GameState, rawDt: number): void {
  if (state.status !== 'playing' || state.paused) return;
  const dt = Math.min(rawDt, 0.05);
  state.time += dt;
  if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt);

  // Ambient bubbles & Bubbulator
  const bubbleChance = state.bubbulator ? 0.35 : 0.06;
  if (Math.random() < bubbleChance) {
    state.particles.push({
      x: state.bubbulator ? state.width * 0.5 + (Math.random() - 0.5) * 60 : 40 + Math.random() * (state.width - 80),
      y: FLOOR_Y + 8,
      vx: (Math.random() - 0.5) * 14,
      vy: -38 - Math.random() * 44,
      size: 3 + Math.random() * 5,
      color: 'rgba(220, 248, 255, 0.65)',
      life: 0,
      maxLife: 4.5,
      kind: 'bubble'
    });
  }

  // Mode timers (Bonus Round & Time Trial & Challenge inflation)
  if (state.mode === 'bonus') {
    state.modeTimer -= dt;
    if (Math.random() < dt * 3.8) {
      const kinds: DropKind[] = [
        'shell_silver',
        'shell_silver',
        'shell_gold',
        'shell_gold',
        'shell_star',
        'shell_diamond',
        'shell_pearl'
      ];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      spawnDrop(state, kind, 60 + Math.random() * (state.width - 120), TOP_MARGIN + 10, {
        vy: 74 + Math.random() * 42
      });
    }
    if (state.modeTimer <= 0) {
      state.modeTimer = 0;
      state.status = 'bonus_done';
      soundEngine.victory();
      return;
    }
  } else if (state.mode === 'timetrial') {
    state.modeTimer -= dt;
    if (state.modeTimer <= 0) {
      state.modeTimer = 0;
      state.shellsEarned += Math.max(50, Math.round(state.money / 20));
      state.status = 'timetrial_done';
      soundEngine.victory();
      return;
    }
  } else if (state.mode === 'challenge') {
    state.challengePriceBump = 1 + state.time * 0.0045;
  }

  // Alien Spawner (Adventure, Time Trial, Challenge, Virtual Tank with Alien Attractor)
  updateAlienSpawning(state, dt);

  // Update Foods
  updateFoods(state, dt);

  // Update Drops
  updateDrops(state, dt);

  // Update Fish
  updateFish(state, dt);

  // Update Pets
  updatePets(state, dt);

  // Update Aliens & Projectiles
  updateAliens(state, dt);
  updateProjectiles(state, dt);

  // Update Lasers, Particles, Floating Texts
  for (let i = state.lasers.length - 1; i >= 0; i--) {
    state.lasers[i].life += dt;
    if (state.lasers[i].life >= state.lasers[i].maxLife) state.lasers.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'bubble') {
      p.x += Math.sin(state.time * 4 + p.y * 0.05) * 14 * dt;
    } else if (p.kind === 'confetti') {
      p.vy += 120 * dt;
    }
    if (p.life >= p.maxLife || p.y < TOP_MARGIN - 20) state.particles.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const t = state.floatingTexts[i];
    t.life += dt;
    t.y -= 34 * dt;
    if (t.life >= t.maxLife) state.floatingTexts.splice(i, 1);
  }

  // Lose conditions
  if (state.tank === 5) {
    const livingPets = state.pets.filter((p) => p.alive).length;
    if (livingPets === 0) {
      state.status = 'lost';
      state.loseReason = 'Oh no! All of your pets were defeated by Dr. Cyrax!';
      soundEngine.gameOver();
    }
  } else if (state.mode !== 'bonus' && state.mode !== 'virtual') {
    const livingFish = state.fish.filter((f) => f.alive).length;
    const hasReviver = hasActivePet(state, 'angie') && state.fish.length > 0;
    const hasBirther = hasActivePet(state, 'prego');
    if (livingFish === 0 && !hasReviver && !hasBirther) {
      state.status = 'lost';
      state.loseReason = 'Oops! All of your fish have died!';
      soundEngine.gameOver();
    }
  }
}

function updateAlienSpawning(state: GameState, dt: number): void {
  if (state.mode === 'bonus' || state.tank === 5) return;
  if (state.mode === 'virtual' && !state.alienAttractor) return;
  const cfg = getLevelConfig(state.tank, state.level);
  const pool: AlienKind[] =
    state.mode === 'virtual'
      ? ['sylvester', 'balrog']
      : cfg.aliens.length > 0
      ? cfg.aliens
      : [];
  if (pool.length === 0) return;
  if (state.aliens.length > 0) return;

  if (state.alienWarningTimer > 0) {
    state.alienWarningTimer -= dt;
    if (state.alienWarningTimer <= 0) {
      spawnAlien(state, state.nextAlienPreview);
      if (Math.random() < cfg.doubleAlienChance && pool.length > 1) {
        const second = pool[Math.floor(Math.random() * pool.length)];
        spawnAlien(state, second, state.width - state.alienSpawnX, state.alienSpawnY + 40);
      }
      state.nextAlienTimer = Math.max(22, cfg.alienInterval - state.alienWavesSurvived * 1.2);
    }
    return;
  }

  state.nextAlienTimer -= dt;
  if (state.nextAlienTimer <= 0) {
    // Nostradamus Sneeze of Power check!
    const nostradamus = state.pets.find((p) => p.alive && p.activeForm === 'nostradamus');
    if (nostradamus && Math.random() < 0.45) {
      state.nextAlienTimer = 10;
      addFloatingText(state, 'ACHOO! Alien delayed!', nostradamus.x, nostradamus.y - 34, '#86efac', 1.2);
      spawnBurst(state, nostradamus.x, nostradamus.y, '#86efac', 16, 'bubble');
      soundEngine.plop();
      return;
    }

    state.nextAlienPreview = pool[Math.floor(Math.random() * pool.length)];
    state.alienSpawnX = 120 + Math.random() * (state.width - 240);
    state.alienSpawnY = TOP_MARGIN + 70 + Math.random() * 200;
    state.alienWarningTimer = 3.6;
    soundEngine.alienWarning();
  }
}

function updateFoods(state: GameState, dt: number): void {
  for (let i = state.foods.length - 1; i >= 0; i--) {
    const f = state.foods[i];
    f.phase += dt * 4;
    f.x += Math.sin(f.phase) * 14 * dt;
    f.y += f.vy * dt;
    if (f.y >= FLOOR_Y + 12) {
      state.foods.splice(i, 1);
    }
  }
}

function updateDrops(state: GameState, dt: number): void {
  const slowFactor = hasActivePet(state, 'seymour') ? 0.5 : 1;
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const d = state.drops[i];
    d.life += dt;
    d.phase += dt * 5;
    if (d.kind === 'beetle') {
      d.x += Math.sin(d.phase) * 32 * dt;
      d.y += d.vy * slowFactor * dt;
      if (d.y < TOP_MARGIN - 10) {
        state.drops.splice(i, 1);
        continue;
      }
    } else {
      d.x = clamp(d.x + d.vx * dt, 30, state.width - 30);
      d.y += d.vy * slowFactor * dt;
      if (d.y >= FLOOR_Y) {
        d.y = FLOOR_Y;
        d.vy = 0;
        d.vx *= 0.85;
      }
    }

    // Shrapnel bomb harms fish on contact!
    if (d.kind === 'bomb') {
      let exploded = false;
      for (const f of state.fish) {
        if (f.alive && !f.shelteredByWadsworth && dist(d.x, d.y, f.x, f.y) < 30) {
          f.alive = false;
          f.deathTimer = 0;
          exploded = true;
          break;
        }
      }
      if (exploded || d.life >= d.maxLife) {
        spawnBurst(state, d.x, d.y, '#ef4444', 18, 'spark');
        soundEngine.explosion();
        state.drops.splice(i, 1);
        continue;
      }
    }

    if (d.life >= d.maxLife) {
      state.drops.splice(i, 1);
    }
  }
}

function updateFish(state: GameState, dt: number): void {
  const gumbo = state.aliens.length > 0 ? state.pets.find((p) => p.alive && p.activeForm === 'gumbo') : undefined;
  const wadsworth =
    state.aliens.length > 0 ? state.pets.find((p) => p.alive && p.activeForm === 'wadsworth') : undefined;

  for (let i = state.fish.length - 1; i >= 0; i--) {
    const f = state.fish[i];
    f.swimPhase += dt * (f.hunger > 55 ? 8.5 : 5.2);
    if (f.chompTimer > 0) f.chompTimer = Math.max(0, f.chompTimer - dt);

    if (!f.alive) {
      f.deathTimer += dt;
      f.y -= 26 * dt;
      if (f.deathTimer > 7.5 || f.y < TOP_MARGIN - 20) {
        state.fish.splice(i, 1);
      }
      continue;
    }

    // Sheltered inside Wadsworth
    if (f.shelteredByWadsworth && wadsworth) {
      f.x = wadsworth.x;
      f.y = wadsworth.y;
      continue;
    } else {
      f.shelteredByWadsworth = false;
    }

    // Hunger tick (slower in Virtual Tank so kids' fish don't die quickly)
    const hungerRate = state.mode === 'virtual' ? 0.55 : f.species === 'ultravore' ? 2.4 : 2.9;
    f.hunger += hungerRate * dt;
    if (f.hunger >= 100) {
      if (state.mode === 'virtual') {
        f.hunger = 82; // Virtual tank fish stay hungry without permanent loss
      } else {
        f.alive = false;
        f.deathTimer = 0;
        addFloatingText(state, 'X_X', f.x, f.y - 16, '#94a3b8');
        continue;
      }
    }

    // Currency Drop Timer
    if (
      (f.species === 'guppy' && (f.stage >= 1 || f.starGuppy)) ||
      f.species === 'carnivore' ||
      f.species === 'beetlemuncher' ||
      f.species === 'ultravore'
    ) {
      f.dropTimer -= dt;
      if (f.dropTimer <= 0) {
        triggerFishDrop(state, f);
        f.dropTimer =
          f.species === 'ultravore'
            ? 14
            : f.species === 'beetlemuncher'
            ? 11
            : f.species === 'carnivore'
            ? 9.5
            : 8.5;
      }
    }

    // Breeder births Baby Guppies!
    if (f.species === 'breeder' && f.stage >= 1) {
      f.breedTimer -= dt;
      if (f.breedTimer <= 0 && state.fish.length < 36) {
        spawnFish(state, 'guppy', { x: f.x, y: f.y + 10, stage: 0 });
        spawnBurst(state, f.x, f.y + 8, '#fbcfe8', 8, 'bubble');
        f.breedTimer = f.stage >= 2 ? 12 : 17;
      }
    }

    // Determine target (Wadsworth shelter, Gumbo lure, Food/Prey, or wander)
    let targetX: number | null = null;
    let targetY: number | null = null;
    let speed = f.hunger > 55 ? 148 : 112;

    if (wadsworth && f.species === 'guppy' && f.stage <= 1) {
      targetX = wadsworth.x;
      targetY = wadsworth.y;
      speed = 145;
      if (dist(f.x, f.y, wadsworth.x, wadsworth.y) < 34) {
        f.shelteredByWadsworth = true;
        continue;
      }
    } else if (gumbo && f.species === 'guppy') {
      targetX = gumbo.x;
      targetY = gumbo.y;
      speed = 120;
    } else if ((f.species === 'guppy' || f.species === 'breeder') && f.hunger > 22) {
      let bestReachableDist = Infinity;
      let bestReachableIdx = -1;
      let bestFallbackDist = Infinity;
      let bestFallbackIdx = -1;

      for (let idx = 0; idx < state.foods.length; idx++) {
        const food = state.foods[idx];
        if (food.kind === 'star_potion' && !(f.species === 'guppy' && f.stage >= 2 && !f.starGuppy)) {
          continue;
        }
        const d = dist(f.x, f.y, food.x, food.y);
        const timeToReach = d / speed;
        const fallSpeed = Math.max(20, food.vy);
        const timeBeforeDespawn = Math.max(0, (FLOOR_Y + 12 - food.y) / fallSpeed);

        if (timeToReach <= timeBeforeDespawn + 0.35 && d < bestReachableDist) {
          bestReachableDist = d;
          bestReachableIdx = idx;
        }
        if (d < bestFallbackDist) {
          bestFallbackDist = d;
          bestFallbackIdx = idx;
        }
      }

      const bestIdx = bestReachableIdx !== -1 ? bestReachableIdx : bestFallbackIdx;
      const bestDist = bestReachableIdx !== -1 ? bestReachableDist : bestFallbackDist;

      if (bestIdx !== -1) {
        const food = state.foods[bestIdx];
        targetX = food.x;
        targetY = food.y;
        if (bestDist < 28) {
          state.foods.splice(bestIdx, 1);
          f.chompTimer = 0.25;
          soundEngine.chomp();
          if (food.kind === 'star_potion') {
            f.starGuppy = true;
            f.hunger = 0;
            spawnBurst(state, f.x, f.y, '#f472b6', 18, 'spark');
            addFloatingText(state, 'STAR GUPPY!', f.x, f.y - 26, '#f472b6', 1.15);
            soundEngine.grow();
          } else {
            const nutrition = food.kind === 'pellet_3' ? 68 : food.kind === 'pellet_2' ? 50 : 38;
            f.hunger = Math.max(0, f.hunger - nutrition);
            f.mealsEaten += food.kind === 'pellet_3' ? 2 : 1;
            checkFishGrowth(state, f);
          }
        }
      }
    } else if (f.hunger > 34) {
      if (f.species === 'carnivore' || f.species === 'guppycruncher') {
        // Hunt Small/Baby Guppies!
        let bestDist = Infinity;
        let preyIdx = -1;
        state.fish.forEach((other, idx) => {
          if (other.id !== f.id && other.alive && !other.shelteredByWadsworth && other.species === 'guppy' && other.stage === 0) {
            const d = dist(f.x, f.y, other.x, other.y);
            if (d < bestDist) {
              bestDist = d;
              preyIdx = idx;
            }
          }
        });
        if (preyIdx !== -1) {
          const prey = state.fish[preyIdx];
          targetX = prey.x;
          targetY = f.species === 'guppycruncher' ? FLOOR_Y - 12 : prey.y;
          if (bestDist < 34) {
            prey.alive = false;
            state.fish.splice(preyIdx, 1);
            if (preyIdx < i) i -= 1;
            f.hunger = 0;
            f.chompTimer = 0.3;
            soundEngine.chomp();
            spawnBurst(state, f.x, f.y, '#fca5a5', 10, 'bubble');
            if (f.species === 'guppycruncher') {
              spawnDrop(state, 'beetle', f.x, f.y - 20, { vy: -58 });
            }
          }
        }
      } else if (f.species === 'starcatcher') {
        // Crawl along floor catching Stars!
        let bestDist = Infinity;
        let starIdx = -1;
        state.drops.forEach((drop, idx) => {
          if (drop.kind === 'star') {
            const d = dist(f.x, f.y, drop.x, drop.y);
            if (d < bestDist) {
              bestDist = d;
              starIdx = idx;
            }
          }
        });
        if (starIdx !== -1) {
          const star = state.drops[starIdx];
          targetX = star.x;
          targetY = FLOOR_Y - 12;
          if (bestDist < 38) {
            state.drops.splice(starIdx, 1);
            f.hunger = 0;
            f.chompTimer = 0.25;
            soundEngine.chomp();
            spawnDrop(state, 'diamond', f.x, f.y - 24);
          }
        }
      } else if (f.species === 'beetlemuncher') {
        // Hunt rising Beetles!
        let bestDist = Infinity;
        let bIdx = -1;
        state.drops.forEach((drop, idx) => {
          if (drop.kind === 'beetle') {
            const d = dist(f.x, f.y, drop.x, drop.y);
            if (d < bestDist) {
              bestDist = d;
              bIdx = idx;
            }
          }
        });
        if (bIdx !== -1) {
          const b = state.drops[bIdx];
          targetX = b.x;
          targetY = b.y;
          if (bestDist < 36) {
            state.drops.splice(bIdx, 1);
            f.hunger = 0;
            f.chompTimer = 0.25;
            soundEngine.chomp();
            spawnDrop(state, 'pearl', f.x, f.y);
          }
        }
      } else if (f.species === 'ultravore') {
        // Hunt Carnivores!
        let bestDist = Infinity;
        let preyIdx = -1;
        state.fish.forEach((other, idx) => {
          if (other.id !== f.id && other.alive && other.species === 'carnivore') {
            const d = dist(f.x, f.y, other.x, other.y);
            if (d < bestDist) {
              bestDist = d;
              preyIdx = idx;
            }
          }
        });
        if (preyIdx !== -1) {
          const prey = state.fish[preyIdx];
          targetX = prey.x;
          targetY = prey.y;
          if (bestDist < 48) {
            state.fish.splice(preyIdx, 1);
            if (preyIdx < i) i -= 1;
            f.hunger = 0;
            f.chompTimer = 0.35;
            soundEngine.chomp();
            spawnDrop(state, 'chest', f.x, f.y);
          }
        }
      }
    }

    if (targetX !== null && targetY !== null) {
      const ang = Math.atan2(targetY - f.y, targetX - f.x);
      f.vx += (Math.cos(ang) * speed - f.vx) * Math.min(1, dt * 9);
      f.vy += (Math.sin(ang) * speed - f.vy) * Math.min(1, dt * 9);
    } else {
      // Gentle aquarium wandering
      if (Math.random() < dt * 0.65) {
        f.vx += (Math.random() - 0.5) * 70;
        f.vy += (Math.random() - 0.5) * 44;
      }
      const maxWander = 72;
      const spd = Math.hypot(f.vx, f.vy);
      if (spd > maxWander) {
        f.vx = (f.vx / spd) * maxWander;
        f.vy = (f.vy / spd) * maxWander;
      }
    }

    if (f.species === 'starcatcher' || f.species === 'guppycruncher') {
      f.y = FLOOR_Y - 12;
      f.vy = 0;
    } else {
      f.y += f.vy * dt;
    }
    f.x += f.vx * dt;

    if (f.x < 46) {
      f.x = 46;
      f.vx = Math.abs(f.vx);
    } else if (f.x > state.width - 46) {
      f.x = state.width - 46;
      f.vx = -Math.abs(f.vx);
    }
    if (f.y < TOP_MARGIN + 28) {
      f.y = TOP_MARGIN + 28;
      f.vy = Math.abs(f.vy);
    } else if (f.y > FLOOR_Y - 10) {
      f.y = FLOOR_Y - 10;
      f.vy = -Math.abs(f.vy);
    }

    if (Math.abs(f.vx) > 4) {
      f.facing = f.vx >= 0 ? 1 : -1;
    }
  }
}

function checkFishGrowth(state: GameState, f: FishEntity): void {
  if (f.species === 'guppy') {
    if (f.stage === 0 && f.mealsEaten >= 3) {
      f.stage = 1;
      spawnBurst(state, f.x, f.y, '#fef08a', 10, 'spark');
      soundEngine.grow();
    } else if (f.stage === 1 && f.mealsEaten >= 7) {
      f.stage = 2;
      spawnBurst(state, f.x, f.y, '#facc15', 14, 'spark');
      soundEngine.grow();
    } else if (f.stage === 2 && !f.starGuppy && f.mealsEaten >= 15) {
      f.stage = 3; // King Guppy!
      addFloatingText(state, 'KING GUPPY!', f.x, f.y - 28, '#fde047', 1.25);
      spawnBurst(state, f.x, f.y, '#fde047', 20, 'confetti');
      soundEngine.grow();
    }
  } else if (f.species === 'breeder') {
    if (f.stage === 0 && f.mealsEaten >= 3) {
      f.stage = 1;
      soundEngine.grow();
    } else if (f.stage === 1 && f.mealsEaten >= 7) {
      f.stage = 2;
      soundEngine.grow();
    }
  }
}

function updatePets(state: GameState, dt: number): void {
  const hasAliens = state.aliens.length > 0;

  for (const pet of state.pets) {
    if (!pet.alive) continue;
    pet.phase += dt * 4.5;
    if (pet.morphCooldown > 0) pet.morphCooldown = Math.max(0, pet.morphCooldown - dt);
    if (pet.punchTimer > 0) pet.punchTimer = Math.max(0, pet.punchTimer - dt);

    const form = pet.activeForm;

    switch (form) {
      case 'stinky': {
        pet.y = FLOOR_Y - 2;
        if (hasAliens) {
          pet.state = 'hiding';
          pet.vx = 0;
        } else {
          pet.state = 'idle';
          const STINKY_SPEED = 112;
          const slowFactor = hasActivePet(state, 'seymour') ? 0.5 : 1;

          // Always collect ANY collectible drop within reach so Stinky never walks past treasure!
          for (let di = state.drops.length - 1; di >= 0; di--) {
            const d = state.drops[di];
            if (d.kind === 'bomb' || d.edibleOnly || d.kind === 'beetle') continue;
            if (dist(pet.x, pet.y, d.x, d.y) < 42) {
              collectDrop(state, d, pet.x, pet.y - 20);
              state.drops.splice(di, 1);
            }
          }

          // Priority 1: Pick the nearest drop already on (or nearly on) the floor!
          let floorTarget: DropEntity | null = null;
          let bestFloorDist = Infinity;
          // Priority 2: If no floor drops exist, pick the falling drop Stinky can catch soonest!
          let fallingTarget: DropEntity | null = null;
          let bestCatchTime = Infinity;

          for (const d of state.drops) {
            if (d.kind === 'bomb' || d.edibleOnly || d.kind === 'beetle') continue;
            const horizDist = Math.abs(d.x - pet.x);
            if (d.y >= FLOOR_Y - 26) {
              if (horizDist < bestFloorDist) {
                bestFloorDist = horizDist;
                floorTarget = d;
              }
            } else {
              const fallSpeed = Math.max(20, d.vy * slowFactor);
              const tFall = Math.max(0, (FLOOR_Y - d.y) / fallSpeed);
              const tWalk = horizDist / STINKY_SPEED;
              const catchTime = Math.max(tFall, tWalk);
              if (catchTime < bestCatchTime) {
                bestCatchTime = catchTime;
                fallingTarget = d;
              }
            }
          }

          const targetDrop = floorTarget ?? fallingTarget;
          if (targetDrop) {
            const dx = targetDrop.x - pet.x;
            pet.vx = Math.abs(dx) <= 4 ? 0 : Math.sign(dx) * STINKY_SPEED;
          } else {
            if (Math.random() < dt * 0.4) pet.vx = (Math.random() < 0.5 ? -1 : 1) * 32;
          }
          pet.x = clamp(pet.x + pet.vx * dt, 52, state.width - 52);
          if (Math.abs(pet.vx) > 2) pet.facing = pet.vx >= 0 ? 1 : -1;
        }
        break;
      }

      case 'niko': {
        pet.y = FLOOR_Y - 12;
        pet.x = 115;
        pet.actionTimer -= dt;
        if (pet.state === 'idle' && pet.actionTimer <= 0) {
          pet.state = 'pearl_ready';
          pet.actionTimer = 9;
          addFloatingText(state, 'Pearl Ready!', pet.x, pet.y - 34, '#fff6d6');
        } else if (pet.state === 'pearl_ready' && pet.actionTimer <= 0) {
          pet.state = 'idle';
          pet.actionTimer = 14;
        }
        break;
      }

      case 'itchy':
      case 'gash': {
        const alien = state.aliens[0];
        if (alien && state.tank !== 5) {
          pet.state = 'attacking';
          const ang = Math.atan2(alien.y - pet.y, alien.x - pet.x);
          const spd = form === 'gash' ? 195 : 165;
          pet.vx = Math.cos(ang) * spd;
          pet.vy = Math.sin(ang) * spd;
          if (dist(pet.x, pet.y, alien.x, alien.y) < 42 && alien.kind !== 'gus' && !(alien.kind === 'psychosquid' && alien.psychoRed)) {
            damageAlien(state, alien, (form === 'gash' ? 9.5 : 3.8) * dt, pet.x, pet.y);
          }
        } else {
          pet.state = 'idle';
          wanderPet(pet, state, dt, 78);
          if (form === 'gash') {
            pet.actionTimer -= dt;
            if (pet.actionTimer <= 0 && state.fish.filter((f) => f.alive && f.species === 'guppy').length > 4) {
              const snackIdx = state.fish.findIndex((f) => f.alive && f.species === 'guppy' && f.stage === 0);
              if (snackIdx !== -1) {
                state.fish.splice(snackIdx, 1);
                soundEngine.chomp();
              }
              pet.actionTimer = 18;
            }
          }
        }
        movePet(pet, state, dt);
        break;
      }

      case 'prego': {
        wanderPet(pet, state, dt, 58);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        if (pet.actionTimer <= 0 && state.fish.length < 34) {
          spawnFish(state, 'guppy', { x: pet.x, y: pet.y + 8, stage: 0 });
          spawnBurst(state, pet.x, pet.y + 8, '#fbcfe8', 8, 'bubble');
          pet.actionTimer = 17;
        }
        break;
      }

      case 'zorf': {
        wanderPet(pet, state, dt, 62);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        const hungryFish = state.fish.find((f) => f.alive && f.hunger > 45 && (f.species === 'guppy' || f.species === 'breeder'));
        if (pet.actionTimer <= 0 && hungryFish) {
          state.foods.push({
            id: uid(state, 'food'),
            kind: 'pellet_2',
            x: pet.x,
            y: pet.y + 8,
            vx: 0,
            vy: 56,
            fromZorf: true,
            phase: 0
          });
          pet.actionTimer = 3.4;
        }
        break;
      }

      case 'clyde': {
        let bestDrop: DropEntity | null = null;
        let bestD = Infinity;
        for (const d of state.drops) {
          if (d.kind === 'bomb' || d.edibleOnly) continue;
          const dd = dist(pet.x, pet.y, d.x, d.y);
          if (dd < bestD) {
            bestD = dd;
            bestDrop = d;
          }
        }
        if (bestDrop) {
          const ang = Math.atan2(bestDrop.y - pet.y, bestDrop.x - pet.x);
          pet.vx = Math.cos(ang) * 98;
          pet.vy = Math.sin(ang) * 98;
          if (bestD < 34) {
            const idx = state.drops.indexOf(bestDrop);
            if (idx !== -1) {
              collectDrop(state, bestDrop, pet.x, pet.y);
              state.drops.splice(idx, 1);
            }
          }
        } else {
          wanderPet(pet, state, dt, 48);
        }
        movePet(pet, state, dt);
        break;
      }

      case 'vert': {
        wanderPet(pet, state, dt, 64);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        if (pet.actionTimer <= 0) {
          spawnDrop(state, 'gold', pet.x, pet.y);
          pet.actionTimer = 9.5;
        }
        break;
      }

      case 'rufus': {
        pet.y = FLOOR_Y - 4;
        const lowAlien = state.aliens.find((a) => a.y > state.height * 0.52);
        if (lowAlien && state.tank !== 5) {
          pet.state = 'attacking';
          pet.vx = Math.sign(lowAlien.x - pet.x) * 145;
          if (Math.abs(lowAlien.x - pet.x) < 50 && lowAlien.kind !== 'gus') {
            damageAlien(state, lowAlien, 8.5 * dt, pet.x, pet.y);
          }
        } else {
          pet.state = 'idle';
          if (Math.random() < dt * 0.5) pet.vx = (Math.random() < 0.5 ? -1 : 1) * 52;
        }
        pet.x = clamp(pet.x + pet.vx * dt, 52, state.width - 52);
        if (Math.abs(pet.vx) > 2) pet.facing = pet.vx >= 0 ? 1 : -1;
        break;
      }

      case 'meryl': {
        wanderPet(pet, state, dt, 56);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        if (pet.actionTimer <= 0) {
          soundEngine.sing();
          spawnBurst(state, pet.x, pet.y - 16, '#fde047', 10, 'note');
          state.fish.forEach((f) => {
            if (f.alive && f.species === 'guppy' && (f.stage >= 1 || f.starGuppy)) {
              triggerFishDrop(state, f);
            }
          });
          pet.actionTimer = 16;
        }
        break;
      }

      case 'wadsworth': {
        pet.state = hasAliens ? 'sheltering' : 'idle';
        wanderPet(pet, state, dt, hasAliens ? 32 : 52);
        movePet(pet, state, dt);
        break;
      }

      case 'seymour':
      case 'blip': {
        wanderPet(pet, state, dt, 62);
        movePet(pet, state, dt);
        break;
      }

      case 'shrapnel': {
        wanderPet(pet, state, dt, 58);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        if (pet.actionTimer <= 0) {
          spawnDrop(state, 'bomb', pet.x, pet.y + 12);
          pet.actionTimer = 14;
        }
        break;
      }

      case 'gumbo': {
        if (hasAliens) {
          const alien = state.aliens[0];
          const safeX = alien.x < state.width * 0.5 ? state.width - 140 : 140;
          const safeY = TOP_MARGIN + 110;
          const ang = Math.atan2(safeY - pet.y, safeX - pet.x);
          pet.vx = Math.cos(ang) * 115;
          pet.vy = Math.sin(ang) * 115;
        } else {
          wanderPet(pet, state, dt, 56);
        }
        movePet(pet, state, dt);
        break;
      }

      case 'rhubarb': {
        pet.y = FLOOR_Y - 4;
        if (Math.random() < dt * 0.6) pet.vx = (Math.random() < 0.5 ? -1 : 1) * 58;
        pet.x = clamp(pet.x + pet.vx * dt, 56, state.width - 56);
        state.fish.forEach((f) => {
          if (f.alive && f.species === 'guppy' && f.y > FLOOR_Y - 90 && dist(pet.x, pet.y, f.x, f.y) < 90) {
            f.vy = -120;
          }
        });
        break;
      }

      case 'nimbus': {
        // Glide near lower-mid water and bounce drops upward!
        let bestDrop: DropEntity | null = null;
        let bestD = Infinity;
        for (const d of state.drops) {
          if (d.kind === 'bomb' || d.kind === 'beetle') continue;
          if (d.y > state.height * 0.52) {
            const dd = dist(pet.x, pet.y, d.x, d.y);
            if (dd < bestD) {
              bestD = dd;
              bestDrop = d;
            }
          }
        }
        if (bestDrop) {
          const ang = Math.atan2(bestDrop.y + 16 - pet.y, bestDrop.x - pet.x);
          pet.vx = Math.cos(ang) * 135;
          pet.vy = Math.sin(ang) * 105;
          if (bestD < 44) {
            bestDrop.vy = -145;
            bestDrop.y -= 18;
            bestDrop.life = Math.max(0, bestDrop.life - 3);
            spawnBurst(state, bestDrop.x, bestDrop.y, '#93c5fd', 5, 'bubble');
          }
        } else {
          wanderPet(pet, state, dt, 70);
        }
        movePet(pet, state, dt);
        break;
      }

      case 'amp': {
        wanderPet(pet, state, dt, 72);
        movePet(pet, state, dt);
        if (pet.state !== 'charging') {
          pet.actionTimer -= dt;
          if (pet.actionTimer <= 0) {
            pet.state = 'charging';
            addFloatingText(state, 'AMP CHARGED! Tap!', pet.x, pet.y - 32, '#facc15');
          }
        }
        break;
      }

      case 'angie': {
        const deadFish = state.fish.find((f) => !f.alive);
        if (deadFish) {
          const ang = Math.atan2(deadFish.y - pet.y, deadFish.x - pet.x);
          pet.vx = Math.cos(ang) * 145;
          pet.vy = Math.sin(ang) * 145;
          if (dist(pet.x, pet.y, deadFish.x, deadFish.y) < 36) {
            deadFish.alive = true;
            deadFish.hunger = 15;
            deadFish.deathTimer = 0;
            spawnBurst(state, deadFish.x, deadFish.y, '#fef08a', 18, 'spark');
            addFloatingText(state, 'REVIVED!', deadFish.x, deadFish.y - 26, '#fef08a', 1.15);
            soundEngine.sing();
          }
        } else {
          wanderPet(pet, state, dt, 62);
        }
        movePet(pet, state, dt);
        break;
      }

      case 'brinkley': {
        let foodIdx = -1;
        let bestFoodDist = Infinity;
        for (let fi = 0; fi < state.foods.length; fi++) {
          const candidate = state.foods[fi];
          if (candidate.kind === 'star_potion') continue;
          const fd = dist(pet.x, pet.y, candidate.x, candidate.y);
          if (fd < bestFoodDist) {
            bestFoodDist = fd;
            foodIdx = fi;
          }
        }
        if (foodIdx !== -1) {
          const food = state.foods[foodIdx];
          const ang = Math.atan2(food.y - pet.y, food.x - pet.x);
          pet.vx = Math.cos(ang) * 105;
          pet.vy = Math.sin(ang) * 105;
          if (bestFoodDist < 34) {
            state.foods.splice(foodIdx, 1);
            pet.chargeCount += 1;
            soundEngine.chomp();
            if (pet.chargeCount >= 3) {
              pet.chargeCount = 0;
              const rewards: DropKind[] = ['star', 'diamond', 'pearl', 'chest'];
              const pick = rewards[Math.min(rewards.length - 1, Math.floor(Math.random() * 4))];
              spawnDrop(state, pick, pet.x, pet.y);
            }
          }
        } else {
          wanderPet(pet, state, dt, 54);
        }
        movePet(pet, state, dt);
        break;
      }

      case 'nostradamus': {
        wanderPet(pet, state, dt, 58);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        if (pet.actionTimer <= 0) {
          spawnDrop(state, 'snot', pet.x, pet.y + 8);
          pet.actionTimer = 11;
        }
        break;
      }

      case 'stanley': {
        wanderPet(pet, state, dt, 66);
        movePet(pet, state, dt);
        pet.actionTimer -= dt;
        if (pet.actionTimer <= 0 && (state.projectiles.length > 0 || state.aliens.length > 0)) {
          if (state.projectiles.length > 0) {
            const p = state.projectiles.shift()!;
            fireLaserVisual(state, pet.x, pet.y, p.x, p.y);
            spawnBurst(state, p.x, p.y, '#34d399', 12, 'spark');
            pet.actionTimer = 1.6;
          } else if (state.aliens.length > 0 && state.tank !== 5) {
            const target = state.aliens[0];
            if (target.kind !== 'gus' && !(target.kind === 'psychosquid' && target.psychoRed)) {
              fireLaserVisual(state, pet.x, pet.y, target.x, target.y);
              damageAlien(state, target, 5.5, pet.x, pet.y);
            }
            pet.actionTimer = 2.0;
          }
        }
        break;
      }

      case 'walter': {
        if (pet.state === 'sleeping') {
          pet.actionTimer -= dt;
          if (pet.actionTimer <= 0) pet.state = 'idle';
        }
        wanderPet(pet, state, dt, pet.state === 'sleeping' ? 18 : 66);
        movePet(pet, state, dt);
        break;
      }

      default: {
        wanderPet(pet, state, dt, 62);
        movePet(pet, state, dt);
        break;
      }
    }
  }
}

function wanderPet(pet: PetEntity, state: GameState, dt: number, maxSpd: number): void {
  if (Math.random() < dt * 0.7) {
    pet.vx += (Math.random() - 0.5) * 65;
    pet.vy += (Math.random() - 0.5) * 45;
  }
  const spd = Math.hypot(pet.vx, pet.vy);
  if (spd > maxSpd) {
    pet.vx = (pet.vx / spd) * maxSpd;
    pet.vy = (pet.vy / spd) * maxSpd;
  }
  if (pet.y < TOP_MARGIN + 38) pet.vy = Math.abs(pet.vy) + 15;
  if (pet.y > FLOOR_Y - 36) pet.vy = -Math.abs(pet.vy) - 15;
  if (pet.x < 54) pet.vx = Math.abs(pet.vx) + 15;
  if (pet.x > state.width - 54) pet.vx = -Math.abs(pet.vx) - 15;
}

function movePet(pet: PetEntity, state: GameState, dt: number): void {
  pet.x = clamp(pet.x + pet.vx * dt, 44, state.width - 44);
  pet.y = clamp(pet.y + pet.vy * dt, TOP_MARGIN + 26, FLOOR_Y - 12);
  if (Math.abs(pet.vx) > 4) pet.facing = pet.vx >= 0 ? 1 : -1;
}

function updateAliens(state: GameState, dt: number): void {
  for (let i = state.aliens.length - 1; i >= 0; i--) {
    const alien = state.aliens[i];
    const stats = ALIEN_STATS[alien.kind];
    alien.phase += dt * 6;
    if (alien.hitFlash > 0) alien.hitFlash = Math.max(0, alien.hitFlash - dt);
    if (alien.invincibleTimer > 0) alien.invincibleTimer = Math.max(0, alien.invincibleTimer - dt);

    // Psychosquid Blue <-> Red mode switch
    if (alien.kind === 'psychosquid') {
      alien.modeTimer -= dt;
      if (alien.modeTimer <= 0) {
        alien.psychoRed = !alien.psychoRed;
        alien.modeTimer = alien.psychoRed ? 4.2 : 6.2;
        if (alien.psychoRed) {
          addFloatingText(state, 'RED MODE - DO NOT SHOOT!', alien.x, alien.y - 48, '#ef4444', 1.1);
        }
      }
    }

    // Cyrax Boss AI
    if (alien.kind === 'cyrax') {
      alien.x = state.width * 0.5 + Math.sin(state.time * 0.85) * (state.width * 0.3);
      alien.y = 148 + Math.sin(state.time * 1.6) * 28;
      alien.summonTimer -= dt;
      if (alien.summonTimer <= 0) {
        const subCount = state.aliens.filter((a) => a.kind !== 'cyrax').length;
        if (subCount < 4) {
          if (Math.random() < 0.65) {
            spawnAlien(state, 'minisylvester', alien.x + (Math.random() - 0.5) * 80, alien.y + 45);
          } else {
            const roster: AlienKind[] = ['sylvester', 'balrog', 'destructor', 'psychosquid'];
            const pick = roster[Math.floor(Math.random() * roster.length)];
            spawnAlien(state, pick, alien.x, alien.y + 60);
          }
        }
        alien.summonTimer = 5.2;
      }
      continue;
    }

    // Destructor & Ulysses sit low and launch homing projectiles
    if (alien.kind === 'destructor' || alien.kind === 'ulysses') {
      const desiredY = FLOOR_Y - 45;
      alien.vy += (desiredY - alien.y) * 2 * dt;
      if (Math.random() < dt * 0.6) alien.vx = (Math.random() < 0.5 ? -1 : 1) * stats.speed;
      alien.x = clamp(alien.x + alien.vx * dt, 70, state.width - 70);
      alien.y = clamp(alien.y + alien.vy * dt, TOP_MARGIN + 60, FLOOR_Y - 26);
      alien.attackTimer -= dt;
      if (alien.attackTimer <= 0 && state.projectiles.length < 6) {
        state.projectiles.push({
          id: uid(state, 'proj'),
          kind: alien.kind === 'destructor' ? 'missile' : 'orb',
          x: alien.x,
          y: alien.y - 24,
          vx: (Math.random() - 0.5) * 60,
          vy: -80,
          hp: alien.kind === 'ulysses' ? 2 : 1,
          phase: 0
        });
        alien.attackTimer = alien.kind === 'destructor' ? 3.2 : 3.8;
      }
      continue;
    }

    // Gus eats player food pellets to explode!
    if (alien.kind === 'gus' && state.tank !== 5) {
      let bestFoodIdx = -1;
      let bestFoodDist = Infinity;
      state.foods.forEach((food, idx) => {
        const d = dist(alien.x, alien.y, food.x, food.y);
        if (d < bestFoodDist) {
          bestFoodDist = d;
          bestFoodIdx = idx;
        }
      });
      if (bestFoodIdx !== -1) {
        const food = state.foods[bestFoodIdx];
        const ang = Math.atan2(food.y - alien.y, food.x - alien.x);
        alien.vx += (Math.cos(ang) * 110 - alien.vx) * dt * 4;
        alien.vy += (Math.sin(ang) * 110 - alien.vy) * dt * 4;
        if (bestFoodDist < 38) {
          state.foods.splice(bestFoodIdx, 1);
          alien.gusFoodEaten += food.kind === 'pellet_3' ? 3 : food.kind === 'pellet_2' ? 2 : 1;
          soundEngine.chomp();
          addFloatingText(
            state,
            `GUS ${alien.gusFoodEaten}/${alien.gusFoodToBurst}`,
            alien.x,
            alien.y - 44,
            '#fde047'
          );
          if (alien.gusFoodEaten >= alien.gusFoodToBurst) {
            killAlien(state, alien);
            continue;
          }
        }
      }
    }

    // Chase nearest target (pets in Tank 5, fish in Tanks 1-4)
    if (state.tank === 5) {
      let bestPet: PetEntity | null = null;
      let bestD = Infinity;
      for (const p of state.pets) {
        if (!p.alive) continue;
        const d = dist(alien.x, alien.y, p.x, p.y);
        if (d < bestD) {
          bestD = d;
          bestPet = p;
        }
      }
      if (bestPet) {
        const ang = Math.atan2(bestPet.y - alien.y, bestPet.x - alien.x);
        alien.vx += (Math.cos(ang) * stats.speed - alien.vx) * dt * 3.5;
        alien.vy += (Math.sin(ang) * stats.speed - alien.vy) * dt * 3.5;
        if (bestD < stats.radius + 14) {
          bestPet.hp -= 12 * dt;
          if (bestPet.hp <= 0) {
            bestPet.alive = false;
            spawnBurst(state, bestPet.x, bestPet.y, '#ef4444', 16, 'spark');
            addFloatingText(state, `${bestPet.petId.toUpperCase()} KO!`, bestPet.x, bestPet.y - 24, '#ef4444');
          }
        }
      }
    } else {
      let bestFishIdx = -1;
      let bestD = Infinity;
      state.fish.forEach((f, idx) => {
        if (!f.alive || f.shelteredByWadsworth) return;
        const d = dist(alien.x, alien.y, f.x, f.y);
        if (d < bestD) {
          bestD = d;
          bestFishIdx = idx;
        }
      });
      if (bestFishIdx !== -1) {
        const target = state.fish[bestFishIdx];
        const ang = Math.atan2(target.y - alien.y, target.x - alien.x);
        alien.vx += (Math.cos(ang) * stats.speed - alien.vx) * dt * 3.2;
        alien.vy += (Math.sin(ang) * stats.speed - alien.vy) * dt * 3.2;
        if (bestD < stats.radius + 10) {
          target.alive = false;
          target.deathTimer = 0;
          soundEngine.chomp();
          spawnBurst(state, target.x, target.y, '#fca5a5', 10, 'bubble');
        }
      }
    }

    alien.x = clamp(alien.x + alien.vx * dt, 58, state.width - 58);
    alien.y = clamp(alien.y + alien.vy * dt, TOP_MARGIN + 46, FLOOR_Y - 18);
    if (Math.abs(alien.vx) > 5) alien.facing = alien.vx >= 0 ? 1 : -1;
  }
}

function updateProjectiles(state: GameState, dt: number): void {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.phase += dt * 8;
    const speed = p.kind === 'missile' ? 105 : 88;

    let targetX = state.width * 0.5;
    let targetY = state.height * 0.35;
    let hitFishIdx = -1;
    let bestD = Infinity;

    if (state.tank === 5) {
      for (const pet of state.pets) {
        if (!pet.alive) continue;
        const d = dist(p.x, p.y, pet.x, pet.y);
        if (d < bestD) {
          bestD = d;
          targetX = pet.x;
          targetY = pet.y;
          if (d < 26) {
            pet.hp -= 10;
            if (pet.hp <= 0) pet.alive = false;
            spawnBurst(state, p.x, p.y, '#ef4444', 14, 'spark');
            state.projectiles.splice(i, 1);
            hitFishIdx = -2;
            break;
          }
        }
      }
      if (hitFishIdx === -2) continue;
    } else {
      state.fish.forEach((f, idx) => {
        if (!f.alive || f.shelteredByWadsworth) return;
        const d = dist(p.x, p.y, f.x, f.y);
        if (d < bestD) {
          bestD = d;
          targetX = f.x;
          targetY = f.y;
          if (d < 24) hitFishIdx = idx;
        }
      });
      if (hitFishIdx !== -1) {
        const victim = state.fish[hitFishIdx];
        victim.alive = false;
        victim.deathTimer = 0;
        spawnBurst(state, p.x, p.y, '#ef4444', 14, 'spark');
        soundEngine.explosion();
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    const ang = Math.atan2(targetY - p.y, targetX - p.x);
    p.vx += (Math.cos(ang) * speed - p.vx) * dt * 4;
    p.vy += (Math.sin(ang) * speed - p.vy) * dt * 4;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (p.x < -30 || p.x > state.width + 30 || p.y < -30 || p.y > state.height + 30) {
      state.projectiles.splice(i, 1);
    }
  }
}
