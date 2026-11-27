import React, { useState } from 'react';
import { ALL_PET_IDS, PET_CATALOG, VIRTUAL_STORE_ITEMS, type VirtualStoreItem } from '../game/data';
import type { PetId } from '../game/types';
import type { SaveProfile } from '../utils/storage';
import { PetBadge, StoreItemIcon } from './PetPortrait';

interface VirtualStoreModalProps {
  profile: SaveProfile;
  shells: number;
  onBuyItem: (item: VirtualStoreItem) => void;
  onToggleVirtualPet: (petId: PetId) => void;
  onClose: () => void;
}

export const VirtualStoreModal: React.FC<VirtualStoreModalProps> = ({
  profile,
  shells,
  onBuyItem,
  onToggleVirtualPet,
  onClose
}) => {
  const [tab, setTab] = useState<'store' | 'pets'>('store');
  const unlockedSet = new Set<PetId>(
    profile.settings.unlockAll ? ALL_PET_IDS : profile.unlockedPets
  );

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Fish Emporium">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">🐚 Fish Emporium — {shells.toLocaleString()} Shells</h2>
          <button type="button" className="hud-btn" onClick={onClose}>
            ✕ Close
          </button>
        </div>
        <div className="modal-tabs">
          <button
            type="button"
            className={`hud-btn ${tab === 'store' ? 'gold' : ''}`}
            onClick={() => setTab('store')}
          >
            🛒 Store
          </button>
          <button
            type="button"
            className={`hud-btn ${tab === 'pets' ? 'gold' : ''}`}
            onClick={() => setTab('pets')}
          >
            🐾 Tank Pets ({profile.virtualTank.pets.length}/{profile.virtualTank.maxPets})
          </button>
        </div>

        <div className="modal-body">
          {tab === 'store' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {VIRTUAL_STORE_ITEMS.map((item) => {
                const alreadyOwned =
                  (item.petId && profile.unlockedPets.includes(item.petId)) ||
                  (item.upgradeKey === 'bubbulator' && profile.virtualTank.bubbulator) ||
                  (item.upgradeKey === 'alien_attractor' && profile.virtualTank.alienAttractor) ||
                  (item.upgradeKey === 'pet_slot' && profile.virtualTank.maxPets >= 11) ||
                  (item.upgradeKey === 'food_quality' && profile.virtualTank.foodQuality >= 3) ||
                  (item.upgradeKey === 'food_count' && profile.virtualTank.foodMaxCount >= 10) ||
                  (item.backdropId !== undefined && profile.virtualTank.backdrop === item.backdropId);
                const canAfford = shells >= item.cost;

                return (
                  <div
                    key={item.id}
                    className="panel-box setting-row"
                    style={{ padding: '10px 12px' }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <StoreItemIcon item={item} size={42} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 900, fontSize: 14 }}>{item.label}</div>
                        <div style={{ fontSize: 12, opacity: 0.85 }}>{item.description}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(alreadyOwned) || !canAfford}
                      className={`hud-btn ${canAfford && !alreadyOwned ? 'gold' : ''}`}
                      onClick={() => onBuyItem(item)}
                    >
                      {alreadyOwned ? 'OWNED' : `🐚 ${item.cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pet-grid">
              {ALL_PET_IDS.map((pid) => {
                const meta = PET_CATALOG[pid];
                const unlocked = unlockedSet.has(pid);
                const active = profile.virtualTank.pets.includes(pid);
                return (
                  <button
                    key={pid}
                    type="button"
                    disabled={!unlocked}
                    className={`pet-card ${active ? 'selected' : ''} ${!unlocked ? 'locked' : ''}`}
                    onClick={() => onToggleVirtualPet(pid)}
                  >
                    <PetBadge petId={pid} size={40} />
                    <div style={{ fontWeight: 900, fontSize: 12.5, marginTop: 4 }}>{meta.name}</div>
                    <div style={{ fontSize: 10, opacity: 0.8 }}>{meta.species}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
