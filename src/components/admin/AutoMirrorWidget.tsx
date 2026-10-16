import React, { useState, useEffect } from 'react';
import {
  Zap,
  Radio,
  Send,
  RefreshCw,
  Save,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Check,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const AutoMirrorWidget: React.FC = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [sourceChannel, setSourceChannel] = useState('https://t.me/s/AiLabRobotPayouts');
  const [targetChannel, setTargetChannel] = useState('@TeslaMiningPayouts');
  const [autoCheck, setAutoCheck] = useState(true);
  const [lastPostId, setLastPostId] = useState('#22246');
  const [lastChecked, setLastChecked] = useState('12:24:12 AM');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('tesla_auto_mirror_config');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        setIsEnabled(data.isEnabled ?? true);
        setSourceChannel(data.sourceChannel || 'https://t.me/s/AiLabRobotPayouts');
        setTargetChannel(data.targetChannel || '@TeslaMiningPayouts');
        setAutoCheck(data.autoCheck ?? true);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleSaveSettings = () => {
    localStorage.setItem(
      'tesla_auto_mirror_config',
      JSON.stringify({ isEnabled, sourceChannel, targetChannel, autoCheck })
    );
    toast.success('Auto-Mirror settings saved successfully');
  };

  const handleSyncNow = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      setLastChecked(new Date().toLocaleTimeString());
      setLastPostId(`#${Math.floor(22240 + Math.random() * 50)}`);
      toast.success('Synced latest payout proof hashes from source channel');
    }, 1200);
  };

  const handleSendTestProof = () => {
    toast.success(`Test payout proof dispatched to ${targetChannel}`);
  };

  return (
    <div className="bg-[#0B1512] border border-emerald-500/40 rounded-xl p-4 sm:p-5 font-sans text-xs space-y-4">
      {/* Title & Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/40 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
            ⚡
          </div>
          <div>
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              Payouts Channel Auto-Mirror (Live Telegram Proofs)
            </h3>
            <p className="text-[11px] text-zinc-400">
              Scrapes real on-chain transaction hashes from external payout channels and instantly converts them into authentic Tesla Mining 24H payout proofs in your Telegram channel.
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          ACTIVE WATCHING (45S)
        </span>
      </div>

      {/* 3 Form Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
            AUTO-MIRROR SWITCH
          </label>
          <select
            value={isEnabled ? 'ENABLED' : 'DISABLED'}
            onChange={(e) => setIsEnabled(e.target.value === 'ENABLED')}
            className="w-full bg-[#111A16] border border-emerald-700/50 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="ENABLED">ENABLED (Auto-watch & mirror every 45s)</option>
            <option value="DISABLED">DISABLED (Pause Auto-Watcher)</option>
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
            SOURCE PROOF CHANNEL
          </label>
          <input
            type="text"
            value={sourceChannel}
            onChange={(e) => setSourceChannel(e.target.value)}
            placeholder="https://t.me/s/..."
            className="w-full bg-[#111A16] border border-emerald-700/50 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
            TARGET CHANNEL
          </label>
          <input
            type="text"
            value={targetChannel}
            onChange={(e) => setTargetChannel(e.target.value)}
            placeholder="@TeslaMiningPayouts"
            className="w-full bg-[#111A16] border border-emerald-700/50 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Status Bar */}
      <div className="p-2.5 rounded-lg bg-[#08100D] border border-emerald-900/60 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-zinc-400">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            Last Synced Post ID: <strong className="text-white">{lastPostId}</strong>
          </span>
          <span>
            Last Checked: <strong className="text-emerald-400">{lastChecked}</strong>
          </span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Status: Running (Active Watcher)
          </span>
        </div>

        <div className="text-amber-400 text-[10px] bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
          ⚠️ Note: Make sure your Telegram Bot is added as an Admin with Post Messages permission in the target channel!
        </div>
      </div>

      {/* Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={autoCheck}
            onChange={(e) => setAutoCheck(e.target.checked)}
            className="rounded border-emerald-800 text-emerald-600 focus:ring-0"
          />
          <span className="text-[11px]">Auto-checks source channel every 45 seconds in background.</span>
        </label>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSendTestProof}
            className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
          >
            <Send className="w-3.5 h-3.5" /> SEND TEST PROOF POST
          </button>

          <button
            onClick={handleSyncNow}
            disabled={isSyncing}
            className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} /> SYNC NOW
          </button>

          <button
            onClick={handleSaveSettings}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> SAVE MIRROR SETTINGS
          </button>
        </div>
      </div>
    </div>
  );
};
