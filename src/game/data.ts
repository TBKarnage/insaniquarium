import type { AlienKind, PetId, TankLevelConfig } from './types';

export interface PetMeta {
  id: PetId;
  name: string;
  species: string;
  category: 'collection' | 'income' | 'defense' | 'support';
  unlockLabel: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  bonusCost?: number; // Shells in Virtual Tank store
}

export const PET_CATALOG: Record<PetId, PetMeta> = {
  stinky: {
    id: 'stinky',
    name: 'Stinky',
    species: 'Snail',
    category: 'collection',
    unlockLabel: 'Tank 1-1',
    description: 'Patrols the tank floor collecting coins you might miss. Hides in his shell during alien attacks.',
    primaryColor: '#e9c46a',
    accentColor: '#b5651d'
  },
  niko: {
    id: 'niko',
    name: 'Niko',
    species: 'Oyster',
    category: 'income',
    unlockLabel: 'Tank 1-2',
    description: 'Periodically opens his shell to reveal a valuable Pearl ($250). Tap it before he closes!',
    primaryColor: '#d8b4e2',
    accentColor: '#fff6d6'
  },
  itchy: {
    id: 'itchy',
    name: 'Itchy',
    species: 'Swordfish',
    category: 'defense',
    unlockLabel: 'Tank 1-3',
    description: 'Fearless swordfish who charges and stabs invading aliens to help defend your tank.',
    primaryColor: '#3aa0ff',
    accentColor: '#ff4d6d'
  },
  prego: {
    id: 'prego',
    name: 'Prego',
    species: 'Momma Fish',
    category: 'support',
    unlockLabel: 'Tank 1-4',
    description: 'Automatically births a fresh Baby Guppy every few seconds to keep your tank thriving.',
    primaryColor: '#ff8fab',
    accentColor: '#ffd166'
  },
  zorf: {
    id: 'zorf',
    name: 'Zorf',
    species: 'Seahorse',
    category: 'support',
    unlockLabel: 'Tank 1-5',
    description: 'Drops upgraded green fish food pellets whenever your fish get hungry.',
    primaryColor: '#c77dff',
    accentColor: '#ffe066'
  },
  clyde: {
    id: 'clyde',
    name: 'Clyde',
    species: 'Jellyfish',
    category: 'collection',
    unlockLabel: 'Tank 2-1',
    description: 'Drifts gently through the entire aquarium, scooping up every coin and diamond he touches.',
    primaryColor: '#ff70a6',
    accentColor: '#ffd6e0'
  },
  vert: {
    id: 'vert',
    name: 'Vert',
    species: 'Skeleton Fish',
    category: 'income',
    unlockLabel: 'Tank 2-2',
    description: 'Drops Gold Coins ($35) just like a Large Guppy, and never needs food to survive!',
    primaryColor: '#f1f5f9',
    accentColor: '#64748b'
  },
  rufus: {
    id: 'rufus',
    name: 'Rufus',
    species: 'Fiddler Crab',
    category: 'defense',
    unlockLabel: 'Tank 2-3',
    description: 'Deals heavy claw damage to aliens lured near the bottom of the tank — great vs. Destructor!',
    primaryColor: '#ef4444',
    accentColor: '#fbbf24'
  },
  meryl: {
    id: 'meryl',
    name: 'Meryl',
    species: 'Mermaid',
    category: 'income',
    unlockLabel: 'Tank 2-4',
    description: 'Sings enchanting melodies that inspire all guppies to drop extra coins right away!',
    primaryColor: '#2ec4b6',
    accentColor: '#ffd166'
  },
  wadsworth: {
    id: 'wadsworth',
    name: 'Wadsworth',
    species: 'Blue Whale',
    category: 'defense',
    unlockLabel: 'Tank 2-5',
    description: 'Opens his mouth during alien attacks to shelter small and medium guppies safely inside.',
    primaryColor: '#3b82f6',
    accentColor: '#bfdbfe'
  },
  seymour: {
    id: 'seymour',
    name: 'Seymour',
    species: 'Sea Turtle',
    category: 'collection',
    unlockLabel: 'Tank 3-1',
    description: 'His calm aura slows down all falling coins, diamonds, and treasures by half!',
    primaryColor: '#22c55e',
    accentColor: '#86efac'
  },
  shrapnel: {
    id: 'shrapnel',
    name: 'Shrapnel',
    species: 'Robot Fish',
    category: 'income',
    unlockLabel: 'Tank 3-2',
    description: 'Drops bombs worth $150 when clicked — click them fast before they explode near a fish!',
    primaryColor: '#94a3b8',
    accentColor: '#f97316'
  },
  gumbo: {
    id: 'gumbo',
    name: 'Gumbo',
    species: 'Anglerfish',
    category: 'defense',
    unlockLabel: 'Tank 3-3',
    description: 'Uses his glowing head lantern during alien attacks to lure guppies safely away from danger.',
    primaryColor: '#6366f1',
    accentColor: '#fef08a'
  },
  blip: {
    id: 'blip',
    name: 'Blip',
    species: 'Porpoise',
    category: 'support',
    unlockLabel: 'Tank 3-4',
    description: 'Unlocks all shop items immediately, reveals alien spawn radar & HP bars, and marks hungry fish.',
    primaryColor: '#38bdf8',
    accentColor: '#e0f2fe'
  },
  rhubarb: {
    id: 'rhubarb',
    name: 'Rhubarb',
    species: 'Hermit Crab',
    category: 'support',
    unlockLabel: 'Tank 3-5',
    description: 'Snaps his claws at fish drifting near the floor, keeping them safely up near the top.',
    primaryColor: '#f97316',
    accentColor: '#fed7aa'
  },
  nimbus: {
    id: 'nimbus',
    name: 'Nimbus',
    species: 'Manta Ray',
    category: 'collection',
    unlockLabel: 'Tank 4-1',
    description: 'Glides beneath falling coins and food, tossing them back up into the water.',
    primaryColor: '#60a5fa',
    accentColor: '#e0e7ff'
  },
  amp: {
    id: 'amp',
    name: 'Amp',
    species: 'Electric Eel',
    category: 'income',
    unlockLabel: 'Tank 4-2',
    description: 'Charges with electricity; tap him when glowing to electrocute all guppies into Diamonds ($200 each)!',
    primaryColor: '#facc15',
    accentColor: '#38bdf8'
  },
  gash: {
    id: 'gash',
    name: 'Gash',
    species: 'Shark',
    category: 'defense',
    unlockLabel: 'Tank 4-3',
    description: 'Vicious alien hunter dealing massive damage — occasionally snacks on a baby guppy.',
    primaryColor: '#475569',
    accentColor: '#f8fafc'
  },
  angie: {
    id: 'angie',
    name: 'Angie',
    species: 'Angelfish',
    category: 'support',
    unlockLabel: 'Tank 4-4',
    description: 'Swims to recently fallen fish and revives them back to full health with an angelic glow!',
    primaryColor: '#fde047',
    accentColor: '#ffffff'
  },
  presto: {
    id: 'presto',
    name: 'Presto',
    species: 'Wizard Tadpole',
    category: 'support',
    unlockLabel: 'Tank 5 Boss',
    description: 'Tap Presto anytime to shapeshift him into ANY other pet you have unlocked!',
    primaryColor: '#a855f7',
    accentColor: '#facc15'
  },
  brinkley: {
    id: 'brinkley',
    name: 'Brinkley',
    species: 'Scuba Elephant',
    category: 'income',
    unlockLabel: 'Bonus Store',
    description: 'Eats fish food pellets and every 3rd meal drops a Star, Diamond, Pearl, or Treasure Chest!',
    primaryColor: '#94a3b8',
    accentColor: '#fb7185',
    bonusCost: 2000
  },
  nostradamus: {
    id: 'nostradamus',
    name: 'Nostradamus',
    species: 'Nose Fish',
    category: 'defense',
    unlockLabel: 'Bonus Store',
    description: 'Drops $1 nose-drops and unleashes a Sneeze of Power that delays approaching alien attacks!',
    primaryColor: '#fda4af',
    accentColor: '#86efac',
    bonusCost: 2500
  },
  stanley: {
    id: 'stanley',
    name: 'Stanley',
    species: 'Sea Serpent',
    category: 'defense',
    unlockLabel: 'Bonus Store',
    description: 'Throws sports balls at aliens and can knock Destructor missiles & Ulysses orbs right out of the water!',
    primaryColor: '#34d399',
    accentColor: '#fbbf24',
    bonusCost: 3000
  },
  walter: {
    id: 'walter',
    name: 'Walter',
    species: 'Boxer Penguin',
    category: 'income',
    unlockLabel: 'Bonus Store',
    description: 'Tap Walter to fire a spring-loaded boxing glove that punches nearby fish & pets to drop instant loot!',
    primaryColor: '#1e293b',
    accentColor: '#ef4444',
    bonusCost: 3500
  }
};

