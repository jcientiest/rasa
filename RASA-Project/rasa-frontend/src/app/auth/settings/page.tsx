'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuthStore();
  const [tab, setTab] = useState<'preferences'|'goals'|'security'>('preferences');

  const [prefs, setPrefs] = useState({
    dietType:    user?.preferences?.dietType    || 'none',
    spiceLevel:  user?.preferences?.spiceLevel  || 'medium',
    allergies:   user?.preferences?.allergies?.join(', ') || '',
    cuisines:    user?.preferences?.cuisines?.join(', ')  || '',
  });

  const [goals, setGoals] = useState({
    dailyCalories: user?.healthGoals?.dailyCalories || 2000,
    proteinTarget: user?.healthGoals?.proteinTarget || 50,
    carbTarget:    user?.healthGoals?.carbTarget    || 250,
    fatTarget:     user?.healthGoals?.fatTarget     || 65,
    goal:          user?.healthGoals?.goal          || 'maintain',
  });

  const [passwords, setPasswords] = useState({ currentPassword:'', newPassword:'', confirm:'' });

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => authApi.update(data),
    onSuccess: (res) => { updateUser(res.data.data.user); toast.success('Settings saved!'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error saving.'),
  });

  const passwordMutation = useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => { toast.success('Password changed.'); setPasswords({ currentPassword:'',newPassword:'',confirm:'' }); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error.'),
  });

  const savePreferences = () => {
    const fd = new FormData();
    fd.append('preferences', JSON.stringify({
      dietType:  prefs.dietType,
      spiceLevel:prefs.spiceLevel,
      allergies: prefs.allergies.split(',').map(s=>s.trim()).filter(Boolean),
      cuisines:  prefs.cuisines.split(',').map(s=>s.trim()).filter(Boolean),
    }));
    updateMutation.mutate(fd);
  };

  const saveGoals = () => {
    const fd = new FormData();
    fd.append('healthGoals', JSON.stringify(goals));
    updateMutation.mutate(fd);
  };

  const changePassword = () => {
    if (passwords.newPassword !== passwords.confirm) { toast.error('Passwords do not match.'); return; }
    if (passwords.newPassword.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    passwordMutation.mutate({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword });
  };

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-3xl mx-auto">
      <div className="py-12">
        <p className="section-label">Account</p>
        <h1 className="section-title text-5xl">Settings</h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/6 mb-8">
        {([['preferences','Preferences'],['goals','Health Goals'],['security','Security']] as const).map(([k,l]) => (
          <button key={k} onClick={() => setTab(k)} className={`tab-btn ${tab===k?'tab-btn-active':''}`}>{l}</button>
        ))}
      </div>

      {/* ── Preferences ── */}
      {tab === 'preferences' && (
        <div className="space-y-6">
          <div>
            <label className="input-label">Diet Type</label>
            <select value={prefs.dietType} onChange={e => setPrefs(p=>({...p,dietType:e.target.value}))} className="input-base">
              {['none','vegetarian','vegan','keto','paleo','glutenFree'].map(d=><option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Default Spice Level</label>
            <div className="flex gap-2">
              {(['mild','medium','spicy'] as const).map(l => (
                <button key={l} onClick={() => setPrefs(p=>({...p,spiceLevel:l}))}
                  className={`px-5 py-2.5 text-xs tracking-wider uppercase border transition-all ${prefs.spiceLevel===l?'bg-saffron text-coal border-saffron':'border-white/10 text-smoke hover:border-saffron/40'}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="input-label">Allergies (comma separated)</label>
            <input value={prefs.allergies} onChange={e => setPrefs(p=>({...p,allergies:e.target.value}))} className="input-base" placeholder="nuts, shellfish, dairy..." />
          </div>
          <div>
            <label className="input-label">Favourite Cuisines (comma separated)</label>
            <input value={prefs.cuisines} onChange={e => setPrefs(p=>({...p,cuisines:e.target.value}))} className="input-base" placeholder="Indian, Lebanese, Japanese..." />
          </div>
          <button onClick={savePreferences} disabled={updateMutation.isPending} className="btn-primary disabled:opacity-50">
            Save Preferences →
          </button>
        </div>
      )}

      {/* ── Health Goals ── */}
      {tab === 'goals' && (
        <div className="space-y-6">
          <div>
            <label className="input-label">Goal</label>
            <select value={goals.goal} onChange={e => setGoals(g=>({...g,goal:e.target.value}))} className="input-base">
              {[['maintain','Maintain weight'],['loseWeight','Lose weight'],['gainMuscle','Gain muscle'],['eatHealthier','Eat healthier']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              ['dailyCalories','Daily Calories (kcal)'],
              ['proteinTarget','Protein Target (g)'],
              ['carbTarget',   'Carb Target (g)'],
              ['fatTarget',    'Fat Target (g)'],
            ].map(([k,l]) => (
              <div key={k}>
                <label className="input-label">{l}</label>
                <input type="number" value={(goals as any)[k]} onChange={e => setGoals(g=>({...g,[k]:+e.target.value}))} className="input-base" />
              </div>
            ))}
          </div>
          {/* Visual summary */}
          <div className="p-5 bg-ash border border-saffron/15">
            <p className="text-xs tracking-widest uppercase text-smoke mb-4">Your daily targets</p>
            {[
              { l:'Calories', v:goals.dailyCalories, max:3500, col:'#E8660A' },
              { l:'Protein',  v:goals.proteinTarget, max:200,  col:'#D4A017' },
              { l:'Carbs',    v:goals.carbTarget,    max:400,  col:'#7B9E4A' },
              { l:'Fat',      v:goals.fatTarget,     max:150,  col:'#5BA4A4' },
            ].map(s => (
              <div key={s.l} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-smoke">{s.l}</span>
                  <span className="text-cream">{s.v}</span>
                </div>
                <div className="h-1.5 bg-white/6 rounded">
                  <div className="h-full rounded transition-all" style={{ width: `${Math.min(100,(s.v/s.max)*100)}%`, background: s.col }} />
                </div>
              </div>
            ))}
          </div>
          <button onClick={saveGoals} disabled={updateMutation.isPending} className="btn-primary disabled:opacity-50">
            Save Goals →
          </button>
        </div>
      )}

      {/* ── Security ── */}
      {tab === 'security' && (
        <div className="space-y-5">
          {[['currentPassword','Current Password'],['newPassword','New Password'],['confirm','Confirm New Password']].map(([k,l]) => (
            <div key={k}>
              <label className="input-label">{l}</label>
              <input type="password" value={(passwords as any)[k]} onChange={e => setPasswords(p=>({...p,[k]:e.target.value}))} className="input-base" placeholder="••••••••" />
            </div>
          ))}
          <button onClick={changePassword} disabled={passwordMutation.isPending || !passwords.currentPassword || !passwords.newPassword} className="btn-primary disabled:opacity-50">
            Change Password →
          </button>
          <div className="divider" />
          <div>
            <p className="text-xs tracking-widest uppercase text-smoke mb-3">Danger Zone</p>
            <button onClick={() => { logout(); }} className="px-4 py-2.5 border border-red-500/30 text-red-400 text-xs tracking-wider uppercase hover:bg-red-900/20 transition-colors">
              Log Out of All Devices
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
