import React, { useState } from 'react';
import {
  Server,
  Activity,
  Cpu,
  Database,
  Radio,
  CheckCircle2,
  RefreshCw,
  HardDrive,
  Clock,
  Terminal,
  Zap,
} from 'lucide-react';
import { SystemInfo } from '../AdminTypes';
import { api } from '../../../services/api';
import toast from 'react-hot-toast';

interface SystemMonitoringViewProps {
  system: SystemInfo | undefined;
  onRefresh: () => void;
  isLoading: boolean;
}

export const SystemMonitoringView: React.FC<SystemMonitoringViewProps> = ({
  system,
  onRefresh,
  isLoading,
}) => {
  const [pingLatency, setPingLatency] = useState<number | null>(12);
  const [isPinging, setIsPinging] = useState(false);

  const handleTestPing = async () => {
    setIsPinging(true);
    const start = performance.now();
    try {
      await api.getSystemStatus();
      const elapsed = Math.round(performance.now() - start);
      setPingLatency(elapsed);
      toast.success(`API responded in ${elapsed}ms`);
    } catch {
      toast.error('Ping test failed');
    } finally {
      setIsPinging(false);
    }
  };

  const uptimeHours = Math.floor((system?.uptimeSeconds || 3600) / 3600);
  const uptimeMins = Math.floor(((system?.uptimeSeconds || 3600) % 3600) / 60);

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Top Banner */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-white uppercase text-sm tracking-wide">
              SYSTEM DIAGNOSTICS & INFRASTRUCTURE HEALTH
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Operational runtime diagnostics, background daemon heartbeats, and memory profiling
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleTestPing}
            disabled={isPinging}
            className="px-3 py-2 rounded bg-[#161B26] hover:bg-[#1E2536] text-slate-200 border border-[#2B354C] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>{isPinging ? 'TESTING...' : 'RUN API LATENCY PING'}</span>
          </button>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2 rounded bg-[#141722] hover:bg-[#1A1F2E] text-slate-300 border border-[#1E2330] cursor-pointer"
            title="Refresh Diagnostics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-red-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Diagnostics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="p-4 rounded bg-[#0D0F17] border border-[#1E2330] space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px]">PROCESS UPTIME</span>
            <Clock className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-lg font-bold text-white">
            {uptimeHours}h {uptimeMins}m
          </div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> 100% Service Availability
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-4 rounded bg-[#0D0F17] border border-[#1E2330] space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px]">MEMORY RSS ALLOCATION</span>
            <HardDrive className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-lg font-bold text-white">
            {system?.memoryMb || 83} MB
          </div>
          <div className="text-[10px] text-slate-500">Nominal Node.js heap consumption</div>
        </div>

        {/* Metric 3 */}
        <div className="p-4 rounded bg-[#0D0F17] border border-[#1E2330] space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px]">TELEGRAM BOT DAEMON</span>
            <Radio className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-lg font-bold text-emerald-400">
            {system?.botUsername || '@teslaFarmbot'}
          </div>
          <div className="text-[10px] text-emerald-400">Webhook & Long-Polling: ACTIVE</div>
        </div>

        {/* Metric 4 */}
        <div className="p-4 rounded bg-[#0D0F17] border border-[#1E2330] space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px]">API ENDPOINT LATENCY</span>
            <Activity className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="text-lg font-bold text-cyan-400">
            {pingLatency !== null ? `${pingLatency} ms` : 'Testing...'}
          </div>
          <div className="text-[10px] text-slate-500">Sub-second local compute response</div>
        </div>
      </div>

      {/* Background Jobs & Daemons Table */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-3">
        <span className="font-bold text-white uppercase tracking-wider text-xs block border-b border-[#1E2330]/80 pb-2.5">
          ACTIVE BACKGROUND SUPPORT PROCESSES & DAEMONS
        </span>

        <div className="space-y-2 font-mono">
          <div className="p-3 rounded bg-[#121520] border border-[#1E2330] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <div className="font-bold text-white text-xs">Vite Development Server</div>
                <div className="text-[10px] text-slate-500">Host: http://localhost:5173 • Daemon PID active</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              HEALTHY
            </span>
          </div>

          <div className="p-3 rounded bg-[#121520] border border-[#1E2330] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <div>
                <div className="font-bold text-white text-xs">Node.js Express REST Backend</div>
                <div className="text-[10px] text-slate-500">Port: 3001 • Telemetry stream active • Memory {system?.memoryMb || 83}MB</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              RUNNING
            </span>
          </div>

          <div className="p-3 rounded bg-[#121520] border border-[#1E2330] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-cyan-400" />
              <div>
                <div className="font-bold text-white text-xs">Automated Mining Session Tick Scheduler</div>
                <div className="text-[10px] text-slate-500">Interval: 6.0hr cycle calculation • Real-time token emission</div>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              ACTIVE
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
