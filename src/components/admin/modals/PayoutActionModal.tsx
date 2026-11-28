import React, { useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { PayoutRecord } from '../AdminTypes';

interface PayoutActionModalProps {
  payout: PayoutRecord | null;
  action: 'APPROVE' | 'REJECT';
  onClose: () => void;
  onSubmit: (data: {
    payoutId: string;
    action: 'APPROVE' | 'REJECT';
    txHash?: string;
    rejectReason?: string;
  }) => void;
}

export const PayoutActionModal: React.FC<PayoutActionModalProps> = ({
  payout,
  action,
  onClose,
  onSubmit,
}) => {
  if (!payout) return null;

  const [txHash, setTxHash] = useState('');
  const [rejectReason, setRejectReason] = useState('Invalid address or policy breach');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      payoutId: payout.id,
      action,
      txHash: txHash.trim(),
      rejectReason: rejectReason.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#0F1117] border border-[#1E2330] rounded-xl p-4 sm:p-5 space-y-4 font-mono text-xs shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1E2330] pb-2.5">
          <div className="flex items-center gap-2">
            {action === 'APPROVE' ? (
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-red-400" />
            )}
            <span className="font-bold text-white uppercase text-xs">
              {action === 'APPROVE' ? 'Approve & Confirm Settlement' : 'Reject Withdrawal Request'}
            </span>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>

        <div className="p-3 rounded bg-[#141722] border border-[#1E2330] space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-500">Telegram User ID:</span>
            <span className="text-white font-bold">{payout.telegramId}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Amount:</span>
            <span className="text-emerald-400 font-bold">${(payout.amountUsd || 0).toFixed(2)} USD</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Network:</span>
            <span className="text-slate-300 font-semibold">{payout.network}</span>
          </div>
          <div className="text-[11px] text-slate-400 truncate pt-1">
            Address: <span className="text-slate-200">{payout.address}</span>
          </div>
        </div>

        {action === 'APPROVE' ? (
          <div>
            <label className="text-slate-400 block mb-1">BLOCKCHAIN TRANSACTION HASH (TXHASH)</label>
            <input
              type="text"
              required
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="e.g. 0xabc... or ton transfer hash"
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-mono text-xs"
            />
            <span className="text-[10px] text-slate-500 mt-1 block">
              This proof will be sent to the user and published to @TeslaMiningPayouts.
            </span>
          </div>
        ) : (
          <div>
            <label className="text-slate-400 block mb-1">REJECTION REASON</label>
            <select
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white cursor-pointer mb-2"
            >
              <option value="Invalid address or network mismatch">Invalid address or network mismatch</option>
              <option value="Anti-Sybil flagged / Multi-account rule violation">Anti-Sybil flagged / Multi-account rule violation</option>
              <option value="Minimum threshold not satisfied">Minimum threshold not satisfied</option>
              <option value="Manual compliance audit required">Manual compliance audit required</option>
            </select>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2330]">
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded bg-[#181C2A] text-slate-300">
            Abort
          </button>
          <button
            type="submit"
            className={`px-4 py-1.5 rounded font-bold text-white ${
              action === 'APPROVE' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
            }`}
          >
            {action === 'APPROVE' ? 'Execute Approval' : 'Confirm Rejection'}
          </button>
        </div>
      </form>
    </div>
  );
};
