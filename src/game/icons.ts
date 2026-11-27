import type { VirtualStoreItem } from './data';
import type { FishSpecies, PetId, ShopActionId } from './types';

// Fish species icons
import guppyIcon from '../assets/icons/fish/guppy.svg';
import guppyPinkIcon from '../assets/icons/fish/guppy-pink.svg';
import guppyTealIcon from '../assets/icons/fish/guppy-teal.svg';
import carnivoreIcon from '../assets/icons/fish/carnivore.svg';
import starcatcherIcon from '../assets/icons/fish/starcatcher.svg';
import guppycruncherIcon from '../assets/icons/fish/guppycruncher.svg';
import beetlemuncherIcon from '../assets/icons/fish/beetlemuncher.svg';
import breederIcon from '../assets/icons/fish/breeder.svg';
import ultravoreIcon from '../assets/icons/fish/ultravore.svg';

// All 24 Pet icons
import stinkyIcon from '../assets/icons/pets/stinky.svg';
import nikoIcon from '../assets/icons/pets/niko.svg';
import itchyIcon from '../assets/icons/pets/itchy.svg';
import pregoIcon from '../assets/icons/pets/prego.svg';
import zorfIcon from '../assets/icons/pets/zorf.svg';
import clydeIcon from '../assets/icons/pets/clyde.svg';
import vertIcon from '../assets/icons/pets/vert.svg';
import rufusIcon from '../assets/icons/pets/rufus.svg';
import merylIcon from '../assets/icons/pets/meryl.svg';
import wadsworthIcon from '../assets/icons/pets/wadsworth.svg';
import seymourIcon from '../assets/icons/pets/seymour.svg';
import shrapnelIcon from '../assets/icons/pets/shrapnel.svg';
import gumboIcon from '../assets/icons/pets/gumbo.svg';
import blipIcon from '../assets/icons/pets/blip.svg';
import rhubarbIcon from '../assets/icons/pets/rhubarb.svg';
import nimbusIcon from '../assets/icons/pets/nimbus.svg';
import ampIcon from '../assets/icons/pets/amp.svg';
import gashIcon from '../assets/icons/pets/gash.svg';
import angieIcon from '../assets/icons/pets/angie.svg';
import prestoIcon from '../assets/icons/pets/presto.svg';
import brinkleyIcon from '../assets/icons/pets/brinkley.svg';
import nostradamusIcon from '../assets/icons/pets/nostradamus.svg';
import stanleyIcon from '../assets/icons/pets/stanley.svg';
import walterIcon from '../assets/icons/pets/walter.svg';

// Shop, item & backdrop icons
import foodQualityIcon from '../assets/icons/shop/food-quality.svg';
import foodCountIcon from '../assets/icons/shop/food-count.svg';
import starPotionIcon from '../assets/icons/shop/star-potion.svg';
import laserIcon from '../assets/icons/shop/laser.svg';
import eggPieceIcon from '../assets/icons/shop/egg-piece.svg';
import petSlotIcon from '../assets/icons/shop/pet-slot.svg';
import bubbulatorIcon from '../assets/icons/shop/bubbulator.svg';
import alienAttractorIcon from '../assets/icons/shop/alien-attractor.svg';
import starIcon from '../assets/icons/shop/star.svg';
import beetleIcon from '../assets/icons/shop/beetle.svg';
import backdrop1Icon from '../assets/icons/shop/backdrop-1.svg';
import backdrop2Icon from '../assets/icons/shop/backdrop-2.svg';
import backdrop3Icon from '../assets/icons/shop/backdrop-3.svg';
import backdrop4Icon from '../assets/icons/shop/backdrop-4.svg';
import backdrop5Icon from '../assets/icons/shop/backdrop-5.svg';

export const FISH_ICONS: Record<FishSpecies, string> = {
  guppy: guppyIcon,
  carnivore: carnivoreIcon,
  starcatcher: starcatcherIcon,
  guppycruncher: guppycruncherIcon,
  beetlemuncher: beetlemuncherIcon,
  breeder: breederIcon,
  ultravore: ultravoreIcon
};

export const GUPPY_TINT_ICONS: Record<string, string> = {
  '#ff9d00': guppyIcon,
  '#ff4da6': guppyPinkIcon,
  '#06d6a0': guppyTealIcon
};

export const PET_ICONS: Record<PetId, string> = {
  stinky: stinkyIcon,
  niko: nikoIcon,
  itchy: itchyIcon,
  prego: pregoIcon,
  zorf: zorfIcon,
  clyde: clydeIcon,
  vert: vertIcon,
  rufus: rufusIcon,
  meryl: merylIcon,
  wadsworth: wadsworthIcon,
  seymour: seymourIcon,
  shrapnel: shrapnelIcon,
  gumbo: gumboIcon,
  blip: blipIcon,
  rhubarb: rhubarbIcon,
  nimbus: nimbusIcon,
  amp: ampIcon,
  gash: gashIcon,
  angie: angieIcon,
  presto: prestoIcon,
  brinkley: brinkleyIcon,
  nostradamus: nostradamusIcon,
  stanley: stanleyIcon,
  walter: walterIcon
};

export const SHOP_ACTION_ICONS: Record<ShopActionId, string> = {
  buy_guppy: guppyIcon,
  buy_breeder: breederIcon,
  upgrade_food_quality: foodQualityIcon,
  upgrade_food_count: foodCountIcon,
  buy_carnivore: carnivoreIcon,
  buy_star_potion: starPotionIcon,
  buy_starcatcher: starcatcherIcon,
  buy_guppycruncher: guppycruncherIcon,
  buy_beetlemuncher: beetlemuncherIcon,
  buy_ultravore: ultravoreIcon,
  upgrade_laser: laserIcon,
  buy_egg_piece: eggPieceIcon
};

export const ITEM_ICONS = {
  star: starIcon,
  beetle: beetleIcon,
  eggPiece: eggPieceIcon,
  petSlot: petSlotIcon,
  bubbulator: bubbulatorIcon,
  alienAttractor: alienAttractorIcon,
  foodQuality: foodQualityIcon,
  foodCount: foodCountIcon,
  starPotion: starPotionIcon,
  laser: laserIcon
} as const;

export const BACKDROP_ICONS: Record<number, string> = {
  1: backdrop1Icon,
  2: backdrop2Icon,
  3: backdrop3Icon,
  4: backdrop4Icon,
  5: backdrop5Icon
};

export function getVirtualStoreItemIcon(item: VirtualStoreItem): string {
  if (item.kind === 'fish' && item.species) {
    if (item.species === 'guppy' && item.tint && GUPPY_TINT_ICONS[item.tint]) {
      return GUPPY_TINT_ICONS[item.tint];
    }
    return FISH_ICONS[item.species];
  }
  if (item.kind === 'pet' && item.petId) {
    return PET_ICONS[item.petId];
  }
  if (item.kind === 'backdrop' && item.backdropId) {
    return BACKDROP_ICONS[item.backdropId] ?? backdrop1Icon;
  }
  if (item.kind === 'upgrade') {
    switch (item.upgradeKey) {
      case 'pet_slot':
        return petSlotIcon;
      case 'bubbulator':
        return bubbulatorIcon;
      case 'alien_attractor':
        return alienAttractorIcon;
      case 'food_quality':
        return foodQualityIcon;
      case 'food_count':
        return foodCountIcon;
    }
  }
  return guppyIcon;
}
