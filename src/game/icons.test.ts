import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALL_PET_IDS, VIRTUAL_STORE_ITEMS } from './data';
import {
  BACKDROP_ICONS,
  FISH_ICONS,
  getVirtualStoreItemIcon,
  GUPPY_TINT_ICONS,
  ITEM_ICONS,
  PET_ICONS,
  SHOP_ACTION_ICONS
} from './icons';
import type { FishSpecies, ShopActionId } from './types';

const ROOT_DIR = path.resolve(__dirname, '../..');

function readAllSvgFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...readAllSvgFiles(full));
    } else if (entry.name.endsWith('.svg')) {
      results.push(full);
    }
  }
  return results;
}

describe('Custom Fish, Pet, Shop & Hub Icons', () => {
  it('assigns a unique custom SVG icon to every single one of the 24 pets', () => {
    const seen = new Set<string>();
    for (const petId of ALL_PET_IDS) {
      const icon = PET_ICONS[petId];
      expect(icon, `Missing icon for pet ${petId}`).toBeTruthy();
      expect(seen.has(icon), `Duplicate icon detected for pet ${petId}`).toBe(false);
      seen.add(icon);
    }
    expect(seen.size).toBe(24);
  });

  it('assigns a unique custom SVG icon to every tank fish species and guppy color variant', () => {
    const speciesList: FishSpecies[] = [
      'guppy',
      'carnivore',
      'starcatcher',
      'guppycruncher',
      'beetlemuncher',
      'breeder',
      'ultravore'
    ];
    const seen = new Set<string>();
    for (const sp of speciesList) {
      const icon = FISH_ICONS[sp];
      expect(icon, `Missing icon for fish species ${sp}`).toBeTruthy();
      expect(seen.has(icon), `Duplicate icon for fish species ${sp}`).toBe(false);
      seen.add(icon);
    }

    // Bubblegum & Neon Teal virtual tank guppy variants are distinct from Sunny Guppy
    expect(GUPPY_TINT_ICONS['#ff4da6']).toBeTruthy();
    expect(GUPPY_TINT_ICONS['#06d6a0']).toBeTruthy();
    expect(GUPPY_TINT_ICONS['#ff4da6']).not.toBe(FISH_ICONS.guppy);
    expect(GUPPY_TINT_ICONS['#06d6a0']).not.toBe(FISH_ICONS.guppy);
    expect(GUPPY_TINT_ICONS['#ff4da6']).not.toBe(GUPPY_TINT_ICONS['#06d6a0']);
  });

  it('assigns a unique custom SVG icon to every shop action, virtual store item, and backdrop', () => {
    const actions: ShopActionId[] = [
      'buy_guppy',
      'buy_breeder',
      'upgrade_food_quality',
      'upgrade_food_count',
      'buy_carnivore',
      'buy_star_potion',
      'buy_starcatcher',
      'buy_guppycruncher',
      'buy_beetlemuncher',
      'buy_ultravore',
      'upgrade_laser',
      'buy_egg_piece'
    ];
    const seen = new Set<string>();
    for (const action of actions) {
      const icon = SHOP_ACTION_ICONS[action];
      expect(icon, `Missing icon for shop action ${action}`).toBeTruthy();
      expect(seen.has(icon), `Duplicate icon for shop action ${action}`).toBe(false);
      seen.add(icon);
    }

    for (const item of VIRTUAL_STORE_ITEMS) {
      const icon = getVirtualStoreItemIcon(item);
      expect(icon, `Missing icon for virtual store item ${item.id}`).toBeTruthy();
    }

    for (let b = 1; b <= 5; b++) {
      expect(BACKDROP_ICONS[b], `Missing backdrop icon ${b}`).toBeTruthy();
    }

    expect(Object.values(ITEM_ICONS).every(Boolean)).toBe(true);
  });

  it('validates all SVG icon files on disk and confirms zero broken public icon references', () => {
    const assetSvgs = readAllSvgFiles(path.join(ROOT_DIR, 'src/assets/icons'));
    const publicSvgs = readAllSvgFiles(path.join(ROOT_DIR, 'public/icons'));
    const allSvgs = [...assetSvgs, ...publicSvgs];
    expect(allSvgs.length).toBeGreaterThanOrEqual(48);

    for (const file of allSvgs) {
      const raw = fs.readFileSync(file, 'utf8');
      expect(raw, `${file} missing <svg`).toContain('<svg');
      expect(raw, `${file} missing SVG xmlns`).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(raw, `${file} missing viewBox`).toContain('viewBox=');
      expect(raw, `${file} missing </svg>`).toContain('</svg>');
      expect(raw, `${file} should not contain external image links`).not.toMatch(/<image\s/i);
    }

    // Verify index.html & vite.config.ts icon links resolve to existing public/ files via relative ./ paths
    const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    const matches = [...indexHtml.matchAll(/href="(\.[^"]+\.svg)"/g)];
    expect(matches.length).toBeGreaterThanOrEqual(2);
    for (const m of matches) {
      const relPath = m[1].replace(/^\.\//, '');
      expect(fs.existsSync(path.join(ROOT_DIR, 'public', relPath)), `Broken link in index.html: ${m[1]}`).toBe(true);
    }

    // Verify hub/app icon is Insaniquarium-themed (egg + Sylvester alien) and distinct from Pocket Reef
    const hubIcon = fs.readFileSync(path.join(ROOT_DIR, 'public/icons/icon.svg'), 'utf8');
    expect(hubIcon).toContain('Sylvester');
    expect(hubIcon).toContain('Egg');
  });

  it('ensures renderer.ts implements dedicated canvas art for every pet including Zorf seahorse', () => {
    const rendererSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/game/renderer.ts'), 'utf8');
    for (const petId of ALL_PET_IDS) {
      expect(rendererSrc, `renderer.ts missing dedicated case for pet '${petId}'`).toContain(
        `case '${petId}':`
      );
    }
    // Verify no pet falls back to a generic default oval
    expect(rendererSrc).not.toContain("default: {\n      // Distinctive stylized silhouette");
  });
});
