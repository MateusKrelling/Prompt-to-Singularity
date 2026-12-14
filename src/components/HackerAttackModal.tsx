import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert, Terminal } from 'lucide-react';
import { HACKER_COMMAND_POOL } from '../game/engine';
import type { HackerAttack } from '../game/types';

interface HackerAttackModalProps {
  attack: HackerAttack;
  now: number;
  guardianActive: boolean;
  onSuccess: () => void;
  onFail: () => void;
}

export const HackerAttackModal: React.FC<HackerAttackModalProps> = ({
  attack,
  now,
  guardianActive,
  onSuccess,
  onFail,
}) => {
  const [step, setStep] = useState(0);
  const [typed, setTyped] = useState('');
  const [wrongFlash, setWrongFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentCmd = attack.commands[step] ?? '';
  const totalMs = Math.max(1000, attack.expiresAt - attack.startedAt);
  const remainMs = Math.max(0, attack.expiresAt - now);
  const remainSec = Math.ceil(remainMs / 1000);
  const timePct = Math.min(100, Math.max(0, (remainMs / totalMs) * 100));
  const progressPct = Math.round((step / attack.totalCommands) * 100);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  // Deterministic 4 options per command step (1 correct + 3 distractors)
  const options = useMemo(() => {
    const others = HACKER_COMMAND_POOL.filter((c) => c !== currentCmd);
    const seed = step * 7 + attack.id.charCodeAt(attack.id.length - 1);
    const picked: string[] = [currentCmd];
    for (let i = 0; i < 3; i++) {
      const idx = (seed + i * 5) % others.length;
      const cand = others[idx];
      if (!picked.includes(cand)) picked.push(cand);
    }
    while (picked.length < 4) {
      const fallback = others.find((c) => !picked.includes(c));
      if (!fallback) break;
      picked.push(fallback);
    }
    // Rotate deterministically so correct answer isn't always first
    const rot = (seed + step * 3) % picked.length;
    return [...picked.slice(rot), ...picked.slice(0, rot)];
  }, [attack.id, currentCmd, step]);

  const advance = () => {
    setTyped('');
    setWrongFlash(false);
    if (step + 1 >= attack.totalCommands) {
      onSuccess();
    } else {
      setStep((s) => s + 1);
    }
  };

  const triggerWrong = () => {
    setWrongFlash(true);
    setTimeout(() => setWrongFlash(false), 320);
  };

  const handleInputChange = (val: string) => {
    const norm = val.toLowerCase();
    setTyped(norm);
    if (norm.trim() === currentCmd.toLowerCase()) {
      advance();
    } else if (!currentCmd.toLowerCase().startsWith(norm.trimStart())) {
      triggerWrong();
    }
  };

  const handleOptionClick = (cmd: string) => {
    if (cmd === currentCmd) {
      advance();
    } else {
      triggerWrong();
    }
    inputRef.current?.focus();
  };

  // Highlight matching prefix in target command
  let matchLen = 0;
  const cleanTyped = typed.trimStart().toLowerCase();
  while (
    matchLen < cleanTyped.length &&
    matchLen < currentCmd.length &&
    cleanTyped[matchLen] === currentCmd[matchLen].toLowerCase()
  ) {
    matchLen++;
  }

  return (
    <div className="modal-backdrop hacker-backdrop" role="dialog" aria-modal="true" aria-label="Ataque Hacker">
      <div className={`modal-card hacker-modal ${wrongFlash ? 'is-wrong' : ''}`}>
        <div className="hacker-header">
          <div className="hacker-title">
            <ShieldAlert size={20} />
            <div>
              <h3>ATAQUE HACKER DETECTADO</h3>
              <p>Digite o comando ou clique no botão correspondente para conter a invasão!</p>
            </div>
          </div>
          <span className={`hacker-timer mono ${remainSec <= 8 ? 'urgent' : ''}`}>
            {remainSec}s
          </span>
        </div>

        <div className="progress-track hacker-time-bar">
          <div className="progress-fill hacker-time-fill" style={{ width: `${timePct}%` }} />
        </div>

        <div className="hacker-progress-row">
          <span>
            Contenção: <strong className="mono">{step} / {attack.totalCommands}</strong> comandos
          </span>
          <span className="mono">{progressPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="hacker-terminal">
          <div className="hacker-prompt-label">
            <Terminal size={13} /> EXECUTE O COMANDO:
          </div>
          <div className="hacker-target mono">
            <span className="hacker-matched">{currentCmd.slice(0, matchLen)}</span>
            <span className="hacker-rest">{currentCmd.slice(matchLen)}</span>
          </div>
          <input
            ref={inputRef}
            type="text"
            className="hacker-input mono"
            value={typed}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Digite o comando aqui..."
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div className="hacker-options">
          {options.map((cmd) => (
            <button
              key={cmd}
              type="button"
              className="btn hacker-opt-btn mono"
              onClick={() => handleOptionClick(cmd)}
            >
              $ {cmd}
            </button>
          ))}
        </div>

        <div className="hacker-footer">
          <small>
            Se falhar: <strong>+30°C Calor</strong>, <strong>-25% Alinhamento</strong> e{' '}
            <strong>1–3 IAs com -20% rendimento</strong> por{' '}
            <strong>{guardianActive ? '1min30s (IA Guardiã ativa)' : '2 minutos'}</strong>.
          </small>
          <button type="button" className="btn btn-sm btn-ghost" onClick={onFail}>
            Desistir
          </button>
        </div>
      </div>
    </div>
  );
};
