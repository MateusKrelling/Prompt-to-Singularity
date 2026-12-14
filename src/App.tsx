import { useEffect, useMemo, useRef, useState } from 'react';
import { AIDrawer } from './components/AIDrawer';
import { ContractsDrawer } from './components/ContractsDrawer';
import { GameScene } from './components/GameScene';
import { HackerAttackModal } from './components/HackerAttackModal';
import { HardwareDrawer } from './components/HardwareDrawer';
import { Hud, type DrawerTab } from './components/Hud';
import { LocationsDrawer } from './components/LocationsDrawer';
import { LogsDrawer } from './components/LogsDrawer';
import { NeuralTreeModal } from './components/NeuralTreeModal';
import { OfflineModal } from './components/OfflineModal';
import { PerformanceMonitor } from './components/PerformanceMonitor';
import { ResearchDrawer } from './components/ResearchDrawer';
import { SettingsModal } from './components/SettingsModal';
import { StaffDrawer } from './components/StaffDrawer';
import {
  buyHardware,
  buyLocation,
  buyResearch,
  claimContract,
  collectManualData,
  collectScenarioDrop,
  computeDerivedMetrics,
  createInitialState,
  dissipateHeatManual,
  fireStaff,
  fixTrainingError,
  hasFeature,
  hireStaff,
  loadGameFromStorage,
  rebootAI,
  resolveActiveEvent,
  resolveHackerAttack,
  runManualPrompt,
  SAVE_KEY,
  saveGameToStorage,
  sellHardware,
  stabilizeAlignmentManual,
  startAITraining,
  stepGame,
  toggleAIEnabled,
  toggleAIOverclock,
  triggerComputePulse,
  triggerSingularity,
  unlockAI,
  unlockAISkill,
  unlockNeuralNode,
} from './game/engine';
import type { AITypeId, GameState, OfflineReport } from './game/types';

