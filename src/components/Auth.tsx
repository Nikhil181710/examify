
import React, { useState } from 'react';
import { Shield, User, Lock, Mail, GraduationCap, Briefcase, ArrowRight, Activity, Sparkles, Terminal } from 'lucide-react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AuthProps {
  onLogin: (data: any) => void;
}

export const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<'student' | 'lecturer'>('student');
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    usn: '',
    branch: '',
    year: '',
    semester: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin 
      ? { username: formData.username, password: formData.password }
      : { ...formData, role };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          localStorage.setItem('token', data.token);
          onLogin(data);
        } else {
          setIsLogin(true);
          setError('Registration successful! Please login.');
        }
      } else {
        setError(data.error || 'Something went wrong');
      }
    } catch (err) {
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6 relative overflow-hidden font-sans">
      {/* Futuristic Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/5 rounded-full blur-[150px] animate-pulse" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-500/5 rounded-full blur-[150px] animate-pulse delay-1000" />
        <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '30px 30px' }} />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 40, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-2xl relative z-10"
      >
        <div className="bg-white border border-zinc-200 rounded-[3.5rem] p-16 space-y-12 shadow-2xl shadow-zinc-200/50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-500 via-blue-500 to-emerald-500" />
          
          <div className="text-center space-y-4">
            <motion.div 
              whileHover={{ rotate: 180 }}
              transition={{ duration: 0.6 }}
              className="w-20 h-20 bg-zinc-900 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-zinc-200 mb-8"
            >
              <Shield className="w-10 h-10 text-white" />
            </motion.div>
            <h2 className="text-4xl font-light text-zinc-900 tracking-tight">
              {isLogin ? 'Welcome Back' : 'System Enrollment'}
            </h2>
            <p className="text-zinc-500 text-sm font-medium">
              {isLogin ? 'Access the Examify Intelligence Layer' : 'Initialize your secure academic identity'}
            </p>
          </div>

          <div className="flex p-1.5 bg-zinc-100/80 backdrop-blur-sm rounded-2xl border border-zinc-200 max-w-xs mx-auto">
            <button 
              onClick={() => setIsLogin(true)}
              className={cn(
                "flex-1 py-2.5 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all",
                isLogin ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200/50" : "text-zinc-400 hover:text-zinc-600"
              )}
            >
              Login
            </button>
            <button 
              onClick={() => setIsLogin(false)}
              className={cn(
                "flex-1 py-2.5 text-[10px] font-bold uppercase tracking-widest rounded-xl transition-all",
                !isLogin ? "bg-white text-zinc-900 shadow-sm ring-1 ring-zinc-200/50" : "text-zinc-400 hover:text-zinc-600"
              )}
            >
              Register
            </button>
          </div>

          {!isLogin && (
            <div className="flex gap-6">
              <button 
                onClick={() => setRole('student')}
                className={cn(
                  "flex-1 p-6 rounded-[2rem] border transition-all flex flex-col items-center gap-4 group",
                  role === 'student' ? "bg-zinc-900 border-zinc-900 text-white shadow-xl shadow-zinc-200" : "bg-zinc-50 border-zinc-100 text-zinc-400 hover:border-zinc-200"
                )}
              >
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-colors", role === 'student' ? "bg-white/10" : "bg-white")}>
                  <GraduationCap className={cn("w-6 h-6", role === 'student' ? "text-white" : "text-zinc-400")} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Student</span>
              </button>
              <button 
                onClick={() => setRole('lecturer')}
                className={cn(
                  "flex-1 p-6 rounded-[2rem] border transition-all flex flex-col items-center gap-4 group",
                  role === 'lecturer' ? "bg-zinc-900 border-zinc-900 text-white shadow-xl shadow-zinc-200" : "bg-zinc-50 border-zinc-100 text-zinc-400 hover:border-zinc-200"
                )}
              >
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-colors", role === 'lecturer' ? "bg-white/10" : "bg-white")}>
                  <Briefcase className={cn("w-6 h-6", role === 'lecturer' ? "text-white" : "text-zinc-400")} />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Lecturer</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-[11px] font-bold uppercase tracking-wider text-center"
              >
                {error}
              </motion.div>
            )}

            <div className="space-y-6">
              {!isLogin && (
                <Input 
                  icon={<User className="w-5 h-5" />} 
                  placeholder="Full Name" 
                  value={formData.name}
                  onChange={(v: string) => setFormData({...formData, name: v})}
                />
              )}
              <Input 
                icon={<Mail className="w-5 h-5" />} 
                placeholder="Username / Email" 
                value={formData.username}
                onChange={(v: string) => setFormData({...formData, username: v})}
              />
              <Input 
                icon={<Lock className="w-5 h-5" />} 
                placeholder="Secure Password" 
                type="password"
                value={formData.password}
                onChange={(v: string) => setFormData({...formData, password: v})}
              />
              
              {!isLogin && role === 'student' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <Input 
                      placeholder="USN" 
                      value={formData.usn}
                      onChange={(v: string) => setFormData({...formData, usn: v})}
                    />
                    <Input 
                      placeholder="Branch" 
                      value={formData.branch}
                      onChange={(v: string) => setFormData({...formData, branch: v})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="relative">
                      <select 
                        value={formData.year} 
                        onChange={(e) => setFormData({...formData, year: e.target.value})}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-[1.5rem] py-5 px-8 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all text-zinc-900 appearance-none"
                      >
                        <option value="">Select Year</option>
                        <option value="1st">1st Year</option>
                        <option value="2nd">2nd Year</option>
                        <option value="3rd">3rd Year</option>
                        <option value="4th">4th Year</option>
                      </select>
                    </div>
                    <div className="relative">
                      <select 
                        value={formData.semester} 
                        onChange={(e) => setFormData({...formData, semester: e.target.value})}
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-[1.5rem] py-5 px-8 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all text-zinc-900 appearance-none"
                      >
                        <option value="">Select Sem</option>
                        {[1,2,3,4,5,6,7,8].map(sem => (
                          <option key={sem} value={sem.toString()}>{sem}{sem === 1 ? 'st' : sem === 2 ? 'nd' : sem === 3 ? 'rd' : 'th'} Sem</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button 
              disabled={loading}
              className="w-full py-6 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold rounded-[1.5rem] transition-all hover:scale-[1.02] active:scale-[0.98] shadow-2xl shadow-zinc-200 disabled:opacity-50 flex items-center justify-center gap-3"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? 'INITIALIZE SESSION' : 'CREATE SYSTEM IDENTITY'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <div className="mt-12 flex items-center justify-center gap-8 opacity-30 grayscale">
          <Shield className="w-6 h-6" />
          <Activity className="w-6 h-6" />
          <Sparkles className="w-6 h-6" />
          <Terminal className="w-6 h-6" />
        </div>
      </motion.div>
    </div>
  );
};

const Input = ({ icon, placeholder, type = 'text', value, onChange }: any) => (
  <div className="relative group">
    {icon && (
      <div className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-300 group-focus-within:text-zinc-900 transition-colors">
        {icon}
      </div>
    )}
    <input 
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "w-full bg-zinc-50 border border-zinc-200 rounded-[1.5rem] py-5 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/10 transition-all text-zinc-900 placeholder:text-zinc-300",
        icon ? "pl-16" : "pl-8"
      )}
    />
  </div>
);