export const ADVENTURE_PET_ORDER: PetId[] = [
  'stinky',
  'niko',
  'itchy',
  'prego',
  'zorf',
  'clyde',
  'vert',
  'rufus',
  'meryl',
  'wadsworth',
  'seymour',
  'shrapnel',
  'gumbo',
  'blip',
  'rhubarb',
  'nimbus',
  'amp',
  'gash',
  'angie',
  'presto'
];

export const BONUS_PETS: PetId[] = ['brinkley', 'nostradamus', 'stanley', 'walter'];

export const ALL_PET_IDS: PetId[] = [...ADVENTURE_PET_ORDER, ...BONUS_PETS];

export const TANK_THEMES: Record<
  number,
  {
    name: string;
    subtitle: string;
    topColor: string;
    midColor: string;
    bottomColor: string;
    sandTop: string;
    sandBottom: string;
    rayColor: string;
    kelpColor: string;
    accentCoral: string;
  }
> = {
  1: {
    name: 'Tank 1: Sunny Coral Reef',
    subtitle: 'Guppies & Carnivores',
    topColor: '#29b6f6',
    midColor: '#0288d1',
    bottomColor: '#014f86',
    sandTop: '#f3d088',
    sandBottom: '#c9974c',
    rayColor: 'rgba(255, 255, 215, 0.16)',
    kelpColor: '#22a858',
    accentCoral: '#ff6b8b'
  },
  2: {
    name: 'Tank 2: Starlight Kelp Lagoon',
    subtitle: 'Star Guppies & Starcatchers',
    topColor: '#1e6091',
    midColor: '#184e77',
    bottomColor: '#0c2340',
    sandTop: '#7f9cb8',
    sandBottom: '#435b75',
    rayColor: 'rgba(170, 225, 255, 0.14)',
    kelpColor: '#2ec4b6',
    accentCoral: '#c77dff'
  },
  3: {
    name: 'Tank 3: Murky Kelp Cavern',
    subtitle: 'Guppycrunchers & Beetlemunchers',
    topColor: '#2d6a4f',
    midColor: '#1b4332',
    bottomColor: '#0d261c',
    sandTop: '#9c8b5e',
    sandBottom: '#5e5033',
    rayColor: 'rgba(216, 243, 162, 0.13)',
    kelpColor: '#52b788',
    accentCoral: '#f4a261'
  },
  4: {
    name: 'Tank 4: Abyssal Pirate Deep',
    subtitle: 'Breeders, Carnivores & Ultravores',
    topColor: '#1d3557',
    midColor: '#122240',
    bottomColor: '#070f21',
    sandTop: '#8d6e63',
    sandBottom: '#4e342e',
    rayColor: 'rgba(120, 175, 255, 0.12)',
    kelpColor: '#3d5a80',
    accentCoral: '#e63946'
  },
  5: {
    name: 'Tank 5: Dr. Cyrax Lair',
    subtitle: 'Final Boss — Protect All Your Pets!',
    topColor: '#2b1055',
    midColor: '#1a0b38',
    bottomColor: '#090314',
    sandTop: '#4c2c69',
    sandBottom: '#231136',
    rayColor: 'rgba(130, 255, 160, 0.13)',
    kelpColor: '#4ade80',
    accentCoral: '#c084fc'
  }
};

