import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Search,
  Plus,
  Filter,
  ExternalLink,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { DepositRecord } from '../AdminTypes';
import toast from 'react-hot-toast';

interface DepositsViewProps {
  deposits: DepositRecord[];
  search: string;
  onSearchChange: (search: string) => void;
  networkFilter: string;
  onNetworkFilterChange: (network: string) => void;
  onOpenManualDeposit: () => void;
}

export const DepositsView: React.FC<DepositsViewProps> = ({
  deposits,
  search,
  onSearchChange,
  networkFilter,
  onNetworkFilterChange,
  onOpenManualDeposit,
}) => {
  const [copiedTx, setCopiedTx] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedTx(text);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedTx(null), 2000);
  };

  const networks = ['ALL', 'USDT_BEP20', 'TON', 'USDT_TRC20', 'BNB', 'TRX'];

  const totalVolume = deposits
    .filter((d) => d.status === 'CONFIRMED')
    .reduce((sum, d) => sum + (d.amountUsd || 0), 0);

  const pendingCount = deposits.filter((d) => d.status === 'PENDING').length;

  return (
    <div className="space-y-4">
      {/* Top Ledger Metric Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">TOTAL CONFIRMED INFLOW</span>
          <div className="text-base font-bold text-white mt-1">${totalVolume.toFixed(2)} USD</div>
          <span className="text-[10px] text-emerald-400 font-semibold">Credited to hashrate</span>
        </div>

        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">TOTAL INBOUND TRANSACTIONS</span>
          <div className="text-base font-bold text-slate-200 mt-1">{deposits.length} Records</div>
          <span className="text-[10px] text-slate-500">Across 5 supported chains</span>
        </div>

        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">PENDING VERIFICATIONS</span>
          <div className="text-base font-bold text-cyan-400 mt-1">{pendingCount} Unsettled</div>
          <span className="text-[10px] text-slate-500">Auto-polled by node</span>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-4 font-mono text-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Telegram ID, transaction hash, address..."
            className="w-full bg-[#141722] border border-[#1E2330] rounded pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50"
          />
        </div>

        {/* Network Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {networks.map((net) => (
            <button
              key={net}
              onClick={() => onNetworkFilterChange(net)}
              className={`px-2.5 py-1 rounded text-[11px] whitespace-nowrap transition-colors cursor-pointer ${
                networkFilter === net
                  ? 'bg-slate-200 text-slate-950 font-bold'
                  : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
              }`}
            >
              {net}
            </button>
          ))}
        </div>

        {/* Manual Deposit Trigger */}
        <button
          onClick={onOpenManualDeposit}
          className="px-3 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95 shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Credit Manual Deposit
        </button>
      </div>

      {/* Ledger Table */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-[#121520] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1E2330]">
              <tr>
                <th className="py-3 px-4">TX ID / TIMESTAMP</th>
                <th className="py-3 px-3">TELEGRAM USER / NAME</th>
                <th className="py-3 px-3">NETWORK / PROTOCOL</th>
                <th className="py-3 px-3">AMOUNT (USD)</th>
                <th className="py-3 px-3">TRANSACTION HASH</th>
                <th className="py-3 px-4 text-right">SETTLEMENT STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2330]/60">
              {deposits.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-500">
                    No deposit transactions found matching current filters.
                  </td>
                </tr>
              ) : (
                deposits.map((d) => (
                  <tr key={d.id} className="hover:bg-[#121622] transition-colors">
                    {/* Timestamp */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-white">#{d.id.slice(-8)}</div>
                      <div className="text-[10px] text-slate-500">
                        {d.createdAt ? new Date(d.createdAt).toLocaleString() : 'N/A'}
                      </div>
                    </td>

                    {/* Telegram User / Name */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-bold text-white">
                        {d.username ? `@${d.username}` : (d.fullName || `TG: ${d.telegramId}`)}
                      </div>
                      <div className="text-[10px] text-slate-500">ID: {d.telegramId}</div>
                    </td>

                    {/* Network */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                        {d.network}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-bold text-emerald-400">${(d.amountUsd || 0).toFixed(2)} USD</span>
                      <div className="text-[10px] text-slate-500">
                        +{((d.amountUsd || 0) * 10000).toLocaleString()} GH/s Power
                      </div>
                    </td>

                    {/* TxHash */}
                    <td className="py-3 px-3 whitespace-nowrap">
                      {d.txHash ? (
                        <div className="flex items-center gap-1.5 text-slate-400">
                          <span className="text-[11px] truncate max-w-[140px]">{d.txHash}</span>
                          <button
                            onClick={() => handleCopy(d.txHash!)}
                            className="hover:text-white cursor-pointer"
                            title="Copy TxHash"
                          >
                            {copiedTx === d.txHash ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      ) : (
                        <span className="text-slate-600 text-[11px] italic">Admin simulated</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase inline-flex items-center gap-1 ${
                          d.status === 'CONFIRMED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : d.status === 'PENDING'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse'
                            : 'bg-red-500/10 text-red-400 border-red-500/20'
                        }`}
                      >
                        {d.status === 'CONFIRMED' && <CheckCircle2 className="w-3 h-3" />}
                        {d.status === 'PENDING' && <Clock className="w-3 h-3" />}
                        {d.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
