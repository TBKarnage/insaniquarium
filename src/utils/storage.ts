import { APP_DEFAULT_SETTINGS, type AppSettings } from '../config/appDefaults';
import type { PetId } from '../game/types';

export interface FeedbackReport {
  id: string;
  type: 'bug' | 'idea';
  createdAt: string;
  category?: string;
  beforeAction?: string;
  message: string;
  appVersion: string;
}

export interface VirtualTankFishRecord {
  id: string;
  species: 'guppy' | 'carnivore' | 'starcatcher' | 'guppycruncher' | 'beetlemuncher' | 'breeder' | 'ultravore';
  name: string;
  tint: string;
  stage: number;
  starGuppy?: boolean;
}

export interface SaveProfile {
  adventureTank: number; // 1..5
  adventureLevel: number; // 1..5
  highestTank: number; // 1..5
  highestLevel: number; // 1..5
  adventureCompleted: boolean;
  unlockedPets: PetId[];
  selectedPets: PetId[];
  shells: number;
  bestTimeTrial: Record<number, number>;
  bestChallengeWave: Record<number, number>;
  virtualTank: {
    fish: VirtualTankFishRecord[];
    pets: PetId[];
    maxPets: number;
    backdrop: number;
    bubbulator: boolean;
    alienAttractor: boolean;
    foodQuality: number;
    foodMaxCount: number;
  };
  settings: AppSettings;
  reports: FeedbackReport[];
}

const STORAGE_KEY = 'insaniquarium_deluxe_save_v1';

export function createDefaultSave(): SaveProfile {
  return {
    adventureTank: 1,
    adventureLevel: 1,
    highestTank: 1,
    highestLevel: 1,
    adventureCompleted: false,
    unlockedPets: [],
    selectedPets: [],
    shells: 250,
    bestTimeTrial: {},
    bestChallengeWave: {},
    virtualTank: {
      fish: [
        { id: 'vt-starter-1', species: 'guppy', name: 'Bubbles', tint: '#ff9d00', stage: 1 },
        { id: 'vt-starter-2', species: 'guppy', name: 'Sunny', tint: '#ff4da6', stage: 2 }
      ],
      pets: [],
      maxPets: 3,
      backdrop: 1,
      bubbulator: false,
      alienAttractor: false,
      foodQuality: 1,
      foodMaxCount: 3
    },
    settings: { ...APP_DEFAULT_SETTINGS },
    reports: []
  };
}

export function loadSaveProfile(): SaveProfile {
  const fallback = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveProfile>;
    return mergeSave(fallback, parsed);
  } catch {
    return fallback;
  }
}

export function saveSaveProfile(profile: SaveProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export function mergeSave(base: SaveProfile, incoming: Partial<SaveProfile>): SaveProfile {
  return {
    ...base,
    ...incoming,
    unlockedPets: Array.isArray(incoming.unlockedPets) ? incoming.unlockedPets : base.unlockedPets,
    selectedPets: Array.isArray(incoming.selectedPets) ? incoming.selectedPets : base.selectedPets,
    bestTimeTrial: { ...base.bestTimeTrial, ...(incoming.bestTimeTrial ?? {}) },
    bestChallengeWave: { ...base.bestChallengeWave, ...(incoming.bestChallengeWave ?? {}) },
    virtualTank: {
      ...base.virtualTank,
      ...(incoming.virtualTank ?? {}),
      fish: Array.isArray(incoming.virtualTank?.fish) ? incoming.virtualTank.fish : base.virtualTank.fish,
      pets: Array.isArray(incoming.virtualTank?.pets) ? incoming.virtualTank.pets : base.virtualTank.pets
    },
    settings: {
      ...APP_DEFAULT_SETTINGS,
      ...(incoming.settings ?? {})
    },
    reports: Array.isArray(incoming.reports) ? incoming.reports : base.reports
  };
}

export function encodeSaveCode(profile: SaveProfile): string {
  const json = JSON.stringify(profile);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeSaveCode(code: string): SaveProfile | null {
  try {
    const cleaned = code.trim();
    if (!cleaned) return null;
    const binary = atob(cleaned);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SaveProfile>;
    if (typeof parsed !== 'object' || parsed === null) return null;
    return mergeSave(createDefaultSave(), parsed);
  } catch {
    return null;
  }
}
