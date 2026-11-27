import React from 'react';
import { PET_CATALOG } from '../game/data';
import type { PetId, ShopActionId } from '../game/types';

export const PetBadge: React.FC<{ petId: PetId; size?: number }> = ({ petId, size = 38 }) => {
  const meta = PET_CATALOG[petId];
  const emojiMap: Record<PetId, string> = {
    stinky: '🐌',
    niko: '🦪',
    itchy: '🗡️',
    prego: '🐠',
    zorf: '🦄',
    clyde: '🪼',
    vert: '🦴',
    rufus: '🦀',
    meryl: '🧜‍♀️',
    wadsworth: '🐳',
    seymour: '🐢',
    shrapnel: '🤖',
    gumbo: '🏮',
    blip: '🐬',
    rhubarb: '🦞',
    nimbus: '🪽',
    amp: '⚡',
    gash: '🦈',
    angie: '👼',
    presto: '🧙',
    brinkley: '🐘',
    nostradamus: '👃',
    stanley: '🐉',
    walter: '🐧'
  };
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: `radial-gradient(circle at 35% 30%, ${meta.accentColor}, ${meta.primaryColor})`,
        border: '2.5px solid #092242',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: Math.round(size * 0.52),
        boxShadow: 'inset 0 2px 3px rgba(255,255,255,0.55), 0 2px 4px rgba(0,0,0,0.35)',
        flexShrink: 0
      }}
      aria-hidden="true"
    >
      {emojiMap[petId]}
    </div>
  );
};

export function getShopActionIcon(action: ShopActionId): string {
  switch (action) {
    case 'buy_guppy':
      return '🐠';
    case 'buy_breeder':
      return '🐡';
    case 'upgrade_food_quality':
      return '💊';
    case 'upgrade_food_count':
      return '🫧';
    case 'buy_carnivore':
      return '🦈';
    case 'buy_star_potion':
      return '🧪';
    case 'buy_starcatcher':
      return '⭐';
    case 'buy_guppycruncher':
      return '🦀';
    case 'buy_beetlemuncher':
      return '🪲';
    case 'buy_ultravore':
      return '🐲';
    case 'upgrade_laser':
      return '🔫';
    case 'buy_egg_piece':
      return '🥚';
  }
}
