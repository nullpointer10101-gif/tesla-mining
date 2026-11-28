import React, { useState } from 'react';
import { Sliders, X, AlertTriangle, Zap, DollarSign, Coins } from 'lucide-react';
import { AdminUser } from '../AdminTypes';

interface AdjustUserModalProps {
  user: AdminUser | null;
  onClose: () => void;
  onSubmit: (data: {
    telegramId: string;
    usdDelta: number;
    tokensDelta: number;
    powerDelta: number;
    isAgentActive: boolean;
    resetSession: boolean;
    reason: string;
  }) => void;
}

export const AdjustUserModal: React.FC<AdjustUserModalProps> = ({
  user,
  onClose,
  onSubmit,
}) => {
  if (!user) return null;

  const [usdDelta, setUsdDelta] = useState(0);
  const [tokensDelta, setTokensDelta] = useState(0);
  const [powerDelta, setPowerDelta] = useState(0);
  const [isAgentActive, setIsAgentActive] = useState(user.isAgentActive);
  const [resetSession, setResetSession] = useState(false);
  const [reason, setReason] = useState('Administrative compensation / manual credit');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      telegramId: user.telegramId,
      usdDelta,
      tokensDelta,
      powerDelta,
      isAgentActive,
      resetSession,
      reason,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#0F1117] border border-[#1E2330] rounded-xl p-4 sm:p-5 space-y-4 font-mono text-xs shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1E2330] pb-2.5">
          <div>
            <h3 className="font-bold text-white uppercase text-xs">
              ADJUST USER: {user.username ? `@${user.username}` : (user.fullName || user.telegramId)}
            </h3>
            <p className="text-[10px] text-slate-500">ID: {user.telegramId}</p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-slate-400 block mb-1">USD BALANCE DELTA (+/- $ USD)</label>
            <input
              type="number"
              step="0.01"
              value={usdDelta}
              onChange={(e) => setUsdDelta(parseFloat(e.target.value) || 0)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">MINING POWER DELTA (+/- GH/s)</label>
            <input
              type="number"
              value={powerDelta}
              onChange={(e) => setPowerDelta(parseInt(e.target.value) || 0)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">TOKENS DELTA (+/- TOKENS)</label>
            <input
              type="number"
              step="0.01"
              value={tokensDelta}
              onChange={(e) => setTokensDelta(parseFloat(e.target.value) || 0)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
            />
          </div>

          <div className="flex items-center gap-4 pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={isAgentActive}
                onChange={(e) => setIsAgentActive(e.target.checked)}
                className="rounded border-[#1E2330] text-red-600 focus:ring-0"
              />
              <span>Rig Active</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-slate-300">
              <input
                type="checkbox"
                checked={resetSession}
                onChange={(e) => setResetSession(e.target.checked)}
                className="rounded border-[#1E2330] text-red-600 focus:ring-0"
              />
              <span>Renew 6h Session</span>
            </label>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">AUDIT JUSTIFICATION</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2330]">
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded bg-[#181C2A] text-slate-300">
            Cancel
          </button>
          <button type="submit" className="px-4 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold">
            Commit Adjustment
          </button>
        </div>
      </form>
    </div>
  );
};
