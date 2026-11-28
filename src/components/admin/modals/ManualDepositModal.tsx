import React, { useState } from 'react';
import { ArrowDownToLine, X, AlertCircle } from 'lucide-react';

interface ManualDepositModalProps {
  onClose: () => void;
  onSubmit: (data: {
    telegramId: string;
    network: string;
    amountUsd: number;
    txHash: string;
    note: string;
  }) => void;
}

export const ManualDepositModal: React.FC<ManualDepositModalProps> = ({
  onClose,
  onSubmit,
}) => {
  const [telegramId, setTelegramId] = useState('');
  const [network, setNetwork] = useState('USDT_BEP20');
  const [amountUsd, setAmountUsd] = useState(10);
  const [txHash, setTxHash] = useState('');
  const [note, setNote] = useState('Manual credit by Master Admin');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!telegramId.trim()) return;
    onSubmit({
      telegramId: telegramId.trim(),
      network,
      amountUsd,
      txHash: txHash.trim(),
      note,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#0F1117] border border-[#1E2330] rounded-xl p-4 sm:p-5 space-y-4 font-mono text-xs shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#1E2330] pb-2.5">
          <span className="font-bold text-white uppercase text-xs">
            CREDIT MANUAL BLOCKCHAIN DEPOSIT
          </span>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            ✕
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-slate-400 block mb-1">RECIPIENT TELEGRAM ID</label>
            <input
              type="text"
              required
              value={telegramId}
              onChange={(e) => setTelegramId(e.target.value)}
              placeholder="e.g. 6909180225"
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">SETTLEMENT NETWORK</label>
            <select
              value={network}
              onChange={(e) => setNetwork(e.target.value)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white cursor-pointer"
            >
              <option value="USDT_BEP20">USDT (BNB Smart Chain BEP-20)</option>
              <option value="TON">TON / GRAM (The Open Network)</option>
              <option value="USDT_TRC20">USDT (TRON TRC-20)</option>
              <option value="BNB">BNB Native</option>
              <option value="TRX">TRX Native</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">USD VALUE ($ USD)</label>
            <input
              type="number"
              step="0.1"
              required
              value={amountUsd}
              onChange={(e) => setAmountUsd(parseFloat(e.target.value) || 0)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold text-emerald-400"
            />
            <span className="text-[10px] text-slate-500 mt-0.5 block">
              Credits +{(amountUsd * 10000).toLocaleString()} GH/s mining power instantly
            </span>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">ON-CHAIN TX HASH (OPTIONAL)</label>
            <input
              type="text"
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="0x... or bscscan hash"
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-mono text-[11px]"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">AUDIT MEMO</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2330]">
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded bg-[#181C2A] text-slate-300">
            Cancel
          </button>
          <button type="submit" className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">
            Credit Deposit
          </button>
        </div>
      </form>
    </div>
  );
};
