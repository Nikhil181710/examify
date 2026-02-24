
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Shield, 
  AlertTriangle, 
  Activity, 
  FileText, 
  Maximize, 
  Minimize, 
  Copy, 
  MousePointer2,
  Terminal,
  RefreshCcw,
  CheckCircle2,
  XCircle,
  Clock,
  LayoutDashboard,
  User,
  Info,
  Lock,
  EyeOff,
  Eye,
  Monitor,
  Keyboard,
  MousePointer,
  ShieldCheck,
  LogOut,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { ViolationType, ViolationEvent, CredibilityReport, StudentSession } from './types';
import { GoogleGenAI } from "@google/genai";
import { io, Socket } from 'socket.io-client';
import { Auth } from './components/Auth';
import { StudentDashboard } from './components/StudentDashboard';
import { LecturerDashboard } from './components/LecturerDashboard';
import { ExamEngine } from './components/ExamEngine';
import { IntegrityTimeline } from './components/IntegrityTimeline';
import { ProfileView } from './components/ProfileView';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SEVERITY_COLORS = {
  low: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  medium: 'text-amber-400 bg-amber-400/10 border-amber-400/20',
  high: 'text-rose-400 bg-rose-400/10 border-rose-400/20',
};

const RISK_SCORES = {
  [ViolationType.TAB_SWITCH]: 15,
  [ViolationType.FULLSCREEN_EXIT]: 20,
  [ViolationType.COPY_ATTEMPT]: 25,
  [ViolationType.PASTE_ATTEMPT]: 10,
  [ViolationType.DEVTOOLS_ATTEMPT]: 30,
  [ViolationType.RIGHT_CLICK]: 5,
  [ViolationType.WINDOW_RESIZE]: 5,
  [ViolationType.WINDOW_BLUR]: 10,
  [ViolationType.IDLE_DETECTED]: 10,
  [ViolationType.PRINT_SCREEN]: 20,
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [activeExamId, setActiveExamId] = useState<number | null>(null);
  const [isExamActive, setIsExamActive] = useState(false);
  const [violations, setViolations] = useState<ViolationEvent[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [report, setReport] = useState<CredibilityReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [adminSessions, setAdminSessions] = useState<StudentSession[]>([]);
  const [idleTime, setIdleTime] = useState(0);
  const [showProfile, setShowProfile] = useState(false);
  
  const socketRef = useRef<Socket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchUserProfile = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const res = await fetch('/api/user/profile', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  // Restore session
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      fetchUserProfile();
    }
  }, [fetchUserProfile]);

  // Socket Setup
  useEffect(() => {
    socketRef.current = io();
    
    socketRef.current.on('monitor-update', (sessions: StudentSession[]) => {
      setAdminSessions(sessions);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (user?.role === 'lecturer') {
      socketRef.current?.emit('lecturer-join', user.id);
    }
  }, [user]);

  const addViolation = useCallback((type: ViolationType, details: string) => {
    if (!isExamActive) return;

    const riskScore = RISK_SCORES[type] || 5;
    const severity = riskScore >= 20 ? 'high' : riskScore >= 10 ? 'medium' : 'low';

    const newViolation: ViolationEvent = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      timestamp: Date.now(),
      details,
      severity,
      riskScore,
    };

    setViolations(prev => [...prev, newViolation]);
    socketRef.current?.emit('violation', newViolation);
  }, [isExamActive]);

  // Idle Detection
  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) clearInterval(idleTimerRef.current);
    setIdleTime(0);
    
    if (isExamActive) {
      idleTimerRef.current = setInterval(() => {
        setIdleTime(prev => {
          const next = prev + 1;
          if (next === 120) { // 2 minutes
            addViolation(ViolationType.IDLE_DETECTED, 'Inactivity detected for over 2 minutes');
          }
          return next;
        });
      }, 1000);
    }
  }, [isExamActive, addViolation]);

  // Monitoring Listeners
  useEffect(() => {
    if (!isExamActive) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setViolations(prev => {
          const tabSwitches = prev.filter(v => v.type === ViolationType.TAB_SWITCH).length + 1;
          addViolation(ViolationType.TAB_SWITCH, `User switched tabs or minimized browser (Attempt ${tabSwitches}/2)`);
          
          if (tabSwitches >= 2) {
            // Auto-submit after 2 tab switches
            setTimeout(() => {
              const submitBtn = document.querySelector('button[class*="bg-emerald-600"]') as HTMLButtonElement;
              if (submitBtn) submitBtn.click();
              else {
                // Fallback if button not found
                setIsExamActive(false);
                setActiveExamId(null);
                alert("Exam automatically submitted due to multiple tab switches.");
              }
            }, 500);
          }
          return prev;
        });
      }
    };
    const handleBlur = () => addViolation(ViolationType.WINDOW_BLUR, 'Browser window lost focus');
    const handleResize = () => addViolation(ViolationType.WINDOW_RESIZE, `Window resized to ${window.innerWidth}x${window.innerHeight}`);
    const handleKeyDown = (e: KeyboardEvent) => {
      resetIdleTimer();
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') { e.preventDefault(); addViolation(ViolationType.COPY_ATTEMPT, 'Attempted to copy content'); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') { e.preventDefault(); addViolation(ViolationType.PASTE_ATTEMPT, 'Attempted to paste content'); }
      if (e.key === 'PrintScreen') addViolation(ViolationType.PRINT_SCREEN, 'Print Screen key detected');
      if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C'))) {
        e.preventDefault(); addViolation(ViolationType.DEVTOOLS_ATTEMPT, 'Attempted to open Developer Tools');
      }
    };
    const handleMouseMove = () => resetIdleTimer();
    const handleContextMenu = (e: MouseEvent) => { e.preventDefault(); addViolation(ViolationType.RIGHT_CLICK, 'Right-click menu blocked'); };
    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (!isFull && isExamActive) addViolation(ViolationType.FULLSCREEN_EXIT, 'Exited fullscreen mode');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    resetIdleTimer();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (idleTimerRef.current) clearInterval(idleTimerRef.current);
    };
  }, [isExamActive, addViolation, resetIdleTimer]);

  const startExam = async (examId: number) => {
    try {
      const token = localStorage.getItem('token');
      const examRes = await fetch(`/api/exams/${examId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const examData = await examRes.json();
      
      if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      setActiveExamId(examId);
      setIsExamActive(true);
      setViolations([]);
      setReport(null);
      socketRef.current?.emit('join-exam', { 
        studentId: user.id, 
        studentName: user.name, 
        examId,
        lecturerId: examData.lecturer_id 
      });
    } catch (err) {
      console.error(err);
      setActiveExamId(examId);
      setIsExamActive(true);
      socketRef.current?.emit('join-exam', { studentId: user.id, studentName: user.name, examId });
    }
  };

  const completeExam = async (results: any) => {
    setIsExamActive(false);
    if (document.exitFullscreen && document.fullscreenElement) await document.exitFullscreen();
    
    setIsAnalyzing(true);
    const riskTotal = violations.reduce((acc, v) => acc + (v.riskScore || 0), 0);
    const credibilityScore = Math.max(0, 100 - riskTotal);
    
    try {
      // Notify lecturer of completion
      socketRef.current?.emit('exam-completed', {
        studentId: user.id,
        examId: activeExamId,
        score: results.score,
        credibilityScore
      });

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Analyze exam integrity: Violations: ${JSON.stringify(violations.map(v => ({ type: v.type, details: v.details })))}, Score: ${credibilityScore}/100. Provide 2 sentence summary.`;
      const response = await ai.models.generateContent({ model: "gemini-3-flash-preview", contents: prompt });
      
      const summary = response.text || "Integrity check completed.";
      
      const token = localStorage.getItem('token');
      await fetch(`/api/exams/${activeExamId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ score: results.score, credibility_score: credibilityScore, violations, summary })
      });

      setReport({
        score: credibilityScore,
        status: credibilityScore > 80 ? 'Excellent' : credibilityScore > 60 ? 'Good' : 'Suspicious',
        totalViolations: violations.length,
        summary,
        events: violations,
        focusScore: Math.max(0, 100 - (violations.length * 2)),
        duration: 3600
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
      setActiveExamId(null);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setShowProfile(false);
    setReport(null);
    setIsExamActive(false);
    setActiveExamId(null);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-mesh flex items-center justify-center p-6 relative overflow-hidden font-sans">
        <Auth onLogin={(data) => setUser(data.user)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh text-zinc-900 font-sans selection:bg-emerald-500/30 selection:text-emerald-900 relative overflow-hidden">
      {/* Futuristic Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.05, 0.1, 0.05],
            x: [0, 50, 0],
            y: [0, -50, 0]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-emerald-500 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.05, 0.08, 0.05],
            x: [0, -30, 0],
            y: [0, 40, 0]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500 rounded-full blur-[120px]" 
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-[0.02] pointer-events-none" 
             style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #000 1px, transparent 0)', backgroundSize: '60px 60px' }} />
      </div>

      {!isExamActive && (
        <header className="border-b border-zinc-200/50 bg-white/40 backdrop-blur-2xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-8 h-20 flex items-center justify-between">
            <div className="flex items-center gap-4 cursor-pointer" onClick={() => { setShowProfile(false); setReport(null); }}>
              <motion.div 
                whileHover={{ rotate: 180 }}
                transition={{ duration: 0.5 }}
                className="w-10 h-10 rounded-2xl bg-zinc-900 flex items-center justify-center shadow-lg shadow-zinc-200"
              >
                <Shield className="w-6 h-6 text-white" />
              </motion.div>
              <div>
                <h1 className="text-lg font-bold text-zinc-900 tracking-tight uppercase">Examify</h1>
                <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-[0.2em] font-bold">Intelligence Layer</p>
              </div>
            </div>
            
            <div className="flex items-center gap-8">
              <button 
                onClick={() => setShowProfile(!showProfile)}
                className="flex items-center gap-4 px-4 py-2 rounded-2xl bg-zinc-50 border border-zinc-200 shadow-sm hover:border-emerald-500 transition-all group"
              >
                <div className="w-10 h-10 rounded-xl bg-zinc-200 flex items-center justify-center text-xs font-bold text-zinc-600 uppercase overflow-hidden">
                  {user.profile_picture ? (
                    <img src={user.profile_picture} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    user.name?.slice(0, 2) || '??'
                  )}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-bold text-zinc-900">{user.name}</span>
                  <span className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">{user.role}</span>
                </div>
              </button>
              <button 
                onClick={logout}
                className="p-3 hover:bg-rose-50 rounded-2xl text-zinc-400 hover:text-rose-600 transition-all active:scale-90"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={cn("relative z-10", isExamActive ? "p-8" : "max-w-7xl mx-auto px-8 py-12")}>
        <AnimatePresence mode="wait">
          {showProfile ? (
            <motion.div key="profile" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <div className="mb-8">
                <button 
                  onClick={() => setShowProfile(false)}
                  className="flex items-center gap-2 text-[10px] font-bold text-zinc-400 uppercase tracking-widest hover:text-zinc-900 transition-colors"
                >
                  <RefreshCcw className="rotate-180 w-4 h-4" />
                  Back to Dashboard
                </button>
              </div>
              <ProfileView user={user} onUpdate={fetchUserProfile} />
            </motion.div>
          ) : isExamActive && activeExamId ? (
            <motion.div 
              key="exam"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10"
            >
              <div className="lg:col-span-8">
                <ExamEngine examId={activeExamId} onComplete={completeExam} />
              </div>
              <div className="lg:col-span-4 space-y-8">
                <div className="bg-white/80 backdrop-blur-xl border border-zinc-200 rounded-[2.5rem] flex flex-col h-[700px] shadow-2xl shadow-zinc-200/50">
                  <div className="p-6 border-b border-zinc-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h3 className="text-xs font-bold text-zinc-900 uppercase tracking-widest">Integrity Stream</h3>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-400 font-bold">REAL-TIME</span>
                  </div>
                  <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
                    <AnimatePresence initial={false}>
                      {violations.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center p-12 opacity-20">
                          <ShieldCheck className="w-12 h-12 mb-4 text-zinc-400" />
                          <p className="text-[10px] uppercase font-bold tracking-[0.2em] text-zinc-500">Secure Session Active</p>
                        </div>
                      ) : (
                        violations.map((v) => (
                          <motion.div 
                            key={v.id} 
                            initial={{ opacity: 0, x: 20, scale: 0.95 }} 
                            animate={{ opacity: 1, x: 0, scale: 1 }} 
                            className={cn(
                              "p-4 rounded-2xl border text-[11px] leading-relaxed shadow-sm", 
                              v.severity === 'high' ? 'bg-rose-50 border-rose-100 text-rose-700' : 
                              v.severity === 'medium' ? 'bg-amber-50 border-amber-100 text-amber-700' : 
                              'bg-blue-50 border-blue-100 text-blue-700'
                            )}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-bold uppercase tracking-wider">{v.type.replace('_', ' ')}</span>
                              <span className="opacity-50 font-mono font-bold">{new Date(v.timestamp).toLocaleTimeString([], { hour12: false })}</span>
                            </div>
                            <p className="opacity-80 font-medium">{v.details}</p>
                          </motion.div>
                        ))
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : report ? (
            <motion.div 
              key="report"
              initial={{ opacity: 0, y: 40 }} 
              animate={{ opacity: 1, y: 0 }} 
              className="max-w-4xl mx-auto"
            >
              <div className="bg-white border border-zinc-200 rounded-[3rem] p-16 text-center space-y-12 shadow-2xl shadow-zinc-200/50 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 via-blue-500 to-emerald-500" />
                
                <div className="w-24 h-24 bg-emerald-50 border border-emerald-100 rounded-[2rem] flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10">
                  <ShieldCheck className="w-12 h-12 text-emerald-600" />
                </div>
                
                <div className="space-y-3">
                  <h2 className="text-4xl font-light text-zinc-900 tracking-tight">Assessment Verified</h2>
                  <p className="text-zinc-500 text-sm max-w-md mx-auto leading-relaxed">Your attempt has been analyzed and the integrity score has been calculated based on behavioral patterns.</p>
                </div>
                
                <div className="grid grid-cols-3 gap-12 max-w-2xl mx-auto py-12 border-y border-zinc-100">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Credibility</p>
                    <p className="text-4xl font-light text-emerald-600">{report.score}%</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Violations</p>
                    <p className="text-4xl font-light text-zinc-900">{report.totalViolations}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Status</p>
                    <p className="text-4xl font-light text-zinc-900">{report.status}</p>
                  </div>
                </div>
                
                <div className="p-10 bg-zinc-50 rounded-[2.5rem] text-left space-y-6 border border-zinc-100 relative group">
                  <div className="absolute top-6 right-8">
                    <Sparkles className="w-5 h-5 text-emerald-500/30 group-hover:text-emerald-500 transition-colors" />
                  </div>
                  <div className="flex items-center gap-3 text-emerald-600">
                    <Terminal className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em]">AI Integrity Analysis</span>
                  </div>
                  <p className="text-base text-zinc-600 italic leading-relaxed font-light">"{report.summary}"</p>
                </div>
                
                <button 
                  onClick={() => setReport(null)} 
                  className="px-12 py-4 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded-2xl transition-all hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-zinc-200"
                >
                  RETURN TO DASHBOARD
                </button>
              </div>
            </motion.div>
          ) : user.role === 'lecturer' ? (
            <motion.div key="lecturer" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <LecturerDashboard user={user} sessions={adminSessions} />
            </motion.div>
          ) : (
            <motion.div key="student" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <StudentDashboard user={user} onStartExam={startExam} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {isAnalyzing && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-[100] bg-white/90 backdrop-blur-2xl flex items-center justify-center"
          >
            <div className="text-center space-y-8">
              <div className="relative w-24 h-24 mx-auto">
                <div className="absolute inset-0 border-4 border-emerald-100 rounded-[2rem] rotate-45" />
                <div className="absolute inset-0 border-t-4 border-emerald-600 rounded-[2rem] rotate-45 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Shield className="w-8 h-8 text-emerald-600 animate-pulse" />
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-bold text-zinc-900 uppercase tracking-[0.3em]">Analyzing Integrity</p>
                <p className="text-xs text-zinc-400 font-medium">Synthesizing behavioral patterns via AI...</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
