import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Search,
  Download,
  AlertTriangle,
  Lock,
  Key,
  UserX,
  Clock,
  Database,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { AuditLogItem } from '../AdminTypes';
import { adminApi } from '../../../services/api';
import toast from 'react-hot-toast';

interface SecurityViewProps {
  auditLogs: AuditLogItem[];
  onToggleMaintenance: () => void;
  maintenanceActive: boolean;
  onRefresh: () => void;
}

export const SecurityView: React.FC<SecurityViewProps> = ({
  auditLogs,
  onToggleMaintenance,
  maintenanceActive,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('ALL');

  const filteredLogs = auditLogs.filter((log) => {
    const text = `${log.action} ${log.details} ${log.adminUser}`.toLowerCase();
    const matchesSearch = !search || text.includes(search.toLowerCase());
    return matchesSearch;
  });

  const handleDownloadBackup = () => {
    try {
      const url = adminApi.exportDatabaseUrl();
      const a = document.createElement('a');
      a.href = url;
      a.download = `tesla_mining_database_${Date.now()}.json`;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success('Database snapshot export triggered');
    } catch {
      toast.error('Export failed');
    }
  };

  return (
    <div className="space-y-4 font-mono text-xs">
      {/* Top Security Banner */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-400" />
            <h3 className="font-bold text-white uppercase text-sm tracking-wide">
              IMMUTABLE SECURITY AUDIT & ACCESS LEDGER
            </h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Full audit log of all administrative actions, credentials, and network integrity events
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadBackup}
            className="px-3 py-2 rounded bg-[#141722] hover:bg-[#1A1F2E] text-slate-200 border border-[#1E2330] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" /> Export JSON DB Backup
          </button>
          <button
            onClick={onToggleMaintenance}
            className={`px-3 py-2 rounded font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              maintenanceActive
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            {maintenanceActive ? <Lock className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
            <span>{maintenanceActive ? 'MAINTENANCE ENGAGED' : 'EMERGENCY LOCK'}</span>
          </button>
        </div>
      </div>

      {/* Security Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">TOTAL AUDIT EVENTS RECORDED</span>
          <div className="text-base font-bold text-white mt-1">{auditLogs.length} Events</div>
          <span className="text-[10px] text-emerald-400">Tamper-evident logs</span>
        </div>

        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">CURRENT ACCESS LEVEL</span>
          <div className="text-base font-bold text-cyan-400 mt-1">SuperAdmin (Master)</div>
          <span className="text-[10px] text-slate-500">Bearer token authenticated</span>
        </div>

        <div className="p-3.5 rounded bg-[#0D0F17] border border-[#1E2330]">
          <span className="text-slate-400 text-[10px]">ANTI-SYBIL DEFENSE ENGINE</span>
          <div className="text-base font-bold text-emerald-400 mt-1">Active (Heuristic)</div>
          <span className="text-[10px] text-slate-500">Flags $0 deposit + withdraw</span>
        </div>
      </div>

      {/* Log Search */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded p-4 flex items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit trail by action, details, admin username..."
            className="w-full bg-[#141722] border border-[#1E2330] rounded pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-red-500/50"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-[#0D0F17] border border-[#1E2330] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-[#121520] text-slate-400 uppercase text-[10px] tracking-wider border-b border-[#1E2330]">
              <tr>
                <th className="py-3 px-4">TIMESTAMP</th>
                <th className="py-3 px-3">ACTION EVENT</th>
                <th className="py-3 px-3">EVENT DETAILS</th>
                <th className="py-3 px-3">ADMIN ACTOR</th>
                <th className="py-3 px-4 text-right">SEVERITY</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2330]/60">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-slate-500">
                    No security events logged matching search criteria.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-[#121622] transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap text-slate-400">
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Just now'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#141722] text-slate-300 border border-[#1E2330]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-200">
                      {log.details}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-400">
                      {log.adminUser || 'SuperAdmin'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-slate-800 text-slate-400 border border-slate-700">
                        {log.severity || 'INFO'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
