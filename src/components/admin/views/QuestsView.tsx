import React, { useState } from 'react';
import {
  Award,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  Zap,
  CheckCircle,
  Users,
  Flame,
} from 'lucide-react';
import { QuestTask } from '../AdminTypes';

interface QuestsViewProps {
  tasks: QuestTask[];
  onSaveTask: (task: any) => void;
  onDeleteTask: (taskId: string) => void;
}

export const QuestsView: React.FC<QuestsViewProps> = ({
  tasks,
  onSaveTask,
  onDeleteTask,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<QuestTask | null>(null);
  const [formData, setFormData] = useState({
    id: '',
    title: '',
    category: 'promoter',
    rewardPower: 1000,
    target: 1.0,
    current: 0,
    icon: 'megaphone',
    link: '',
  });

  const handleOpenCreate = () => {
    setEditingTask(null);
    setFormData({
      id: `task_${Date.now()}`,
      title: '',
      category: 'promoter',
      rewardPower: 1000,
      target: 1.0,
      current: 0,
      icon: 'megaphone',
      link: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (t: QuestTask) => {
    setEditingTask(t);
    setFormData({
      id: t.id,
      title: t.title,
      category: t.category || 'promoter',
      rewardPower: t.rewardPower || 1000,
      target: t.target || 1.0,
      current: t.current || 0,
      icon: t.icon || 'megaphone',
      link: t.link || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveTask(formData);
    setModalOpen(false);
  };

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Top Banner */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-white uppercase text-sm tracking-wide">
              COMMUNITY QUESTS & BOUNTY CAMPAIGNS
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Reward miners with bonus hashrate for social actions and referral milestones
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-3.5 py-2 rounded bg-red-600 hover:bg-red-500 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" /> + Create New Bounty
        </button>
      </div>

      {/* Task Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tasks.map((t) => (
          <div
            key={t.id}
            className="p-4 rounded bg-[#0D0F17] border border-[#1E2330] flex flex-col justify-between space-y-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#141722] text-slate-300 border border-[#1E2330] uppercase">
                  {t.category || 'CAMPAIGN'}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  +{t.rewardPower.toLocaleString()} GH/s
                </span>
              </div>

              <h4 className="font-bold text-white text-xs mt-3">{t.title}</h4>
              {t.link && (
                <a
                  href={t.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 mt-1 truncate"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span className="truncate">{t.link}</span>
                </a>
              )}

              {/* Progress */}
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Completion Milestone</span>
                  <span>
                    {t.current || 0} / {t.target || 1}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#181C28] rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full"
                    style={{
                      width: `${Math.min(100, Math.max(5, ((t.current || 0) / (t.target || 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E2330]">
              <button
                onClick={() => handleOpenEdit(t)}
                className="px-2.5 py-1 rounded bg-[#141722] hover:bg-[#1E2332] text-slate-300 hover:text-white border border-[#1E2330] text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Edit className="w-3 h-3" /> Edit
              </button>
              <button
                onClick={() => onDeleteTask(t.id)}
                className="p-1 rounded bg-[#141722] hover:bg-red-950/40 text-slate-400 hover:text-red-400 border border-[#1E2330] transition-colors cursor-pointer"
                title="Delete Quest"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Quest Editor Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md bg-[#0F1117] border border-[#1E2330] rounded p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#1E2330] pb-2.5">
              <span className="font-bold text-white uppercase tracking-wider text-xs">
                {editingTask ? 'Edit Bounty Campaign' : 'Create New Bounty'}
              </span>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">BOUNTY TITLE</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Follow on Twitter & Retweet"
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">REWARD POWER (GH/s)</label>
                <input
                  type="number"
                  required
                  value={formData.rewardPower}
                  onChange={(e) => setFormData({ ...formData, rewardPower: parseInt(e.target.value) || 0 })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white font-bold"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">CATEGORY</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white cursor-pointer"
                >
                  <option value="promoter">⭐ Promoter Tab (Live Channel / Any Link)</option>
                  <option value="follow">Follow Telegram Channel (Promoter Tab)</option>
                  <option value="social">Social Media (Twitter/Telegram/YouTube)</option>
                  <option value="referral">Referral Milestone</option>
                  <option value="deposit">Deposit Achievement</option>
                  <option value="other">General Task</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">DESTINATION LINK (OPTIONAL)</label>
                <input
                  type="text"
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  placeholder="https://t.me/... or https://x.com/..."
                  className="w-full bg-[#141722] border border-[#1E2330] rounded p-2 text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2330]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3 py-1.5 rounded bg-[#181C2A] text-slate-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-xs"
              >
                Save Bounty
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