export const ADVENTURE_LEVELS: TankLevelConfig[] = [
  // TANK 1
  {
    tank: 1,
    level: 1,
    title: 'Tank 1-1',
    eggPrice: 150,
    unlockPet: 'stinky',
    aliens: [],
    doubleAlienChance: 0,
    alienInterval: 999,
    hasFoodUpgrades: false,
    hasTier1Special: false,
    hasTier2Special: false,
    hasLaserUpgrade: false,
    startsWithMessage: 'Tap the tank to feed your guppies! Collect coins and buy 3 Egg Pieces to hatch Stinky!'
  },
  {
    tank: 1,
    level: 2,
    title: 'Tank 1-2',
    eggPrice: 500,
    unlockPet: 'niko',
    aliens: ['sylvester'],
    doubleAlienChance: 0,
    alienInterval: 42,
    hasFoodUpgrades: true,
    hasTier1Special: false,
    hasTier2Special: false,
    hasLaserUpgrade: false,
    startsWithMessage: 'Watch out for Sylvester! Tap aliens repeatedly to zap them with your laser!'
  },
  {
    tank: 1,
    level: 3,
    title: 'Tank 1-3',
    eggPrice: 2000,
    unlockPet: 'itchy',
    aliens: ['sylvester'],
    doubleAlienChance: 0,
    alienInterval: 40,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: false,
    hasLaserUpgrade: true,
    startsWithMessage: 'Carnivores eat baby guppies and drop $200 Diamonds! Upgrade your Laser too.'
  },
  {
    tank: 1,
    level: 4,
    title: 'Tank 1-4',
    eggPrice: 3000,
    unlockPet: 'prego',
    aliens: ['sylvester', 'balrog'],
    doubleAlienChance: 0,
    alienInterval: 38,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: false,
    hasLaserUpgrade: true,
    startsWithMessage: 'Balrog is much tougher than Sylvester — upgrade your Laser!'
  },
  {
    tank: 1,
    level: 5,
    title: 'Tank 1-5',
    eggPrice: 5000,
    unlockPet: 'zorf',
    aliens: ['sylvester', 'balrog'],
    doubleAlienChance: 0.2,
    alienInterval: 36,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: false,
    hasLaserUpgrade: true
  },

  // TANK 2
  {
    tank: 2,
    level: 1,
    title: 'Tank 2-1',
    eggPrice: 750,
    unlockPet: 'clyde',
    aliens: ['gus'],
    doubleAlienChance: 0,
    alienInterval: 42,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: false,
    hasLaserUpgrade: false,
    startsWithMessage: 'Star Potions turn Large Guppies into Star Guppies! Tip: Gus is immune to lasers — FEED him to burst him!'
  },
  {
    tank: 2,
    level: 2,
    title: 'Tank 2-2',
    eggPrice: 3000,
    unlockPet: 'vert',
    aliens: ['gus', 'balrog'],
    doubleAlienChance: 0,
    alienInterval: 40,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true,
    startsWithMessage: 'Starcatchers eat falling Stars on the floor and drop $200 Diamonds!'
  },
  {
    tank: 2,
    level: 3,
    title: 'Tank 2-3',
    eggPrice: 5000,
    unlockPet: 'rufus',
    aliens: ['gus', 'destructor'],
    doubleAlienChance: 0,
    alienInterval: 38,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true,
    startsWithMessage: 'Destructor fires homing missiles! Tap missiles to blow them up before they hit your fish.'
  },
  {
    tank: 2,
    level: 4,
    title: 'Tank 2-4',
    eggPrice: 7500,
    unlockPet: 'meryl',
    aliens: ['balrog', 'gus', 'destructor'],
    doubleAlienChance: 0.2,
    alienInterval: 36,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },
  {
    tank: 2,
    level: 5,
    title: 'Tank 2-5',
    eggPrice: 10000,
    unlockPet: 'wadsworth',
    aliens: ['balrog', 'gus', 'destructor'],
    doubleAlienChance: 0.35,
    alienInterval: 34,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },

  // TANK 3
  {
    tank: 3,
    level: 1,
    title: 'Tank 3-1',
    eggPrice: 1000,
    unlockPet: 'seymour',
    aliens: ['ulysses'],
    doubleAlienChance: 0,
    alienInterval: 42,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: false,
    hasLaserUpgrade: false,
    startsWithMessage: 'Guppycrunchers eat baby guppies and release rising $150 Beetles! Shoot Ulysses energy orbs to deflect them.'
  },
  {
    tank: 3,
    level: 2,
    title: 'Tank 3-2',
    eggPrice: 5000,
    unlockPet: 'shrapnel',
    aliens: ['ulysses', 'psychosquid'],
    doubleAlienChance: 0,
    alienInterval: 40,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true,
    startsWithMessage: 'Beetlemunchers eat Beetles and drop $500 Pearls! WARNING: Never shoot Psychosquid while he glows RED!'
  },
  {
    tank: 3,
    level: 3,
    title: 'Tank 3-3',
    eggPrice: 7500,
    unlockPet: 'gumbo',
    aliens: ['balrog', 'ulysses', 'psychosquid'],
    doubleAlienChance: 0.2,
    alienInterval: 38,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },
  {
    tank: 3,
    level: 4,
    title: 'Tank 3-4',
    eggPrice: 10000,
    unlockPet: 'blip',
    aliens: ['destructor', 'ulysses', 'psychosquid'],
    doubleAlienChance: 0.3,
    alienInterval: 36,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },
  {
    tank: 3,
    level: 5,
    title: 'Tank 3-5',
    eggPrice: 15000,
    unlockPet: 'rhubarb',
    aliens: ['ulysses', 'psychosquid', 'destructor'],
    doubleAlienChance: 0.45,
    alienInterval: 34,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },

  // TANK 4
  {
    tank: 4,
    level: 1,
    title: 'Tank 4-1',
    eggPrice: 3000,
    unlockPet: 'nimbus',
    aliens: ['bilaterus'],
    doubleAlienChance: 0,
    alienInterval: 40,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: false,
    hasLaserUpgrade: false,
    startsWithMessage: 'Breeders grow and birth Baby Guppies! Watch out for Bilaterus — destroy BOTH bone heads!'
  },
  {
    tank: 4,
    level: 2,
    title: 'Tank 4-2',
    eggPrice: 25000,
    unlockPet: 'amp',
    aliens: ['bilaterus', 'balrog'],
    doubleAlienChance: 0.25,
    alienInterval: 38,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true,
    startsWithMessage: 'Ultravores eat Carnivores and drop massive $2,000 Treasure Chests!'
  },
  {
    tank: 4,
    level: 3,
    title: 'Tank 4-3',
    eggPrice: 50000,
    unlockPet: 'gash',
    aliens: ['bilaterus', 'psychosquid', 'destructor'],
    doubleAlienChance: 0.35,
    alienInterval: 36,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },
  {
    tank: 4,
    level: 4,
    title: 'Tank 4-4',
    eggPrice: 75000,
    unlockPet: 'angie',
    aliens: ['bilaterus', 'ulysses', 'psychosquid', 'gus'],
    doubleAlienChance: 0.45,
    alienInterval: 34,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true
  },
  {
    tank: 4,
    level: 5,
    title: 'Tank 4-5',
    eggPrice: 99999,
    unlockPet: 'presto',
    aliens: ['bilaterus', 'ulysses', 'psychosquid', 'destructor', 'balrog'],
    doubleAlienChance: 0.55,
    alienInterval: 32,
    hasFoodUpgrades: true,
    hasTier1Special: true,
    hasTier2Special: true,
    hasLaserUpgrade: true,
    startsWithMessage: 'Final Adventure Tank! Collect all 3 Egg Pieces to confront Dr. Cyrax!'
  },

  // TANK 5: FINAL BOSS
  {
    tank: 5,
    level: 1,
    title: 'Tank 5: Dr. Cyrax',
    eggPrice: 0,
    unlockPet: 'presto',
    aliens: ['cyrax'],
    doubleAlienChance: 0,
    alienInterval: 999,
    hasFoodUpgrades: false,
    hasTier1Special: false,
    hasTier2Special: false,
    hasLaserUpgrade: false,
    startsWithMessage: 'DR. CYRAX BOSS BATTLE! Protect your pets from Mini-Sylvesters and blast Cyrax with your Max Laser!'
  }
];

