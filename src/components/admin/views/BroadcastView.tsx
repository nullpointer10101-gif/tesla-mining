import React, { useState } from 'react';
import {
  Radio,
  Send,
  Sparkles,
  Clock,
  History,
  Gift,
  CheckCircle,
  AlertTriangle,
  Play,
  Trash2,
  ExternalLink,
  Flame,
  Zap,
  DollarSign,
  Bell,
  Coins,
  ShieldCheck,
} from 'lucide-react';
import { PREBUILT_TEMPLATES } from '../../../pages/AdminPanel';
import toast from 'react-hot-toast';

interface BroadcastViewProps {
  broadcastForm: any;
  setBroadcastForm: React.Dispatch<React.SetStateAction<any>>;
  onSendBroadcast: () => void;
  onSendTest: (testId: string) => void;
  isBroadcasting: boolean;
  scheduledBroadcasts: any[];
  broadcastHistory: any[];
  onScheduleBroadcast: (data: any) => void;
  onCancelScheduled: (id: string) => void;
  onTriggerScheduled: (id: string) => void;
  onExecuteAirdrop: (data: any) => void;
  totalMiners: number;
}

export const BroadcastView: React.FC<BroadcastViewProps> = ({
  broadcastForm,
  setBroadcastForm,
  onSendBroadcast,
  onSendTest,
  isBroadcasting,
  scheduledBroadcasts,
  broadcastHistory,
  onScheduleBroadcast,
  onCancelScheduled,
  onTriggerScheduled,
  onExecuteAirdrop,
  totalMiners,
}) => {
  const [activeTab, setActiveTab] = useState<'compose' | 'templates' | 'scheduled' | 'history' | 'airdrop'>('compose');
  const [testChatId, setTestChatId] = useState('');
  const [scheduleDelayMinutes, setScheduleDelayMinutes] = useState(60);
  const [scheduleRecurrence, setScheduleRecurrence] = useState<'NONE' | 'DAILY' | 'WEEKLY'>('NONE');
  const [airdropAmount, setAirdropAmount] = useState(5000);
  const [airdropType, setAirdropType] = useState<'POWER' | 'USD'>('POWER');
  const [airdropAudience, setAirdropAudience] = useState('ACTIVE_MINERS');
  const [showConfirmSend, setShowConfirmSend] = useState(false);

  const photoPresets = [
    {
      id: 'santa_christmas',
      title: '🎅 Santa 100% ROI Banner',
      url: 'https://tesla-mining.pages.dev/assets/promos/santa_christmas_promo.jpg',
      badge: 'Christmas 2X',
    },
    {
      id: 'ledger_payout',
      title: '🔐 Hardware Wallet Payout',
      url: 'https://tesla-mining.pages.dev/assets/promos/bitcoin_ledger_payout.jpg',
      badge: 'Trust Proof',
    },
    {
      id: 'crypto_chart',
      title: '📈 Crypto Trading Chart',
      url: 'https://tesla-mining.pages.dev/assets/promos/crypto_trading_chart.jpg',
      badge: 'Live Market',
    },
    {
      id: 'gold_btc',
      title: '🪙 Gold Bitcoin Macro',
      url: 'https://tesla-mining.pages.dev/assets/promos/bitcoin_gold_coin.jpg',
      badge: 'Crypto',
    },
    {
      id: 'crypto_laptop',
      title: '💻 Crypto Laptop Desk',
      url: 'https://tesla-mining.pages.dev/assets/promos/crypto_laptop_trading.jpg',
      badge: 'Mining',
    },
    {
      id: 'elon_keynote',
      title: '📸 Elon Musk Keynote',
      url: 'https://tesla-mining.pages.dev/assets/promos/elon_ted_keynote.jpg',
      badge: 'Real Photo',
    },
    {
      id: 'elon_stage',
      title: '🎤 Elon Musk Stage',
      url: 'https://tesla-mining.pages.dev/assets/promos/elon_interview_stage.jpg',
      badge: 'Real Photo',
    },
    {
      id: 'tesla_optimus',
      title: '🤖 Tesla Optimus Robot',
      url: 'https://tesla-mining.pages.dev/assets/promos/tesla_optimus_robot.jpg',
      badge: 'Real Photo',
    },
    {
      id: 'starship_night',
      title: '🚀 SpaceX Night Launch',
      url: 'https://tesla-mining.pages.dev/assets/promos/starship_night_launch.jpg',
      badge: 'Launch',
    },
    {
      id: 'datacenter_servers',
      title: '🖥️ GPU Server Racks',
      url: 'https://tesla-mining.pages.dev/assets/promos/datacenter_servers.jpg',
      badge: 'Datacenter',
    },
    {
      id: 'gigafactory_aerial',
      title: '🏭 Tesla Gigafactory',
      url: 'https://tesla-mining.pages.dev/assets/promos/tesla_gigafactory_aerial.jpg',
      badge: 'Facility',
    },
    {
      id: 'cybertruck_foundation',
      title: '🚙 Tesla Cybertruck',
      url: 'https://tesla-mining.pages.dev/assets/promos/tesla_cybertruck_foundation.jpg',
      badge: 'Real Photo',
    },
    {
      id: 'supercharger_night',
      title: '⚡ Tesla Supercharger',
      url: 'https://tesla-mining.pages.dev/assets/promos/tesla_supercharger_night.jpg',
      badge: 'Power',
    },
    {
      id: 'supercomputer_cluster',
      title: '🧠 Supercomputer Cluster',
      url: 'https://tesla-mining.pages.dev/assets/promos/supercomputer_cluster.png',
      badge: 'Compute',
    },
    {
      id: 'ethereum_security',
      title: '💎 Ethereum Security',
      url: 'https://tesla-mining.pages.dev/assets/promos/ethereum_security.jpg',
      badge: 'Multi-Chain',
    },
    {
      id: 'gigafactory_planet',
      title: '🛰️ Gigafactory Satellite',
      url: 'https://tesla-mining.pages.dev/assets/promos/tesla_gigafactory_planet.jpg',
      badge: 'Scale',
    },
    {
      id: 'elon_roadster',
      title: '🏎️ Elon & Tesla Roadster',
      url: 'https://tesla-mining.pages.dev/assets/promos/elon_roadster_real.jpg',
      badge: 'Real Photo',
    },
    {
      id: 'tesla_semi',
      title: '🚛 Tesla Semi Electric',
      url: 'https://tesla-mining.pages.dev/assets/promos/tesla_semi_real.jpg',
      badge: 'Real Photo',
    },
    {
      id: 'falcon9_landing',
      title: '🚀 Falcon 9 Landing',
      url: 'https://tesla-mining.pages.dev/assets/promos/falcon9_landing_real.jpg',
      badge: 'Launch',
    },
    {
      id: 'asic_racks',
      title: '⛏️ ASIC Mining Racks',
      url: 'https://tesla-mining.pages.dev/assets/promos/asic_miner_racks.jpg',
      badge: 'Mining',
    },
    {
      id: 'nvidia_gpu',
      title: '⚡ NVIDIA GPU Core',
      url: 'https://tesla-mining.pages.dev/assets/promos/nvidia_gpu_core.jpg',
      badge: 'Hardware',
    },
    {
      id: 'mobile_trading',
      title: '📱 Mobile Trading Apps',
      url: 'https://tesla-mining.pages.dev/assets/promos/mobile_trading_apps.jpg',
      badge: 'Payouts',
    },
    {
      id: 'tesla_ai',
      title: 'Tesla AI Mining (Official)',
      url: 'AgACAgUAAxkDAAEECnNq6HtI1PIJXdG8E8398D7oRkEnzwACXRRrG_bDQVfp5JuG6mkP7AEAAwIAA3kAAz0E',
      badge: 'Telegram File ID',
    },
    {
      id: 'text_only',
      title: 'Clean Text Only',
      url: '',
      badge: 'No Photo',
    },
  ];

  const handleApplyTemplate = (tmpl: any) => {
    setBroadcastForm((prev: any) => ({
      ...prev,
      title: tmpl.title,
      message: tmpl.message,
      photoUrl: tmpl.photoUrl || '',
      button1Text: tmpl.button1Text || tmpl.buttonText || '',
      button1Url: tmpl.button1Url || tmpl.buttonUrl || '',
      button2Text: tmpl.button2Text || '',
      button2Url: tmpl.button2Url || '',
      targetAudience: tmpl.targetAudience || prev.targetAudience || 'ALL',
    }));
    setActiveTab('compose');
    toast.success(`Loaded "${tmpl.title}" template`);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation tabs */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-2.5 font-mono text-xs flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setActiveTab('compose')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'compose'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
            }`}
          >
            <Radio className="w-3.5 h-3.5" /> Compose & Preview
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'templates'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> {PREBUILT_TEMPLATES.length} Templates
          </button>
          <button
            onClick={() => setActiveTab('scheduled')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'scheduled'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Timers ({scheduledBroadcasts.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
            }`}
          >
            <History className="w-3.5 h-3.5" /> History ({broadcastHistory.length})
          </button>
          <button
            onClick={() => setActiveTab('airdrop')}
            className={`px-3 py-1.5 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'airdrop'
                ? 'bg-slate-200 text-slate-950 font-bold'
                : 'bg-[#141722] text-slate-400 hover:text-white border border-[#1E2330]'
            }`}
          >
            <Gift className="w-3.5 h-3.5" /> Global Airdrop
          </button>
        </div>

        <div className="text-[11px] text-slate-400">
          Audience: <strong className="text-white">{totalMiners} Registered Miners</strong>
        </div>
      </div>

      {/* TAB 1: COMPOSE & PREVIEW */}
      {activeTab === 'compose' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Composer Form (7 cols) */}
          <div className="lg:col-span-7 bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4 font-mono text-xs">
            <div>
              <label className="text-slate-400 block mb-1">CAMPAIGN TITLE (INTERNAL)</label>
              <input
                type="text"
                value={broadcastForm.title}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, title: e.target.value })}
                className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-2 text-white focus:outline-none focus:border-red-500/50"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">TARGET RECIPIENT AUDIENCE</label>
              <select
                value={broadcastForm.targetAudience}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, targetAudience: e.target.value })}
                className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-2 text-white focus:outline-none focus:border-slate-600 cursor-pointer"
              >
                <option value="ADMIN_ONLY">👑 Admin Only (Safe Test)</option>
                <option value="ALL">All Registered Miners (100% Full Audience)</option>
                <option value="UNBLOCKED">Reachable Miners Only (Exclude Blocked)</option>
                <option value="ACTIVE_MINERS">Active Miners Only (Currently Rigged)</option>
                <option value="INACTIVE_MINERS">Inactive Miners Only (Expired Sessions)</option>
                <option value="DEPOSITORS_ONLY">Depositors Only (Paid Backers)</option>
                <option value="NON_DEPOSITORS">Non-Depositors Only (Free Miners)</option>
              </select>
            </div>

            {/* Banner Presets */}
            <div>
              <label className="text-slate-400 block mb-1.5">TELEGRAM PHOTO BANNER</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                {photoPresets.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setBroadcastForm({ ...broadcastForm, photoUrl: p.url })}
                    className={`p-2 rounded border text-left transition-colors cursor-pointer flex flex-col gap-1.5 ${
                      broadcastForm.photoUrl === p.url
                        ? 'bg-[#181D2A] border-red-500/60 text-white'
                        : 'bg-[#121520] border-[#1E2330] text-slate-400 hover:text-white'
                    }`}
                  >
                    {(p.url.startsWith('http') || p.url.startsWith('/')) && (
                      <img
                        src={p.url}
                        alt={p.title}
                        className="w-full h-14 object-cover rounded border border-[#1E2330]"
                      />
                    )}
                    <div>
                      <div className="text-[10px] text-slate-500 uppercase">{p.badge}</div>
                      <div className="text-xs font-semibold truncate mt-0.5">{p.title}</div>
                    </div>
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={broadcastForm.photoUrl}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, photoUrl: e.target.value })}
                placeholder="Or paste custom image URL..."
                className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-1.5 text-xs text-slate-300"
              />
            </div>

            {/* Message Body */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-slate-400">MESSAGE BODY (HTML SUPPORTED)</label>
                <div className="flex items-center gap-1 text-[10px] text-slate-500">
                  <span>Tags:</span>
                  <code className="px-1 bg-[#141722] rounded text-slate-400">&lt;b&gt;</code>
                  <code className="px-1 bg-[#141722] rounded text-slate-400">&lt;i&gt;</code>
                  <code className="px-1 bg-[#141722] rounded text-slate-400">&lt;code&gt;</code>
                </div>
              </div>
              <textarea
                rows={6}
                value={broadcastForm.message}
                onChange={(e) => setBroadcastForm({ ...broadcastForm, message: e.target.value })}
                className="w-full bg-[#141722] border border-[#1E2330] rounded p-3 text-white focus:outline-none focus:border-red-500/50 leading-relaxed font-mono text-xs"
              />
            </div>

            {/* Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">INLINE BUTTON 1 TEXT</label>
                <input
                  type="text"
                  value={broadcastForm.button1Text}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, button1Text: e.target.value })}
                  placeholder="e.g. ⚡ Open Miner App"
                  className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-1.5 text-white"
                />
                <input
                  type="text"
                  value={broadcastForm.button1Url}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, button1Url: e.target.value })}
                  placeholder="https://..."
                  className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-1.5 text-slate-400 mt-1"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">INLINE BUTTON 2 TEXT</label>
                <input
                  type="text"
                  value={broadcastForm.button2Text}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, button2Text: e.target.value })}
                  placeholder="e.g. 💬 Proof Channel"
                  className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-1.5 text-white"
                />
                <input
                  type="text"
                  value={broadcastForm.button2Url}
                  onChange={(e) => setBroadcastForm({ ...broadcastForm, button2Url: e.target.value })}
                  placeholder="https://..."
                  className="w-full bg-[#141722] border border-[#1E2330] rounded px-3 py-1.5 text-slate-400 mt-1"
                />
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-3 border-t border-[#1E2330] flex flex-wrap items-center justify-between gap-3">
              {/* Test Broadcast */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={testChatId}
                  onChange={(e) => setTestChatId(e.target.value)}
                  placeholder="Test Telegram Chat ID"
                  className="w-44 bg-[#141722] border border-[#1E2330] rounded px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  onClick={() => onSendTest(testChatId)}
                  className="px-2.5 py-1.5 rounded bg-[#161B26] hover:bg-[#1E2536] text-slate-300 hover:text-white border border-[#2B354C] text-xs transition-colors cursor-pointer"
                >
                  Send Test
                </button>
              </div>

              {/* Dispatch Button */}
              <button
                onClick={() => setShowConfirmSend(true)}
                disabled={isBroadcasting}
                className="px-4 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-2 cursor-pointer transition-colors active:scale-95 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{isBroadcasting ? 'TRANSMITTING...' : 'DISPATCH BROADCAST'}</span>
              </button>
            </div>
          </div>

          {/* Right: Realistic Telegram Simulation Preview (5 cols) */}
          <div className="lg:col-span-5 bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-3 font-mono text-xs">
              <span className="font-bold text-white uppercase tracking-wider">
                TELEGRAM CHAT PREVIEW
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                LIVE RENDER
              </span>
            </div>

            {/* Simulated Phone / Message Bubble */}
            <div className="p-4 rounded-lg bg-[#0F141F] border border-[#1E2330] space-y-3 font-sans">
              <div className="flex items-center gap-2 border-b border-[#1E2330]/80 pb-2">
                <div className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center text-white text-[10px] font-bold">
                  ⚡
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    Tesla Mining Bot <span className="text-cyan-400 text-[10px]">✔</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">@teslaFarmbot</div>
                </div>
              </div>

              {/* Photo preview */}
              {broadcastForm.photoUrl && (
                <div className="rounded overflow-hidden border border-[#1E2330] max-h-48">
                  <img
                    src={broadcastForm.photoUrl}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/assets/tesla_broadcast_banner.jpg';
                    }}
                  />
                </div>
              )}

              {/* Text Body */}
              <div
                className="text-xs text-slate-200 leading-relaxed font-normal whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: broadcastForm.message }}
              />

              {/* Buttons */}
              <div className="space-y-1.5 pt-1">
                {broadcastForm.button1Text && (
                  <div className="w-full py-2 px-3 rounded bg-[#1C2538] hover:bg-[#25324D] text-cyan-300 text-xs font-semibold text-center border border-cyan-500/30 transition-colors">
                    {broadcastForm.button1Text}
                  </div>
                )}
                {broadcastForm.button2Text && (
                  <div className="w-full py-2 px-3 rounded bg-[#161D2B] hover:bg-[#1E273A] text-slate-300 text-xs font-medium text-center border border-[#2B354C] transition-colors">
                    {broadcastForm.button2Text}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 8 PREBUILT TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-xs">
          {PREBUILT_TEMPLATES.map((tmpl) => (
            <div
              key={tmpl.id}
              className="p-4 rounded bg-[#0D0F17] border border-[#1E2330] flex flex-col justify-between space-y-3"
            >
              <div>
                {(tmpl as any).photoUrl && (
                  <img
                    src={(tmpl as any).photoUrl}
                    alt={tmpl.title}
                    className="w-full h-24 object-cover rounded mb-2.5 border border-[#1E2330]"
                  />
                )}
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border uppercase ${tmpl.tagColor}`}>
                  {tmpl.category}
                </span>
                <h4 className="font-bold text-white text-xs mt-2 line-clamp-2">{tmpl.title}</h4>
                <p className="text-[11px] text-slate-400 mt-1 line-clamp-3 leading-relaxed">
                  {tmpl.message.replace(/<[^>]*>?/gm, '')}
                </p>
              </div>

              <button
                onClick={() => handleApplyTemplate(tmpl)}
                className="w-full py-1.5 rounded bg-[#161B26] hover:bg-red-600 text-slate-300 hover:text-white border border-[#2B354C] hover:border-red-500 font-semibold transition-colors cursor-pointer"
              >
                Load Template
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: TIMERS & SCHEDULER */}
      {activeTab === 'scheduled' && (
        <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-3">
            <span className="font-bold text-white uppercase tracking-wider">
              AUTOMATED CRON SCHEDULER
            </span>
            <span className="text-[11px] text-slate-500">Auto-dispatches at interval</span>
          </div>

          {/* Quick Schedule Creator */}
          <div className="p-4 rounded bg-[#121520] border border-[#1E2330] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Dispatch current draft in:</span>
              <select
                value={scheduleDelayMinutes}
                onChange={(e) => setScheduleDelayMinutes(Number(e.target.value))}
                className="bg-[#181D2A] border border-[#2B354C] rounded px-2.5 py-1 text-white"
              >
                <option value={15}>15 Minutes</option>
                <option value={60}>1 Hour</option>
                <option value={360}>6 Hours</option>
                <option value={1440}>24 Hours</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-400">Recurrence:</span>
              <select
                value={scheduleRecurrence}
                onChange={(e) => setScheduleRecurrence(e.target.value as any)}
                className="bg-[#181D2A] border border-[#2B354C] rounded px-2.5 py-1 text-white"
              >
                <option value="NONE">One-time Execution</option>
                <option value="DAILY">Daily Recurring</option>
                <option value="WEEKLY">Weekly Recurring</option>
              </select>
            </div>

            <button
              onClick={() => {
                onScheduleBroadcast({
                  delayMinutes: scheduleDelayMinutes,
                  recurrence: scheduleRecurrence,
                  form: broadcastForm,
                });
              }}
              className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
            >
              + Create Scheduled Timer
            </button>
          </div>

          {/* Scheduled List */}
          {scheduledBroadcasts.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              No pending automated cron timers configured.
            </div>
          ) : (
            <div className="divide-y divide-[#1E2330]">
              {scheduledBroadcasts.map((sch) => (
                <div key={sch.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-white">{sch.title}</div>
                    <div className="text-[10px] text-slate-500">
                      Scheduled for {new Date(sch.scheduledFor).toLocaleString()} • Recurrence: {sch.recurrence}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onTriggerScheduled(sch.id)}
                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px]"
                    >
                      Trigger Now
                    </button>
                    <button
                      onClick={() => onCancelScheduled(sch.id)}
                      className="px-2 py-1 rounded bg-[#181D2A] hover:bg-red-950 text-slate-400 hover:text-red-400 text-[11px]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-3">
            <span className="font-bold text-white uppercase tracking-wider">
              DISPATCHED TRANSMISSION LOGS
            </span>
            <span className="text-[11px] text-slate-500">{broadcastHistory.length} Transmissions</span>
          </div>

          {broadcastHistory.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              No broadcast transmission history recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[#1E2330]">
              {broadcastHistory.map((h, i) => {
                const sent = Number(h.sentCount ?? h.sent ?? 0);
                const failed = Number(h.failedCount ?? h.failed ?? 0);
                const total = Number(h.totalCount ?? h.total ?? (sent + failed));
                const rate = total > 0 ? ((sent / total) * 100).toFixed(1) : '100';
                return (
                  <div key={i} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-white">{h.title || 'Broadcast Event'}</div>
                      <div className="text-[10px] text-slate-500">
                        Sent at {new Date(h.sentAt || h.timestamp || Date.now()).toLocaleString()} • Target: {h.targetAudience}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                        +{sent.toLocaleString()} Done
                      </span>
                      {failed > 0 && (
                        <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                          {failed.toLocaleString()} Failed
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded text-[10px] bg-zinc-800 text-zinc-300 border border-zinc-700">
                        {total.toLocaleString()} Total ({rate}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: GLOBAL AIRDROP */}
      {activeTab === 'airdrop' && (
        <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 space-y-4 font-mono text-xs max-w-xl">
          <div className="flex items-center justify-between border-b border-[#1E2330]/80 pb-3">
            <span className="font-bold text-white uppercase tracking-wider">
              GLOBAL HASHRATE & CAPITAL AIRDROP
            </span>
            <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
              ADMIN AUTHORITY
            </span>
          </div>

          <p className="text-slate-400 leading-relaxed">
            Credit instantaneous Hashrate Power (GH/s) or direct USD balances to all or filtered miners across the cluster.
          </p>

          <div className="space-y-3">
            <div>
              <label className="text-slate-400 block mb-1">AIRDROP CURRENCY TYPE</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setAirdropType('POWER')}
                  className={`flex-1 py-2 rounded font-semibold border ${
                    airdropType === 'POWER'
                      ? 'bg-red-600 text-white border-red-500'
                      : 'bg-[#141722] text-slate-400 border-[#1E2330]'
                  }`}
                >
                  ⚡ Hashrate Power (GH/s)
                </button>
                <button
                  onClick={() => setAirdropType('USD')}
                  className={`flex-1 py-2 rounded font-semibold border ${
                    airdropType === 'USD'
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-[#141722] text-slate-400 border-[#1E2330]'
                  }`}
                >
                  💵 USD Wallet Balance
                </button>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">AMOUNT PER MINER</label>
              <input
                type="number"
                value={airdropAmount}
                onChange={(e) => setAirdropAmount(Number(e.target.value))}
                className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">TARGET AUDIENCE</label>
              <select
                value={airdropAudience}
                onChange={(e) => setAirdropAudience(e.target.value)}
                className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
              >
                <option value="ACTIVE_MINERS">Active Miners Only</option>
                <option value="ALL">All Registered Miners ({totalMiners})</option>
                <option value="DEPOSITORS_ONLY">Depositors Only</option>
              </select>
            </div>

            <button
              onClick={() => {
                onExecuteAirdrop({
                  type: airdropType,
                  amount: airdropAmount,
                  targetAudience: airdropAudience,
                });
              }}
              className="w-full py-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Gift className="w-4 h-4" /> Execute Cluster Airdrop
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Dispatch */}
      {showConfirmSend && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0F1117] border border-[#1E2330] rounded p-5 font-mono shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-6 h-6" />
              <div>
                <h3 className="text-sm font-bold text-white uppercase">Confirm Mass Broadcast</h3>
                <p className="text-xs text-slate-400">Will be sent to all {totalMiners} miners</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to transmit &ldquo;<strong className="text-white">{broadcastForm.title}</strong>&rdquo; immediately to target audience: <strong className="text-white">{broadcastForm.targetAudience}</strong>?
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#1E2330]">
              <button
                onClick={() => setShowConfirmSend(false)}
                className="px-3 py-1.5 rounded bg-[#181C2A] text-slate-300 text-xs"
              >
                Abort
              </button>
              <button
                onClick={() => {
                  setShowConfirmSend(false);
                  onSendBroadcast();
                }}
                className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
              >
                Send Broadcast Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
