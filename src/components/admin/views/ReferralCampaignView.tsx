import React, { useState, useEffect, useCallback } from 'react';
import {
  Flame,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Users,
  Wallet,
  Sliders,
  BarChart3,
  Download,
  Search,
  Eye,
  Plus,
  Trash2,
  Save,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../services/api';

type SubTab = 'overview' | 'payouts' | 'referrals' | 'config' | 'fraud';

export const ReferralCampaignView: React.FC<{ initialSubTab?: SubTab }> = ({ initialSubTab = 'overview' }) => {
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);
  const [loading, setLoading] = useState(false);

  // Overview & Analytics
  const [overview, setOverview] = useState<any>(null);

  // Payouts
  const [payouts, setPayouts] = useState<any[]>([]);
  const [payoutsTotal, setPayoutsTotal] = useState(0);
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('ALL');
  const [payoutSearch, setPayoutSearch] = useState('');
  const [payoutPage, setPayoutPage] = useState(1);
  const [selectedPayout, setSelectedPayout] = useState<any>(null);
  const [actionTxHash, setActionTxHash] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [auditReport, setAuditReport] = useState<any>(null);
  const [isAuditing, setIsAuditing] = useState(false);

  const handleAuditReferrer = async (referrerId: string) => {
    try {
      setIsAuditing(true);
      const res = await adminApi.auditReferralCampaignUser(referrerId);
      if (res?.success) {
        setAuditReport(res);
      } else {
        toast.error('Audit failed');
      }
    } catch {
      toast.error('Audit failed');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleRejectAndBan = async (payout: any) => {
    try {
      await adminApi.actionReferralCampaignPayout({
        payoutId: payout.id,
        action: 'REJECT',
        adminNote: actionNote.trim() || 'Rejected & banned: Referral farm detected',
      });
      await adminApi.banUser(String(payout.referrerId), 'Referral Rush farming detected');
      toast.success(`Rejected payout & banned ${payout.referrerId}!`);
      setSelectedPayout(null);
      setAuditReport(null);
      loadPayouts();
      loadOverview();
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Reject & ban failed');
    }
  };

  // Referrals
  const [referrals, setReferrals] = useState<any[]>([]);
  const [referralsTotal, setReferralsTotal] = useState(0);
  const [refStatusFilter, setRefStatusFilter] = useState('ALL');
  const [refSearch, setRefSearch] = useState('');
  const [refPage, setRefPage] = useState(1);
  const [selectedReferral, setSelectedReferral] = useState<any>(null);

  // Config & Milestones
  const [configForm, setConfigForm] = useState<any>(null);
  const [newMsTarget, setNewMsTarget] = useState('');
  const [newMsReward, setNewMsReward] = useState('');
  const [newMsTitle, setNewMsTitle] = useState('');
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [editMsReward, setEditMsReward] = useState('');

  // Fraud
  const [fraudList, setFraudList] = useState<any[]>([]);
  const [fraudFilter, setFraudFilter] = useState('ALL');

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getReferralCampaignOverview();
      setOverview(data);
      if (data?.campaign) {
        setConfigForm({ ...data.campaign });
      }
    } catch (e) {
      toast.error('Failed to load Referral Campaign overview');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPayouts = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getReferralCampaignPayouts({
        status: payoutStatusFilter,
        search: payoutSearch,
        page: payoutPage,
        limit: 20,
      });
      setPayouts(data.items || []);
      setPayoutsTotal(data.total || 0);
    } catch (e) {
      toast.error('Failed to load payout requests');
    } finally {
      setLoading(false);
    }
  }, [payoutStatusFilter, payoutSearch, payoutPage]);

  const loadReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getReferralCampaignReferrals({
        status: refStatusFilter,
        search: refSearch,
        page: refPage,
        limit: 20,
      });
      setReferrals(data.items || []);
      setReferralsTotal(data.total || 0);
    } catch (e) {
      toast.error('Failed to load referral verification list');
    } finally {
      setLoading(false);
    }
  }, [refStatusFilter, refSearch, refPage]);

  const loadFraud = useCallback(async () => {
    try {
      setLoading(true);
      const data = await adminApi.getReferralCampaignFraud({ status: fraudFilter, page: 1, limit: 50 });
      setFraudList(data.items || []);
    } catch (e) {
      toast.error('Failed to load fraud monitoring alerts');
    } finally {
      setLoading(false);
    }
  }, [fraudFilter]);

  useEffect(() => {
    if (subTab === 'overview' || subTab === 'config') loadOverview();
    if (subTab === 'payouts') loadPayouts();
    if (subTab === 'referrals') loadReferrals();
    if (subTab === 'fraud') loadFraud();
  }, [subTab, loadOverview, loadPayouts, loadReferrals, loadFraud]);

  const handlePayoutAction = async (payoutId: string, action: 'APPROVE' | 'REJECT' | 'MARK_PAID') => {
    try {
      const res = await adminApi.actionReferralCampaignPayout({
        payoutId,
        action,
        adminNote: actionNote.trim(),
        txHash: actionTxHash.trim(),
      });
      if (res?.success) {
        toast.success(`Payout ${action === 'MARK_PAID' ? 'marked as Paid' : action.toLowerCase() + 'd'}!`);
        setSelectedPayout(null);
        setActionTxHash('');
        setActionNote('');
        loadPayouts();
        loadOverview();
      } else {
        toast.error(res?.error || 'Action failed');
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Action failed');
    }
  };

  const handleOverrideReferral = async (referralId: string, status: 'VALID' | 'REJECTED') => {
    try {
      const reason = status === 'REJECTED' ? window.prompt('Rejection reason (optional):', 'Rejected by Admin') || 'Rejected by Admin' : '';
      const res = await adminApi.overrideReferralCampaignReferral({ referralId, status, reason });
      if (res?.success) {
        toast.success(`Referral marked as ${status}`);
        setSelectedReferral(null);
        loadReferrals();
        loadOverview();
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Failed to update referral');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configForm) return;
    try {
      const res = await adminApi.updateReferralCampaignConfig({
        name: configForm.name,
        tagline: configForm.tagline,
        description: configForm.description,
        enabled: Boolean(configForm.enabled),
        claimsPaused: Boolean(configForm.claimsPaused),
        minQualifyingTasks: Number(configForm.minQualifyingTasks) || 3,
        minAccountAgeMinutes: Number(configForm.minAccountAgeMinutes) || 0,
        maxRewardPerUserGram: Number(configForm.maxRewardPerUserGram) || 500,
        autoRejectRiskThreshold: Number(configForm.autoRejectRiskThreshold) || 85,
        startsAt: configForm.startsAt ? Number(configForm.startsAt) : Date.now(),
        endsAt: configForm.endsAt ? Number(configForm.endsAt) : null,
      });
      if (res?.success) {
        toast.success('Campaign configuration saved!');
        loadOverview();
      }
    } catch (e) {
      toast.error('Failed to save configuration');
    }
  };

  const handleAddMilestone = async () => {
    const targetReferrals = Number(newMsTarget);
    const rewardGram = Number(newMsReward);
    if (!targetReferrals || !rewardGram) {
      toast.error('Enter valid target referrals and GRAM reward');
      return;
    }
    try {
      const res = await adminApi.manageReferralCampaignMilestone({
        action: 'ADD',
        milestone: { targetReferrals, rewardGram, title: newMsTitle.trim() || `${targetReferrals} Friends` },
      });
      if (res?.success) {
        toast.success('Milestone added!');
        setNewMsTarget('');
        setNewMsReward('');
        setNewMsTitle('');
        loadOverview();
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.error || 'Failed to add milestone');
    }
  };

  const handleUpdateMilestoneReward = async (ms: any) => {
    const reward = Number(editMsReward);
    if (!reward || reward <= 0) return toast.error('Invalid reward amount');
    try {
      const res = await adminApi.manageReferralCampaignMilestone({
        action: 'UPDATE',
        milestone: { id: ms.id, rewardGram: reward },
      });
      if (res?.success) {
        toast.success('Milestone reward updated!');
        setEditingMilestoneId(null);
        loadOverview();
      }
    } catch (e) {
      toast.error('Failed to update milestone');
    }
  };

  const handleDeleteMilestone = async (id: string) => {
    if (!window.confirm('Delete this milestone?')) return;
    try {
      const res = await adminApi.manageReferralCampaignMilestone({ action: 'DELETE', milestone: { id } });
      if (res?.success) {
        toast.success('Milestone deleted');
        loadOverview();
      }
    } catch (e) {
      toast.error('Failed to delete milestone');
    }
  };

  const handleResolveFraud = async (reviewId: string, status: 'CLEARED' | 'CONFIRMED_FRAUD') => {
    try {
      const res = await adminApi.resolveReferralCampaignFraud({ reviewId, status });
      if (res?.success) {
        toast.success(`Fraud alert marked ${status}`);
        loadFraud();
        loadOverview();
      }
    } catch (e) {
      toast.error('Failed to resolve alert');
    }
  };

  const metrics = overview?.metrics || {};
  const analytics = overview?.analytics || {};
  const milestones = overview?.milestones || [];

  return (
    <div className="space-y-5">
      {/* Sub-navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#10131C] border border-zinc-800 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'overview', label: 'A. Overview & Analytics', icon: BarChart3 },
            { id: 'payouts', label: `B. Payout Requests (${metrics.pendingPayoutRequestsCount || 0})`, icon: Wallet },
            { id: 'referrals', label: 'C. Referral Verification', icon: Users },
            { id: 'config', label: 'D. Campaign Config', icon: Sliders },
            { id: 'fraud', label: `E. Fraud & Security (${metrics.openFraudAlerts || 0})`, icon: ShieldAlert },
          ].map((t) => {
            const Icon = t.icon;
            const active = subTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id as SubTab)}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-400 text-black font-black shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <a
            href={adminApi.exportReferralCampaignCsvUrl()}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-500/25"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
          <button
            onClick={() => {
              if (subTab === 'overview' || subTab === 'config') loadOverview();
              if (subTab === 'payouts') loadPayouts();
              if (subTab === 'referrals') loadReferrals();
              if (subTab === 'fraud') loadFraud();
            }}
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* TAB A: OVERVIEW & ANALYTICS */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Participants', val: metrics.participants || 0, color: 'text-white' },
              { label: 'Total Joined', val: metrics.totalJoined || 0, color: 'text-sky-400' },
              { label: 'Valid Referrals', val: metrics.totalValid || 0, color: 'text-emerald-400' },
              { label: 'Pending Referrals', val: metrics.totalPending || 0, color: 'text-amber-400' },
              { label: 'Rejected Referrals', val: metrics.totalRejected || 0, color: 'text-red-400' },
              { label: 'Conversion Rate', val: `${metrics.conversionRate || 0}%`, color: 'text-cyan-300' },
              { label: 'Pending Payouts', val: metrics.pendingPayoutRequestsCount || 0, color: 'text-orange-400' },
              { label: 'Claimed (GRAM)', val: Number(metrics.totalRewardsClaimedGram || 0).toFixed(2), color: 'text-purple-300' },
              { label: 'Paid (GRAM)', val: Number(metrics.totalRewardsPaidGram || 0).toFixed(2), color: 'text-emerald-300' },
              { label: 'Pending Liability', val: `${Number(metrics.pendingPayoutLiabilitiesGram || 0).toFixed(2)} GRAM`, color: 'text-amber-300' },
            ].map((k) => (
              <div key={k.label} className="bg-[#10131C] border border-zinc-800 rounded-2xl p-3.5">
                <div className="text-[10px] uppercase font-bold text-zinc-400">{k.label}</div>
                <div className={`text-xl font-black mt-1 ${k.color}`}>{k.val}</div>
              </div>
            ))}
          </div>

          {/* Analytics Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Task Completion Breakdown & Growth */}
            <div className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-400" /> Promoter Task Funnel &amp; Growth
              </h3>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="bg-zinc-900/80 rounded-xl p-2.5 border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">0 Tasks</div>
                  <div className="text-lg font-black text-slate-300">{analytics.taskDistribution?.zero || 0}</div>
                </div>
                <div className="bg-zinc-900/80 rounded-xl p-2.5 border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">1 Task</div>
                  <div className="text-lg font-black text-amber-300">{analytics.taskDistribution?.one || 0}</div>
                </div>
                <div className="bg-zinc-900/80 rounded-xl p-2.5 border border-zinc-800">
                  <div className="text-[10px] text-zinc-400">2 Tasks</div>
                  <div className="text-lg font-black text-cyan-300">{analytics.taskDistribution?.two || 0}</div>
                </div>
                <div className="bg-zinc-900/80 rounded-xl p-2.5 border border-emerald-500/30">
                  <div className="text-[10px] text-emerald-300">3+ Tasks</div>
                  <div className="text-lg font-black text-emerald-400">{analytics.taskDistribution?.threePlus || 0}</div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                <div className="bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">Avg Qualify Time</div>
                  <div className="font-black text-white">{metrics.avgQualificationMinutes || 0} min</div>
                </div>
                <div className="bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">24h Growth</div>
                  <div className="font-black text-emerald-400">+{metrics.dailyGrowth || 0}</div>
                </div>
                <div className="bg-zinc-900/60 p-2.5 rounded-xl border border-zinc-800">
                  <div className="text-zinc-400 text-[10px]">7d Growth</div>
                  <div className="font-black text-sky-400">+{metrics.weeklyGrowth || 0}</div>
                </div>
              </div>
            </div>

            {/* Top Performing Participants */}
            <div className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-black text-white">🏆 Top Campaign Participants</h3>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {(analytics.topParticipants || []).length === 0 ? (
                  <div className="text-xs text-zinc-500 py-6 text-center">No campaign participants yet.</div>
                ) : (
                  analytics.topParticipants.map((p: any, idx: number) => (
                    <div key={p.referrerId} className="flex items-center justify-between bg-zinc-900/70 px-3 py-2 rounded-xl text-xs border border-zinc-800">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-amber-400">#{idx + 1}</span>
                        <span className="font-bold text-white">{p.username}</span>
                        <span className="text-zinc-500 font-mono text-[10px]">({p.referrerId})</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-emerald-400 font-black">{p.validCount} valid</span>
                        <span className="text-zinc-400">{p.totalJoined} total</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB B: PAYOUT REQUESTS */}
      {subTab === 'payouts' && (
        <div className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {['ALL', 'PENDING_REVIEW', 'APPROVED', 'PAID', 'REJECTED'].map((st) => (
                <button
                  key={st}
                  onClick={() => { setPayoutStatusFilter(st); setPayoutPage(1); }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    payoutStatusFilter === st ? 'bg-amber-400 text-black' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {st.replace('_', ' ')}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <input
                type="text"
                value={payoutSearch}
                onChange={(e) => setPayoutSearch(e.target.value)}
                placeholder="Search ID, user, wallet..."
                className="bg-transparent text-xs text-white outline-none w-48"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                  <th className="py-2 px-2">Request ID</th>
                  <th className="py-2 px-2">User</th>
                  <th className="py-2 px-2">Milestone</th>
                  <th className="py-2 px-2">Valid Refs</th>
                  <th className="py-2 px-2">Reward</th>
                  <th className="py-2 px-2">Method</th>
                  <th className="py-2 px-2">Wallet</th>
                  <th className="py-2 px-2">Submitted</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {payouts.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-zinc-500">
                      No payout requests found.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-900/40">
                      <td className="py-2.5 px-2 font-mono text-[10px] text-zinc-300">{p.id.slice(0, 14)}...</td>
                      <td className="py-2.5 px-2">
                        <div className="font-bold text-white">{p.username}</div>
                        <div className="text-[10px] text-zinc-500 font-mono">{p.userId}</div>
                      </td>
                      <td className="py-2.5 px-2 font-bold text-amber-300">{p.milestoneTarget} Refs</td>
                      <td className="py-2.5 px-2 font-bold text-emerald-400">{p.validReferralsCount}</td>
                      <td className="py-2.5 px-2 font-black text-white">{Number(p.rewardGram).toFixed(2)} GRAM</td>
                      <td className="py-2.5 px-2 text-[11px]">{p.payoutMethod}</td>
                      <td className="py-2.5 px-2 font-mono text-[10px] text-cyan-300 max-w-[140px] truncate">{p.walletAddress}</td>
                      <td className="py-2.5 px-2 text-[10px] text-zinc-400">{new Date(p.submittedAt).toLocaleString()}</td>
                      <td className="py-2.5 px-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          p.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-300' :
                          p.status === 'APPROVED' ? 'bg-cyan-500/20 text-cyan-300' :
                          p.status === 'REJECTED' ? 'bg-red-500/20 text-red-300' :
                          'bg-amber-500/20 text-amber-300'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-1">
                          {p.status === 'PENDING_REVIEW' && (
                            <>
                              <button
                                onClick={() => handlePayoutAction(p.id, 'APPROVE')}
                                className="px-2 py-1 rounded bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-[10px] font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handlePayoutAction(p.id, 'REJECT')}
                                className="px-2 py-1 rounded bg-red-500/20 text-red-300 hover:bg-red-500/30 text-[10px] font-bold cursor-pointer"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {(p.status === 'APPROVED' || p.status === 'PENDING_REVIEW') && (
                            <button
                              onClick={() => setSelectedPayout(p)}
                              className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 text-[10px] font-bold cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                          <button
                            onClick={() => handleAuditReferrer(String(p.referrerId))}
                            disabled={isAuditing}
                            className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-[10px] font-bold cursor-pointer"
                            title="Check for Fake / Farm Referrals"
                          >
                            Audit
                          </button>
                          <button
                            onClick={() => setSelectedPayout(p)}
                            className="p-1 rounded bg-zinc-800 text-zinc-300 hover:text-white cursor-pointer"
                            title="View Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {payoutsTotal > 20 && (
            <div className="flex items-center justify-between pt-2 text-xs text-zinc-400">
              <span>Page {payoutPage} of {Math.ceil(payoutsTotal / 20)} ({payoutsTotal} total)</span>
              <div className="flex gap-2">
                <button
                  disabled={payoutPage <= 1}
                  onClick={() => setPayoutPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded bg-zinc-900 border border-zinc-700 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  disabled={payoutPage * 20 >= payoutsTotal}
                  onClick={() => setPayoutPage(p => p + 1)}
                  className="px-3 py-1 rounded bg-zinc-900 border border-zinc-700 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB C: REFERRAL VERIFICATION */}
      {subTab === 'referrals' && (
        <div className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {['ALL', 'JOINED', 'PENDING', 'QUALIFIED', 'VALID', 'REJECTED'].map((st) => (
                <button
                  key={st}
                  onClick={() => { setRefStatusFilter(st); setRefPage(1); }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                    refStatusFilter === st ? 'bg-amber-400 text-black' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5">
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <input
                type="text"
                value={refSearch}
                onChange={(e) => setRefSearch(e.target.value)}
                placeholder="Search referrer / referred..."
                className="bg-transparent text-xs text-white outline-none w-48"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                  <th className="py-2 px-2">Referrer</th>
                  <th className="py-2 px-2">Referred User</th>
                  <th className="py-2 px-2">Joined</th>
                  <th className="py-2 px-2">Source</th>
                  <th className="py-2 px-2">Promoter Tasks</th>
                  <th className="py-2 px-2">Risk</th>
                  <th className="py-2 px-2">Status</th>
                  <th className="py-2 px-2">Investigate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {referrals.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-zinc-500">
                      No referrals recorded yet.
                    </td>
                  </tr>
                ) : (
                  referrals.map((r) => (
                    <tr key={r.id} className="hover:bg-zinc-900/40">
                      <td className="py-2.5 px-2">
                        <div className="font-bold text-white">{r.referrerUsername}</div>
                        <div className="text-[10px] text-zinc-500 font-mono">{r.referrerId}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-bold text-cyan-300">{r.referredFullName || r.referredUsername}</div>
                        <div className="text-[10px] text-zinc-500 font-mono">{r.referredId}</div>
                      </td>
                      <td className="py-2.5 px-2 text-[10px] text-zinc-400">{new Date(r.joinedAt).toLocaleString()}</td>
                      <td className="py-2.5 px-2 text-[10px] text-zinc-300">{r.source}</td>
                      <td className="py-2.5 px-2 font-black text-amber-300">{r.completedTasksCount || 0} / 3</td>
                      <td className="py-2.5 px-2">
                        <span className={`font-bold ${r.riskScore >= 60 ? 'text-red-400' : r.riskScore >= 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {r.riskScore || 0}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 font-bold">{r.status}</td>
                      <td className="py-2.5 px-2">
                        <button
                          onClick={() => setSelectedReferral(r)}
                          className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {referralsTotal > 20 && (
            <div className="flex items-center justify-between pt-2 text-xs text-zinc-400">
              <span>Page {refPage} of {Math.ceil(referralsTotal / 20)} ({referralsTotal} total)</span>
              <div className="flex gap-2">
                <button
                  disabled={refPage <= 1}
                  onClick={() => setRefPage(p => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded bg-zinc-900 border border-zinc-700 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  disabled={refPage * 20 >= referralsTotal}
                  onClick={() => setRefPage(p => p + 1)}
                  className="px-3 py-1 rounded bg-zinc-900 border border-zinc-700 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB D: CAMPAIGN CONFIGURATION */}
      {subTab === 'config' && configForm && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleSaveConfig} className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">⚙️ Campaign Rules &amp; Controls</h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center justify-between bg-zinc-900 p-3 rounded-xl border border-zinc-800 cursor-pointer">
                <span className="text-xs font-bold text-white">Campaign Enabled</span>
                <input
                  type="checkbox"
                  checked={Boolean(configForm.enabled)}
                  onChange={(e) => setConfigForm({ ...configForm, enabled: e.target.checked })}
                />
              </label>
              <label className="flex items-center justify-between bg-zinc-900 p-3 rounded-xl border border-zinc-800 cursor-pointer">
                <span className="text-xs font-bold text-amber-300">Pause Claims</span>
                <input
                  type="checkbox"
                  checked={Boolean(configForm.claimsPaused)}
                  onChange={(e) => setConfigForm({ ...configForm, claimsPaused: e.target.checked })}
                />
              </label>
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-zinc-400">Campaign Name</label>
              <input
                type="text"
                value={configForm.name || ''}
                onChange={(e) => setConfigForm({ ...configForm, name: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase font-bold text-zinc-400">Description</label>
              <textarea
                value={configForm.description || ''}
                onChange={(e) => setConfigForm({ ...configForm, description: e.target.value })}
                rows={2}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-400">Min Qualifying Promoter Tasks</label>
                <input
                  type="number"
                  value={configForm.minQualifyingTasks ?? 3}
                  onChange={(e) => setConfigForm({ ...configForm, minQualifyingTasks: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-400">Min Account Age (mins)</label>
                <input
                  type="number"
                  value={configForm.minAccountAgeMinutes ?? 0}
                  onChange={(e) => setConfigForm({ ...configForm, minAccountAgeMinutes: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-400">Max Reward / User (GRAM)</label>
                <input
                  type="number"
                  value={configForm.maxRewardPerUserGram ?? 500}
                  onChange={(e) => setConfigForm({ ...configForm, maxRewardPerUserGram: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-zinc-400">Auto-Reject Risk Threshold</label>
                <input
                  type="number"
                  value={configForm.autoRejectRiskThreshold ?? 85}
                  onChange={(e) => setConfigForm({ ...configForm, autoRejectRiskThreshold: Number(e.target.value) })}
                  className="w-full mt-1 px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Configuration
            </button>
          </form>

          {/* Milestone Editor */}
          <div className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-white">🏆 Milestones &amp; Rewards (GRAM)</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                placeholder="Refs"
                value={newMsTarget}
                onChange={(e) => setNewMsTarget(e.target.value)}
                className="w-20 px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
              <input
                type="number"
                step="0.01"
                placeholder="GRAM"
                value={newMsReward}
                onChange={(e) => setNewMsReward(e.target.value)}
                className="w-24 px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Title"
                value={newMsTitle}
                onChange={(e) => setNewMsTitle(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddMilestone}
                className="px-3 py-2 rounded-xl bg-emerald-500 text-black font-black text-xs flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-1.5">
              {milestones.map((ms: any) => (
                <div key={ms.id} className="flex items-center justify-between bg-zinc-900/70 px-3 py-2 rounded-xl border border-zinc-800 text-xs">
                  <div>
                    <span className="font-black text-white">{ms.targetReferrals} Refs</span>
                    <span className="text-zinc-400 ml-2">{ms.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {editingMilestoneId === ms.id ? (
                      <>
                        <input
                          type="number"
                          step="0.01"
                          value={editMsReward}
                          onChange={(e) => setEditMsReward(e.target.value)}
                          className="w-20 px-2 py-1 rounded bg-black border border-amber-400 text-xs text-white"
                        />
                        <button
                          onClick={() => handleUpdateMilestoneReward(ms)}
                          className="px-2 py-1 rounded bg-emerald-500 text-black font-bold text-[10px] cursor-pointer"
                        >
                          Save
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingMilestoneId(ms.id);
                          setEditMsReward(String(ms.rewardGram));
                        }}
                        className="font-black text-amber-300 hover:underline cursor-pointer"
                      >
                        {Number(ms.rewardGram).toFixed(2)} GRAM
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteMilestone(ms.id)}
                      className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB E: FRAUD & SECURITY MONITORING */}
      {subTab === 'fraud' && (
        <div className="bg-[#10131C] border border-zinc-800 rounded-2xl p-4 space-y-4">
          <div className="flex items-center gap-2">
            {['ALL', 'OPEN', 'CLEARED', 'CONFIRMED_FRAUD'].map((st) => (
              <button
                key={st}
                onClick={() => setFraudFilter(st)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                  fraudFilter === st ? 'bg-amber-400 text-black' : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {fraudList.length === 0 ? (
              <div className="py-8 text-center text-zinc-500 text-xs">No fraud alerts detected.</div>
            ) : (
              fraudList.map((f) => (
                <div key={f.id} className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                        f.riskScore >= 80 ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'
                      }`}>
                        RISK {f.riskScore}
                      </span>
                      <span className="text-xs font-bold text-white">User: {f.userId}</span>
                      <span className="text-[10px] font-mono text-zinc-400">{f.status}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(f.flags || []).map((flag: string) => (
                        <span key={flag} className="px-1.5 py-0.5 rounded bg-red-950/60 border border-red-500/30 text-[9px] font-mono text-red-300">
                          {flag}
                        </span>
                      ))}
                    </div>
                    <div className="text-[11px] text-zinc-400">{f.details}</div>
                  </div>
                  {f.status === 'OPEN' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleResolveFraud(f.id, 'CLEARED')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold cursor-pointer"
                      >
                        Clear (Legit)
                      </button>
                      <button
                        onClick={() => handleResolveFraud(f.id, 'CONFIRMED_FRAUD')}
                        className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-300 text-xs font-bold cursor-pointer"
                      >
                        Confirm Fraud
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL: PAYOUT DETAILS & ACTION */}
      {selectedPayout && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121622] border border-zinc-700 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-sm font-black text-white">Payout Request Details</h4>
              <button onClick={() => setSelectedPayout(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1.5 bg-zinc-900 p-3 rounded-xl font-mono">
              <div>ID: {selectedPayout.id}</div>
              <div>User: {selectedPayout.username} ({selectedPayout.userId})</div>
              <div>Milestone: {selectedPayout.milestoneTarget} Valid Referrals</div>
              <div className="text-amber-300 font-bold">Reward: {selectedPayout.rewardGram} GRAM</div>
              <div>Method: {selectedPayout.payoutMethod}</div>
              <div className="break-all text-cyan-300">Wallet: {selectedPayout.walletAddress}</div>
              <div>Status: {selectedPayout.status}</div>
            </div>
            <input
              type="text"
              placeholder="Optional Blockchain TX Hash"
              value={actionTxHash}
              onChange={(e) => setActionTxHash(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Optional Admin Note"
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white"
            />
            <div className="flex gap-2">
              {selectedPayout.status === 'PENDING_REVIEW' && (
                <button
                  onClick={() => handlePayoutAction(selectedPayout.id, 'APPROVE')}
                  className="flex-1 py-2 rounded-xl bg-cyan-500 text-black font-black text-xs cursor-pointer"
                >
                  Approve
                </button>
              )}
              {(selectedPayout.status === 'APPROVED' || selectedPayout.status === 'PENDING_REVIEW') && (
                <button
                  onClick={() => handlePayoutAction(selectedPayout.id, 'MARK_PAID')}
                  className="flex-1 py-2 rounded-xl bg-emerald-500 text-black font-black text-xs cursor-pointer"
                >
                  Mark as Paid
                </button>
              )}
              {selectedPayout.status !== 'PAID' && (
                <button
                  onClick={() => handlePayoutAction(selectedPayout.id, 'REJECT')}
                  className="flex-1 py-2 rounded-xl bg-red-500 text-white font-black text-xs cursor-pointer"
                >
                  Reject
                </button>
              )}
              <button
                onClick={() => handleRejectAndBan(selectedPayout)}
                className="flex-1 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-black text-xs cursor-pointer"
              >
                Reject & Ban
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: 1-CLICK REFERRAL FARM AUDIT REPORT */}
      {auditReport && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#121622] border border-zinc-700 rounded-2xl p-5 space-y-3 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">
                Referral Farm Audit: {auditReport.referrer?.username ? `@${auditReport.referrer.username}` : auditReport.referrer?.telegramId}
              </h3>
              <button onClick={() => setAuditReport(null)} className="text-zinc-400 hover:text-white text-xs cursor-pointer">✕</button>
            </div>
            <div className={`px-3 py-2 rounded-xl text-xs font-black border ${
              auditReport.verdict === 'HIGH_RISK_FARM'
                ? 'bg-red-500/15 border-red-500/40 text-red-300'
                : auditReport.verdict === 'VERIFIED_LEGIT'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
            }`}>
              Verdict: {auditReport.verdict} {auditReport.referrer?.isBanned ? '(ALREADY BANNED)' : ''}
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-zinc-900/90 p-2.5 rounded-xl border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Total Refs / Span</div>
                <div className="text-white font-bold">{auditReport.totalRefs} refs in {auditReport.timeSpanMinutes}m</div>
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xl border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Depositors / Active</div>
                <div className="text-white font-bold">{auditReport.depositors} paid • {auditReport.activeMiners} active</div>
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xl border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Unique IPs / Devices</div>
                <div className="text-white font-bold">{auditReport.uniqueIps} IPs • {auditReport.uniqueUserAgents} UAs</div>
              </div>
              <div className="bg-zinc-900/90 p-2.5 rounded-xl border border-zinc-800">
                <div className="text-zinc-400 text-[10px]">Referrer Power / Dep</div>
                <div className="text-white font-bold">{(auditReport.referrer?.power || 0).toLocaleString()} • ${auditReport.referrer?.depositedUsd || 0}</div>
              </div>
            </div>
            {Array.isArray(auditReport.sampleNames) && auditReport.sampleNames.length > 0 && (
              <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-zinc-800 space-y-1">
                <div className="text-[10px] font-bold text-zinc-400 uppercase">Sample Referred Accounts</div>
                {auditReport.sampleNames.map((s: any) => (
                  <div key={s.id} className="flex justify-between text-[11px] text-zinc-200">
                    <span className="truncate pr-2">{s.name} ({s.id})</span>
                    <span className="text-amber-300 font-mono shrink-0">{s.power} GHS • ${s.dep}</span>
                  </div>
                ))}
              </div>
            )}
            {!auditReport.referrer?.isBanned && (
              <button
                onClick={async () => {
                  await adminApi.banUser(String(auditReport.referrer.telegramId), `Referral Rush farm (${auditReport.verdict})`);
                  toast.success(`Banned ${auditReport.referrer.telegramId}`);
                  setAuditReport(null);
                }}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs cursor-pointer"
              >
                Ban This Account Now
              </button>
            )}
          </div>
        </div>
      )}

      {/* MODAL: REFERRAL VERIFICATION INSPECTOR */}
      {selectedReferral && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#121622] border border-zinc-700 rounded-2xl p-5 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h4 className="text-sm font-black text-white">Referral Investigation</h4>
              <button onClick={() => setSelectedReferral(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <XCircle className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1 bg-zinc-900 p-3 rounded-xl">
              <div>Referrer: <strong>{selectedReferral.referrerUsername}</strong> ({selectedReferral.referrerId})</div>
              <div>Referred: <strong>{selectedReferral.referredFullName || selectedReferral.referredUsername}</strong> ({selectedReferral.referredId})</div>
              <div>Joined: {new Date(selectedReferral.joinedAt).toLocaleString()}</div>
              <div>Source: {selectedReferral.source} | IP: {selectedReferral.ipAddress || 'unknown'}</div>
              <div>Status: <strong>{selectedReferral.status}</strong> | Risk Score: <strong>{selectedReferral.riskScore || 0}</strong></div>
              {selectedReferral.rejectionReason && (
                <div className="text-red-400">Rejection Reason: {selectedReferral.rejectionReason}</div>
              )}
            </div>
            <div>
              <div className="text-xs font-bold text-zinc-300 mb-2">
                Completed Promoter Tasks ({(selectedReferral.completedTasks || []).length})
              </div>
              {(selectedReferral.completedTasks || []).length === 0 ? (
                <div className="text-xs text-zinc-500 bg-zinc-900 p-3 rounded-xl">No Promoter tasks completed yet.</div>
              ) : (
                <div className="space-y-1.5">
                  {selectedReferral.completedTasks.map((t: any) => (
                    <div key={t.id} className="bg-zinc-900 p-2.5 rounded-xl border border-zinc-800 text-xs flex justify-between">
                      <div>
                        <div className="font-bold text-emerald-300">{t.taskTitle}</div>
                        <div className="text-[10px] font-mono text-zinc-500">ID: {t.taskId}</div>
                      </div>
                      <div className="text-[10px] text-zinc-400">{new Date(t.completedAt).toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleOverrideReferral(selectedReferral.id, 'VALID')}
                className="flex-1 py-2 rounded-xl bg-emerald-500 text-black font-black text-xs cursor-pointer"
              >
                Approve as VALID
              </button>
              <button
                onClick={() => handleOverrideReferral(selectedReferral.id, 'REJECTED')}
                className="flex-1 py-2 rounded-xl bg-red-500 text-white font-black text-xs cursor-pointer"
              >
                Reject Referral
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
