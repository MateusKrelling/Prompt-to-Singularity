import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Radio, Server } from 'lucide-react';
import { AICenterPanel } from './components/AICenterPanel';
import { HardwarePanel } from './components/HardwarePanel';
import { NeuralTreeModal } from './components/NeuralTreeModal';
import { OfflineModal } from './components/OfflineModal';
import { RightPanel } from './components/RightPanel';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { AI_TYPES, HARDWARE_DEFS, NEURAL_NODES, RESEARCH_DEFS } from './game/data';
import {
  canResearch,
  canUnlockNeuralNode,
  computeDerivedMetrics,
  createAIInstance,
  createInitialState,
  getCreateAICost,
  getHardwareCost,
  getUpgradeAICost,
  loadGame,
  pushLog,
  resolveEventChoice,
  saveGame,
  tickGameState,
  triggerSingularity,
} from './game/engine';
import type { AITypeId, GameState, OfflineReport } from './game/types';

export function App() {
  const initial = useMemo(() => loadGame(), []);
  const [state, setState] = useState<GameState>(initial.state);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(
    initial.offlineReport,
  );
  const [showNeural, setShowNeural] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [mobileTab, setMobileTab] = useState<'infra' | 'ais' | 'logs'>('ais');

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Main simulation loop (10Hz)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setState((prev) => tickGameState(prev, Date.now()));
    }, 100);
    return () => window.clearInterval(interval);
  }, []);

  // Auto-save every 5 seconds + on page unload
  useEffect(() => {
    const saveTimer = window.setInterval(() => {
      saveGame(stateRef.current);
    }, 5000);
    const onUnload = () => saveGame(stateRef.current);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.clearInterval(saveTimer);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, []);

  const metrics = useMemo(
    () => computeDerivedMetrics(state, state.lastTickAt),
    [state],
  );

  // Manual actions
  const handleManualData = useCallback(() => {
    setState((prev) => {
      const now = Date.now();
      const m = computeDerivedMetrics(prev, now);
      const gain =
        (1.2 + prev.eraIndex * 0.9) *
        (prev.researched.includes('res_data_compression') ? 1.6 : 1) *
        m.globalMultiplier;
      return {
        ...prev,
        data: prev.data + gain,
        totalDataEarned: prev.totalDataEarned + gain,
        manualClicks: prev.manualClicks + 1,
      };
    });
  }, []);

  const handleManualPrompt = useCallback(() => {
    setState((prev) => {
      const now = Date.now();
      const m = computeDerivedMetrics(prev, now);
      const gain =
        (4 + prev.eraIndex * 5 + m.grossMoneyPerSec * 0.15) *
        m.globalMultiplier;
      return {
        ...prev,
        money: prev.money + gain,
        totalMoneyEarned: prev.totalMoneyEarned + gain,
        runMoneyEarned: prev.runMoneyEarned + gain,
        heat: Math.min(100, prev.heat + 0.6),
        manualClicks: prev.manualClicks + 1,
      };
    });
  }, []);

  const handleManualCool = useCallback(() => {
    setState((prev) => ({
      ...prev,
      heat: Math.max(15, prev.heat - 6),
      throttled: prev.throttled && prev.heat - 6 > 60,
    }));
  }, []);

  const handleManualAlign = useCallback(() => {
    setState((prev) => ({
      ...prev,
      alignment: Math.min(100, prev.alignment + 3),
    }));
  }, []);

  // Hardware & Research
  const handleBuyHardware = useCallback((hwId: string) => {
    setState((prev) => {
      const hw = HARDWARE_DEFS.find((h) => h.id === hwId);
      if (!hw) return prev;
      if (hw.requiredResearch && !prev.researched.includes(hw.requiredResearch)) {
        return prev;
      }
      const owned = prev.hardware[hwId] ?? 0;
      const cost = getHardwareCost(hw, owned);
      if (prev.money < cost) return prev;
      const now = Date.now();
      return {
        ...prev,
        money: prev.money - cost,
        hardware: { ...prev.hardware, [hwId]: owned + 1 },
        logs: pushLog(
          prev.logs,
          'Infra',
          `${hw.name} instalado (total: x${owned + 1}).`,
          'info',
          now,
        ),
      };
    });
  }, []);

  const handleBuyResearch = useCallback((resId: string) => {
    setState((prev) => {
      if (!canResearch(prev, resId)) return prev;
      const def = RESEARCH_DEFS.find((r) => r.id === resId);
      if (!def) return prev;
      const now = Date.now();
      return {
        ...prev,
        money: prev.money - def.moneyCost,
        data: prev.data - def.dataCost,
        researched: [...prev.researched, resId],
        logs: pushLog(
          prev.logs,
          'Pesquisa',
          `Concluída: ${def.name} — ${def.effectText}`,
          'success',
          now,
        ),
      };
    });
  }, []);

  // AI Management
  const handleCreateAI = useCallback((typeId: AITypeId) => {
    setState((prev) => {
      const def = AI_TYPES[typeId];
      if (def.requiredResearch && !prev.researched.includes(def.requiredResearch)) {
        return prev;
      }
      const existing = prev.ais.filter((a) => a.typeId === typeId).length;
      const cost = getCreateAICost(typeId, existing);
      if (prev.money < cost.money || prev.data < cost.data) return prev;
      const now = Date.now();
      const instance = createAIInstance(typeId, existing, prev.neuralNodes, now);
      return {
        ...prev,
        money: prev.money - cost.money,
        data: prev.data - cost.data,
        ais: [instance, ...prev.ais],
        logs: pushLog(
          prev.logs,
          instance.name,
          `Instanciada (${def.role})${
            instance.traits.length > 0 ? ` • Traits: ${instance.traits.join(', ')}` : ''
          }.`,
          typeId === 'architect' ? 'singularity' : 'success',
          now,
        ),
      };
    });
  }, []);

  const handleUpgradeAI = useCallback((aiId: string) => {
    setState((prev) => {
      const ai = prev.ais.find((a) => a.id === aiId);
      if (!ai) return prev;
      const cost = getUpgradeAICost(ai, prev.neuralNodes);
      if (prev.money < cost.money || prev.data < cost.data) return prev;
      const now = Date.now();
      return {
        ...prev,
        money: prev.money - cost.money,
        data: prev.data - cost.data,
        ais: prev.ais.map((a) =>
          a.id === aiId ? { ...a, level: a.level + 1 } : a,
        ),
        logs: pushLog(
          prev.logs,
          ai.name,
          `Treinamento concluído: evoluída para Nível ${ai.level + 1}!`,
          'info',
          now,
        ),
      };
    });
  }, []);

  const handleToggleAI = useCallback((aiId: string) => {
    setState((prev) => ({
      ...prev,
      ais: prev.ais.map((a) =>
        a.id === aiId ? { ...a, enabled: !a.enabled } : a,
      ),
    }));
  }, []);

  const handleToggleOverclockAI = useCallback((aiId: string) => {
    setState((prev) => ({
      ...prev,
      ais: prev.ais.map((a) =>
        a.id === aiId ? { ...a, overclocked: !a.overclocked } : a,
      ),
    }));
  }, []);

  const handleRebootAI = useCallback((aiId: string) => {
    setState((prev) => {
      const now = Date.now();
      const target = prev.ais.find((a) => a.id === aiId);
      if (!target) return prev;
      return {
        ...prev,
        ais: prev.ais.map((a) =>
          a.id === aiId
            ? { ...a, hallucinatingUntil: 0, rebootingUntil: now + 6_000 }
            : a,
        ),
        logs: pushLog(
          prev.logs,
          target.name,
          'Reinicialização manual iniciada (6s). Pesos estabilizados.',
          'info',
          now,
        ),
      };
    });
  }, []);

  const handleResolveEvent = useCallback((choiceId: string) => {
    setState((prev) => resolveEventChoice(prev, choiceId, Date.now()));
  }, []);

  // Prestige & Neural Tree
  const handleUnlockNeural = useCallback((nodeId: string) => {
    setState((prev) => {
      if (!canUnlockNeuralNode(prev, nodeId)) return prev;
      const node = NEURAL_NODES.find((n) => n.id === nodeId);
      if (!node) return prev;
      const now = Date.now();
      return {
        ...prev,
        quantumCores: prev.quantumCores - node.cost,
        neuralNodes: [...prev.neuralNodes, nodeId],
        logs: pushLog(
          prev.logs,
          'Rede Neural',
          `Sinapse desbloqueada: ${node.name} (${node.effectSummary})`,
          'singularity',
          now,
        ),
      };
    });
  }, []);

  const handleTriggerSingularity = useCallback(() => {
    setState((prev) => {
      const next = triggerSingularity(prev);
      saveGame(next);
      return next;
    });
  }, []);

  const handleToggleOverdrive = useCallback(() => {
    setState((prev) => ({ ...prev, overdriveMode: !prev.overdriveMode }));
  }, []);

  // Save / Import / Reset
  const handleImportSave = useCallback((rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as GameState;
      if (!parsed || typeof parsed.money !== 'number') return false;
      const merged: GameState = {
        ...createInitialState(),
        ...parsed,
        lastTickAt: Date.now(),
      };
      setState(merged);
      saveGame(merged);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleHardReset = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    saveGame(fresh);
  }, []);

  return (
    <div className="app-shell">
      <TopBar
        state={state}
        metrics={metrics}
        onOpenNeural={() => setShowNeural(true)}
        onOpenSettings={() => setShowSettings(true)}
        onToggleOverdrive={handleToggleOverdrive}
      />

      <div className="workspace-grid">
        <HardwarePanel
          state={state}
          onBuyHardware={handleBuyHardware}
          onBuyResearch={handleBuyResearch}
          mobileActive={mobileTab === 'infra'}
        />

        <AICenterPanel
          state={state}
          metrics={metrics}
          onManualData={handleManualData}
          onManualPrompt={handleManualPrompt}
          onManualCool={handleManualCool}
          onManualAlign={handleManualAlign}
          onCreateAI={handleCreateAI}
          onUpgradeAI={handleUpgradeAI}
          onToggleAI={handleToggleAI}
          onToggleOverclockAI={handleToggleOverclockAI}
          onRebootAI={handleRebootAI}
          mobileActive={mobileTab === 'ais'}
        />

        <RightPanel
          state={state}
          metrics={metrics}
          onResolveEvent={handleResolveEvent}
          mobileActive={mobileTab === 'logs'}
        />
      </div>

      {/* Mobile Tab Navigation */}
      <nav className="mobile-nav" aria-label="Navegação Mobile">
        <button
          className={`mobile-nav-btn ${mobileTab === 'infra' ? 'active' : ''}`}
          onClick={() => setMobileTab('infra')}
        >
          <Server size={16} />
          <span>Infra</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'ais' ? 'active' : ''}`}
          onClick={() => setMobileTab('ais')}
        >
          <Bot size={16} />
          <span>IAs ({state.ais.length})</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'logs' ? 'active' : ''}`}
          onClick={() => setMobileTab('logs')}
        >
          <Radio size={16} />
          <span>
            Logs {state.activeEvent ? '(!)' : ''}
          </span>
        </button>
      </nav>

      {showNeural && (
        <NeuralTreeModal
          state={state}
          metrics={metrics}
          onUnlockNode={handleUnlockNeural}
          onTriggerSingularity={handleTriggerSingularity}
          onClose={() => setShowNeural(false)}
        />
      )}

      {offlineReport && (
        <OfflineModal
          report={offlineReport}
          onClose={() => setOfflineReport(null)}
        />
      )}

      {showSettings && (
        <SettingsModal
          state={state}
          onClose={() => setShowSettings(false)}
          onManualSave={() => saveGame(state)}
          onImportSave={handleImportSave}
          onHardReset={handleHardReset}
        />
      )}
    </div>
  );
}

export default App;
