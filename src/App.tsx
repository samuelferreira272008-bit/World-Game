import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlsModal } from './components/ControlsModal';
import { HubModal } from './components/HubModal';
import { HudOverlay } from './components/HudOverlay';
import { MerchantModal } from './components/MerchantModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { GameOverModal, PauseModal } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { ArenaEngine } from './game/engine';
import { canUnlockSkill } from './game/rules';
import {
  loadPlugins,
  loadProfile,
  loadSettings,
  resetProfile,
  savePlugins,
  saveProfile,
  saveSettings,
} from './game/storage';
import {
  AbilityPluginId,
  AccessibilitySettings,
  ArenaPlugin,
  GameMode,
  GameState,
  HudSnapshot,
  MerchantOfferId,
  RunSummary,
  SurvivorProfile,
  VegaSkillId,
  VegaSkinId,
  WeaponId,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('title');
  const [selectedMode, setSelectedMode] = useState<GameMode>('survival');
  const [profile, setProfile] = useState<SurvivorProfile>(() => loadProfile());
  const [plugins, setPlugins] = useState<ArenaPlugin[]>(() => loadPlugins());
  const [settings, setSettings] = useState<AccessibilitySettings>(() => loadSettings());

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [runSummary, setRunSummary] = useState<RunSummary | null>(null);
  const [canRestoreCheckpoint, setCanRestoreCheckpoint] = useState(false);
  const [openModal, setOpenModal] = useState<'none' | 'hub' | 'controls'>('none');
  const [pauseSubModal, setPauseSubModal] = useState<'none' | 'controls' | 'merchant'>('none');
  const [merchantCtx, setMerchantCtx] = useState<{
    scrap: number;
    unlockedWeapons: WeaponId[];
    hp: number;
    maxHp: number;
  } | null>(null);
  const [gamepadName, setGamepadName] = useState<string | null>(null);

  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;
  const selectedModeRef = useRef<GameMode>(selectedMode);
  selectedModeRef.current = selectedMode;
  const openModalRef = useRef(openModal);
  openModalRef.current = openModal;
  const pauseSubModalRef = useRef(pauseSubModal);
  pauseSubModalRef.current = pauseSubModal;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const pluginsRef = useRef(plugins);
  pluginsRef.current = plugins;

  // Persist profile, plugins, and settings with checksum integrity
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    savePlugins(plugins);
  }, [plugins]);

  useEffect(() => {
    saveSettings(settings);
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  const startGame = useCallback((modeOverride?: GameMode) => {
    const modeToRun = modeOverride ?? selectedModeRef.current;
    if (modeOverride) {
      setSelectedMode(modeOverride);
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setOpenModal('none');
    setPauseSubModal('none');
    setMerchantCtx(null);
    setRunSummary(null);
    setCanRestoreCheckpoint(false);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    if (engineRef.current) {
      engineRef.current.resetMatch(profileRef.current, pluginsRef.current, modeToRun);
      engineRef.current.setState('playing');
    }
  }, []);

  const pauseGame = useCallback(() => {
    setPauseSubModal('none');
    setMerchantCtx(null);
    document.body.dataset.state = 'paused';
    setGameState('paused');
    engineRef.current?.setState('paused');
  }, []);

  const resumeGame = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setPauseSubModal('none');
    setMerchantCtx(null);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    engineRef.current?.setState('playing');
  }, []);

  const returnToTitle = useCallback(() => {
    setPauseSubModal('none');
    setMerchantCtx(null);
    setRunSummary(null);
    setCanRestoreCheckpoint(false);
    document.body.dataset.state = 'title';
    setGameState('title');
    if (engineRef.current) {
      engineRef.current.resetMatch(profileRef.current, pluginsRef.current, selectedModeRef.current);
      engineRef.current.setState('title');
    }
  }, []);

  // Mount Three.js + Cannon-ES engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const modeParam = params.get('mode');
    const initialMode: GameMode =
      modeParam === 'mission1' || modeParam === 'mission2' ? modeParam : 'survival';
    setSelectedMode(initialMode);

    const initialState: GameState = autostart ? 'playing' : 'title';
    document.body.dataset.state = initialState;
    setGameState(initialState);

    const engine = new ArenaEngine(
      container,
      {
        onHudUpdate: (snap) => {
          setHud(snap);
          setGamepadName(snap.gamepadConnected ? snap.gamepadName : null);
          if (snap.missionProgress?.canRestoreCheckpoint) {
            setCanRestoreCheckpoint(true);
          }
        },
        onGameOver: (summary) => {
          setPauseSubModal('none');
          setMerchantCtx(null);
          setRunSummary(summary);
          setGameState('gameover');
          setProfile((prev) => {
            const nextXp = prev.xp + summary.xpEarned;
            const clampRep = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
            return {
              ...prev,
              xp: nextXp,
              level: Math.floor(nextXp / 350) + 1,
              matches: prev.matches + 1,
              championWins: prev.championWins + (summary.outcome === 'champion' ? 1 : 0),
              escapeWins: prev.escapeWins + (summary.outcome === 'escape' ? 1 : 0),
              missionsCompleted:
                prev.missionsCompleted + (summary.outcome === 'mission_complete' ? 1 : 0),
              totalKills: prev.totalKills + summary.kills,
              reputation: {
                champion: clampRep(prev.reputation.champion + summary.repDeltas.champion),
                fugitive: clampRep(prev.reputation.fugitive + summary.repDeltas.fugitive),
                explorer: clampRep(prev.reputation.explorer + summary.repDeltas.explorer),
              },
            };
          });
        },
        onPauseToggle: () => {
          if (gameStateRef.current === 'playing') {
            pauseGame();
          } else if (gameStateRef.current === 'paused') {
            if (pauseSubModalRef.current === 'controls') {
              setPauseSubModal('none');
            } else {
              resumeGame();
            }
          }
        },
        onOpenMerchant: () => {
          const eng = engineRef.current;
          if (!eng) return;
          document.body.dataset.state = 'paused';
          setGameState('paused');
          eng.setState('paused');
          setMerchantCtx(eng.getMerchantContext());
          setPauseSubModal('merchant');
        },
      },
      profileRef.current,
      settings,
      pluginsRef.current,
    );

    if (autostart && initialMode !== 'survival') {
      engine.resetMatch(profileRef.current, pluginsRef.current, initialMode);
    }
    engine.setState(initialState);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [pauseGame, resumeGame]);

  // Title screen Enter/Space & Pause Escape/P keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current === 'title') {
        if (openModalRef.current === 'none') {
          if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            startGame(selectedModeRef.current);
          }
        } else if (e.code === 'Escape') {
          e.preventDefault();
          setOpenModal('none');
        }
      } else if (gameStateRef.current === 'paused') {
        if (pauseSubModalRef.current === 'controls') {
          if (e.code === 'Escape') {
            e.preventDefault();
            setPauseSubModal('none');
          }
        } else if (pauseSubModalRef.current === 'merchant') {
          if (e.code === 'Escape') {
            e.preventDefault();
            resumeGame();
          }
        } else if (e.code === 'Escape' || e.code === 'KeyP') {
          e.preventDefault();
          resumeGame();
        }
      } else if (gameStateRef.current === 'playing') {
        if (e.code === 'KeyM') {
          setSettings((s) => ({ ...s, muted: !s.muted }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resumeGame, startGame]);

  // Gamepad detection on title screen
  useEffect(() => {
    const onPadConnected = (e: GamepadEvent) => {
      setGamepadName(e.gamepad.id.split('(')[0].trim() || 'Controle');
    };
    const onPadDisconnected = () => setGamepadName(null);
    window.addEventListener('gamepadconnected', onPadConnected);
    window.addEventListener('gamepaddisconnected', onPadDisconnected);
    return () => {
      window.removeEventListener('gamepadconnected', onPadConnected);
      window.removeEventListener('gamepaddisconnected', onPadDisconnected);
    };
  }, []);

  const handleTogglePlugin = (id: string) => {
    setPlugins((prev) => prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p)));
  };

  const handleAddPlugin = (plugin: ArenaPlugin) => {
    setPlugins((prev) => [plugin, ...prev]);
  };

  const handleUnlockSkill = (skillId: VegaSkillId) => {
    setProfile((prev) => {
      if (!canUnlockSkill(prev, skillId)) return prev;
      return {
        ...prev,
        unlockedSkills: [...prev.unlockedSkills, skillId],
      };
    });
  };

  const handleEquipPlugin = (pluginId: AbilityPluginId | null) => {
    setProfile((prev) => ({
      ...prev,
      equippedPlugin: pluginId,
    }));
  };

  const handleSelectSkin = (skinId: VegaSkinId) => {
    setProfile((prev) => ({
      ...prev,
      selectedSkin: skinId,
    }));
  };

  const handleResetProfile = () => {
    setProfile(resetProfile());
  };

  const handleSelectWeapon = (id: WeaponId) => {
    engineRef.current?.selectWeaponById(id);
  };

  const handleMerchantOffer = (offerId: MerchantOfferId) => {
    const eng = engineRef.current;
    if (!eng) return { ok: false, message: 'Motor indisponível.' };
    const result = eng.executeMerchantOffer(offerId);
    setMerchantCtx(eng.getMerchantContext());
    if (result.ok) {
      setProfile((prev) => ({
        ...prev,
        reputation: {
          ...prev.reputation,
          explorer: Math.min(100, prev.reputation.explorer + 2),
        },
      }));
    }
    return result;
  };

  const handleRestoreCheckpoint = () => {
    if (!engineRef.current) return;
    setRunSummary(null);
    document.body.dataset.state = 'playing';
    setGameState('playing');
    engineRef.current.restoreFromCheckpoint();
  };

  const handleSelectMode = useCallback((mode: GameMode) => {
    selectedModeRef.current = mode;
    setSelectedMode(mode);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#1c1916]">
      {/* Isolated WebGL Viewport Container */}
      <div
        ref={mountRef}
        data-testid="arena-viewport"
        className="absolute inset-0 w-full h-full"
      />

      {/* Title Screen */}
      {gameState === 'title' && openModal === 'none' && (
        <TitleScreen
          profile={profile}
          plugins={plugins}
          selectedMode={selectedMode}
          onSelectMode={handleSelectMode}
          gamepadName={gamepadName}
          onStart={() => startGame()}
          onOpenHub={() => setOpenModal('hub')}
          onOpenControls={() => setOpenModal('controls')}
        />
      )}

      {/* Hub & Skills Modal */}
      {gameState === 'title' && openModal === 'hub' && (
        <HubModal
          profile={profile}
          plugins={plugins}
          onSelectLoadout={(loadout) => setProfile((p) => ({ ...p, selectedLoadout: loadout }))}
          onUnlockSkill={handleUnlockSkill}
          onEquipPlugin={handleEquipPlugin}
          onSelectSkin={handleSelectSkin}
          onResetProfile={handleResetProfile}
          onTogglePlugin={handleTogglePlugin}
          onAddPlugin={handleAddPlugin}
          onClose={() => setOpenModal('none')}
        />
      )}

      {/* Controls & Accessibility Modal (Title Screen OR Mid-Match Pause) */}
      {((gameState === 'title' && openModal === 'controls') ||
        (gameState === 'paused' && pauseSubModal === 'controls')) && (
        <ControlsModal
          settings={settings}
          onUpdate={setSettings}
          onClose={() => {
            if (gameState === 'paused') {
              setPauseSubModal('none');
            } else {
              setOpenModal('none');
            }
          }}
        />
      )}

      {/* Playing HUD */}
      {gameState === 'playing' && hud && (
        <HudOverlay
          hud={hud}
          accessibility={settings}
          inputHub={engineRef.current?.input ?? null}
          onSelectWeapon={handleSelectWeapon}
          onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
          onPause={pauseGame}
          onToggleAimMode={() => engineRef.current?.toggleAssistedAim()}
          onToggleCamera={() => engineRef.current?.toggleCameraMode()}
          onSelectChoice={(optId) => engineRef.current?.selectMissionChoice(optId)}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && pauseSubModal === 'none' && (
        <PauseModal
          onResume={resumeGame}
          onOpenControls={() => setPauseSubModal('controls')}
          onRestart={() => startGame(selectedMode)}
          onReturnTitle={returnToTitle}
        />
      )}

      {/* Merchant Barter Modal */}
      {gameState === 'paused' && pauseSubModal === 'merchant' && merchantCtx && (
        <MerchantModal
          scrap={merchantCtx.scrap}
          hp={merchantCtx.hp}
          maxHp={merchantCtx.maxHp}
          unlockedWeapons={merchantCtx.unlockedWeapons}
          onBuyOffer={handleMerchantOffer}
          onClose={resumeGame}
        />
      )}

      {/* Victory / Defeat Modal */}
      {gameState === 'gameover' && runSummary && (
        <GameOverModal
          summary={runSummary}
          canRestoreCheckpoint={canRestoreCheckpoint}
          onPlayAgain={() => startGame(runSummary.mode)}
          onRestoreCheckpoint={handleRestoreCheckpoint}
          onReturnTitle={returnToTitle}
        />
      )}

      <OfflineIndicator />
    </main>
  );
}
