export type GameMode = 'adventure' | 'timetrial' | 'challenge' | 'virtual' | 'bonus';

export type FishSpecies =
  | 'guppy'
  | 'carnivore'
  | 'starcatcher'
  | 'guppycruncher'
  | 'beetlemuncher'
  | 'breeder'
  | 'ultravore';

export type PetId =
  | 'stinky'
  | 'niko'
  | 'itchy'
  | 'prego'
  | 'zorf'
  | 'clyde'
  | 'vert'
  | 'rufus'
  | 'meryl'
  | 'wadsworth'
  | 'seymour'
  | 'shrapnel'
  | 'gumbo'
  | 'blip'
  | 'rhubarb'
  | 'nimbus'
  | 'amp'
  | 'gash'
  | 'angie'
  | 'presto'
  | 'brinkley'
  | 'nostradamus'
  | 'stanley'
  | 'walter';

export type AlienKind =
  | 'sylvester'
  | 'balrog'
  | 'gus'
  | 'destructor'
  | 'ulysses'
  | 'psychosquid'
  | 'bilaterus'
  | 'cyrax'
  | 'minisylvester';

export type DropKind =
  | 'silver'
  | 'gold'
  | 'star'
  | 'diamond'
  | 'pearl'
  | 'niko_pearl'
  | 'beetle'
  | 'chest'
  | 'bomb'
  | 'snot'
  | 'shell_silver'
  | 'shell_gold'
  | 'shell_star'
  | 'shell_diamond'
  | 'shell_pearl'
  | 'shell_chest';

export type FoodKind = 'pellet_1' | 'pellet_2' | 'pellet_3' | 'star_potion';

export interface FishEntity {
  id: string;
  species: FishSpecies;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  stage: number; // guppy: 0=small, 1=medium, 2=large, 3=king; breeder: 0..2
  starGuppy: boolean;
  hunger: number; // 0 (full) -> 100 (starving/dead)
  mealsEaten: number;
  dropTimer: number;
  breedTimer: number;
  alive: boolean;
  deathTimer: number; // floats up while dead; Angie can revive before it disappears!
  shelteredByWadsworth: boolean;
  swimPhase: number;
  chompTimer: number;
  tint?: string;
  name?: string;
  virtualRecordId?: string;
}

export interface PetEntity {
  id: string;
  petId: PetId;
  activeForm: PetId; // differs only for Presto morphing
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  actionTimer: number;
  phase: number;
  state: 'idle' | 'hiding' | 'pearl_ready' | 'attacking' | 'charging' | 'sleeping' | 'sheltering';
  chargeCount: number; // Amp charge / Walter punches / Brinkley feed count
  hp: number; // Used in Tank 5 Cyrax battle
  maxHp: number;
  alive: boolean;
  morphCooldown: number;
  punchTimer: number;
}

export interface AlienProjectile {
  id: string;
  kind: 'missile' | 'orb';
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  targetFishId?: string;
  phase: number;
}

export interface AlienEntity {
  id: string;
  kind: AlienKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  phase: number;
  hitFlash: number;
  attackTimer: number;
  modeTimer: number;
  psychoRed: boolean; // Psychosquid heals when shot in red mode
  bilaterusHead2Alive: boolean; // Second head for Bilaterus
  bilaterusHead1Hp: number;
  bilaterusHead2Hp: number;
  gusFoodEaten: number;
  gusFoodToBurst: number;
  invincibleTimer: number;
  summonTimer: number;
}

export interface FoodEntity {
  id: string;
  kind: FoodKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromZorf?: boolean;
  phase: number;
}

export interface DropEntity {
  id: string;
  kind: DropKind;
  value: number;
  isShell: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  phase: number;
  edibleOnly?: boolean;
}

export interface LaserBeam {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'bubble' | 'spark' | 'ring' | 'note' | 'bolt' | 'confetti';
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export type ShopActionId =
  | 'buy_guppy'
  | 'buy_breeder'
  | 'upgrade_food_quality'
  | 'upgrade_food_count'
  | 'buy_carnivore'
  | 'buy_star_potion'
  | 'buy_starcatcher'
  | 'buy_guppycruncher'
  | 'buy_beetlemuncher'
  | 'buy_ultravore'
  | 'upgrade_laser'
  | 'buy_egg_piece';

export interface ShopSlot {
  slotIndex: number;
  action: ShopActionId;
  label: string;
  shortLabel: string;
  cost: number;
  locked: boolean;
  maxed: boolean;
  badge?: string;
}

export interface TankLevelConfig {
  tank: number; // 1..5
  level: number; // 1..5 (Tank 5 has level 1)
  title: string;
  eggPrice: number;
  unlockPet: PetId;
  aliens: AlienKind[];
  doubleAlienChance: number;
  alienInterval: number; // seconds between waves
  hasFoodUpgrades: boolean;
  hasTier1Special: boolean;
  hasTier2Special: boolean;
  hasLaserUpgrade: boolean;
  startsWithMessage?: string;
}

export interface GameState {
  mode: GameMode;
  tank: number; // 1..5
  level: number; // 1..5
  width: number;
  height: number;
  time: number;
  money: number;
  shellsEarned: number;
  foodQuality: number; // 1..3
  foodMaxCount: number; // 1..10
  laserLevel: number; // 1..10
  eggPieces: number; // 0..3
  eggPrice: number;
  hasBoughtRequiredFish: boolean; // Classic Insaniquarium egg unlock rule (or Blip auto-unlocks!)
  fish: FishEntity[];
  pets: PetEntity[];
  aliens: AlienEntity[];
  projectiles: AlienProjectile[];
  foods: FoodEntity[];
  drops: DropEntity[];
  lasers: LaserBeam[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  alienWarningTimer: number;
  nextAlienTimer: number;
  alienSpawnX: number;
  alienSpawnY: number;
  nextAlienPreview: AlienKind;
  alienWavesSurvived: number;
  challengePriceBump: number;
  modeTimer: number; // countdown for Time Trial (300s) & Bonus Round (30s)
  paused: boolean;
  status: 'playing' | 'won' | 'lost' | 'bonus_done' | 'timetrial_done';
  loseReason?: string;
  bannerText?: string;
  bannerTimer: number;
  screenShake: number;
  bubbulator: boolean;
  alienAttractor: boolean;
  prestoPickerOpen: boolean;
  vacuumActive: boolean;
  vacuumX: number;
  vacuumY: number;
  nextId: number;
}
