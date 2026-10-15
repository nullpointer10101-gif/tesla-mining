import React from 'react';
import { useGame } from '../context/GameContext';
import { AGENT_NODES } from '../constants/gameData';
import { HardHat, Zap, ChevronRight, X } from 'lucide-react';

interface MinersModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MinersModal: React.FC<MinersModalProps> = ({ isOpen, onClose }) => {
  const { state, buyNode } = useGame();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center select-none animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-[#121625] border-t sm:border border-[#2d3856] rounded-t-[32px] sm:rounded-3xl p-5 shadow-2xl flex flex-col max-h-[85vh] text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#252f4a]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#facc15] flex items-center justify-center text-slate-950">
              <HardHat className="w-5 h-5 fill-slate-950 stroke-slate-950" />
            </div>
            <div>
              <h2 className="text-base font-black text-white font-sans">Miners Hardware</h2>
              <p className="text-[11px] text-slate-400">Upgrade mining rigs to boost TH/s speed</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1e2538] flex items-center justify-center text-slate-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nodes List */}
        <div className="overflow-y-auto space-y-2.5 py-3 flex-1 pr-1">
          {AGENT_NODES.map((node) => {
            const owned = state.ownedNodes[node.id] || 0;
            const canAfford = state.tokenBalance >= node.costTokens;

            return (
              <div
                key={node.id}
                className="bg-[#181e33] border border-[#2b3759] rounded-2xl p-3 flex items-center justify-between shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 font-bold text-xs"
                    style={{ backgroundColor: `${node.accentColor}25`, border: `1px solid ${node.accentColor}` }}
                  >
                    <Zap className="w-5 h-5" style={{ color: node.accentColor }} />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-xs font-bold text-white font-sans">{node.name}</h3>
                      {owned > 0 && (
                        <span className="text-[9px] px-1.5 rounded-full bg-[#facc15] text-slate-950 font-black">
                          x{owned}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-black text-[#facc15] font-mono mt-0.5 block">
                      +{(node.hashrateGh / 100).toFixed(2)} TH/s
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Yield: +{node.dailyYieldTokens.toLocaleString()} / 24h
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => buyNode(node.id, 'TOKENS')}
                  className={`py-2 px-3 rounded-xl font-black text-xs transition-all shadow-md active:scale-95 ${
                    canAfford
                      ? 'bg-gradient-to-b from-[#fef08a] via-[#facc15] to-[#eab308] text-slate-950 border border-[#fef9c3]'
                      : 'bg-slate-800 text-slate-500 border border-slate-700'
                  }`}
                >
                  {node.costTokens.toLocaleString()}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
