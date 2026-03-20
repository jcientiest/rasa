'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { chefApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function ChefApplyPage() {
  const { user } = useAuthStore();
  const [form, setForm] = useState({ specialties:'', experience:'', certifications:'', bio: user?.bio || '' });

  const { data: statusData } = useQuery({ queryKey:['chef-status'], queryFn: chefApi.status });
  const status = statusData?.data?.data;

  const applyMutation = useMutation({
    mutationFn: chefApi.apply,
    onSuccess: () => toast.success('Application submitted! We will review within 3–5 days.'),
    onError:   (e:any) => toast.error(e?.response?.data?.message || 'Error submitting application.'),
  });

  const handleSubmit = () => {
    if (!form.specialties || !form.experience) { toast.error('Please fill in specialties and experience.'); return; }
    applyMutation.mutate({ ...form, specialties: form.specialties.split(',').map(s=>s.trim()), certifications: form.certifications.split(',').map(s=>s.trim()).filter(Boolean) });
  };

  if (status?.isVerifiedChef) return (
    <div className="pt-20 min-h-screen flex items-center justify-center px-6">
      <div className="text-center">
        <div className="text-6xl mb-4">✓</div>
        <h1 className="font-serif text-4xl text-teal mb-3">You are a Verified Chef</h1>
        <p className="text-smoke mb-6">Your chef badge is active on your profile.</p>
        <Link href={`/profile/${user?.username}`} className="btn-primary">View Profile →</Link>
      </div>
    </div>
  );

  if (status?.chefVerifyStatus === 'pending') return (
    <div className="pt-20 min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <div className="text-5xl mb-4">⏳</div>
        <h1 className="font-serif text-4xl text-turmeric mb-3">Application Under Review</h1>
        <p className="text-smoke leading-relaxed">Your chef verification application has been submitted. We typically review within 3–5 working days. You'll receive a notification once a decision is made.</p>
      </div>
    </div>
  );

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-2xl mx-auto">
      <div className="py-10">
        <p className="section-label">Verification</p>
        <h1 className="section-title text-5xl mb-2">Apply as<br/><em className="text-saffron">Verified Chef</em></h1>
        <p className="text-smoke text-sm leading-relaxed mt-4">Verified chefs receive a special badge, appear higher in search results, and can offer premium recipe content.</p>
      </div>

      {/* Benefits */}
      <div className="grid grid-cols-3 gap-0.5 mb-10">
        {[['✓ Badge','Verified badge on your profile and recipes'],['📈 Visibility','Higher ranking in search results'],['💰 Monetise','Sell premium recipe books & collections']].map(([t,d])=>(
          <div key={t} className="bg-ash p-4 text-center">
            <p className="font-serif text-lg text-saffron mb-1">{t}</p>
            <p className="text-xs text-smoke leading-relaxed">{d}</p>
          </div>
        ))}
      </div>

      <div className="space-y-5">
        <div>
          <label className="input-label">Culinary Specialties * <span className="text-smoke/50 normal-case tracking-normal">(comma separated)</span></label>
          <input value={form.specialties} onChange={e=>setForm(f=>({...f,specialties:e.target.value}))} className="input-base" placeholder="Punjabi, Mughlai, Biryani, Bread Baking" />
        </div>
        <div>
          <label className="input-label">Culinary Experience *</label>
          <textarea value={form.experience} onChange={e=>setForm(f=>({...f,experience:e.target.value}))} rows={4} className="input-base resize-none" placeholder="Describe your cooking background, where you trained, restaurants you've worked at, years of experience..." />
        </div>
        <div>
          <label className="input-label">Certifications <span className="text-smoke/50 normal-case tracking-normal">(optional, comma separated)</span></label>
          <input value={form.certifications} onChange={e=>setForm(f=>({...f,certifications:e.target.value}))} className="input-base" placeholder="FSSAI Certified, Le Cordon Bleu, NSF Food Safety" />
        </div>
        <div>
          <label className="input-label">Professional Bio</label>
          <textarea value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} rows={3} className="input-base resize-none" placeholder="Tell users about yourself as a chef..." />
        </div>

        <div className="p-4 bg-saffron/5 border border-saffron/15 text-xs text-smoke leading-relaxed">
          By submitting, you confirm that the information provided is accurate and that you have genuine culinary expertise. False applications will result in account restrictions.
        </div>

        <button onClick={handleSubmit} disabled={applyMutation.isPending || !form.specialties || !form.experience} className="btn-primary disabled:opacity-50">
          {applyMutation.isPending ? 'Submitting...' : 'Submit Application →'}
        </button>
      </div>
    </div>
  );
}