export function getLevelConfig(tank: number, level: number): TankLevelConfig {
  const found = ADVENTURE_LEVELS.find((l) => l.tank === tank && l.level === level);
  if (found) return found;
  return ADVENTURE_LEVELS[0];
}

export const ALIEN_STATS: Record<
  AlienKind,
  {
    name: string;
    hp: number;
    speed: number;
    radius: number;
    color: string;
    accent: string;
  }
> = {
  sylvester: { name: 'Sylvester', hp: 16, speed: 68, radius: 34, color: '#6b46c1', accent: '#84cc16' },
  balrog: { name: 'Balrog', hp: 40, speed: 82, radius: 40, color: '#b91c1c', accent: '#f97316' },
  gus: { name: 'Gus', hp: 999, speed: 62, radius: 42, color: '#f472b6', accent: '#fde047' },
  destructor: { name: 'Destructor', hp: 56, speed: 46, radius: 44, color: '#475569', accent: '#ef4444' },
  ulysses: { name: 'Ulysses', hp: 66, speed: 44, radius: 45, color: '#7c2d12', accent: '#38bdf8' },
  psychosquid: { name: 'Psychosquid', hp: 72, speed: 92, radius: 42, color: '#0284c7', accent: '#ef4444' },
  bilaterus: { name: 'Bilaterus', hp: 90, speed: 88, radius: 44, color: '#e2e8f0', accent: '#991b1b' },
  cyrax: { name: 'Dr. Cyrax', hp: 280, speed: 52, radius: 64, color: '#15803d', accent: '#a855f7' },
  minisylvester: { name: 'Mini-Sylvester', hp: 3, speed: 120, radius: 20, color: '#7e22ce', accent: '#a3e635' }
};

