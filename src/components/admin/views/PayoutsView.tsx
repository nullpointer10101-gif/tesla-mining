import React, { useState } from 'react';
import {
  Wallet,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { PayoutRecord } from '../AdminTypes';
import toast from 'react-hot-toast';

interface PayoutsViewProps {
  payouts: PayoutRecord[];
  search: string;
  onSearchChange: (search: string) => void;
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  onActionPayout: (payout: PayoutRecord, action: 'APPROVE' | 'REJECT') => void;
}

export const PayoutsView: React.FC<PayoutsViewProps> = ({
  payouts,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onActionPayout,
}) => {
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAddr(text);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedAddr(null), 2000);
  };

  const statuses = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

  const pendingPayouts = payouts.filter((p) => p.status === 'PENDING' || p.status === 'PROCESSING');
  const pendingAmount = pendingPayouts.reduce((sum, p) => sum + (p.amountUsd || 0), 0);
  const approvedPayouts = payouts.filter((p) => p.status === 'APPROVED' || p.status === 'COMPLETED');
  const approvedAmount = approvedPayouts.reduce((sum, p) => sum + (p.amountUsd || 0), 0);

  return (
    <div className="space-y-4">
      {/* Top Settlement Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">PENDING OUTFLOW QUEUE</span>
          <div className="text-base font-bold text-amber-400 mt-1">${pendingAmount.toFixed(2)} USD</div>
          <span className="text-[10px] text-slate-500">{pendingPayouts.length} requests awaiting multi-sig</span>
        </div>

        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">TOTAL DISBURSED SETTLEMENTS</span>
          <div className="text-base font-bold text-emerald-400 mt-1">${approvedAmount.toFixed(2)} USD</div>
          <span className="text-[10px] text-slate-500">{approvedPayouts.length} on-chain transfers</span>
        </div>

        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">SETTLEMENT VELOCITY</span>
          <div className="text-base font-bold text-cyan-400 mt-1">Instant / Manual</div>
          <span className="text-[10px] text-slate-500">Zero commission fee</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-4 font-mono text-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by Telegram ID, address, transaction hash..."
            className="w-full bg-[#141722] border border-[#1E2330] rounded pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {statuses.map((st) => (
            <button
              key={st}
              onClick={() => onStatusFilterChange(st)}
              className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-slate-200 text-slate-950 font-bold'
                  : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Payouts Table */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-[#121520] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1E2330]">
              <tr>
                <th className="py-3 px-4">REQUEST ID / TIME</th>
                <th className="py-3 px-3">TELEGRAM USER / NAME</th>
                <th className="py-3 px-3">DESTINATION ADDRESS</th>
                <th className="py-3 px-3">AMOUNT (USD)</th>
                <th className="py-3 px-3">TX HASH / REASON</th>
                <th className="py-3 px-4 text-right">WORKFLOW ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2330]/60">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-500">
                    No withdrawal requests matching current filters.
                  </td>
                </tr>
              ) : (
                payouts.map((p) => (
                  <tr key={p.id} className="hover:bg-[#121622] transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-semibold text-white">#{p.id.slice(-8)}</div>
                      <div className="text-[10px] text-slate-500">
                        {p.timestamp || p.createdAt ? new Date(p.timestamp || p.createdAt).toLocaleString() : 'N/A'}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-bold text-white">
                        {p.username ? `@${p.username}` : (p.fullName || `TG: ${p.telegramId}`)}
                      </div>
                      <div className="text-[10px] text-slate-500">ID: {p.telegramId}</div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-300">
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                          {p.network}
                        </span>
                        <span className="text-[11px] truncate max-w-[140px]" title={p.address}>
                          {p.address}
                        </span>
                        <button
                          onClick={() => handleCopy(p.address)}
                          className="hover:text-white cursor-pointer"
                          title="Copy destination address"
                        >
                          {copiedAddr === p.address ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="font-bold text-white">${(p.amountUsd || 0).toFixed(2)} USD</span>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      {p.txHash ? (
                        <span className="text-emerald-400 text-[10px] truncate max-w-[150px] inline-block" title={p.txHash}>
                          {p.txHash}
                        </span>
                      ) : p.rejectReason ? (
                        <span className="text-red-400 text-[10px] truncate max-w-[150px] inline-block" title={p.rejectReason}>
                          {p.rejectReason}
                        </span>
                      ) : (
                        <span className="text-slate-600 text-[10px] italic">Pending audit</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {p.status === 'PENDING' || p.status === 'PROCESSING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onActionPayout(p, 'APPROVE')}
                            className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <CheckCircle className="w-3 h-3" /> Approve
                          </button>
                          <button
                            onClick={() => onActionPayout(p, 'REJECT')}
                            className="px-2 py-1 rounded bg-red-600/80 hover:bg-red-600 text-white text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <XCircle className="w-3 h-3" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase ${
                            p.status === 'APPROVED' || p.status === 'COMPLETED'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}
                        >
                          {p.status}
                        </span>
                      )}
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
