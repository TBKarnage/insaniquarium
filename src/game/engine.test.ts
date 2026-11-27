import { describe, expect, it } from 'vitest';
import {
  buyShopAction,
  createGameState,
  dropFoodAt,
  getShopSlots,
  handleTankTap,
  morphPresto,
  spawnAlien,
  spawnDrop,
  spawnFish,
  stepGame
} from './engine';
import { createDefaultSave, decodeSaveCode, encodeSaveCode } from '../utils/storage';

describe('Insaniquarium! Deluxe engine', () => {
  it('starts Tank 1-1 with 2 baby guppies, $200, and buys 3 egg pieces to win', () => {
    const state = createGameState({
      mode: 'adventure',
      tank: 1,
      level: 1,
      selectedPets: []
    });

    expect(state.fish).toHaveLength(2);
    expect(state.money).toBe(200);
    expect(state.eggPrice).toBe(150);

    // Give enough money for all 3 egg pieces
    state.money = 1000;
    expect(buyShopAction(state, 'buy_egg_piece')).toBe(true);
    expect(state.eggPieces).toBe(1);
    expect(state.status).toBe('playing');

    expect(buyShopAction(state, 'buy_egg_piece')).toBe(true);
    expect(buyShopAction(state, 'buy_egg_piece')).toBe(true);
    expect(state.eggPieces).toBe(3);
    expect(state.status).toBe('won');
  });

  it('drops food, collects coins, and grows guppies when fed', () => {
    const state = createGameState({
      mode: 'adventure',
      tank: 1,
      level: 1,
      selectedPets: []
    });
    state.money = 200;
    const drop = spawnDrop(state, 'gold', 300, 300);
    handleTankTap(state, drop.x, drop.y);
    expect(state.money).toBe(235);
    expect(state.drops).toHaveLength(0);

    expect(dropFoodAt(state, 400, 120)).toBe(true);
    expect(state.foods).toHaveLength(1);
    expect(state.money).toBe(230);
  });

  it('requires feeding Gus to burst him instead of lasers in Tank 2', () => {
    const state = createGameState({
      mode: 'adventure',
      tank: 2,
      level: 1,
      selectedPets: []
    });
    state.foodMaxCount = 10;
    state.foodQuality = 3;
    const gus = spawnAlien(state, 'gus', 400, 260);
    const hpBefore = gus.hp;

    // Tapping Gus drops food rather than laser-damaging him
    handleTankTap(state, gus.x, gus.y);
    expect(gus.hp).toBe(hpBefore);
    expect(state.foods.length).toBeGreaterThan(0);

    // Feed Gus 3 mega pellets (3 nutrition each = 9 -> burst!)
    state.foods = [];
    for (let i = 0; i < 3; i++) {
      state.foods.push({
        id: `f_${i}`,
        kind: 'pellet_3',
        x: gus.x,
        y: gus.y,
        vx: 0,
        vy: 0,
        phase: 0
      });
      stepGame(state, 0.04);
    }
    expect(state.aliens).toHaveLength(0);
  });

  it('heals Psychosquid when shot during red mode and damages during blue mode', () => {
    const state = createGameState({
      mode: 'adventure',
      tank: 3,
      level: 2,
      selectedPets: []
    });
    const squid = spawnAlien(state, 'psychosquid', 480, 260);
    squid.hp = 40;
    squid.psychoRed = true;
    handleTankTap(state, squid.x, squid.y);
    expect(squid.hp).toBeGreaterThan(40);

    const hpAfterHeal = squid.hp;
    squid.psychoRed = false;
    handleTankTap(state, squid.x, squid.y);
    expect(squid.hp).toBeLessThan(hpAfterHeal);
  });

  it('unlocks all shop slots immediately when Blip is active and supports Presto morphing', () => {
    const state = createGameState({
      mode: 'adventure',
      tank: 1,
      level: 3,
      selectedPets: ['blip', 'presto']
    });
    const slots = getShopSlots(state);
    const eggSlot = slots.find((s) => s.action === 'buy_egg_piece');
    expect(eggSlot?.locked).toBe(false);

    morphPresto(state, 'itchy');
    const presto = state.pets.find((p) => p.petId === 'presto');
    expect(presto?.activeForm).toBe('itchy');
  });

  it('triggers Ultravore hunting Carnivores and dropping $2,000 Treasure Chests', () => {
    const state = createGameState({
      mode: 'adventure',
      tank: 4,
      level: 2,
      selectedPets: []
    });
    state.fish = [];
    const ultra = spawnFish(state, 'ultravore', { x: 400, y: 260 });
    ultra.hunger = 65;
    spawnFish(state, 'carnivore', { x: 408, y: 260 });
    stepGame(state, 0.04);
    expect(state.drops.some((d) => d.kind === 'chest' && d.value === 2000)).toBe(true);
  });

  it('round-trips Base64 save backup and restore cleanly', () => {
    const save = createDefaultSave();
    save.shells = 4321;
    save.unlockedPets = ['stinky', 'niko', 'itchy'];
    const encoded = encodeSaveCode(save);
    const decoded = decodeSaveCode(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.shells).toBe(4321);
    expect(decoded?.unlockedPets).toEqual(['stinky', 'niko', 'itchy']);
  });
});
