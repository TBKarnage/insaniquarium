import React, { useState } from 'react';
import { ALL_PET_IDS, PET_CATALOG } from '../game/data';
import type { PetId } from '../game/types';
import { FishBadge, PetBadge } from './PetPortrait';

interface PetSelectModalProps {
  title: string;
  subtitle: string;
  unlockedPets: PetId[];
  initialSelected: PetId[];
  maxSelect: number;
  encyclopediaOnly?: boolean;
  onConfirm?: (selected: PetId[]) => void;
  onClose: () => void;
}

export const PetSelectModal: React.FC<PetSelectModalProps> = ({
  title,
  subtitle,
  unlockedPets,
  initialSelected,
  maxSelect,
  encyclopediaOnly = false,
  onConfirm,
  onClose
}) => {
  const unlockedSet = new Set<PetId>(unlockedPets);
  const [selected, setSelected] = useState<PetId[]>(
    initialSelected.filter((p) => unlockedSet.has(p)).slice(0, maxSelect)
  );
  const [inspectPet, setInspectPet] = useState<PetId>(
    selected[0] ?? unlockedPets[0] ?? 'stinky'
  );

  const togglePet = (pid: PetId) => {
    setInspectPet(pid);
    if (encyclopediaOnly || !unlockedSet.has(pid)) return;
    setSelected((prev) => {
      if (prev.includes(pid)) return prev.filter((id) => id !== pid);
      if (prev.length >= maxSelect) return [...prev.slice(1), pid];
      return [...prev, pid];
    });
  };

  const inspectMeta = PET_CATALOG[inspectPet];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-card" style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{title}</h2>
            <div style={{ fontSize: 12, color: '#bae6fd', fontWeight: 700 }}>{subtitle}</div>
          </div>
          <button type="button" className="hud-btn" onClick={onClose}>
            ✕ Back
          </button>
        </div>

        <div className="modal-body">
          <div
            className="panel-box"
            style={{ display: 'flex', alignItems: 'center', gap: 12, borderColor: '#fde047' }}
          >
            <PetBadge petId={inspectPet} size={58} />
            <div>
              <div style={{ fontWeight: 900, fontSize: 15, color: '#fef08a' }}>
                {inspectMeta.name}{' '}
                <span style={{ fontSize: 12, color: '#7dd3fc', fontWeight: 700 }}>
                  ({inspectMeta.species} • {inspectMeta.unlockLabel})
                </span>
              </div>
              <div style={{ fontSize: 12.5, marginTop: 2 }}>{inspectMeta.description}</div>
            </div>
          </div>

          <div className="pet-grid">
            {ALL_PET_IDS.map((pid) => {
              const meta = PET_CATALOG[pid];
              const isUnlocked = unlockedSet.has(pid);
              const isSelected = selected.includes(pid);
              return (
                <button
                  key={pid}
                  type="button"
                  className={`pet-card ${isSelected ? 'selected' : ''} ${!isUnlocked ? 'locked' : ''}`}
                  onClick={() => togglePet(pid)}
                >
                  <PetBadge petId={pid} size={46} />
                  <div style={{ fontWeight: 900, fontSize: 12, marginTop: 4 }}>{meta.name}</div>
                  <div style={{ fontSize: 10, opacity: 0.78 }}>
                    {isUnlocked ? meta.species : `🔒 ${meta.unlockLabel}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-footer">
          <div style={{ fontSize: 12.5, fontWeight: 800, color: '#bae6fd' }}>
            {encyclopediaOnly
              ? `Unlocked ${unlockedPets.length} / ${ALL_PET_IDS.length} Pets`
              : `Selected: ${selected.length} / ${maxSelect} pets`}
          </div>
          {!encyclopediaOnly && onConfirm && (
            <button
              type="button"
              className="hud-btn gold"
              style={{ fontSize: 14, padding: '8px 18px' }}
              onClick={() => onConfirm(selected)}
            >
              <FishBadge species="guppy" size={18} /> Start Tank!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
