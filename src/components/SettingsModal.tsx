import React, { useState } from 'react';
import { APP_NAME, APP_VERSION } from '../config/appDefaults';
import {
  decodeSaveCode,
  encodeSaveCode,
  type FeedbackReport,
  type SaveProfile
} from '../utils/storage';

interface SettingsModalProps {
  profile: SaveProfile;
  onUpdateProfile: (next: SaveProfile) => void;
  onResetAll: () => void;
  onClose: () => void;
}

type TabKey = 'general' | 'feedback' | 'parent';

const BUG_CATEGORIES = [
  { id: 'stuck', icon: '🥶', label: 'Something froze or got stuck' },
  { id: 'missing', icon: '👻', label: 'A fish, pet, or coin disappeared' },
  { id: 'tap', icon: '👆', label: 'Tapping did not work right' },
  { id: 'look', icon: '🎨', label: 'Something looked weird' }
];

const BEFORE_ACTIONS = [
  { id: 'feeding', icon: '🐠', label: 'Feeding my fish' },
  { id: 'alien', icon: '👾', label: 'Fighting an alien' },
  { id: 'shop', icon: '🛒', label: 'Buying an egg or upgrade' },
  { id: 'virtual', icon: '🐚', label: 'In the Virtual Tank' }
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  onUpdateProfile,
  onResetAll,
  onClose
}) => {
  const [tab, setTab] = useState<TabKey>('general');
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [resetConfirmStep, setResetConfirmStep] = useState(0);

  // Kid Bugs & Ideas state
  const [feedbackMode, setFeedbackMode] = useState<'bug' | 'idea'>('bug');
  const [bugCategory, setBugCategory] = useState('stuck');
  const [beforeAction, setBeforeAction] = useState('feeding');
  const [noteText, setNoteText] = useState('');
  const [listening, setListening] = useState(false);

  // Parent PIN state (never display or hint default PIN!)
  const [pinInput, setPinInput] = useState('');
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [pinError, setPinError] = useState('');
  const [webhookInput, setWebhookInput] = useState(profile.settings.parentWebhookUrl);
  const [emailInput, setEmailInput] = useState(profile.settings.parentEmail);
  const [newPinInput, setNewPinInput] = useState('');

  const handleCopyBackup = async () => {
    const code = encodeSaveCode(profile);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
        setStatusMsg('Save backup copied to clipboard!');
        return;
      }
    } catch {
      // Fallback below
    }
    setImportText(code);
    setStatusMsg('Save code shown in box — copy it to keep a backup.');
  };

  const handleRestoreBackup = () => {
    const restored = decodeSaveCode(importText);
    if (!restored) {
      setStatusMsg('That save code did not look valid.');
      return;
    }
    onUpdateProfile(restored);
    setImportText('');
    setStatusMsg('Save restored!');
  };

  const startVoiceInput = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setStatusMsg('Voice-to-text is not supported in this browser.');
      return;
    }
    try {
      const rec = new SR();
      rec.lang = 'en-US';
      setListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) {
          setNoteText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const submitFeedback = async () => {
    const report: FeedbackReport = {
      id: `rep_${Date.now()}`,
      type: feedbackMode,
      createdAt: new Date().toISOString(),
      category: feedbackMode === 'bug' ? bugCategory : undefined,
      beforeAction: feedbackMode === 'bug' ? beforeAction : undefined,
      message: noteText.trim() || (feedbackMode === 'bug' ? 'Bug reported via icons' : 'New idea'),
      appVersion: APP_VERSION
    };

    const nextProfile: SaveProfile = {
      ...profile,
      reports: [report, ...profile.reports].slice(0, 50)
    };
    onUpdateProfile(nextProfile);

    // Best-effort delivery to parent webhook if configured
    if (profile.settings.parentWebhookUrl) {
      try {
        await fetch(profile.settings.parentWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: `[${APP_NAME} v${APP_VERSION}] ${report.type.toUpperCase()}: ${report.message}${
              report.category ? ` (${report.category} while ${report.beforeAction})` : ''
            }`,
            report
          })
        });
      } catch {
        // Offline-safe: already saved locally in inbox
      }
    }

    setNoteText('');
    setStatusMsg('Thanks! Your message was saved in the Parent Inbox!');
  };

  const handleUnlockParent = () => {
    if (pinInput.trim() === profile.settings.parentPin) {
      setParentUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Incorrect PIN.');
    }
  };

  const handleSaveParentConfig = () => {
    const updatedPin = newPinInput.trim().length >= 4 ? newPinInput.trim() : profile.settings.parentPin;
    onUpdateProfile({
      ...profile,
      settings: {
        ...profile.settings,
        parentWebhookUrl: webhookInput.trim(),
        parentEmail: emailInput.trim(),
        parentPin: updatedPin
      }
    });
    setNewPinInput('');
    setStatusMsg('Parent settings saved!');
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Settings">
      <div className="modal-card">
        <div className="modal-header">
          <h2 className="modal-title">⚙ Settings</h2>
          <button type="button" className="hud-btn" onClick={onClose}>
            ✕ Close
          </button>
        </div>

        <div className="modal-tabs">
          <button
            type="button"
            className={`hud-btn ${tab === 'general' ? 'gold' : ''}`}
            onClick={() => {
              setTab('general');
              setStatusMsg('');
            }}
          >
            🎮 Game
          </button>
          <button
            type="button"
            className={`hud-btn ${tab === 'feedback' ? 'gold' : ''}`}
            onClick={() => {
              setTab('feedback');
              setStatusMsg('');
            }}
          >
            💡 Bugs & Ideas
          </button>
          <button
            type="button"
            className={`hud-btn ${tab === 'parent' ? 'gold' : ''}`}
            onClick={() => {
              setTab('parent');
              setStatusMsg('');
            }}
          >
            🔒 Parent
          </button>
        </div>

        <div className="modal-body">
          {statusMsg && (
            <div
              className="panel-box"
              style={{ borderColor: '#4ade80', color: '#bbf7d0', fontWeight: 800, fontSize: 13 }}
            >
              {statusMsg}
            </div>
          )}

          {tab === 'general' && (
            <>
              <div className="panel-box">
                <div className="setting-row">
                  <div>
                    <div style={{ fontWeight: 900 }}>🔊 Sound Effects</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>Plops, coin chimes, lasers & fanfares</div>
                  </div>
                  <button
                    type="button"
                    className={`hud-btn ${profile.settings.soundEnabled ? 'gold' : ''}`}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        settings: {
                          ...profile.settings,
                          soundEnabled: !profile.settings.soundEnabled
                        }
                      })
                    }
                  >
                    {profile.settings.soundEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="setting-row" style={{ borderTop: '1px solid rgba(255,255,255,0.12)', marginTop: 6 }}>
                  <div>
                    <div style={{ fontWeight: 900 }}>🧲 Coin & Gem Vacuum</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>
                      Hold & swipe (or tap coin piles) to magnet-collect coins & gems
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`hud-btn ${profile.settings.coinVacuum ? 'gold' : ''}`}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        settings: {
                          ...profile.settings,
                          coinVacuum: !profile.settings.coinVacuum
                        }
                      })
                    }
                  >
                    {profile.settings.coinVacuum ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="setting-row" style={{ borderTop: '1px solid rgba(255,255,255,0.12)', marginTop: 6 }}>
                  <div>
                    <div style={{ fontWeight: 900 }}>🔓 Unlock All Tanks & Pets</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>Play any tank, mode, or pet right away</div>
                  </div>
                  <button
                    type="button"
                    className={`hud-btn ${profile.settings.unlockAll ? 'gold' : ''}`}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        settings: {
                          ...profile.settings,
                          unlockAll: !profile.settings.unlockAll
                        }
                      })
                    }
                  >
                    {profile.settings.unlockAll ? 'UNLOCKED' : 'CLASSIC'}
                  </button>
                </div>
              </div>

              <div className="panel-box">
                <div style={{ fontWeight: 900, marginBottom: 6 }}>💾 Save Backup / Restore</div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <button type="button" className="hud-btn" onClick={handleCopyBackup}>
                    📋 Copy Save Code
                  </button>
                  <button type="button" className="hud-btn gold" onClick={handleRestoreBackup}>
                    📥 Restore Code
                  </button>
                </div>
                <textarea
                  className="text-area"
                  rows={2}
                  placeholder="Paste a Base64 save backup code here..."
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                />
              </div>

              <div className="panel-box" style={{ borderColor: 'rgba(251, 113, 133, 0.5)' }}>
                <div className="setting-row">
                  <div>
                    <div style={{ fontWeight: 900, color: '#fda4af' }}>🗑 Start Over / Reset</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>Clears Adventure progress, pets, and Virtual Tank</div>
                  </div>
                  {resetConfirmStep === 0 ? (
                    <button
                      type="button"
                      className="hud-btn danger"
                      onClick={() => setResetConfirmStep(1)}
                    >
                      Reset...
                    </button>
                  ) : (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="hud-btn"
                        onClick={() => setResetConfirmStep(0)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="hud-btn danger"
                        onClick={() => {
                          onResetAll();
                          setResetConfirmStep(0);
                          setStatusMsg('Progress reset!');
                        }}
                      >
                        Yes, Erase!
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'feedback' && (
            <>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className={`hud-btn ${feedbackMode === 'bug' ? 'gold' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setFeedbackMode('bug')}
                >
                  🐞 Report a Bug
                </button>
                <button
                  type="button"
                  className={`hud-btn ${feedbackMode === 'idea' ? 'gold' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setFeedbackMode('idea')}
                >
                  🌟 Share an Idea
                </button>
              </div>

              {feedbackMode === 'bug' ? (
                <>
                  <div className="panel-box">
                    <div style={{ fontWeight: 900, marginBottom: 6 }}>1. What went wrong?</div>
                    <div className="bug-choice-grid">
                      {BUG_CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={`bug-choice ${bugCategory === c.id ? 'active' : ''}`}
                          onClick={() => setBugCategory(c.id)}
                        >
                          <span style={{ fontSize: 20 }}>{c.icon}</span>
                          <span>{c.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="panel-box">
                    <div style={{ fontWeight: 900, marginBottom: 6 }}>2. What were you doing right before?</div>
                    <div className="bug-choice-grid">
                      {BEFORE_ACTIONS.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          className={`bug-choice ${beforeAction === a.id ? 'active' : ''}`}
                          onClick={() => setBeforeAction(a.id)}
                        >
                          <span style={{ fontSize: 20 }}>{a.icon}</span>
                          <span>{a.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="panel-box">
                  <div style={{ fontWeight: 900, marginBottom: 4 }}>🌟 What would make this game even more awesome?</div>
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    Tell us about a new fish, pet, alien, or feature you want!
                  </div>
                </div>
              )}

              <div className="panel-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontWeight: 900 }}>
                    {feedbackMode === 'bug' ? '3. Add a note (optional)' : 'Your Idea'}
                  </span>
                  <button type="button" className="hud-btn" onClick={startVoiceInput}>
                    {listening ? '🎙 Listening...' : '🎙 Speak'}
                  </button>
                </div>
                <textarea
                  className="text-area"
                  rows={3}
                  placeholder={
                    feedbackMode === 'bug'
                      ? 'Tell us what happened...'
                      : 'I wish there was a...'
                  }
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                />
                <div style={{ marginTop: 8, display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="hud-btn gold" onClick={submitFeedback}>
                    📨 Send {feedbackMode === 'bug' ? 'Bug Report' : 'Idea'}
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === 'parent' && (
            <>
              {!parentUnlocked ? (
                <div className="panel-box">
                  <div style={{ fontWeight: 900, marginBottom: 6 }}>🔒 Parent Access</div>
                  <div style={{ fontSize: 12, opacity: 0.85, marginBottom: 8 }}>
                    Enter your Parent PIN to view saved Bugs & Ideas and configure alerts.
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="password"
                      inputMode="numeric"
                      className="text-input"
                      placeholder="Enter Parent PIN"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleUnlockParent();
                      }}
                    />
                    <button type="button" className="hud-btn gold" onClick={handleUnlockParent}>
                      Unlock
                    </button>
                  </div>
                  {pinError && <div style={{ color: '#fda4af', fontSize: 12, marginTop: 6 }}>{pinError}</div>}
                </div>
              ) : (
                <>
                  <div className="panel-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontWeight: 900 }}>📬 Bugs & Ideas Inbox ({profile.reports.length})</span>
                      {profile.reports.length > 0 && (
                        <button
                          type="button"
                          className="hud-btn danger"
                          onClick={() => onUpdateProfile({ ...profile, reports: [] })}
                        >
                          Clear Inbox
                        </button>
                      )}
                    </div>
                    {profile.reports.length === 0 ? (
                      <div style={{ fontSize: 12, opacity: 0.75 }}>No reports saved yet.</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto' }}>
                        {profile.reports.map((r) => (
                          <div
                            key={r.id}
                            style={{
                              padding: '6px 8px',
                              borderRadius: 8,
                              background: 'rgba(15, 23, 42, 0.65)',
                              fontSize: 12
                            }}
                          >
                            <div style={{ fontWeight: 800, color: r.type === 'bug' ? '#fda4af' : '#fde047' }}>
                              {r.type === 'bug' ? '🐞 BUG' : '🌟 IDEA'} • {new Date(r.createdAt).toLocaleString()}
                            </div>
                            {r.category && (
                              <div style={{ fontSize: 11, opacity: 0.8 }}>
                                Issue: {r.category} | Doing: {r.beforeAction}
                              </div>
                            )}
                            <div style={{ marginTop: 2 }}>{r.message}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="panel-box">
                    <div style={{ fontWeight: 900, marginBottom: 8 }}>⚙ Parent Notifications & PIN</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <label style={{ fontSize: 12 }}>
                        Webhook URL (Telegram / Discord / Custom)
                        <input
                          type="url"
                          className="text-input"
                          placeholder="https://..."
                          value={webhookInput}
                          onChange={(e) => setWebhookInput(e.target.value)}
                        />
                      </label>
                      <label style={{ fontSize: 12 }}>
                        Parent Email
                        <input
                          type="email"
                          className="text-input"
                          placeholder="parent@example.com"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                        />
                      </label>
                      <label style={{ fontSize: 12 }}>
                        Change Parent PIN (min 4 digits)
                        <input
                          type="password"
                          inputMode="numeric"
                          className="text-input"
                          placeholder="Leave blank to keep current PIN"
                          value={newPinInput}
                          onChange={(e) => setNewPinInput(e.target.value)}
                        />
                      </label>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="button" className="hud-btn gold" onClick={handleSaveParentConfig}>
                          Save Parent Settings
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          <div className="version-footer">
            {APP_NAME} v{APP_VERSION}
          </div>
        </div>
      </div>
    </div>
  );
};
