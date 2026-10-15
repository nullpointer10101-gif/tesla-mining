import React from 'react';
import { useGame } from '../context/GameContext';
import { AgentCore } from '../components/AgentCore';
import { Cpu, Zap, Activity, ShieldCheck, Flame } from 'lucide-react';

interface AgentPageProps {
  onOpenSwap: () => void;
  onOpenStore: () => void;
}

export const AgentPage: React.FC<AgentPageProps> = ({ onOpenSwap, onOpenStore }) => {
  const { state, totalHashrateGh, isOverclockActive } = useGame();

  // Calculate total deployed worker nodes
  const totalNodesDeployed = Object.values(state.ownedNodes).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col items-center px-4 pb-24 pt-3 max-w-md mx-auto w-full">
      {/* Central Interactive AI Agent Rig */}
      <AgentCore onOpenSwap={onOpenSwap} />

      {/* Cluster Telemetry Stats */}
      <div className="w-full mt-4 space-y-2">
        <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-1 flex items-center justify-between">
          <span>Neural Cluster Telemetry</span>
          <span className="text-cyan-400 flex items-center gap-1">
            <Activity className="w-3 h-3" />
            Live Sync
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* Active Nodes Count */}
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Active Compute Nodes</span>
              <div className="text-lg font-black text-white font-mono mt-0.5">
                {totalNodesDeployed} <span className="text-xs text-slate-400 font-normal">Units</span>
              </div>
            </div>
            <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
              <Cpu className="w-4 h-4" />
            </div>
          </div>

          {/* Network Health */}
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between">
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-semibold">Node Efficiency</span>
              <div className="text-lg font-black text-emerald-400 font-mono mt-0.5">
                99.98%
              </div>
            </div>
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Overclock Status Card */}
        {isOverclockActive ? (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-amber-950/60 to-purple-950/60 border border-amber-500/40 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-300">
                <Flame className="w-4 h-4 animate-bounce" />
              </div>
              <div>
                <span className="text-xs font-bold text-amber-300">2X OVERCLOCK SURGE ACTIVE</span>
                <p className="text-[10px] text-slate-300">Yield is running at double speed</p>
              </div>
            </div>
          </div>
        ) : (
          <div
            onClick={onOpenStore}
            className="p-3 rounded-2xl bg-slate-900/60 hover:bg-slate-900 border border-dashed border-cyan-500/30 flex items-center justify-between cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-white">Boost Compute Hashrate</span>
                <p className="text-[10px] text-slate-400">Deploy high-tier nodes or 2x overclock</p>
              </div>
            </div>
            <span className="text-xs text-cyan-400 font-bold px-2 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/30">
              Upgrade →
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
