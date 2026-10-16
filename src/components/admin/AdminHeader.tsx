import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  Shield,
  Zap,
  RefreshCw,
  LogOut,
  Sliders,
  Radio,
  Search,
  AlertTriangle,
  Lock,
  CheckCircle,
  Database,
  ArrowUpRight,
} from 'lucide-react';
import { OverviewData } from './AdminTypes';

interface AdminHeaderProps {
  overview: OverviewData | null;
  isLoading: boolean;
  onRefresh: () => void;
  onLogout: () => void;
  onClose: () => void;
  onHarvestAll: () => void;
  onToggleMaintenance: () => void;
  maintenanceActive: boolean;
  onOpenCommandSearch: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  overview,
  isLoading,
  onRefresh,
  onLogout,
  onClose,
  onHarvestAll,
  onToggleMaintenance,
  maintenanceActive,
  onOpenCommandSearch,
}) => {
  const [showHarvestConfirm, setShowHarvestConfirm] = useState(false);
  const metrics = overview?.metrics;
  const system = overview?.system;

  const totalMiners = metrics?.totalUsers ?? 0;
  const activeMiners = metrics?.activeMiners ?? 0;
  const activePercent = totalMiners > 0 ? Math.round((activeMiners / totalMiners) * 100) : 0;
  const totalPower = metrics?.totalPower ?? 0;
  const formattedHashrate = (totalPower).toLocaleString();
  const solvencyRatio = metrics?.totalDepositedUsd && metrics?.totalDepositedUsd > 0
    ? Math.min(100, Math.round(((metrics.totalDepositedUsd - (metrics.totalWithdrawnUsd || 0)) / metrics.totalDepositedUsd) * 100))
    : 100;

  return (
    <header className="h-14 bg-[#090A0F] border-b border-[#1E2330] flex items-center justify-between px-4 sm:px-6 select-none shrink-0 z-30">
      {/* Brand & Node Health Status */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-red-600/10 border border-red-500/30 flex items-center justify-center text-red-500">
            <Zap className="w-4 h-4 fill-current" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-mono text-xs font-bold tracking-wider text-slate-100">
                TESLA // COMPUTE GRID
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                GIGA-NODE #01
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                TELEMETRY LIVE
              </span>
              <span>•</span>
              <span>UPTIME {Math.floor((system?.uptimeSeconds || 3600) / 3600)}h</span>
              <span>•</span>
              <span>{system?.memoryMb || 82} MB RSS</span>
            </div>
          </div>
        </div>
      </div>

      {/* Center Precision Telemetry Ribbon */}
      <div className="hidden lg:flex items-center gap-6 px-4 py-1.5 rounded-md bg-[#0D0F17] border border-[#1E2330]/80 font-mono text-xs">
        <div className="flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-red-400" />
          <span className="text-slate-400">NETWORK HASHRATE:</span>
          <span className="font-semibold text-white tracking-tight">{formattedHashrate} GH/s</span>
        </div>

        <div className="w-[1px] h-4 bg-[#1E2330]" />

        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">CLUSTER LOAD:</span>
          <span className="font-semibold text-emerald-400">{activeMiners} / {totalMiners}</span>
          <span className="text-[10px] text-slate-500 font-normal">({activePercent}%)</span>
        </div>

        <div className="w-[1px] h-4 bg-[#1E2330]" />

        <div className="flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400">SOLVENCY:</span>
          <span className="font-semibold text-cyan-300">{solvencyRatio}%</span>
          <span className="text-[10px] text-slate-500">(${(metrics?.treasuryBalanceUsd ?? 5).toFixed(2)} USD)</span>
        </div>

        {metrics?.pendingPayoutsCount ? metrics.pendingPayoutsCount > 0 && (
          <>
            <div className="w-[1px] h-4 bg-[#1E2330]" />
            <div className="flex items-center gap-1.5 text-amber-400 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{metrics.pendingPayoutsCount} PAYOUT QUEUED</span>
            </div>
          </>
        ) : null}
      </div>

      {/* Operational Actions & Controls */}
      <div className="flex items-center gap-2">
        {/* Quick Search */}
        <button
          onClick={onOpenCommandSearch}
          className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#121520] hover:bg-[#181C2A] text-slate-400 hover:text-white border border-[#1E2330] text-xs font-mono transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Quick Lookup</span>
          <kbd className="px-1.5 py-0.5 rounded bg-[#090A0F] border border-[#2A3142] text-[10px] text-slate-500">⌘K</kbd>
        </button>

        {/* Global Harvest Trigger */}
        <button
          onClick={() => setShowHarvestConfirm(true)}
          className="px-2.5 py-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white font-mono text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm active:scale-95"
          title="Force network-wide token harvest calculation"
        >
          <Zap className="w-3.5 h-3.5" />
          <span className="hidden md:inline">HARVEST CLUSTER</span>
        </button>

        {/* Maintenance Toggle */}
        <button
          onClick={onToggleMaintenance}
          className={`px-2.5 py-1.5 rounded border font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
            maintenanceActive
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
              : 'bg-[#121520] text-slate-300 border-[#1E2330] hover:bg-[#181C2A]'
          }`}
          title="Toggle system maintenance mode"
        >
          {maintenanceActive ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Sliders className="w-3.5 h-3.5" />}
          <span className="hidden md:inline">{maintenanceActive ? 'MAINTENANCE ON' : 'SYSTEM READY'}</span>
        </button>

        {/* Refresh */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="p-1.5 rounded bg-[#121520] hover:bg-[#181C2A] text-slate-400 hover:text-white border border-[#1E2330] transition-colors cursor-pointer disabled:opacity-50"
          title="Refresh real-time telemetry"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-red-400' : ''}`} />
        </button>

        <div className="w-[1px] h-4 bg-[#1E2330] mx-0.5" />

        {/* Exit to Public App */}
        <button
          onClick={onClose}
          className="px-2.5 py-1.5 rounded bg-[#121520] hover:bg-[#181C2A] text-slate-300 hover:text-white border border-[#1E2330] font-mono text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          title="Return to user client"
        >
          <span>App</span>
          <ArrowUpRight className="w-3 h-3 text-slate-400" />
        </button>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="p-1.5 rounded bg-[#121520] hover:bg-red-950/40 text-slate-400 hover:text-red-400 border border-[#1E2330] hover:border-red-900/50 transition-colors cursor-pointer"
          title="Lock terminal session"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Confirmation Modal for Harvest */}
      {showHarvestConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0F1117] border border-[#1E2330] rounded-lg p-5 font-mono shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400 mb-3">
              <div className="w-8 h-8 rounded bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Confirm Cluster Harvest
                </h3>
                <p className="text-xs text-slate-400">Force immediate recalculation across all nodes</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              This will trigger a synchronous block audit across <strong className="text-white">{totalMiners} miners</strong>. All elapsed mining power since the last harvest timestamp will be minted into user balances.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E2330]">
              <button
                onClick={() => setShowHarvestConfirm(false)}
                className="px-3 py-1.5 rounded bg-[#181C2A] text-slate-300 hover:bg-[#202538] text-xs font-mono transition-colors cursor-pointer"
              >
                Abort
              </button>
              <button
                onClick={() => {
                  setShowHarvestConfirm(false);
                  onHarvestAll();
                }}
                className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-mono font-semibold transition-colors cursor-pointer"
              >
                Execute Harvest
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
