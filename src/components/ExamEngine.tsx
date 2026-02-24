
import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft,
  Send,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ExamEngineProps {
  examId: number;
  onComplete: (results: any) => void;
}

export const ExamEngine: React.FC<ExamEngineProps> = ({ examId, onComplete }) => {
  const [exam, setExam] = useState<any>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExam = async () => {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/exams/${examId}`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setExam(data);
      setTimeLeft(data.duration * 60);
      setLoading(false);
    };
    fetchExam();
  }, [examId]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSubmit = () => {
    let score = 0;
    exam.questions.forEach((q: any, idx: number) => {
      if (answers[idx] === q.correct_option) score++;
    });
    const finalScore = Math.round((score / exam.questions.length) * 100);
    onComplete({ score: finalScore });
  };

  if (loading) return (
    <div className="h-[600px] flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
    </div>
  );

  if (!exam || !exam.questions || exam.questions.length === 0) {
    return (
      <div className="h-[600px] flex flex-col items-center justify-center text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-zinc-300" />
        <p className="text-zinc-500">This assessment has no questions configured.</p>
        <button onClick={() => window.location.reload()} className="text-emerald-600 font-bold uppercase tracking-widest text-xs">Retry</button>
      </div>
    );
  }

  const q = exam.questions[currentQuestion];

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      {/* Exam Header */}
      <div className="bg-white/70 border border-zinc-200 rounded-[2.5rem] p-8 flex items-center justify-between sticky top-24 z-40 backdrop-blur-xl shadow-2xl shadow-zinc-200/50">
        <div className="flex items-center gap-6">
          <div className="w-14 h-14 rounded-[1.25rem] bg-zinc-900 flex items-center justify-center shadow-lg shadow-zinc-200">
            <Shield className="w-7 h-7 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-zinc-900 tracking-tight">{exam.title}</h3>
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Question {currentQuestion + 1} / {exam.questions.length}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-8">
          <div className="text-right">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-1">Time Remaining</p>
            <p className={cn(
              "text-2xl font-mono font-bold tracking-tighter",
              timeLeft < 300 ? "text-rose-600 animate-pulse" : "text-zinc-900"
            )}>
              {formatTime(timeLeft)}
            </p>
          </div>
        </div>
      </div>

      {/* Question Area */}
      <div className="bg-white border border-zinc-200 rounded-[3rem] p-16 space-y-16 min-h-[500px] flex flex-col shadow-2xl shadow-zinc-200/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-[0.03] pointer-events-none">
          <Sparkles className="w-64 h-64 text-zinc-900" />
        </div>

        <div className="space-y-8 relative z-10">
          <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em]">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Active Assessment
          </div>
          <h2 className="text-3xl font-light text-zinc-900 leading-tight tracking-tight">
            {q.text}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
          {q.options.map((option: string, idx: number) => (
            <button 
              key={idx}
              onClick={() => setAnswers({...answers, [currentQuestion]: idx})}
              className={cn(
                "p-8 rounded-[2rem] border text-left transition-all flex items-center justify-between group relative overflow-hidden",
                answers[currentQuestion] === idx 
                  ? "bg-zinc-900 border-zinc-900 text-white shadow-xl shadow-zinc-200" 
                  : "bg-zinc-50 border-zinc-100 text-zinc-500 hover:border-zinc-300 hover:bg-white"
              )}
            >
              <span className="text-sm font-medium relative z-10">{option}</span>
              <div className={cn(
                "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all relative z-10",
                answers[currentQuestion] === idx 
                  ? "border-emerald-500 bg-emerald-500" 
                  : "border-zinc-200 group-hover:border-zinc-300"
              )}>
                {answers[currentQuestion] === idx && <CheckCircle2 className="w-4 h-4 text-white" />}
              </div>
              {answers[currentQuestion] === idx && (
                <motion.div 
                  layoutId="selection-glow"
                  className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent pointer-events-none"
                />
              )}
            </button>
          ))}
        </div>

        <div className="mt-auto pt-16 flex items-center justify-between relative z-10">
          <button 
            disabled={currentQuestion === 0}
            onClick={() => setCurrentQuestion(prev => prev - 1)}
            className="flex items-center gap-3 text-xs font-bold text-zinc-400 hover:text-zinc-900 disabled:opacity-0 transition-all group"
          >
            <div className="p-2 rounded-xl bg-zinc-50 group-hover:bg-zinc-100 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </div>
            PREVIOUS
          </button>

          <div className="flex gap-3">
            {exam.questions.map((_: any, idx: number) => (
              <div 
                key={idx} 
                className={cn(
                  "h-1.5 rounded-full transition-all duration-500",
                  idx === currentQuestion ? "bg-zinc-900 w-8" : answers[idx] !== undefined ? "bg-emerald-500 w-4" : "bg-zinc-100 w-4"
                )} 
              />
            ))}
          </div>

          {currentQuestion === exam.questions.length - 1 ? (
            <button 
              onClick={handleSubmit}
              className="px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-2xl transition-all hover:scale-[1.05] active:scale-[0.95] flex items-center gap-3 shadow-2xl shadow-emerald-500/20"
            >
              SUBMIT ASSESSMENT
              <Send className="w-4 h-4" />
            </button>
          ) : (
            <button 
              onClick={() => setCurrentQuestion(prev => prev + 1)}
              className="flex items-center gap-3 text-xs font-bold text-zinc-900 hover:text-emerald-600 transition-all group"
            >
              NEXT QUESTION
              <div className="p-2 rounded-xl bg-zinc-900 text-white group-hover:bg-emerald-600 transition-colors">
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Warning Area */}
      <div className="bg-rose-50/50 border border-rose-100 rounded-[2rem] p-8 flex items-center gap-6 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center flex-shrink-0">
          <AlertTriangle className="w-6 h-6 text-rose-600" />
        </div>
        <p className="text-[11px] text-rose-600/80 uppercase font-bold tracking-widest leading-relaxed">
          The Examify Intelligence Layer is actively monitoring your digital behavior. Any unauthorized actions, tab switches, or window blurs are logged in real-time and will impact your final integrity score.
        </p>
      </div>
    </div>
  );
};
