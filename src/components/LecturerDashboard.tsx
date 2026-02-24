
import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  BookOpen, 
  Monitor, 
  FileText, 
  Edit3, 
  Trash2, 
  Clock, 
  Shield, 
  XCircle, 
  Sparkles, 
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Activity,
  Zap,
  ArrowRight,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI, Type } from "@google/genai";
import { format } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { AdminDashboard } from './AdminDashboard';
import { io } from 'socket.io-client';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LecturerDashboardProps {
  user: any;
  sessions: any[];
}

export const LecturerDashboard: React.FC<LecturerDashboardProps> = ({ user, sessions }) => {
  const [exams, setExams] = useState<any[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [editingExamId, setEditingExamId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'exams' | 'monitor' | 'reports'>('exams');
  const [genMode, setGenMode] = useState<'manual' | 'ai'>('manual');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [savedReports, setSavedReports] = useState<any[]>([]);
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  
  const [newExam, setNewExam] = useState({
    title: '',
    description: '',
    duration: 60,
    strictness: 'Standard',
    branch: user.branch || '',
    year: user.year || '',
    semester: user.semester || '',
    questions: [] as any[]
  });

  const [aiConfig, setAiConfig] = useState({
    topic: '',
    count: 5
  });

  useEffect(() => {
    fetchExams();
    fetchReports();

    const socket = io();
    socket.emit('lecturer-join', user.id);
    
    socket.on('monitor-update', () => {
      // Optionally refresh reports if a student completes
      fetchReports();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchExams = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('/api/exams', {
      headers: { Authorization: `Bearer ${token}` }
    });
    setExams(await res.json());
  };

  const fetchReports = async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('/api/reports', {
      headers: { Authorization: `Bearer ${token}` }
    });
    setSavedReports(await res.json());
  };

  const deleteReport = async (id: number) => {
    if (!confirm('Are you sure you want to delete this report?')) return;
    const token = localStorage.getItem('token');
    await fetch(`/api/reports/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    fetchReports();
  };

  const deleteExam = async (id: number) => {
    if (!confirm('Are you sure you want to delete this assessment?')) return;
    const token = localStorage.getItem('token');
    await fetch(`/api/exams/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    fetchExams();
  };

  const handleEditExam = async (exam: any) => {
    const token = localStorage.getItem('token');
    const res = await fetch(`/api/exams/${exam.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const fullExam = await res.json();
    setNewExam({
      title: fullExam.title,
      description: fullExam.description,
      duration: fullExam.duration,
      strictness: fullExam.strictness,
      branch: fullExam.branch,
      year: fullExam.year,
      semester: fullExam.semester,
      questions: fullExam.questions
    });
    setEditingExamId(exam.id);
    setIsCreating(true);
  };

  const handleGenerateAI = async () => {
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate ${aiConfig.count} multiple choice questions about ${aiConfig.topic}. Return JSON array of objects with 'text', 'options' (array of 4), and 'correct_option' (index 0-3).`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correct_option: { type: Type.INTEGER }
              },
              required: ["text", "options", "correct_option"]
            }
          }
        }
      });
      
      const questions = JSON.parse(response.text);
      setNewExam(prev => ({
        ...prev,
        questions: [...prev.questions, ...questions]
      }));
      setGenMode('manual');
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPublishing(true);
    setPublishError(null);
    const token = localStorage.getItem('token');
    try {
      const endpoint = editingExamId ? `/api/exams/${editingExamId}` : '/api/exams';
      const method = editingExamId ? 'PUT' : 'POST';
      
      const res = await fetch(endpoint, {
        method: method,
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newExam)
      });
      
      if (res.ok) {
        setIsCreating(false);
        setEditingExamId(null);
        fetchExams();
        setNewExam({
          title: '',
          description: '',
          duration: 60,
          strictness: 'Standard',
          branch: user.branch || '',
          year: user.year || '',
          semester: user.semester || '',
          questions: []
        });
      } else {
        const data = await res.json();
        setPublishError(data.error || 'Failed to publish assessment');
      }
    } catch (err) {
      console.error(err);
      setPublishError('Network error occurred');
    } finally {
      setIsPublishing(false);
    }
  };

  const addManualQuestion = () => {
    setNewExam(prev => ({
      ...prev,
      questions: [...prev.questions, { text: '', options: ['', '', '', ''], correct_option: 0 }]
    }));
  };

  return (
    <div className="space-y-12">
      {/* Welcome Section */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row items-center justify-between gap-12"
      >
        <div className="flex items-center gap-8">
          <div className="w-24 h-24 rounded-[2rem] bg-zinc-900 flex items-center justify-center shadow-2xl shadow-zinc-200 overflow-hidden border-4 border-white">
            {user.profile_picture ? (
              <img src={user.profile_picture} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-10 h-10 text-white" />
            )}
          </div>
          <div className="space-y-2">
            <h2 className="text-5xl font-light text-zinc-900 tracking-tighter">
              Lecturer <span className="font-medium">{user.name.split(' ')[0]}</span>
            </h2>
            <div className="flex items-center gap-4 text-zinc-400">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">{user.branch} Department</span>
              <span className="w-1 h-1 rounded-full bg-zinc-200" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Academic Control Panel</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right hidden md:block">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">System Status</p>
            <p className="text-sm font-medium text-emerald-600">Secure & Online</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
            <Shield className="w-6 h-6 text-emerald-600" />
          </div>
        </div>
      </motion.div>

      {/* Header Tabs */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row items-center justify-between gap-8 bg-white/40 backdrop-blur-xl p-8 rounded-[3rem] border border-zinc-200/50 shadow-sm"
      >
        <div className="flex p-1.5 bg-zinc-100/80 backdrop-blur-sm rounded-2xl border border-zinc-200 shadow-sm">
          <TabButton 
            active={activeTab === 'exams'} 
            onClick={() => setActiveTab('exams')} 
            icon={<BookOpen className="w-4 h-4" />} 
            label="Exams" 
          />
          <TabButton 
            active={activeTab === 'monitor'} 
            onClick={() => setActiveTab('monitor')} 
            icon={<Monitor className="w-4 h-4" />} 
            label="Live Monitor" 
          />
          <TabButton 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
            icon={<FileText className="w-4 h-4" />} 
            label="Reports" 
          />
        </div>
        
        {activeTab === 'exams' && (
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsCreating(true)}
            className="group relative px-8 py-4 bg-zinc-900 text-white text-[10px] font-bold uppercase tracking-widest rounded-2xl transition-all flex items-center gap-3 overflow-hidden shadow-2xl shadow-zinc-200"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
            <Plus className="w-4 h-4" />
            NEW ASSESSMENT
          </motion.button>
        )}
      </motion.div>

      <AnimatePresence mode="wait">
        {activeTab === 'exams' && (
          <motion.div 
            key="exams"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {exams.map(exam => (
              <motion.div 
                key={exam.id} 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -8 }}
                className="bg-white border border-zinc-200 rounded-[2.5rem] p-10 space-y-8 hover:border-emerald-500/30 transition-all group shadow-sm hover:shadow-2xl relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-emerald-500/10 transition-colors" />
                
                <div className="flex items-start justify-between relative z-10">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-50 border border-zinc-100 flex items-center justify-center group-hover:bg-emerald-50 group-hover:border-emerald-100 transition-all">
                    <FileText className="w-8 h-8 text-zinc-400 group-hover:text-emerald-600 transition-colors" />
                  </div>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => handleEditExam(exam)}
                      className="p-3 hover:bg-zinc-100 rounded-xl text-zinc-400 hover:text-zinc-900 transition-all"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => deleteExam(exam.id)}
                      className="p-3 hover:bg-rose-50 rounded-xl text-zinc-400 hover:text-rose-600 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="space-y-4 relative z-10">
                  <h4 className="text-2xl font-medium text-zinc-900 tracking-tight">{exam.title}</h4>
                  <p className="text-sm text-zinc-500 line-clamp-2 leading-relaxed font-light">{exam.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-6 pt-8 border-t border-zinc-100 relative z-10">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Duration</p>
                    <p className="text-sm font-medium text-zinc-700">{exam.duration} Min</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Strictness</p>
                    <p className="text-sm font-medium text-zinc-700">{exam.strictness}</p>
                  </div>
                </div>
              </motion.div>
            ))}
            {exams.length === 0 && (
              <div className="col-span-full py-32 border-2 border-dashed border-zinc-100 rounded-[4rem] flex flex-col items-center justify-center text-center space-y-6 opacity-40">
                <div className="w-24 h-24 bg-zinc-50 rounded-full flex items-center justify-center">
                  <BookOpen className="w-12 h-12 text-zinc-300" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-medium text-zinc-900">No Assessments Yet</h3>
                  <p className="text-sm text-zinc-500">Create your first exam to start monitoring students.</p>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'monitor' && (
          <motion.div
            key="monitor"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <AdminDashboard sessions={sessions} />
          </motion.div>
        )}

        {activeTab === 'reports' && (
          <motion.div
            key="reports"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            {savedReports.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {savedReports.map(report => (
                  <motion.div 
                    key={report.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -5 }}
                    className="bg-white border border-zinc-200 rounded-[3rem] p-10 space-y-8 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h4 className="text-xl font-bold text-zinc-900">{report.studentName}</h4>
                          <span className={`px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-widest ${
                            report.status === 'Excellent' ? 'bg-emerald-100 text-emerald-600' :
                            report.status === 'Good' ? 'bg-blue-100 text-blue-600' :
                            'bg-rose-100 text-rose-600'
                          }`}>
                            {report.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-[0.2em] font-bold">{report.examTitle}</p>
                      </div>
                      <button 
                        onClick={() => deleteReport(report.id)}
                        className="p-3 text-zinc-300 hover:text-rose-500 transition-colors bg-zinc-50 rounded-xl"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-6 py-8 border-y border-zinc-100">
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Index</p>
                        <p className="text-2xl font-light text-zinc-900">{report.score}%</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Events</p>
                        <p className="text-2xl font-light text-zinc-900">{report.totalViolations}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Focus</p>
                        <p className="text-2xl font-light text-zinc-900">{report.focusScore}%</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-[10px] text-zinc-400 font-mono font-bold">{format(new Date(report.generatedAt), 'MMM dd, HH:mm')}</span>
                      <button 
                        onClick={() => setSelectedReport(report)}
                        className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em] hover:underline flex items-center gap-2"
                      >
                        View Analysis <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="bg-white border border-zinc-200 rounded-[4rem] p-32 text-center space-y-8 opacity-50 shadow-sm">
                <div className="w-24 h-24 bg-zinc-50 rounded-full flex items-center justify-center mx-auto">
                  <FileText className="w-12 h-12 text-zinc-200" />
                </div>
                <div className="space-y-3">
                  <h3 className="text-2xl font-light text-zinc-900">Reports Engine</h3>
                  <p className="text-sm text-zinc-500 max-w-md mx-auto font-light">Historical reports and deep behavioral analytics will appear here once you save them from the live monitor.</p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Exam Modal */}
      <AnimatePresence>
        {isCreating && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-white/80 backdrop-blur-3xl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 40 }}
              className="bg-white border border-zinc-200 rounded-[4rem] w-full max-w-5xl max-h-[90vh] overflow-y-auto p-16 space-y-12 shadow-2xl relative"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <h3 className="text-4xl font-light text-zinc-900 tracking-tighter">
                    {editingExamId ? 'Edit Assessment' : 'New Assessment'}
                  </h3>
                  <p className="text-sm text-zinc-500 font-light">Configure your exam parameters and intelligence protocols.</p>
                </div>
                <button 
                  onClick={() => {
                    setIsCreating(false);
                    setEditingExamId(null);
                  }} 
                  className="p-4 hover:bg-zinc-100 rounded-3xl text-zinc-400 transition-all"
                >
                  <XCircle className="w-10 h-10" />
                </button>
              </div>

              <form onSubmit={handleCreateExam} className="space-y-16">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
                  <div className="space-y-8">
                    <div className="space-y-3">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Exam Title</label>
                      <input 
                        required
                        value={newExam.title}
                        onChange={e => setNewExam({...newExam, title: e.target.value})}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-zinc-900 placeholder:text-zinc-300"
                        placeholder="e.g. Advanced AI Systems Midterm"
                      />
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Description</label>
                      <textarea 
                        value={newExam.description}
                        onChange={e => setNewExam({...newExam, description: e.target.value})}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all h-40 text-zinc-900 resize-none placeholder:text-zinc-300"
                        placeholder="Brief overview of the exam objectives..."
                      />
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="grid grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Duration (Min)</label>
                        <input 
                          type="number" 
                          value={newExam.duration || ''} 
                          onChange={e => {
                            const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                            setNewExam({...newExam, duration: isNaN(val) ? 0 : val});
                          }} 
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10" 
                        />
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Strictness</label>
                        <select 
                          value={newExam.strictness}
                          onChange={e => setNewExam({...newExam, strictness: e.target.value})}
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option>Standard</option>
                          <option>Strict</option>
                          <option>Extreme</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-8">
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Branch</label>
                        <input value={newExam.branch} onChange={e => setNewExam({...newExam, branch: e.target.value})} className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10" placeholder="e.g. CS" />
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Year</label>
                        <select 
                          value={newExam.year} 
                          onChange={e => setNewExam({...newExam, year: e.target.value})} 
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option value="">Select Year</option>
                          <option value="1st">1st Year</option>
                          <option value="2nd">2nd Year</option>
                          <option value="3rd">3rd Year</option>
                          <option value="4th">4th Year</option>
                        </select>
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Semester</label>
                        <select 
                          value={newExam.semester} 
                          onChange={e => setNewExam({...newExam, semester: e.target.value})} 
                          className="w-full bg-zinc-50 border border-zinc-200 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                        >
                          <option value="">Select Sem</option>
                          {[1,2,3,4,5,6,7,8].map(sem => (
                            <option key={sem} value={sem.toString()}>{sem}{sem === 1 ? 'st' : sem === 2 ? 'nd' : sem === 3 ? 'rd' : 'th'} Sem</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Question Management Section */}
                <div className="space-y-10 pt-16 border-t border-zinc-100">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                    <div className="space-y-2">
                      <h4 className="text-2xl font-light text-zinc-900 tracking-tight">Question Bank</h4>
                      <p className="text-sm text-zinc-500 font-light">Generate using AI or add manually.</p>
                    </div>
                    <div className="flex p-1.5 bg-zinc-100 rounded-2xl border border-zinc-200">
                      <button 
                        type="button"
                        onClick={() => setGenMode('manual')}
                        className={cn("px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] rounded-xl transition-all", genMode === 'manual' ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-400")}
                      >
                        Manual
                      </button>
                      <button 
                        type="button"
                        onClick={() => setGenMode('ai')}
                        className={cn("px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.2em] rounded-xl transition-all flex items-center gap-2", genMode === 'ai' ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-400")}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        AI Generate
                      </button>
                    </div>
                  </div>

                  {genMode === 'ai' ? (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-emerald-50/30 border border-emerald-100 rounded-[3rem] p-12 space-y-10"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="md:col-span-2 space-y-3">
                          <label className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em] ml-2">Syllabus Topic</label>
                          <input 
                            value={aiConfig.topic}
                            onChange={e => setAiConfig({...aiConfig, topic: e.target.value})}
                            className="w-full bg-white border border-emerald-100 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                            placeholder="e.g. Quantum Computing Basics"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em] ml-2">Question Count</label>
                          <input 
                            type="number"
                            value={aiConfig.count || ''}
                            onChange={e => {
                              const val = e.target.value === '' ? 0 : parseInt(e.target.value);
                              setAiConfig({...aiConfig, count: isNaN(val) ? 0 : val});
                            }}
                            className="w-full bg-white border border-emerald-100 rounded-3xl py-5 px-8 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                          />
                        </div>
                      </div>
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={handleGenerateAI}
                        disabled={isGenerating || !aiConfig.topic}
                        className="w-full py-5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-widest rounded-[2rem] transition-all disabled:opacity-50 flex items-center justify-center gap-4 shadow-2xl shadow-emerald-500/20"
                      >
                        {isGenerating ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ANALYZING SYLLABUS...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-5 h-5" />
                            GENERATE INTELLIGENT QUESTIONS
                          </>
                        )}
                      </motion.button>
                    </motion.div>
                  ) : (
                    <div className="space-y-8">
                      {newExam.questions.map((q, qIdx) => (
                        <motion.div 
                          key={qIdx}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="bg-zinc-50 border border-zinc-200 rounded-[3rem] p-10 space-y-8 relative group"
                        >
                          <button 
                            type="button"
                            onClick={() => setNewExam(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== qIdx) }))}
                            className="absolute top-8 right-8 p-3 text-zinc-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100 bg-white rounded-2xl shadow-sm"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                          <div className="space-y-3">
                            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] ml-2">Question {qIdx + 1}</label>
                            <input 
                              value={q.text}
                              onChange={e => {
                                const qs = [...newExam.questions];
                                qs[qIdx].text = e.target.value;
                                setNewExam({...newExam, questions: qs});
                              }}
                              className="w-full bg-white border border-zinc-200 rounded-2xl py-4 px-6 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
                              placeholder="Enter question text..."
                            />
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {q.options.map((opt: string, oIdx: number) => (
                              <div key={oIdx} className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-zinc-100">
                                <input 
                                  type="radio"
                                  name={`correct-${qIdx}`}
                                  checked={q.correct_option === oIdx}
                                  onChange={() => {
                                    const qs = [...newExam.questions];
                                    qs[qIdx].correct_option = oIdx;
                                    setNewExam({...newExam, questions: qs});
                                  }}
                                  className="w-5 h-5 text-emerald-600 focus:ring-emerald-500 border-zinc-200"
                                />
                                <input 
                                  value={opt}
                                  onChange={e => {
                                    const qs = [...newExam.questions];
                                    qs[qIdx].options[oIdx] = e.target.value;
                                    setNewExam({...newExam, questions: qs});
                                  }}
                                  className="flex-1 bg-transparent border-none p-0 text-sm text-zinc-900 focus:outline-none"
                                  placeholder={`Option ${oIdx + 1}`}
                                />
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                      <button 
                        type="button"
                        onClick={addManualQuestion}
                        className="w-full py-8 border-2 border-dashed border-zinc-200 rounded-[3rem] text-zinc-400 hover:text-zinc-600 hover:border-zinc-300 transition-all flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-[0.3em]"
                      >
                        <Plus className="w-5 h-5" />
                        Add Question Manually
                      </button>
                    </div>
                  )}

                  {newExam.questions.length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="bg-emerald-50 border border-emerald-100 rounded-[2rem] p-6 flex items-center gap-4"
                    >
                      <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                      <p className="text-sm text-emerald-700 font-medium">{newExam.questions.length} Questions ready for assessment.</p>
                    </motion.div>
                  )}
                </div>

                {publishError && (
                  <div className="p-6 bg-rose-50 border border-rose-100 rounded-[2rem] text-rose-600 text-xs font-bold uppercase tracking-widest text-center">
                    {publishError}
                  </div>
                )}

                <div className="pt-16 flex gap-8">
                  <button 
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="flex-1 py-5 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-xs font-bold uppercase tracking-widest rounded-[2rem] transition-all"
                  >
                    CANCEL
                  </button>
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    disabled={newExam.questions.length === 0 || isPublishing}
                    className="flex-[2] py-5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold uppercase tracking-widest rounded-[2rem] transition-all disabled:opacity-50 shadow-2xl shadow-zinc-200 flex items-center justify-center gap-3"
                  >
                    {isPublishing ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        {editingExamId ? 'UPDATING...' : 'PUBLISHING...'}
                      </>
                    ) : (
                      editingExamId ? 'UPDATE ASSESSMENT' : 'PUBLISH ASSESSMENT'
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Report Analysis Modal */}
      <AnimatePresence>
        {selectedReport && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-white/80 backdrop-blur-3xl">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 40 }}
              className="bg-white border border-zinc-200 rounded-[4rem] w-full max-w-2xl p-16 space-y-12 shadow-2xl relative"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <h3 className="text-4xl font-light text-zinc-900 tracking-tighter">Behavioral Analysis</h3>
                  <p className="text-sm text-zinc-500 font-light">Detailed integrity report for {selectedReport.studentName}</p>
                </div>
                <button onClick={() => setSelectedReport(null)} className="p-4 hover:bg-zinc-100 rounded-3xl text-zinc-400 transition-all">
                  <XCircle className="w-10 h-10" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-8">
                <div className="p-8 bg-zinc-50 rounded-[2rem] space-y-2">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Final Score</p>
                  <p className="text-4xl font-light text-zinc-900">{selectedReport.score}%</p>
                </div>
                <div className="p-8 bg-zinc-50 rounded-[2rem] space-y-2">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Integrity Index</p>
                  <p className="text-4xl font-light text-emerald-600">{selectedReport.focusScore}%</p>
                </div>
                <div className="p-8 bg-zinc-50 rounded-[2rem] space-y-2">
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Violations</p>
                  <p className="text-4xl font-light text-rose-600">{selectedReport.totalViolations}</p>
                </div>
              </div>

              <div className="space-y-6">
                <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.2em]">System Summary</h4>
                <div className="p-8 bg-zinc-900 rounded-[2.5rem] text-zinc-400 text-sm leading-relaxed font-light italic">
                  "The student maintained a stable focus profile throughout the assessment. {selectedReport.totalViolations > 0 ? `However, ${selectedReport.totalViolations} behavioral anomalies were detected and logged by the intelligence layer.` : 'No behavioral anomalies were detected.'}"
                </div>
              </div>

              <button 
                onClick={() => setSelectedReport(null)}
                className="w-full py-6 bg-zinc-900 text-white text-[10px] font-bold uppercase tracking-widest rounded-2xl hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-200"
              >
                DISMISS ANALYSIS
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "px-8 py-3.5 rounded-2xl text-[11px] font-bold uppercase tracking-[0.2em] transition-all flex items-center gap-3",
      active 
        ? "bg-white text-zinc-900 shadow-xl ring-1 ring-zinc-200/50" 
        : "text-zinc-400 hover:text-zinc-600 hover:bg-white/50"
    )}
  >
    {icon}
    {label}
  </button>
);
