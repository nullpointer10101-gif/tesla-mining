import React, { useState } from 'react';
import {
  Users,
  Search,
  Filter,
  ArrowUpDown,
  Plus,
  FileSpreadsheet,
  Eye,
  Sliders,
  UserX,
  UserCheck,
  Trash2,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Zap,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Coins,
  History,
} from 'lucide-react';
import { AdminUser } from '../AdminTypes';
import toast from 'react-hot-toast';

interface MinersViewProps {
  users: AdminUser[];
  totalUsers: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  search: string;
  onSearchChange: (search: string) => void;
  filter: string;
  onFilterChange: (filter: string) => void;
  sortBy: string;
  onSortByChange: (sortBy: string) => void;
  onInspectUser: (user: AdminUser) => void;
  onAdjustUser: (user: AdminUser) => void;
  onBanUser: (telegramId: string, isBanned: boolean) => void;
  onDeleteUser: (telegramId: string) => void;
  onCreateTestMiner: () => void;
  onExportCSV: () => void;
}

export const MinersView: React.FC<MinersViewProps> = ({
  users,
  totalUsers,
  currentPage,
  onPageChange,
  search,
  onSearchChange,
  filter,
  onFilterChange,
  sortBy,
  onSortByChange,
  onInspectUser,
  onAdjustUser,
  onBanUser,
  onDeleteUser,
  onCreateTestMiner,
  onExportCSV,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filters = [
    { id: 'all', label: 'All Miners' },
    { id: 'active', label: 'Active Rigs' },
    { id: 'inactive', label: 'Idle / Expired' },
    { id: 'depositors', label: 'Depositors' },
    { id: 'suspicious', label: 'Suspicious / Sybil' },
    { id: 'banned', label: 'Banned' },
  ];

  const totalPages = Math.ceil(totalUsers / 50) || 1;

  return (
    <div className="space-y-4">
      {/* Top Filter & Operations Toolbar */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-4 font-mono text-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[280px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by Telegram ID, username, name, referral code..."
              className="w-full bg-[#141722] border border-[#1E2330] rounded pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50 transition-colors"
            />
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 text-[11px] shrink-0">SORT BY:</span>
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value)}
              className="bg-[#141722] border border-[#1E2330] rounded px-2.5 py-2 text-xs text-slate-300 focus:outline-none focus:border-slate-600 cursor-pointer"
            >
              <option value="newest">Newest Joined</option>
              <option value="highest_balance">Highest USD Balance</option>
              <option value="highest_power">Highest Mining Power</option>
              <option value="highest_tokens">Most Mined Tokens</option>
              <option value="most_referrals">Most Referrals</option>
            </select>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={onExportCSV}
              className="px-3 py-2 rounded bg-[#141722] hover:bg-[#1A1E2C] text-slate-300 hover:text-white border border-[#1E2330] font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Export Miners as CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-400" /> Export CSV
            </button>
            <button
              onClick={onCreateTestMiner}
              className="px-3 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer transition-colors active:scale-95 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" /> + New Miner
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#1E2330]/80">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => onFilterChange(f.id)}
              className={`px-2.5 py-1 rounded text-[11px] transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-slate-200 text-slate-950 font-bold'
                  : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-500 font-normal">
            Showing {users.length} of {totalUsers} miners
          </span>
        </div>
      </div>

      {/* Main Dense Telemetry Table */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-[#121520] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1E2330]">
              <tr>
                <th className="py-3 px-4">MINER / TELEGRAM</th>
                <th className="py-3 px-3">REGISTERED</th>
                <th className="py-3 px-3">BALANCE (USD)</th>
                <th className="py-3 px-3">HASHRATE</th>
                <th className="py-3 px-3">REFS</th>
                <th className="py-3 px-3">SYBIL / STATUS</th>
                <th className="py-3 px-3">SESSION</th>
                <th className="py-3 px-4 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2330]/60">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-slate-500">
                    No miners matched search query or active filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const tag = u.verificationTag || (u.isBanned ? 'BANNED' : u.isSuspicious ? 'SUSPICIOUS' : 'UNVERIFIED');
                  return (
                    <tr key={u.telegramId} className="hover:bg-[#121622] transition-colors">
                      {/* Identity */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded bg-[#181D2A] flex items-center justify-center font-bold text-xs text-slate-300 border border-[#262E42]">
                            {u.username ? u.username[0].toUpperCase() : '#'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate flex items-center gap-1.5">
                              <span>{u.username ? `@${u.username}` : (u.fullName || `TG: ${u.telegramId}`)}</span>
                              {u.totalDepositedUsd && u.totalDepositedUsd > 0 ? (
                                <span className="px-1 py-0.2 rounded text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  DEP
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                              <span>ID: {u.telegramId}</span>
                              <button
                                onClick={() => handleCopy(u.telegramId)}
                                className="hover:text-slate-300 cursor-pointer"
                                title="Copy Telegram ID"
                              >
                                {copiedId === u.telegramId ? (
                                  <Check className="w-2.5 h-2.5 text-emerald-400 inline" />
                                ) : (
                                  <Copy className="w-2.5 h-2.5 inline" />
                                )}
                              </button>
                              {u.username && <span>@{u.username}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Joined Date */}
                      <td className="py-3 px-3 text-[11px] text-slate-400 whitespace-nowrap">
                        {u.createdAt ? (
                          <>
                            <div>{new Date(u.createdAt).toLocaleDateString()}</div>
                            <div className="text-[9px] text-slate-500">{new Date(u.createdAt).toLocaleTimeString()}</div>
                          </>
                        ) : (
                          'N/A'
                        )}
                      </td>

                      {/* USD Balance & Tokens */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-white">${(u.usdBalance || 0).toFixed(4)}</div>
                        <div className="text-[10px] text-emerald-400">{(u.liveTokens || u.tokens || 0).toFixed(2)} Tokens</div>
                      </td>

                      {/* Hashrate */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-200">{(u.power || 0).toLocaleString()} GH/s</div>
                        <div className="text-[10px] text-slate-500">
                          {((u.power || 0) * 0.000143).toFixed(2)} USD/day
                        </div>
                      </td>

                      {/* Referrals */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-slate-300 font-semibold">{u.referralsCount || 0}</span>
                        {u.referredBy && (
                          <div className="text-[9px] text-slate-500 truncate" title={`Referred by ${u.referredBy}`}>
                            by {u.referredBy}
                          </div>
                        )}
                      </td>

                      {/* Legitimacy / Sybil Tag */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold border uppercase ${
                            tag === 'VERIFIED_LEGIT'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : tag === 'SUSPICIOUS'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : tag === 'BANNED'
                              ? 'bg-red-500/10 text-red-400 border-red-500/20'
                              : 'bg-slate-800 text-slate-400 border-slate-700'
                          }`}
                        >
                          {tag}
                        </span>
                      </td>

                      {/* Session Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {u.isAgentActive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Mining
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                            Idle
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onInspectUser(u)}
                            className="px-2 py-1 rounded bg-[#161B26] hover:bg-[#1F2636] text-slate-300 hover:text-white border border-[#2B354C] text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                            title="Inspect Deep Dossier"
                          >
                            <Eye className="w-3 h-3 text-cyan-400" />
                            <span>Inspect</span>
                          </button>

                          <button
                            onClick={() => onAdjustUser(u)}
                            className="px-2 py-1 rounded bg-[#141722] hover:bg-[#1C2130] text-slate-300 hover:text-white border border-[#1E2330] text-[11px] transition-colors cursor-pointer"
                            title="Adjust Balance & Power"
                          >
                            Adjust
                          </button>

                          <button
                            onClick={() => onBanUser(u.telegramId, !u.isBanned)}
                            className={`p-1 rounded text-[11px] border transition-colors cursor-pointer ${
                              u.isBanned
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-[#141722] text-slate-400 border-[#1E2330] hover:text-amber-400 hover:border-amber-500/30'
                            }`}
                            title={u.isBanned ? 'Unban Miner' : 'Ban Miner'}
                          >
                            {u.isBanned ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                          </button>

                          <button
                            onClick={() => onDeleteUser(u.telegramId)}
                            className="p-1 rounded bg-[#141722] hover:bg-red-950/40 text-slate-400 hover:text-red-400 border border-[#1E2330] hover:border-red-900/50 transition-colors cursor-pointer"
                            title="Purge Miner Record"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div className="p-3 bg-[#0F121A] border-t border-[#1E2330] flex items-center justify-between font-mono text-xs">
            <span className="text-slate-500">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
                className="px-2 py-1 rounded bg-[#141722] hover:bg-[#1C2130] text-slate-300 border border-[#1E2330] disabled:opacity-40 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                disabled={currentPage >= totalPages}
                onClick={() => onPageChange(currentPage + 1)}
                className="px-2 py-1 rounded bg-[#141722] hover:bg-[#1C2130] text-slate-300 border border-[#1E2330] disabled:opacity-40 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
