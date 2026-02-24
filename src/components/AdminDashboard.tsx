
import React from 'react';
import { 
  Shield, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  User, 
  Activity, 
  Zap, 
  Target,
  ArrowRight,
  Monitor,
  Wifi,
  WifiOff,
  Save
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { IntegrityTimeline } from './IntegrityTimeline';

interface AdminDashboardProps {
  sessions: any[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ sessions }) => {
  const activeCount = sessions.filter(s => s.isOnline).length;
  const highRiskCount = sessions.filter(s => s.score < 70).length;

  return (
    <div className="space-y-12">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard label="Live Sessions" value={activeCount} icon={<Monitor className="w-5 h-5" />} color="emerald" />
        <StatCard label="High Risk" value={highRiskCount} icon={<AlertCircle className="w-5 h-5" />} color="rose" />
        <StatCard label="Avg. Integrity" value="94%" icon={<Shield className="w-5 h-5" />} color="blue" />
        <StatCard label="System Load" value="Normal" icon={<Zap className="w-5 h-5" />} color="zinc" />
      </div>

      {/* Live Feed */}
      <div className="bg-white/40 backdrop-blur-xl border border-zinc-200/50 rounded-[3.5rem] overflow-hidden shadow-sm">
        <div className="px-10 py-8 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/50" />
            <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.3em]">Real-time Intelligence Feed</h3>
          </div>
          <div className="flex items-center gap-3 px-4 py-2 bg-zinc-100 rounded-xl">
            <Activity className="w-4 h-4 text-zinc-400" />
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{sessions.length} Active Channels</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-zinc-50/50">
                <th className="px-10 py-6 text-left text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Student Identity</th>
                <th className="px-10 py-6 text-left text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Live Status</th>
                <th className="px-10 py-6 text-left text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Integrity Index</th>
                <th className="px-10 py-6 text-left text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Timeline</th>
                <th className="px-10 py-6 text-right text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              <AnimatePresence mode="popLayout">
                {sessions.map((session, index) => (
                  <motion.tr 
                    key={session.socketId || session.id || index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="hover:bg-zinc-50/50 transition-all group"
                  >
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-5">
                        <div className="w-14 h-14 rounded-2xl bg-zinc-100 flex items-center justify-center text-xs font-bold text-zinc-500 group-hover:bg-white transition-colors shadow-sm">
                          {session.studentName?.slice(0, 2) || '??'}
                        </div>
                        <div className="space-y-1">
                          <p className="text-lg font-medium text-zinc-900 tracking-tight">{session.studentName}</p>
                          <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">ID: {session.studentId?.toString().slice(0, 8) || 'N/A'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <div className="flex items-center gap-3">
                        {session.isOnline ? (
                          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100">
                            <Wifi className="w-3 h-3 text-emerald-500" />
                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Online</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-100 border border-zinc-200">
                            <WifiOff className="w-3 h-3 text-zinc-400" />
                            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Offline</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between w-32">
                          <span className={cn(
                            "text-xl font-light",
                            session.score >= 90 ? "text-emerald-600" :
                            session.score >= 70 ? "text-blue-600" : "text-rose-600"
                          )}>
                            {session.score}%
                          </span>
                          {(session.violations?.length || 0) > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 text-[8px] font-bold">
                              {session.violations.length} EVENTS
                            </span>
                          )}
                        </div>
                        <div className="w-32 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${session.score}%` }}
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              session.score >= 90 ? "bg-emerald-500" :
                              session.score >= 70 ? "bg-blue-500" : "bg-rose-500"
                            )}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-10 py-8">
                      <div className="w-48">
                        <IntegrityTimeline data={(() => {
                          let currentScore = 100;
                          const timeline = [{ timestamp: Date.now() - 10000, score: 100 }];
                          (session.violations || []).forEach((v: any) => {
                            currentScore = Math.max(0, currentScore - (v.riskScore || 0));
                            timeline.push({ timestamp: v.timestamp, score: currentScore });
                          });
                          return timeline;
                        })()} />
                      </div>
                    </td>
                    <td className="px-10 py-8 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button className="p-3 hover:bg-zinc-100 rounded-xl text-zinc-400 hover:text-zinc-900 transition-all">
                          <Save className="w-4 h-4" />
                        </button>
                        <button className="p-3 hover:bg-zinc-900 hover:text-white rounded-xl text-zinc-400 transition-all">
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
              {sessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-32 text-center opacity-30">
                    <Monitor className="w-16 h-16 mx-auto mb-6 text-zinc-200" />
                    <p className="text-sm font-bold uppercase tracking-[0.3em]">No Active Monitoring Sessions</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Protocols */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-zinc-900 rounded-[3rem] p-12 text-white relative overflow-hidden shadow-2xl shadow-zinc-200">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full -mr-32 -mt-32 blur-[80px]" />
          <div className="relative z-10 space-y-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/10 rounded-2xl">
                <Shield className="w-6 h-6 text-emerald-400" />
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-medium tracking-tight">Active Security Protocols</h4>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Multi-layered Behavioral Analysis</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <RuleItem icon={<Monitor className="w-4 h-4" />} label="Window Focus" status="Active" />
              <RuleItem icon={<Zap className="w-4 h-4" />} label="Idle Detection" status="Active" />
              <RuleItem icon={<Activity className="w-4 h-4" />} label="Pattern Matching" status="Active" />
              <RuleItem icon={<Shield className="w-4 h-4" />} label="Full-screen Lock" status="Active" />
            </div>
          </div>
        </div>
        
        <div className="bg-white border border-zinc-200 rounded-[3rem] p-12 space-y-8 shadow-sm">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.2em]">System Health</h4>
            <Zap className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="space-y-6">
            <HealthMetric label="Socket Latency" value="12ms" status="Optimal" />
            <HealthMetric label="AI Engine" value="Ready" status="Optimal" />
            <HealthMetric label="Database" value="Synced" status="Optimal" />
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, icon, color }: any) => (
  <motion.div 
    whileHover={{ y: -5 }}
    className="bg-white border border-zinc-200 rounded-[2.5rem] p-8 space-y-4 shadow-sm hover:shadow-xl transition-all"
  >
    <div className={cn(
      "w-12 h-12 rounded-2xl flex items-center justify-center",
      color === 'emerald' ? "bg-emerald-50 text-emerald-600" :
      color === 'rose' ? "bg-rose-50 text-rose-600" :
      color === 'blue' ? "bg-blue-50 text-blue-600" : "bg-zinc-50 text-zinc-600"
    )}>
      {icon}
    </div>
    <div>
      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-3xl font-light text-zinc-900 tracking-tight">{value}</p>
    </div>
  </motion.div>
);

const RuleItem = ({ icon, label, status }: any) => (
  <div className="flex items-center justify-between p-5 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
    <div className="flex items-center gap-4">
      <div className="text-emerald-400">{icon}</div>
      <span className="text-sm font-light">{label}</span>
    </div>
    <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">{status}</span>
  </div>
);

const HealthMetric = ({ label, value, status }: any) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <span className="text-xs text-zinc-500 font-light">{label}</span>
      <span className="text-[8px] font-bold text-emerald-600 uppercase tracking-widest">{status}</span>
    </div>
    <div className="flex items-center justify-between">
      <span className="text-lg font-medium text-zinc-900">{value}</span>
      <div className="w-12 h-1 bg-emerald-100 rounded-full overflow-hidden">
        <div className="w-full h-full bg-emerald-500" />
      </div>
    </div>
  </div>
);

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
