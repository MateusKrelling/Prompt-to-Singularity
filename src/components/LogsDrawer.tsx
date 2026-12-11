import React from 'react';
import { formatTimeClock } from '../game/format';
import type { GameState } from '../game/types';
import { Drawer } from './Drawer';

interface LogsDrawerProps {
  state: GameState;
  onClose: () => void;
}

export const LogsDrawer: React.FC<LogsDrawerProps> = ({ state, onClose }) => {
  return (
    <Drawer
      title="Terminal & Logs"
      subtitle="Eventos do cluster e mensagens das IAs"
      onClose={onClose}
    >
      <div className="logs-list">
        {state.logs.map((l) => (
          <div key={l.id} className={`log-row type-${l.type}`}>
            <span className="log-time">{formatTimeClock(l.timestamp)}</span>
            <span className="log-src">[{l.source}]</span>
            <span className="log-msg">{l.message}</span>
          </div>
        ))}
      </div>
    </Drawer>
  );
};
