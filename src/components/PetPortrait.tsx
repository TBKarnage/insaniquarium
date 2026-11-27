import React from 'react';
import { PET_CATALOG, type VirtualStoreItem } from '../game/data';
import {
  getVirtualStoreItemIcon,
  ITEM_ICONS,
  FISH_ICONS,
  PET_ICONS,
  SHOP_ACTION_ICONS
} from '../game/icons';
import type { FishSpecies, PetId, ShopActionId } from '../game/types';

export const PetBadge: React.FC<{ petId: PetId; size?: number }> = ({ petId, size = 38 }) => {
  const meta = PET_CATALOG[petId];
  const imgSize = Math.round(size * 0.82);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: `radial-gradient(circle at 35% 28%, rgba(224,242,254,0.58) 0%, ${meta.primaryColor}77 52%, #0e4582 100%)`,
        border: '2.5px solid rgba(125,211,252,0.75)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'inset 0 2px 5px rgba(255,255,255,0.5), 0 2px 6px rgba(0,0,0,0.45)',
        flexShrink: 0,
        overflow: 'hidden'
      }}
      title={`${meta.name} (${meta.species})`}
    >
      <img
        src={PET_ICONS[petId]}
        alt={`${meta.name} the ${meta.species}`}
        width={imgSize}
        height={imgSize}
        draggable={false}
        style={{
          width: imgSize,
          height: imgSize,
          objectFit: 'contain',
          display: 'block',
          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))'
        }}
      />
    </div>
  );
};

export const FishBadge: React.FC<{ species: FishSpecies; size?: number; label?: string }> = ({
  species,
  size = 24,
  label
}) => {
  return (
    <img
      src={FISH_ICONS[species]}
      alt={label ?? species}
      width={size}
      height={size}
      draggable={false}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0
      }}
    />
  );
};

export const ShopActionIcon: React.FC<{ action: ShopActionId; size?: number; label?: string }> = ({
  action,
  size = 22,
  label
}) => {
  return (
    <img
      src={SHOP_ACTION_ICONS[action]}
      alt={label ?? action}
      width={size}
      height={size}
      draggable={false}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        display: 'block',
        filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.35))'
      }}
    />
  );
};

export const ItemIcon: React.FC<{
  kind: keyof typeof ITEM_ICONS;
  size?: number;
  alt?: string;
}> = ({ kind, size = 18, alt = kind }) => {
  return (
    <img
      src={ITEM_ICONS[kind]}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0
      }}
    />
  );
};

export const StoreItemIcon: React.FC<{ item: VirtualStoreItem; size?: number }> = ({
  item,
  size = 42
}) => {
  if (item.kind === 'pet' && item.petId) {
    return <PetBadge petId={item.petId} size={size} />;
  }
  const imgSize = Math.round(size * 0.8);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        background: 'radial-gradient(circle at 35% 30%, rgba(125,211,252,0.38), #0b2d56 88%)',
        border: '2px solid rgba(125,211,252,0.45)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.35), 0 2px 4px rgba(0,0,0,0.35)',
        flexShrink: 0
      }}
    >
      <img
        src={getVirtualStoreItemIcon(item)}
        alt={item.label}
        width={imgSize}
        height={imgSize}
        draggable={false}
        style={{
          width: imgSize,
          height: imgSize,
          objectFit: 'contain',
          display: 'block',
          filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))'
        }}
      />
    </div>
  );
};