export interface VirtualStoreItem {
  id: string;
  kind: 'fish' | 'pet' | 'upgrade' | 'backdrop';
  label: string;
  description: string;
  cost: number; // Shells
  species?: 'guppy' | 'carnivore' | 'starcatcher' | 'guppycruncher' | 'beetlemuncher' | 'breeder' | 'ultravore';
  tint?: string;
  petId?: PetId;
  backdropId?: number;
  upgradeKey?: 'pet_slot' | 'bubbulator' | 'alien_attractor' | 'food_quality' | 'food_count';
}

export const VIRTUAL_STORE_ITEMS: VirtualStoreItem[] = [
  { id: 'vt_guppy_gold', kind: 'fish', label: 'Sunny Guppy', description: 'Classic golden orange guppy', cost: 75, species: 'guppy', tint: '#ff9d00' },
  { id: 'vt_guppy_pink', kind: 'fish', label: 'Bubblegum Guppy', description: 'Exotic hot-pink guppy', cost: 120, species: 'guppy', tint: '#ff4da6' },
  { id: 'vt_guppy_aqua', kind: 'fish', label: 'Neon Teal Guppy', description: 'Exotic turquoise shimmer guppy', cost: 120, species: 'guppy', tint: '#06d6a0' },
  { id: 'vt_carnivore', kind: 'fish', label: 'Exotic Carnivore', description: 'Drops Diamond Shells ($40 shells)', cost: 350, species: 'carnivore', tint: '#ef4444' },
  { id: 'vt_starcatcher', kind: 'fish', label: 'Starcatcher', description: 'Eats stars and drops Diamond Shells', cost: 300, species: 'starcatcher', tint: '#fb923c' },
  { id: 'vt_guppycruncher', kind: 'fish', label: 'Guppycruncher', description: 'Produces rising Beetles', cost: 320, species: 'guppycruncher', tint: '#6366f1' },
  { id: 'vt_beetlemuncher', kind: 'fish', label: 'Beetlemuncher', description: 'Eats beetles and drops Pearl Shells', cost: 550, species: 'beetlemuncher', tint: '#10b981' },
  { id: 'vt_breeder', kind: 'fish', label: 'Breeder Fish', description: 'Births Baby Guppies automatically', cost: 260, species: 'breeder', tint: '#fb7185' },
  { id: 'vt_ultravore', kind: 'fish', label: 'Ultravore', description: 'Giant sea dragon dropping Treasure Shells!', cost: 1400, species: 'ultravore', tint: '#8b5cf6' },
  { id: 'vt_pet_brinkley', kind: 'pet', label: 'Brinkley (Bonus Pet)', description: 'Scuba Elephant who drops rare treasures', cost: 2000, petId: 'brinkley' },
  { id: 'vt_pet_nostradamus', kind: 'pet', label: 'Nostradamus (Bonus Pet)', description: 'Nose Fish who sneezes aliens away', cost: 2500, petId: 'nostradamus' },
  { id: 'vt_pet_stanley', kind: 'pet', label: 'Stanley (Bonus Pet)', description: 'Sea Serpent who throws balls at aliens', cost: 3000, petId: 'stanley' },
  { id: 'vt_pet_walter', kind: 'pet', label: 'Walter (Bonus Pet)', description: 'Boxer Penguin who punches fish for instant loot', cost: 3500, petId: 'walter' },
  { id: 'vt_up_slot', kind: 'upgrade', label: '+1 Virtual Pet Slot', description: 'Equip up to 11 pets in your Virtual Tank', cost: 500, upgradeKey: 'pet_slot' },
  { id: 'vt_up_bubbulator', kind: 'upgrade', label: 'Bubbulator', description: 'Cheerful rising bubble stream in your tank', cost: 250, upgradeKey: 'bubbulator' },
  { id: 'vt_up_attractor', kind: 'upgrade', label: 'Alien Attractor', description: 'Summons occasional aliens for extra Diamond Shells', cost: 400, upgradeKey: 'alien_attractor' },
  { id: 'vt_up_foodq', kind: 'upgrade', label: 'Food Quality +1', description: 'More nutritious pellets in Virtual Tank', cost: 200, upgradeKey: 'food_quality' },
  { id: 'vt_up_foodc', kind: 'upgrade', label: 'Food Capacity +1', description: 'Drop more pellets at once in Virtual Tank', cost: 200, upgradeKey: 'food_count' },
  { id: 'vt_bg_1', kind: 'backdrop', label: 'Sunny Coral Backdrop', description: 'Tank 1 classic tropical reef', cost: 100, backdropId: 1 },
  { id: 'vt_bg_2', kind: 'backdrop', label: 'Starlight Kelp Backdrop', description: 'Tank 2 glowing twilight lagoon', cost: 150, backdropId: 2 },
  { id: 'vt_bg_3', kind: 'backdrop', label: 'Murky Cavern Backdrop', description: 'Tank 3 emerald temple ruins', cost: 200, backdropId: 3 },
  { id: 'vt_bg_4', kind: 'backdrop', label: 'Pirate Abyss Backdrop', description: 'Tank 4 sunken pirate galleon', cost: 300, backdropId: 4 },
  { id: 'vt_bg_5', kind: 'backdrop', label: 'Cyrax Bio-Lair Backdrop', description: 'Tank 5 deep space neon reef', cost: 500, backdropId: 5 }
];