export function App() {
  const [initial] = useState(() => loadGameFromStorage());
  const [state, setState] = useState<GameState>(initial.state);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(initial.offline);
  const [drawer, setDrawer] = useState<DrawerTab>(null);
  const [aiDrawerFocus, setAiDrawerFocus] = useState<AITypeId>('assistant');
  const [showNeural, setShowNeural] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const id = setInterval(() => {
      setState((prev) => stepGame(prev, 0.25, Date.now()));
    }, 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => saveGameToStorage(stateRef.current), 10_000);
    const onUnload = () => saveGameToStorage(stateRef.current);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, []);

  const metrics = useMemo(() => computeDerivedMetrics(state, state.lastTickAt), [state]);

  const handleToggleDrawer = (tab: DrawerTab) => {
    setDrawer((prev) => (prev === tab ? null : tab));
  };

  const handleOpenAI = (id: AITypeId) => {
    setAiDrawerFocus(id);
    setDrawer('ais');
  };

  const handleImportSave = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as GameState;
      if (!parsed || typeof parsed.money !== 'number' || !parsed.ais) return false;
      setState({ ...parsed, lastTickAt: Date.now() });
      saveGameToStorage(parsed);
      return true;
    } catch {
      return false;
    }
  };

  const handleHardReset = () => {
    localStorage.removeItem(SAVE_KEY);
    const fresh = createInitialState();
    setState(fresh);
    saveGameToStorage(fresh);
    setDrawer(null);
    setShowNeural(false);
    setShowSettings(false);
  };

  return (
    <div className="game-root">
      <GameScene
        state={state}
        metrics={metrics}
        onCoreClick={() => setState((s) => runManualPrompt(s))}
        onDataClick={() => setState((s) => collectManualData(s))}
        onCollectDrop={() => {
          const res = collectScenarioDrop(stateRef.current);
          setState(res.state);
          return res.rewardText;
        }}
        onFixTrainingError={(aiId, errId) => setState((s) => fixTrainingError(s, aiId, errId))}
        onSelectAI={handleOpenAI}
      />

      <Hud
        state={state}
        metrics={metrics}
        activeDrawer={drawer}
        onToggleDrawer={handleToggleDrawer}
        onOpenNeural={() => {
          if (hasFeature(state, 'neural') || state.singularities > 0 || state.quantumCores > 0) {
            setShowNeural(true);
          } else {
            setDrawer('locations');
          }
        }}
        onOpenSettings={() => setShowSettings(true)}
        onDissipateHeat={() => setState((s) => dissipateHeatManual(s))}
        onStabilizeAlign={() => setState((s) => stabilizeAlignmentManual(s))}
        onResolveEvent={(cid) => setState((s) => resolveActiveEvent(s, cid))}
        onToggleOverdrive={() => setState((s) => ({ ...s, overdriveMode: !s.overdriveMode }))}
        onTriggerPulse={() => setState((s) => triggerComputePulse(s))}
      />

      <PerformanceMonitor state={state} metrics={metrics} />

      {drawer === 'hardware' && (
        <HardwareDrawer
          state={state}
          metrics={metrics}
          onBuy={(id) => setState((s) => buyHardware(s, id))}
          onSell={(id) => setState((s) => sellHardware(s, id))}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer === 'ais' && (
        <AIDrawer
          state={state}
          metrics={metrics}
          initialAI={aiDrawerFocus}
          onUnlockAI={(id) => setState((s) => unlockAI(s, id))}
          onStartTraining={(id) => setState((s) => startAITraining(s, id))}
          onFixTrainingError={(aiId, errId) => setState((s) => fixTrainingError(s, aiId, errId))}
          onUnlockSkill={(id, sk) => setState((s) => unlockAISkill(s, id, sk))}
          onToggleEnabled={(id) => setState((s) => toggleAIEnabled(s, id))}
          onToggleOverclock={(id) => setState((s) => toggleAIOverclock(s, id))}
          onRebootAI={(id) => setState((s) => rebootAI(s, id))}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer === 'staff' && (
        <StaffDrawer
          state={state}
          metrics={metrics}
          onHire={(role) => setState((s) => hireStaff(s, role))}
          onFire={(id) => setState((s) => fireStaff(s, id))}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer === 'research' && (
        <ResearchDrawer
          state={state}
          onBuy={(id) => setState((s) => buyResearch(s, id))}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer === 'contracts' && (
        <ContractsDrawer
          state={state}
          metrics={metrics}
          onClaim={(id) => setState((s) => claimContract(s, id))}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer === 'locations' && (
        <LocationsDrawer
          state={state}
          onBuyLocation={(loc) => setState((s) => buyLocation(s, loc))}
          onClose={() => setDrawer(null)}
        />
      )}

      {drawer === 'logs' && <LogsDrawer state={state} onClose={() => setDrawer(null)} />}

      {showNeural && (
        <NeuralTreeModal
          state={state}
          metrics={metrics}
          onUnlockNode={(id) => setState((s) => unlockNeuralNode(s, id))}
          onTriggerSingularity={() => {
            setState((s) => triggerSingularity(s));
            setShowNeural(false);
          }}
          onClose={() => setShowNeural(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          state={state}
          onClose={() => setShowSettings(false)}
          onManualSave={() => saveGameToStorage(state)}
          onImportSave={handleImportSave}
          onHardReset={handleHardReset}
        />
      )}

      {offlineReport && (
        <OfflineModal report={offlineReport} onClose={() => setOfflineReport(null)} />
      )}

      {state.activeHackerAttack && (
        <HackerAttackModal
          key={state.activeHackerAttack.id}
          attack={state.activeHackerAttack}
          now={state.lastTickAt}
          guardianActive={Boolean(state.ais.guardian?.unlocked && state.ais.guardian.enabled)}
          onSuccess={() => setState((s) => resolveHackerAttack(s, true))}
          onFail={() => setState((s) => resolveHackerAttack(s, false))}
        />
      )}
    </div>
  );
}

export default App;
