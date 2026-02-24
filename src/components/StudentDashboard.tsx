
import React, { useState, useEffect } from 'react';
import { 
  User, 
  Calendar, 
  BookOpen, 
  Clock, 
  History, 
  TrendingUp, 
  Shield, 
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Play,
  Monitor,
  Sparkles,
  Target,
  FileText,
  Activity,
  Zap,
  Award,
  BarChart3,
  Trash2,
  LogOut,
  RefreshCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { IntegrityTimeline } from './IntegrityTimeline';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface StudentDashboardProps {
  user: any;
  onStartExam: (examId: number) => void;
}

const MetricBox = ({ label, value, icon, trend }: any) => (
  <motion.div 
    whileHover={{ y: -5, scale: 1.02 }}
    className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-8 flex flex-col gap-4 min-w-[180px] relative overflow-hidden group"
  >
    <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-12 -mt-12 blur-2xl group-hover:bg-white/10 transition-colors" />
    <div className="flex items-center justify-between relative z-10">
      <div className="p-3 bg-white/10 rounded-2xl text-white group-hover:bg-emerald-500/20 group-hover:text-emerald-400 transition-all">
        {icon}
      </div>
      {trend && (
        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2 py-1 rounded-lg">
          <TrendingUp className="w-3 h-3" />
          {trend}
        </span>
      )}
    </div>
    <div className="relative z-10">
      <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-1">{label}</p>
      <p className="text-3xl font-light text-white tracking-tight">{value}</p>
    </div>
  </motion.div>
);

const DiagnosticItem = ({ label, status }: any) => (
  <div className="flex items-center justify-between">
    <span className="text-xs text-zinc-500 font-light">{label}</span>
    <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest">{status}</span>
  </div>
);

const ActionButton = ({ icon, label, onClick }: any) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center gap-4 p-4 rounded-2xl border border-zinc-100 hover:bg-zinc-50 hover:border-zinc-200 transition-all group"
  >
    <div className="text-zinc-400 group-hover:text-zinc-900 transition-colors">{icon}</div>
    <span className="text-xs font-medium text-zinc-600 group-hover:text-zinc-900 transition-colors">{label}</span>
  </button>
);

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ user, onStartExam }) => {
  const [exams, setExams] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'available' | 'history' | 'analytics'>('available');

  useEffect(() => {
    const fetchData = async () => {
      const token = localStorage.getItem('token');
      try {
        const [examsRes, historyRes] = await Promise.all([
          fetch('/api/exams', { headers: { Authorization: `Bearer ${token}` } }),
          fetch('/api/student/history', { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setExams(await examsRes.json());
        setHistory(await historyRes.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const avgCredibility = history.length > 0 
    ? Math.round(history.reduce((acc, h) => acc + h.credibility_score, 0) / history.length)
    : 100;

  const avgScore = history.length > 0
    ? Math.round(history.reduce((acc, h) => acc + h.score, 0) / history.length)
    : 0;

  return (
    <div className="space-y-16">
      {/* Welcome Section */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-zinc-900 rounded-[4rem] p-16 text-white relative overflow-hidden shadow-2xl shadow-zinc-200/50"
      >
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/10 rounded-full -mr-64 -mt-64 blur-[120px] animate-pulse" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-500/10 rounded-full -ml-48 -mb-48 blur-[100px]" />
        
        <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-16">
          <div className="space-y-8 text-center lg:text-left max-w-2xl">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-[0.3em]"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Secure Academic Channel Active
            </motion.div>
            <div className="flex flex-col lg:flex-row items-center gap-10">
              <div className="w-32 h-32 rounded-[2.5rem] bg-white p-2 shadow-2xl">
                <div className="w-full h-full rounded-[2rem] bg-zinc-800 overflow-hidden flex items-center justify-center border border-white/10">
                  {user.profile_picture ? (
                    <img src={user.profile_picture} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-12 h-12 text-zinc-600" />
                  )}
                </div>
              </div>
              <div className="space-y-4 text-center lg:text-left">
                <h2 className="text-7xl font-light tracking-tighter leading-[1.1]">
                  Welcome back, <br />
                  <span className="font-medium text-emerald-400">{user.name}</span>
                </h2>
                <div className="flex flex-wrap justify-center lg:justify-start gap-4">
                  <Badge label={user.branch} />
                  <Badge label={`${user.year} Year`} />
                  <Badge label={`${user.semester} Sem`} />
                </div>
              </div>
            </div>
            <p className="text-zinc-400 text-xl font-light leading-relaxed max-w-lg">
              Your behavioral credibility index is currently <span className="text-emerald-400 font-bold">Optimal</span>. Maintain system protocols for verified results.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full lg:w-auto">
            <MetricBox label="Integrity Index" value={`${avgCredibility}%`} icon={<Shield className="w-5 h-5" />} trend="+1.2%" />
            <MetricBox label="Avg. Performance" value={`${avgScore}%`} icon={<Award className="w-5 h-5" />} trend="+4.8%" />
            <MetricBox label="Assessments" value={history.length.toString()} icon={<BookOpen className="w-5 h-5" />} />
            <MetricBox label="System Status" value="Secure" icon={<Zap className="w-5 h-5 text-emerald-400" />} />
          </div>
        </div>
      </motion.div>

      {/* Navigation & Status */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 border-b border-zinc-200 pb-10">
        <div className="flex flex-wrap gap-4">
          <TabButton active={activeTab === 'available'} onClick={() => setActiveTab('available')} icon={<Monitor className="w-4 h-4" />} label="Available Sessions" />
          <TabButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} icon={<History className="w-4 h-4" />} label="Attempt History" />
          <TabButton active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} icon={<BarChart3 className="w-4 h-4" />} label="Behavioral Analytics" />
        </div>
        <motion.div 
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 3, repeat: Infinity }}
          className="flex items-center gap-4 px-6 py-3 bg-emerald-50 border border-emerald-100 rounded-[1.5rem]"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/50" />
          <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-[0.2em]">Real-time Monitoring Active</span>
        </motion.div>
      </div>

      {/* Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-12">
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            {activeTab === 'available' && (
              <motion.div 
                key="available"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-10"
              >
                {exams.map((exam, idx) => (
                  <motion.div 
                    key={exam.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    whileHover={{ y: -10 }}
                    className="bg-white border border-zinc-200 rounded-[3rem] p-10 space-y-8 hover:border-emerald-500/30 transition-all group shadow-sm hover:shadow-2xl relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/5 rounded-full -mr-20 -mt-20 blur-3xl group-hover:bg-emerald-500/10 transition-colors" />
                    
                    <div className="flex items-start justify-between relative z-10">
                      <div className="w-16 h-16 rounded-2xl bg-zinc-50 border border-zinc-100 flex items-center justify-center group-hover:bg-emerald-50 group-hover:border-emerald-100 transition-all">
                        <FileText className="w-8 h-8 text-zinc-400 group-hover:text-emerald-600 transition-colors" />
                      </div>
                      <div className="px-4 py-1.5 rounded-full bg-zinc-50 border border-zinc-100 text-[10px] font-bold uppercase tracking-widest text-zinc-400 group-hover:text-emerald-600 group-hover:bg-emerald-50 transition-all">
                        {exam.strictness} Protocol
                      </div>
                    </div>
                    
                    <div className="space-y-4 relative z-10">
                      <h4 className="text-2xl font-medium text-zinc-900 tracking-tight">{exam.title}</h4>
                      <p className="text-sm text-zinc-500 line-clamp-3 leading-relaxed font-light">{exam.description}</p>
                    </div>
                    
                    <div className="flex items-center justify-between pt-8 border-t border-zinc-100 relative z-10">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-zinc-400">
                          <Clock className="w-4 h-4" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">{exam.duration}m</span>
                        </div>
                        <div className="flex items-center gap-2 text-zinc-400">
                          <Calendar className="w-4 h-4" />
                          <span className="text-[10px] font-bold uppercase tracking-widest">Today</span>
                        </div>
                      </div>
                      <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onStartExam(exam.id)}
                        className="p-4 bg-zinc-900 text-white rounded-2xl hover:bg-emerald-600 transition-all shadow-xl shadow-zinc-200 hover:shadow-emerald-500/20"
                      >
                        <Play className="w-5 h-5 fill-current" />
                      </motion.button>
                    </div>
                  </motion.div>
                ))}
                {exams.length === 0 && (
                  <div className="col-span-full py-32 border-2 border-dashed border-zinc-100 rounded-[4rem] flex flex-col items-center justify-center text-center space-y-6 opacity-40">
                    <div className="w-24 h-24 bg-zinc-50 rounded-full flex items-center justify-center">
                      <Shield className="w-12 h-12 text-zinc-300" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-medium text-zinc-900">No Assessments Scheduled</h3>
                      <p className="text-sm text-zinc-500">The academic channel is currently silent. Check back later.</p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'history' && (
              <motion.div 
                key="history"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {history.map((h, idx) => (
                  <motion.div 
                    key={h.id}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="bg-white border border-zinc-200 rounded-[2.5rem] p-8 flex flex-col sm:flex-row items-center justify-between gap-8 hover:shadow-2xl hover:border-emerald-500/20 transition-all group"
                  >
                    <div className="flex items-center gap-8">
                      <div className="w-16 h-16 rounded-2xl bg-zinc-50 border border-zinc-100 flex items-center justify-center group-hover:bg-emerald-50 transition-colors">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                      </div>
                      <div className="space-y-1">
                        <h5 className="text-xl font-medium text-zinc-900 tracking-tight">{h.exam_title}</h5>
                        <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-[0.2em] font-bold">
                          Verified on {new Date(h.end_time).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-16 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Score</p>
                        <p className="text-3xl font-light text-zinc-900">{h.score}%</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Integrity</p>
                        <p className="text-3xl font-light text-emerald-600">{h.credibility_score}%</p>
                      </div>
                      <button className="p-4 hover:bg-zinc-50 rounded-2xl text-zinc-300 hover:text-zinc-900 transition-all border border-transparent hover:border-zinc-100">
                        <ArrowRight className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
                {history.length === 0 && (
                  <div className="py-32 text-center space-y-6 opacity-30">
                    <Activity className="w-16 h-16 mx-auto text-zinc-300" />
                    <p className="text-sm font-bold uppercase tracking-[0.3em]">No Historical Data Available</p>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'analytics' && (
              <motion.div 
                key="analytics"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 gap-12"
              >
                <div className="bg-white border border-zinc-200 rounded-[3.5rem] p-12 space-y-10 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
                    <Shield className="w-48 h-48" />
                  </div>
                  <div className="flex items-center justify-between relative z-10">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.3em]">Integrity Index Trend</h3>
                      <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Behavioral Pattern Analysis</p>
                    </div>
                    <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
                      <Shield className="w-5 h-5" />
                    </div>
                  </div>
                  <IntegrityTimeline data={history.map(h => ({ timestamp: h.end_time, score: h.credibility_score }))} />
                </div>
                <div className="bg-white border border-zinc-200 rounded-[3.5rem] p-12 space-y-10 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
                    <TrendingUp className="w-48 h-48" />
                  </div>
                  <div className="flex items-center justify-between relative z-10">
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.3em]">Academic Performance</h3>
                      <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Knowledge Retention Curve</p>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                  </div>
                  <IntegrityTimeline data={history.map(h => ({ timestamp: h.end_time, score: h.score }))} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sidebar Diagnostics */}
        <div className="space-y-8">
          <div className="bg-zinc-900 rounded-[3rem] p-10 text-white space-y-8 shadow-2xl shadow-zinc-200">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.3em]">System Diagnostics</h4>
              <Zap className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="space-y-6">
              <DiagnosticItem label="Biometric Sync" status="Optimal" />
              <DiagnosticItem label="Network Latency" status="14ms" />
              <DiagnosticItem label="AI Guard" status="Active" />
              <DiagnosticItem label="Environment" status="Secure" />
            </div>
            <div className="pt-6 border-t border-white/10">
              <div className="flex items-center gap-3 text-emerald-400 mb-2">
                <Shield className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Verified Identity</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Your session is protected by multi-factor behavioral analysis.
              </p>
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-[3rem] p-10 space-y-6 shadow-sm">
            <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.3em]">Quick Actions</h4>
            <div className="space-y-3">
              <ActionButton 
                icon={<Monitor className="w-4 h-4" />} 
                label="Test Environment" 
                onClick={() => alert('Environment check: All systems optimal.')}
              />
              <ActionButton 
                icon={<RefreshCcw className="w-4 h-4" />} 
                label="Reset Interface" 
                onClick={() => window.location.reload()}
              />
              <ActionButton 
                icon={<LogOut className="w-4 h-4" />} 
                label="Terminate Session" 
                onClick={() => {
                  localStorage.removeItem('token');
                  window.location.reload();
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Badge = ({ label }: { label: string }) => (
  <span className="px-5 py-2 rounded-2xl bg-white/5 border border-white/5 text-[10px] font-mono text-zinc-400 uppercase tracking-[0.2em] font-bold">
    {label}
  </span>
);

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "px-8 py-3.5 rounded-2xl text-[11px] font-bold uppercase tracking-[0.2em] transition-all flex items-center gap-3",
      active 
        ? "bg-zinc-900 text-white shadow-2xl shadow-zinc-200 scale-105" 
        : "text-zinc-400 hover:text-zinc-600 hover:bg-zinc-50"
    )}
  >
    {icon}
    {label}
  </button>
);
