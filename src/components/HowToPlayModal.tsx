import React, { useState } from 'react';
import { FishBadge, ItemIcon, PetBadge, ShopActionIcon } from './PetPortrait';

interface HowToPlayModalProps {
  onClose: () => void;
}

type GuideTab = 'basics' | 'aliens' | 'encyclopedia';

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<GuideTab>('basics');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="How to Play">
      <div className="modal-card" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <h2 className="modal-title">❓ How to Play</h2>
          <button type="button" className="hud-btn" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div className="modal-tabs" role="tablist" aria-label="Guide sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'basics'}
            className={`hud-btn ${tab === 'basics' ? 'gold' : ''}`}
            onClick={() => setTab('basics')}
          >
            🐠 Basics &amp; Controls
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'aliens'}
            className={`hud-btn ${tab === 'aliens' ? 'gold' : ''}`}
            onClick={() => setTab('aliens')}
          >
            👾 Aliens &amp; Defense
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'encyclopedia'}
            className={`hud-btn ${tab === 'encyclopedia' ? 'gold' : ''}`}
            onClick={() => setTab('encyclopedia')}
          >
            🐾 Fish &amp; Modes
          </button>
        </div>

        <div className="modal-body">
          {tab === 'basics' && (
            <>
              <div className="panel-box howto-card">
                <div className="howto-row">
                  <div className="howto-icon-badge">
                    <ItemIcon kind="foodQuality" size={26} alt="Fish Food" />
                  </div>
                  <div>
                    <div className="howto-heading">1. Feed Your Fish</div>
                    <div className="howto-text">
                      Tap anywhere in the water to drop food pellets. Hungry fish turn pale—feed them
                      before they starve! Upgrade <strong>Food Quality</strong> and{' '}
                      <strong>Food Count</strong> in the top shop bar to grow fish faster.
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel-box howto-card">
                <div className="howto-row">
                  <div className="howto-icon-badge">
                    <ItemIcon kind="star" size={26} alt="Treasure" />
                  </div>
                  <div>
                    <div className="howto-heading">2. Collect Coins, Gems &amp; Pearls</div>
                    <div className="howto-text">
                      Tap falling coins, diamonds, pearls, and treasure chests before they vanish on the
                      sand. Turn on the <strong>🧲 Coin Vacuum</strong> in the top-right bar, then{' '}
                      <strong>press &amp; swipe</strong> to magnet-pull nearby treasure!
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel-box howto-card">
                <div className="howto-row">
                  <div className="howto-icon-badge">
                    <ShopActionIcon action="buy_egg_piece" size={26} label="Egg Piece" />
                  </div>
                  <div>
                    <div className="howto-heading">3. Hatch the Egg to Win!</div>
                    <div className="howto-text">
                      Buy new fish to grow your income, then purchase all <strong>3 Egg Pieces</strong>{' '}
                      in the top shop bar to hatch a brand-new <strong>Pet</strong> and clear the level!
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel-box howto-tip">
                <strong>💡 Pro Tip:</strong> Tap <strong>Niko</strong> when his shell opens for a{' '}
                <strong>$250 Pearl</strong>, tap <strong>Shrapnel&apos;s</strong> bombs fast for{' '}
                <strong>$150</strong>, and tap <strong>Presto</strong> anytime to morph him into any
                unlocked pet!
              </div>
            </>
          )}

          {tab === 'aliens' && (
            <>
              <div className="panel-box howto-card">
                <div className="howto-row">
                  <div className="howto-icon-badge" style={{ borderColor: '#fb7185' }}>
                    <ShopActionIcon action="upgrade_laser" size={26} label="Laser Gun" />
                  </div>
                  <div>
                    <div className="howto-heading">Zap Invading Aliens</div>
                    <div className="howto-text">
                      When the <strong>Alien Approaching</strong> siren sounds, tap or{' '}
                      <strong>press &amp; hold</strong> directly on the alien to rapid-fire lasers!
                      Buy <strong>Laser Upgrades</strong> in the top shop bar to deal way more damage.
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel-box howto-card">
                <div className="howto-heading" style={{ marginBottom: 6 }}>
                  ⚠️ Watch Out for Special Aliens!
                </div>
                <ul className="howto-list">
                  <li>
                    <strong>Sylvester, Balrog, Bilaterus &amp; Destructor:</strong> Blast them with
                    lasers and keep them away from your fish!
                  </li>
                  <li>
                    <strong>Gus (Pink Foodie):</strong> Lasers cannot hurt Gus!{' '}
                    <strong>Feed Gus fish food</strong> until he gets full and leaves.
                  </li>
                  <li>
                    <strong>Psychosquid:</strong> Blast him while he&apos;s{' '}
                    <span style={{ color: '#7dd3fc', fontWeight: 900 }}>BLUE</span>. When he turns{' '}
                    <span style={{ color: '#fda4af', fontWeight: 900 }}>RED</span>, stop shooting—lasers
                    heal him!
                  </li>
                  <li>
                    <strong>Dr. Cyrax (Tank 5 Boss):</strong> Tap rapidly to blast Cyrax and his
                    Mini-Sylvesters with your Max Laser!
                  </li>
                </ul>
              </div>

              <div className="panel-box howto-card">
                <div className="howto-row">
                  <PetBadge petId="wadsworth" size={38} />
                  <div>
                    <div className="howto-heading">Bring Defense Pets</div>
                    <div className="howto-text">
                      <strong>Itchy</strong> &amp; <strong>Rufus</strong> attack aliens directly,{' '}
                      <strong>Wadsworth</strong> hides guppies in his mouth, and{' '}
                      <strong>Gumbo</strong> lures fish away from danger.
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'encyclopedia' && (
            <>
              <div className="panel-box howto-card">
                <div className="howto-heading" style={{ marginBottom: 8 }}>
                  🐟 Exotic Fish Food Chain
                </div>
                <div className="howto-fish-grid">
                  <div className="howto-fish-item">
                    <FishBadge species="guppy" size={26} />
                    <div>
                      <strong>Guppy:</strong> Eats pellets. Grows to drop Silver, Gold &amp; Diamonds!
                    </div>
                  </div>
                  <div className="howto-fish-item">
                    <FishBadge species="carnivore" size={26} />
                    <div>
                      <strong>Carnivore:</strong> Eats Baby Guppies, drops <strong>Diamonds</strong>.
                    </div>
                  </div>
                  <div className="howto-fish-item">
                    <FishBadge species="starcatcher" size={26} />
                    <div>
                      <strong>Starcatcher:</strong> Eats Stars from Star Guppies, drops{' '}
                      <strong>Diamonds</strong>.
                    </div>
                  </div>
                  <div className="howto-fish-item">
                    <FishBadge species="guppycruncher" size={26} />
                    <div>
                      <strong>Guppycruncher:</strong> Eats Baby Guppies, drops{' '}
                      <strong>Beetles</strong>.
                    </div>
                  </div>
                  <div className="howto-fish-item">
                    <FishBadge species="beetlemuncher" size={26} />
                    <div>
                      <strong>Beetlemuncher:</strong> Eats Beetles, drops <strong>Pearls</strong>.
                    </div>
                  </div>
                  <div className="howto-fish-item">
                    <FishBadge species="breeder" size={26} />
                    <div>
                      <strong>Breeder:</strong> Automatically births Baby Guppies.
                    </div>
                  </div>
                  <div className="howto-fish-item">
                    <FishBadge species="ultravore" size={26} />
                    <div>
                      <strong>Ultravore:</strong> Eats Carnivores, drops{' '}
                      <strong>$2,000 Treasure Chests</strong>!
                    </div>
                  </div>
                </div>
              </div>

              <div className="panel-box howto-card">
                <div className="howto-heading" style={{ marginBottom: 6 }}>
                  🎮 Game Modes
                </div>
                <ul className="howto-list">
                  <li>
                    <strong>Adventure:</strong> Progress through Tanks 1–5, unlock 20 pets, and play
                    Shell Bonus Rounds!
                  </li>
                  <li>
                    <strong>Virtual Tank:</strong> Spend <strong>Shells</strong> in the Store on
                    exotic fish, 4 Bonus Pets, backdrops &amp; upgrades.
                  </li>
                  <li>
                    <strong>Time Trial:</strong> 5-minute cash rush—convert your profits into Shells!
                  </li>
                  <li>
                    <strong>Challenge Mode:</strong> Escalating prices &amp; fierce multi-alien waves.
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="hud-btn gold" onClick={onClose}>
            Got It — Let&apos;s Play!
          </button>
        </div>
      </div>
    </div>
  );
};
