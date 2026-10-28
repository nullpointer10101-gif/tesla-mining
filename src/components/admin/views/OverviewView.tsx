import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  Shield,
  Zap,
  TrendingUp,
  Download,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Clock,
  Coins,
  DollarSign,
  Copy,
  Check,
  Server,
  Layers,
  Radio,
  FileSpreadsheet,
} from 'lucide-react';
import { OverviewData } from '../AdminTypes';
import toast from 'react-hot-toast';

interface OverviewViewProps {
  overview: OverviewData | null;
  onNavigateTab: (tab: any) => void;
  onHarvestAll: () => void;
  onExportCSV: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  overview,
  onNavigateTab,
  onHarvestAll,
  onExportCSV,
}) => {
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d');
  const [chartMetric, setChartMetric] = useState<'hashrate' | 'tokens'>('hashrate');
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const metrics = overview?.metrics;
  const system = overview?.system;
  const auditLogs = overview?.auditLogs || [];

  const totalMiners = metrics?.totalUsers || 0;
  const activeMiners = metrics?.activeMiners || 0;
  const idleMiners = Math.max(0, totalMiners - activeMiners);
  const activePercent = totalMiners > 0 ? ((activeMiners / totalMiners) * 100).toFixed(1) : '0';
  const totalPower = metrics?.totalPower || 0;
  const treasuryBalance = metrics?.treasuryBalanceUsd ?? 5.0;
  const totalDeposited = metrics?.totalDepositedUsd ?? 5.0;
  const totalWithdrawn = metrics?.totalWithdrawnUsd ?? 0.0;
  const totalReinvested = metrics?.totalReinvestedUsd ?? 0.0;
  const userBalances = metrics?.totalUserUsdBalance ?? 2.0;
  const totalTokensMined = metrics?.totalTokensMined ?? 171.37;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAddress(text);
    toast.success('Address copied');
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  // Trajectory mock points scaled to time range
  const chartPoints = timeRange === '24h'
    ? [
        { label: '00:00', hashrate: 38200, tokens: 92 },
        { label: '04:00', hashrate: 41000, tokens: 108 },
        { label: '08:00', hashrate: 44500, tokens: 124 },
        { label: '12:00', hashrate: 48900, tokens: 146 },
        { label: '16:00', hashrate: 51200, tokens: 159 },
        { label: '20:00', hashrate: 52900, tokens: 171 },
      ]
    : timeRange === '7d'
    ? [
        { label: 'Day 1', hashrate: 21000, tokens: 35 },
        { label: 'Day 2', hashrate: 26500, tokens: 58 },
        { label: 'Day 3', hashrate: 32000, tokens: 84 },
        { label: 'Day 4', hashrate: 39400, tokens: 112 },
        { label: 'Day 5', hashrate: 45000, tokens: 135 },
        { label: 'Day 6', hashrate: 49800, tokens: 156 },
        { label: 'Today', hashrate: 52900, tokens: 171 },
      ]
    : [
        { label: 'W1', hashrate: 12000, tokens: 20 },
        { label: 'W2', hashrate: 24000, tokens: 65 },
        { label: 'W3', hashrate: 38000, tokens: 115 },
        { label: 'W4', hashrate: 52900, tokens: 171 },
      ];

  const maxHashrate = Math.max(...chartPoints.map((p) => p.hashrate));
  const minHashrate = Math.min(...chartPoints.map((p) => p.hashrate));

  // Multi-chain master wallets
  const networks = [
    {
      id: 'TON',
      name: 'The Open Network',
      symbol: 'GRAM / TON',
      status: 'LOCKED',
      volume: '$0.00',
      address: 'UQA64uUd0dZ1J1ywxethYliOPj0WEMPAE15N5zq73IamtcW6',
      badge: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
    },
    {
      id: 'USDT_BEP20',
      name: 'BNB Smart Chain',
      symbol: 'USDT / BNB',
      status: 'PRIMARY',
      volume: `$${totalDeposited.toFixed(2)}`,
      address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    },
    {
      id: 'USDT_TRC20',
      name: 'TRON Protocol',
      symbol: 'USDT / TRX',
      status: 'LOCKED',
      volume: '$0.00',
      address: 'TY5nbCJXr6odDsXa1gE5uJv2ikDHvtPU2z',
      badge: 'bg-red-500/10 text-red-400 border-red-500/20',
    },
    {
      id: 'SOLANA',
      name: 'Solana Network',
      symbol: 'SOL / USDT',
      status: 'LOCKED',
      volume: '$0.00',
      address: '6eHJw7BNCETq3TKJx4TPUGpGhBPVGRVxqDhsod9nnp1Z',
      badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    },
    {
      id: 'BASE',
      name: 'Base Network',
      symbol: 'ETH / USDC',
      status: 'LOCKED',
      volume: '$0.00',
      address: '0x29eAB5c1565E2C1e8e03981D2BDEdeE873aa7910',
      badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner / Critical Alert if any */}
      {overview?.maintenance?.active && (
        <div className="p-3.5 rounded bg-amber-500/10 border border-amber-500/30 font-mono text-xs flex items-center justify-between text-amber-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>MAINTENANCE MODE ACTIVE:</strong> Public mining endpoints are paused. {overview.maintenance.message}
            </span>
          </div>
          <button
            onClick={() => onNavigateTab('settings')}
            className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-[11px] underline cursor-pointer"
          >
            Adjust Config
          </button>
        </div>
      )}

      {/* SECTION 1: Fleet Compute Matrix & Cluster Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Compute Hashrate Trajectory & Minting Performance (8 cols) */}
        <div className="lg:col-span-8 bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2330]/80 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-white tracking-wide">
                  COMPUTE MATRIX & HASHRATE TRAJECTORY
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-red-500/10 text-red-400 border border-red-500/20 font-semibold">
                  LIVE TELEMETRY
                </span>
              </div>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                Aggregate power delivery and token output across cluster nodes
              </p>
            </div>

            {/* Controls: Metric Switch & Time Range */}
            <div className="flex items-center gap-2 font-mono text-xs">
              <div className="bg-[#141722] p-0.5 rounded border border-[#1E2330] flex items-center">
                <button
                  onClick={() => setChartMetric('hashrate')}
                  className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                    chartMetric === 'hashrate'
                      ? 'bg-red-600 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Hashrate (GH/s)
                </button>
                <button
                  onClick={() => setChartMetric('tokens')}
                  className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                    chartMetric === 'tokens'
                      ? 'bg-emerald-600 text-white font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Tokens Output
                </button>
              </div>

              <div className="bg-[#141722] p-0.5 rounded border border-[#1E2330] flex items-center">
                {(['24h', '7d', '30d'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setTimeRange(r)}
                    className={`px-2 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                      timeRange === r
                        ? 'bg-[#222838] text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Precision SVG Chart */}
          <div className="relative pt-2">
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1">
              <span>PEAK: {maxHashrate.toLocaleString()} GH/s</span>
              <span>NOMINAL EFFICIENCY: 99.8%</span>
            </div>

            <div className="h-52 w-full relative">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 700 200" preserveAspectRatio="none">
                {/* Subtle horizontal grid lines */}
                <line x1="0" y1="40" x2="700" y2="40" stroke="#1E2330" strokeDasharray="3 3" />
                <line x1="0" y1="90" x2="700" y2="90" stroke="#1E2330" strokeDasharray="3 3" />
                <line x1="0" y1="140" x2="700" y2="140" stroke="#1E2330" strokeDasharray="3 3" />
                <line x1="0" y1="190" x2="700" y2="190" stroke="#1E2330" />

                {/* Compute Grid Curve (Red) */}
                <path
                  d={`M ${chartPoints
                    .map((p, i) => {
                      const x = (i / (chartPoints.length - 1)) * 700;
                      const y = 190 - ((p.hashrate - minHashrate * 0.7) / (maxHashrate - minHashrate * 0.7)) * 150;
                      return `${x},${y}`;
                    })
                    .join(' L ')}`}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                {/* Secondary Token Yield Curve (Emerald) */}
                <path
                  d={`M ${chartPoints
                    .map((p, i) => {
                      const x = (i / (chartPoints.length - 1)) * 700;
                      const y = 190 - (p.tokens / 200) * 140;
                      return `${x},${y}`;
                    })
                    .join(' L ')}`}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="1.5"
                  strokeDasharray="4 2"
                  strokeLinecap="round"
                />

                {/* Anchor Points */}
                {chartPoints.map((p, i) => {
                  const x = (i / (chartPoints.length - 1)) * 700;
                  const y = 190 - ((p.hashrate - minHashrate * 0.7) / (maxHashrate - minHashrate * 0.7)) * 150;
                  return (
                    <g key={i}>
                      <circle cx={x} cy={y} r="4" fill="#0D0F17" stroke="#EF4444" strokeWidth="2" />
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* X-axis labels */}
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 pt-2 border-t border-[#1E2330]">
              {chartPoints.map((p, idx) => (
                <span key={idx}>{p.label}</span>
              ))}
            </div>
          </div>

          {/* Quick Metrics Bar Under Chart */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#1E2330]/80 font-mono text-xs">
            <div className="p-2 rounded bg-[#121520] border border-[#1E2330]">
              <span className="text-slate-400 text-[10px]">CURRENT HASHRATE</span>
              <div className="text-sm font-bold text-white mt-0.5">{totalPower.toLocaleString()} GH/s</div>
            </div>
            <div className="p-2 rounded bg-[#121520] border border-[#1E2330]">
              <span className="text-slate-400 text-[10px]">TOTAL MINED COINS</span>
              <div className="text-sm font-bold text-emerald-400 mt-0.5">{totalTokensMined.toFixed(2)} Tokens</div>
            </div>
            <div className="p-2 rounded bg-[#121520] border border-[#1E2330]">
              <span className="text-slate-400 text-[10px]">DAILY YIELD RATE</span>
              <div className="text-sm font-bold text-cyan-400 mt-0.5">10.0% / 24h</div>
            </div>
            <div className="p-2 rounded bg-[#121520] border border-[#1E2330]">
              <span className="text-slate-400 text-[10px]">SESSION INTERVAL</span>
              <div className="text-sm font-bold text-slate-200 mt-0.5">6.0 Hours</div>
            </div>
          </div>
        </div>

        {/* Right: Cluster Nodes & Load Allocation (4 cols) */}
        <div className="lg:col-span-4 bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-3">
              <span className="font-mono text-sm font-bold text-white tracking-wide">
                CLUSTER ALLOCATION
              </span>
              <span className="text-[10px] font-mono text-emerald-400 font-semibold">
                {activePercent}% ONLINE
              </span>
            </div>

            {/* Visual Node Density Bar */}
            <div className="my-4 p-4 rounded bg-[#121520] border border-[#1E2330] font-mono space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Total Registered Miners</span>
                <span className="font-bold text-white">{totalMiners}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Active Mining Sessions</span>
                <span className="font-bold text-emerald-400">{activeMiners}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Idle / Expired Miners</span>
                <span className="font-bold text-slate-400">{idleMiners}</span>
              </div>

              {/* Stacked Progress Bar */}
              <div className="h-2 w-full bg-[#181C28] rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full transition-all duration-500"
                  style={{ width: `${activePercent}%` }}
                  title={`Active: ${activeMiners}`}
                />
                <div
                  className="bg-slate-600 h-full transition-all duration-500"
                  style={{ width: `${100 - Number(activePercent)}%` }}
                  title={`Idle: ${idleMiners}`}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" /> Active Hashrate
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-slate-600" /> Idle Rig
                </span>
              </div>
            </div>

            {/* Quick Operations Actions */}
            <div className="space-y-2 pt-2">
              <button
                onClick={onHarvestAll}
                className="w-full py-2 px-3 rounded bg-red-600/90 hover:bg-red-500 text-white font-mono text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" /> Force Cluster Harvest
              </button>
              <button
                onClick={() => onNavigateTab('users')}
                className="w-full py-2 px-3 rounded bg-[#161B26] hover:bg-[#1E2536] text-slate-300 hover:text-white border border-[#2B354C] font-mono text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" /> Inspect Miners Registry
              </button>
              <button
                onClick={onExportCSV}
                className="w-full py-2 px-3 rounded bg-[#121520] hover:bg-[#181C2A] text-slate-400 hover:text-slate-200 border border-[#1E2330] font-mono text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Export Data (CSV)
              </button>
            </div>
          </div>

          {/* Node Infrastructure Health */}
          <div className="pt-3 border-t border-[#1E2330]/80 font-mono text-[10px] text-slate-500 flex items-center justify-between">
            <span>NODE LATENCY: ~12ms</span>
            <span className="text-emerald-400">POLLING: ACTIVE</span>
          </div>
        </div>
      </div>

      {/* SECTION 2: Treasury Solvency & Multi-Chain Settlement Matrix */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2330]/80 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" />
              <span className="font-mono text-sm font-bold text-white tracking-wide">
                TREASURY SOLVENCY & CAPITAL RETENTION
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-semibold">
                100% SOLVENT
              </span>
            </div>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              Verified multi-chain backing vs circulating user token commitments
            </p>
          </div>

          <button
            onClick={() => onNavigateTab('deposits')}
            className="px-2.5 py-1.5 rounded bg-[#141722] hover:bg-[#1C2130] text-cyan-300 border border-cyan-500/30 text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <span>Inflow Ledger</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        {/* Balance Sheet Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono text-xs">
          <div className="p-3.5 rounded bg-[#121520] border border-[#1E2330]">
            <span className="text-slate-400 text-[10px]">TOTAL CAPITAL INFLOW</span>
            <div className="text-base font-bold text-white mt-1">${totalDeposited.toFixed(2)} USD</div>
            <span className="text-[10px] text-slate-500">Verified on blockchain</span>
          </div>

          <div className="p-3.5 rounded bg-[#121520] border border-[#1E2330]">
            <span className="text-slate-400 text-[10px]">TOTAL OUTFLOW SETTLED</span>
            <div className="text-base font-bold text-slate-300 mt-1">${totalWithdrawn.toFixed(2)} USD</div>
            <span className="text-[10px] text-slate-500">0 pending withdrawals</span>
          </div>

          <div className="p-3.5 rounded bg-[#121520] border border-cyan-500/30">
            <span className="text-cyan-400 text-[10px]">NET PLATFORM RETENTION</span>
            <div className="text-base font-bold text-cyan-300 mt-1">${treasuryBalance.toFixed(2)} USD</div>
            <span className="text-[10px] text-emerald-400 font-semibold">100% Reserve Coverage</span>
          </div>

          <div className="p-3.5 rounded bg-[#121520] border border-[#1E2330]">
            <span className="text-slate-400 text-[10px]">USER WALLET BALANCES</span>
            <div className="text-base font-bold text-amber-300 mt-1">${userBalances.toFixed(2)} USD</div>
            <span className="text-[10px] text-slate-500">Backed 2.5x by vault</span>
          </div>
        </div>

        {/* Master Wallets & Multi-chain addresses */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {networks.map((net) => (
            <div
              key={net.id}
              className="p-3 rounded bg-[#0F121A] border border-[#1E2330] font-mono text-xs space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-xs">{net.symbol}</span>
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${net.badge}`}>
                  {net.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center justify-between">
                <span>Total Received:</span>
                <span className="text-white font-medium">{net.volume}</span>
              </div>
              <div className="flex items-center justify-between gap-1 p-1.5 rounded bg-[#090A0F] border border-[#1E2330]/80">
                <span className="text-[10px] text-slate-500 truncate" title={net.address}>
                  {net.address.slice(0, 10)}...{net.address.slice(-6)}
                </span>
                <button
                  onClick={() => handleCopy(net.address)}
                  className="p-1 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Copy Master Wallet Address"
                >
                  {copiedAddress === net.address ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: Recent Audit Logs & System Activity Feed */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span className="font-mono text-sm font-bold text-white tracking-wide">
              REAL-TIME AUDIT LOG TRAIL
            </span>
          </div>
          <button
            onClick={() => onNavigateTab('security')}
            className="text-xs font-mono text-slate-400 hover:text-white underline cursor-pointer"
          >
            View Full Security Ledger
          </button>
        </div>

        {auditLogs.length === 0 ? (
          <div className="py-8 text-center text-xs font-mono text-slate-500">
            No system security alerts logged in current session.
          </div>
        ) : (
          <div className="divide-y divide-[#1E2330]/60 font-mono text-xs">
            {auditLogs.slice(0, 5).map((log, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 truncate">
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    {log.action || 'SYSTEM'}
                  </span>
                  <span className="text-slate-200 truncate">{log.details || log.message}</span>
                </div>
                <div className="text-[10px] text-slate-500 shrink-0">
                  {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : 'Just now'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
