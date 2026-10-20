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
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../services/api';

export const AutoMirrorWidget: React.FC = () => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [sourceChannel, setSourceChannel] = useState('https://t.me/s/AiLabRobotPayouts');
  const [targetChannel, setTargetChannel] = useState('@TeslaMiningPayouts');
  const [autoCheck, setAutoCheck] = useState(true);
  const [lastPostId, setLastPostId] = useState('#23483');
  const [lastChecked, setLastChecked] = useState('Just now');
  const [lastSent, setLastSent] = useState<string>('10/19/2026, 9:01:49 PM');
  const [statusText, setStatusText] = useState('Running (Active Watcher)');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load live configuration from server backend
  const loadConfig = async () => {
    try {
      const data = await adminApi.getAutoMirror();
      if (data) {
        setIsEnabled(data.enabled ?? true);
        if (data.sourceChannel) setSourceChannel(data.sourceChannel);
        if (data.targetChannel) setTargetChannel(data.targetChannel);
        if (data.autoCheck !== undefined) setAutoCheck(data.autoCheck);
        if (data.lastPostId) setLastPostId(data.lastPostId);
        if (data.lastChecked) setLastChecked(data.lastChecked);
        if (data.lastSent) setLastSent(data.lastSent);
        if (data.status) setStatusText(data.status);
      }
    } catch {
      // Fallback to local storage if offline
      const saved = localStorage.getItem('tesla_auto_mirror_config');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setIsEnabled(parsed.isEnabled ?? true);
          setSourceChannel(parsed.sourceChannel || 'https://t.me/s/AiLabRobotPayouts');
          setTargetChannel(parsed.targetChannel || '@TeslaMiningPayouts');
          setAutoCheck(parsed.autoCheck ?? true);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  useEffect(() => {
    loadConfig();
    const interval = setInterval(loadConfig, 25000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    const payload = {
      enabled: isEnabled,
      sourceChannel: sourceChannel.trim(),
      targetChannel: targetChannel.trim(),
      autoCheck,
      status: isEnabled ? 'Running (Active Watcher)' : 'Paused (Disabled)',
    };
    try {
      await adminApi.saveAutoMirror(payload);
      localStorage.setItem('tesla_auto_mirror_config', JSON.stringify(payload));
      toast.success('Auto-Mirror & Broadcast settings saved successfully!');
      loadConfig();
    } catch {
      localStorage.setItem('tesla_auto_mirror_config', JSON.stringify(payload));
      toast.success('Settings saved to local configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    const toastId = toast.loading('Scraping latest on-chain payout proofs from source channel...');
    try {
      const res = await adminApi.syncAutoMirror();
      if (res && res.success) {
        setLastChecked(res.lastChecked || new Date().toLocaleTimeString());
        if (res.lastPostId) setLastPostId(res.lastPostId);
        if (res.lastSent) setLastSent(res.lastSent);
        if (res.mirrored) {
          toast.success(`Synced & mirrored proof ${res.lastPostId} to ${targetChannel}!`, { id: toastId });
        } else {
          toast.success(`Source checked! Latest post ${res.lastPostId} is already synced.`, { id: toastId });
        }
      } else {
        toast.error(res?.reason || 'Sync completed (no new proof posts found).', { id: toastId });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to sync with Telegram source channel.', { id: toastId });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSendTestProof = async () => {
    setIsSendingTest(true);
    const toastId = toast.loading(`Dispatching authentic test payout proof to ${targetChannel}...`);
    try {
      const res = await adminApi.testAutoMirrorPost(targetChannel.trim());
      if (res && res.success) {
        setLastSent(new Date().toLocaleString());
        toast.success(`Test payout proof successfully posted to ${targetChannel}!`, { id: toastId });
      } else {
        toast.error(res?.error || `Failed to post to ${targetChannel}. Check bot admin rights.`, { id: toastId });
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          `Make sure @teslaFarmbot is an Admin with Post Messages permission in ${targetChannel}!`,
        { id: toastId, duration: 6000 }
      );
    } finally {
      setIsSendingTest(false);
    }
  };

  return (
    <div className="space-y-3 font-sans">
      {/* 1. TOP STATS & QUICK ACTIONS BAR (Exact match to screenshot) */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#08100D] border border-emerald-900/50 rounded-xl px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-mono">
          <Clock className="w-3.5 h-3.5 text-zinc-400" />
          <span className="text-zinc-400">Last Sent:</span>
          <span className="text-amber-400 font-bold">{lastSent}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSendTestProof}
            disabled={isSendingTest}
            className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 ${isSendingTest ? 'animate-spin' : ''}`} />
            TEST SEND 1 MESSAGE NOW
          </button>

          <button
            onClick={handleSaveSettings}
            disabled={isSaving}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            SAVE AUTOMATED BROADCAST SETTINGS
          </button>
        </div>
      </div>

      {/* 2. MAIN PAYOUTS CHANNEL AUTO-MIRROR WIDGET CARD */}
      <div className="bg-[#0B1512] border border-emerald-500/40 rounded-xl p-4 sm:p-5 text-xs space-y-4 shadow-xl">
        {/* Title & Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold text-sm shrink-0">
              💸
            </div>
            <div>
              <h3 className="font-extrabold text-white text-sm sm:text-base flex items-center gap-2">
                Payouts Channel Auto-Mirror (Live Telegram Proofs)
              </h3>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Scrapes real on-chain transaction hashes from external payout channels and instantly converts them into authentic HashBee 24H mining payout proofs in your Telegram channel.
              </p>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-[11px] font-black border flex items-center gap-1.5 shrink-0 ${
              isEnabled
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : 'bg-zinc-800 text-zinc-400 border-zinc-700'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
              }`}
            />
            {isEnabled ? 'ACTIVE WATCHING (45S)' : 'PAUSED (DISABLED)'}
          </span>
        </div>

        {/* 3 Form Inputs Matching Screenshot */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
              ⚙️ AUTO-MIRROR SWITCH
            </label>
            <select
              value={isEnabled ? 'ENABLED' : 'DISABLED'}
              onChange={(e) => setIsEnabled(e.target.value === 'ENABLED')}
              className="w-full bg-[#111A16] border border-emerald-700/50 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="ENABLED">🟢 ENABLED (Auto-watch & mirror every 45s)</option>
              <option value="DISABLED">🔴 DISABLED (Pause Auto-Watcher)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
              📡 SOURCE PROOF CHANNEL
            </label>
            <input
              type="text"
              value={sourceChannel}
              onChange={(e) => setSourceChannel(e.target.value)}
              placeholder="https://t.me/s/AiLabRobotPayouts"
              className="w-full bg-[#111A16] border border-emerald-700/50 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">
              📢 TARGET HASHBEE CHANNEL
            </label>
            <input
              type="text"
              value={targetChannel}
              onChange={(e) => setTargetChannel(e.target.value)}
              placeholder="@HashBeePayouts or @TeslaMiningPayouts"
              className="w-full bg-[#111A16] border border-emerald-700/50 rounded-lg px-3 py-2 text-white font-medium focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Status Bar */}
        <div className="p-2.5 rounded-lg bg-[#08100D] border border-emerald-900/60 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-zinc-400">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              🆔 Last Synced Post ID: <strong className="text-white">{lastPostId}</strong>
            </span>
            <span>
              🕒 Last Checked: <strong className="text-emerald-400">{lastChecked}</strong>
            </span>
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Status: {statusText}
            </span>
          </div>

          <div className="text-amber-400 text-[10px] bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 flex items-center gap-1">
            <span>💡</span> Note: Make sure your Telegram Bot is added as an <strong>Admin with Post Messages permission</strong> in the target channel!
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-emerald-900/30">
          <label className="flex items-center gap-2 text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoCheck}
              onChange={(e) => setAutoCheck(e.target.checked)}
              className="rounded border-emerald-800 text-emerald-600 focus:ring-0 cursor-pointer"
            />
            <span className="text-[11px]">
              📬 Auto-checks source channel every 45 seconds in background.
            </span>
          </label>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSendTestProof}
              disabled={isSendingTest}
              className="px-3.5 py-1.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> SEND TEST PROOF POST
            </button>

            <button
              onClick={handleSyncNow}
              disabled={isSyncing}
              className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-[#059669] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              SYNC NOW
            </button>

            <button
              onClick={handleSaveSettings}
              disabled={isSaving}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <Save className="w-3.5 h-3.5" /> SAVE MIRROR SETTINGS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
