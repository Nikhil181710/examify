
import React, { useState, useEffect } from 'react';
import { User, Mail, Shield, Camera, Save, Loader2, GraduationCap, Briefcase, MapPin, Calendar } from 'lucide-react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ProfileViewProps {
  user: any;
  onUpdate?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ user: initialUser, onUpdate }) => {
  const [user, setUser] = useState(initialUser);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: initialUser.name || '',
    profile_picture: initialUser.profile_picture || '',
    branch: initialUser.branch || '',
    year: initialUser.year || '',
    semester: initialUser.semester || ''
  });

  // Sync formData when initialUser changes (e.g. after a save or external update)
  useEffect(() => {
    setFormData({
      name: initialUser.name || '',
      profile_picture: initialUser.profile_picture || '',
      branch: initialUser.branch || '',
      year: initialUser.year || '',
      semester: initialUser.semester || ''
    });
  }, [initialUser]);

  const handleSave = async (dataToSave = formData) => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const res = await fetch('/api/user/profile', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(dataToSave)
      });
      if (res.ok) {
        setIsEditing(false);
        if (onUpdate) onUpdate();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image too large. Please select an image under 5MB.");
        return;
      }
      setUploading(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setFormData(prev => ({ ...prev, profile_picture: base64 }));
        setUploading(false);
        
        // Auto-save the picture immediately to make it "permanent"
        await handleSave({ ...formData, profile_picture: base64 });
      };
      reader.onerror = () => {
        setUploading(false);
        alert("Failed to read file.");
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto"
    >
      <div className="bg-white border border-zinc-200 rounded-[3.5rem] overflow-hidden shadow-sm">
        {/* Banner */}
        <div className="h-48 bg-gradient-to-r from-zinc-900 to-zinc-800 relative">
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 0)', backgroundSize: '20px 20px' }} />
        </div>

        <div className="px-12 pb-12 relative">
          {/* Profile Picture */}
          <div className="relative -mt-24 mb-8 inline-block">
            <div className="w-40 h-40 rounded-[2.5rem] bg-white p-2 shadow-2xl">
              <div className="w-full h-full rounded-[2rem] bg-zinc-100 overflow-hidden flex items-center justify-center border border-zinc-200 relative">
                {formData.profile_picture ? (
                  <img src={formData.profile_picture} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-16 h-16 text-zinc-300" />
                )}
                {uploading && (
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-white animate-spin" />
                  </div>
                )}
              </div>
            </div>
            <label className="absolute bottom-2 right-2 p-3 bg-zinc-900 text-white rounded-2xl cursor-pointer hover:scale-110 transition-all shadow-xl group">
              <Camera className="w-5 h-5 group-hover:rotate-12 transition-transform" />
              <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
            </label>
          </div>

          <div className="flex items-start justify-between mb-12">
            <div className="space-y-2">
              <h2 className="text-4xl font-light text-zinc-900 tracking-tight">{formData.name}</h2>
              <div className="flex items-center gap-4 text-zinc-400">
                <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                  {user.role === 'student' ? <GraduationCap className="w-4 h-4" /> : <Briefcase className="w-4 h-4" />}
                  {user.role}
                </span>
                <span className="w-1 h-1 rounded-full bg-zinc-200" />
                <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                  <Mail className="w-4 h-4" />
                  {user.username}
                </span>
              </div>
            </div>
            <button 
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              disabled={loading}
              className={cn(
                "px-8 py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all flex items-center gap-3",
                isEditing 
                  ? "bg-emerald-600 text-white hover:bg-emerald-700 shadow-xl shadow-emerald-500/20" 
                  : "bg-zinc-100 text-zinc-900 hover:bg-zinc-200"
              )}
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : isEditing ? <Save className="w-4 h-4" /> : <User className="w-4 h-4" />}
              {isEditing ? 'Save Profile' : 'Edit Profile'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="space-y-8">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.3em] border-b border-zinc-100 pb-4">Academic Identity</h3>
              <div className="space-y-6">
                <ProfileField 
                  label="Full Name" 
                  value={formData.name} 
                  isEditing={isEditing} 
                  onChange={(v) => setFormData({ ...formData, name: v })} 
                />
                {user.role === 'student' && (
                  <>
                    <ProfileField label="USN / Student ID" value={user.usn} />
                    <ProfileField 
                      label="Branch" 
                      value={formData.branch} 
                      isEditing={isEditing} 
                      onChange={(v) => setFormData({ ...formData, branch: v })} 
                    />
                  </>
                )}
              </div>
            </div>

            <div className="space-y-8">
              <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-[0.3em] border-b border-zinc-100 pb-4">System Details</h3>
              <div className="space-y-6">
                {user.role === 'student' ? (
                  <>
                    <div className="grid grid-cols-2 gap-6">
                      <ProfileField 
                        label="Year" 
                        value={formData.year} 
                        isEditing={isEditing} 
                        type="select"
                        options={['1st', '2nd', '3rd', '4th']}
                        onChange={(v) => setFormData({ ...formData, year: v })} 
                      />
                      <ProfileField 
                        label="Semester" 
                        value={formData.semester} 
                        isEditing={isEditing} 
                        type="select"
                        options={['1', '2', '3', '4', '5', '6', '7', '8']}
                        onChange={(v) => setFormData({ ...formData, semester: v })} 
                      />
                    </div>
                  </>
                ) : (
                  <ProfileField label="Department" value={formData.branch} isEditing={isEditing} onChange={(v) => setFormData({ ...formData, branch: v })} />
                )}
                <ProfileField label="Account Status" value="Verified" icon={<Shield className="w-4 h-4 text-emerald-500" />} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const ProfileField = ({ label, value, isEditing, onChange, type = 'text', options, icon }: any) => (
  <div className="space-y-2">
    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest ml-1">{label}</label>
    {isEditing && onChange ? (
      type === 'select' ? (
        <select 
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-4 px-6 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all"
        >
          <option value="">Select {label}</option>
          {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      ) : (
        <input 
          type={type} 
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl py-4 px-6 text-sm text-zinc-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all"
        />
      )
    ) : (
      <div className="flex items-center justify-between p-4 bg-zinc-50/50 rounded-2xl border border-zinc-100">
        <span className="text-sm font-medium text-zinc-900">{value || 'Not Set'}</span>
        {icon}
      </div>
    )}
  </div>
);
