import React, { useState } from 'react';
import {
  Users,
  X,
  Copy,
  Check,
  ShieldCheck,
  ShieldAlert,
  Save,
  Clock,
  Zap,
  DollarSign,
  Coins,
  History,
  FileText,
  UserCheck,
} from 'lucide-react';
import { AdminUser } from '../AdminTypes';
import toast from 'react-hot-toast';

interface DeepUserModalProps {
  user: AdminUser | null;
  onClose: () => void;
  onSaveNotes: (telegramId: string, notes: string, tag: string) => void;
  onOpenAdjust: (user: AdminUser) => void;
}

export const DeepUserModal: React.FC<DeepUserModalProps> = ({
  user,
  onClose,
  onSaveNotes,
  onOpenAdjust,
}) => {
  if (!user) return null;

  const [activeTab, setActiveTab] = useState<'overview' | 'referrals' | 'notes'>('overview');
  const [notes, setNotes] = useState(user.adminNotes || '');
  const [tag, setTag] = useState(user.verificationTag || 'UNVERIFIED');
  const [copied, setCopied] = useState(false);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    onSaveNotes(user.telegramId, notes, tag);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#0F1117] border border-[#1E2330] rounded-xl p-4 sm:p-6 font-mono text-xs shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E2330] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-[#181D2A] border border-[#2B354C] flex items-center justify-center font-bold text-white text-sm">
              {user.username ? user.username[0].toUpperCase() : '#'}
            </div>
            <div>
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <span>{user.username ? `@${user.username}` : (user.fullName || `TG: ${user.telegramId}`)}</span>
                <span className="px-1.5 py-0.5 rounded text-[9px] bg-slate-800 text-slate-300 border border-slate-700">
                  {tag}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                <span>ID: {user.telegramId}</span>
                <button
                  onClick={() => handleCopy(user.telegramId)}
                  className="hover:text-white cursor-pointer"
                  title="Copy ID"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400 inline" /> : <Copy className="w-3 h-3 inline" />}
                </button>
                {user.username && <span>@{user.username}</span>}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-[#1E2330] pb-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Telemetry & Rig
          </button>
          <button
            onClick={() => setActiveTab('referrals')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
              activeTab === 'referrals'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Referral Network ({user.referralsCount || 0})
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Compliance & Notes
          </button>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded bg-[#141722] border border-[#1E2330]">
                <span className="text-slate-500 text-[10px]">USD BALANCE</span>
                <div className="font-bold text-white text-sm mt-0.5">${(user.usdBalance || 0).toFixed(4)}</div>
              </div>
              <div className="p-2.5 rounded bg-[#141722] border border-[#1E2330]">
                <span className="text-slate-500 text-[10px]">MINING POWER</span>
                <div className="font-bold text-emerald-400 text-sm mt-0.5">{(user.power || 0).toLocaleString()} GH/s</div>
              </div>
              <div className="p-2.5 rounded bg-[#141722] border border-[#1E2330]">
                <span className="text-slate-500 text-[10px]">MINED TOKENS</span>
                <div className="font-bold text-cyan-400 text-sm mt-0.5">{(user.liveTokens || user.tokens || 0).toFixed(2)}</div>
              </div>
              <div className="p-2.5 rounded bg-[#141722] border border-[#1E2330]">
                <span className="text-slate-500 text-[10px]">TOTAL DEPOSITED</span>
                <div className="font-bold text-white text-sm mt-0.5">${(user.totalDepositedUsd || 0).toFixed(2)}</div>
              </div>
            </div>

            <div className="p-3 rounded bg-[#121520] border border-[#1E2330] space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-400">Mining Rig Agent:</span>
                <span className={user.isAgentActive ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                  {user.isAgentActive ? '● ACTIVE MINING' : '○ IDLE / STOPPED'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Registration Timestamp:</span>
                <span className="text-slate-200">
                  {user.createdAt ? new Date(user.createdAt).toLocaleString() : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Personal Referral Code:</span>
                <span className="text-slate-200 font-bold">{user.referralCode || user.telegramId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Referred By Parent:</span>
                <span className="text-slate-200">{user.referredBy || 'None (Direct Organic)'}</span>
              </div>
            </div>

            <button
              onClick={() => onOpenAdjust(user)}
              className="w-full py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold transition-colors cursor-pointer"
            >
              Open Balance & Power Adjustment
            </button>
          </div>
        )}

        {/* TAB 2: REFERRALS */}
        {activeTab === 'referrals' && (
          <div className="p-4 rounded bg-[#141722] border border-[#1E2330] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Total Downline Invites:</span>
              <span className="font-bold text-white">{user.referralsCount || 0} Miners</span>
            </div>
            <p className="text-slate-500 text-[11px] leading-relaxed">
              Miners invited by this account receive +200 GH/s starter bonus, and this account receives 7% first tier commission.
            </p>
          </div>
        )}

        {/* TAB 3: NOTES & TAGS */}
        {activeTab === 'notes' && (
          <div className="space-y-3">
            <div>
              <label className="text-slate-400 block mb-1">COMPLIANCE / SYBIL STATUS TAG</label>
              <select
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white cursor-pointer"
              >
                <option value="UNVERIFIED">UNVERIFIED (Default Free Miner)</option>
                <option value="VERIFIED_LEGIT">VERIFIED_LEGIT (Confirmed Human Backer)</option>
                <option value="VIP_WHALE">VIP_WHALE (High-Value Inflow Miner)</option>
                <option value="SUSPICIOUS">SUSPICIOUS (Possible Sybil Multi-Account)</option>
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">INTERNAL AUDIT NOTES</label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add compliance notes, KYC verification proofs, or anti-sybil observations..."
                className="w-full bg-[#141722] border border-[#1E2330] rounded p-2.5 text-white"
              />
            </div>

            <button
              onClick={handleSave}
              className="w-full py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Save Dossier & Tag
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
