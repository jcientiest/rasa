'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { providerApi, recipeApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function ProviderPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'profile'|'requests'|'recipes'>('profile');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name:'', type:'restaurant', bio:'', 'location.city':'', 'location.country':'', deliveryRadiusKm:10, services:{ dineIn:false, takeaway:true, delivery:true, virtual:false, mealKit:false } });
  const [respondingTo, setRespondingTo] = useState<string|null>(null);
  const [responseMsg, setResponseMsg] = useState('');
  const [responsePrice, setResponsePrice] = useState('');

  const { data: providerData, isLoading } = useQuery({ queryKey:['my-provider'], queryFn: providerApi.getMe });
  const provider = providerData?.data?.data;

  const { data: incomingData } = useQuery({ queryKey:['incoming-requests'], queryFn: providerApi.incoming, enabled: tab==='requests' && !!provider });

  const createMutation = useMutation({
    mutationFn: providerApi.createProfile,
    onSuccess: () => { qc.invalidateQueries({queryKey:['my-provider']}); setCreating(false); toast.success('Provider profile created!'); },
    onError:   (e:any) => toast.error(e?.response?.data?.message || 'Error'),
  });

  const respondMutation = useMutation({
    mutationFn: ({id,data}:any) => providerApi.respond(id, data),
    onSuccess: () => { qc.invalidateQueries({queryKey:['incoming-requests']}); setRespondingTo(null); toast.success('Response sent!'); },
  });

  const incoming: any[] = incomingData?.data?.data || [];

  const handleCreate = () => {
    const data: any = { name: form.name, type: form.type, bio: form.bio, deliveryRadiusKm: form.deliveryRadiusKm, services: form.services, location: { city: form['location.city'], country: form['location.country'] } };
    createMutation.mutate(data);
  };

  if (isLoading) return <div className="pt-20 min-h-screen flex items-center justify-center"><div className="skeleton w-full max-w-2xl h-64"/></div>;

  if (!provider && !creating) return (
    <div className="pt-20 min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <p className="section-label justify-center">Become a provider</p>
        <h1 className="section-title text-5xl mb-4">Share Your <em className="text-saffron">Kitchen</em></h1>
        <p className="text-smoke text-sm leading-relaxed mb-8">Create a provider profile to appear when users search for dishes you can make. Respond to requests, offer meal kits, or virtual cooking classes.</p>
        <button onClick={()=>setCreating(true)} className="btn-primary">Create Provider Profile →</button>
      </div>
    </div>
  );

  if (creating) return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-2xl mx-auto py-10">
      <p className="section-label">New Profile</p>
      <h1 className="section-title text-4xl mb-8">Provider <em className="text-saffron">Setup</em></h1>
      <div className="space-y-4">
        {[['name','Business / Chef Name'],['location.city','City'],['location.country','Country']].map(([k,l])=>(
          <div key={k}><label className="input-label">{l}</label><input value={(form as any)[k]} onChange={e=>setForm(f=>({...f,[k]:e.target.value}))} className="input-base" /></div>
        ))}
        <div><label className="input-label">Type</label>
          <select value={form.type} onChange={e=>setForm(f=>({...f,type:e.target.value}))} className="input-base">
            {['restaurant','homeChef','caterer','streetFood'].map(t=><option key={t} value={t} className="capitalize">{t}</option>)}
          </select>
        </div>
        <div><label className="input-label">Bio</label><textarea value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} rows={3} className="input-base resize-none" /></div>
        <div>
          <label className="input-label">Services Available</label>
          <div className="flex flex-wrap gap-2">
            {Object.keys(form.services).map(s=>(
              <button key={s} onClick={()=>setForm(f=>({...f,services:{...f.services,[s]:!(f.services as any)[s]}}))}
                className={`px-3 py-1.5 text-xs border capitalize transition-all ${(form.services as any)[s]?'bg-saffron text-coal border-saffron':'border-white/10 text-smoke hover:border-saffron/40'}`}>{s}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={handleCreate} disabled={!form.name||!form['location.city']} className="btn-primary disabled:opacity-50">Create Profile →</button>
          <button onClick={()=>setCreating(false)} className="btn-ghost">Cancel</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-4xl mx-auto">
      <div className="py-10">
        <p className="section-label">Provider Dashboard</p>
        <h1 className="section-title text-5xl">{provider.name}</h1>
        <div className="flex gap-2 mt-3 flex-wrap">
          {provider.isVerified && <span className="badge-green text-xs">✓ Verified</span>}
          <span className="badge text-xs capitalize">{provider.type}</span>
          <span className="text-smoke text-xs">{provider.location?.city}, {provider.location?.country}</span>
        </div>
      </div>

      <div className="flex border-b border-white/6 mb-8">
        {(['profile','requests','recipes'] as const).map(t=>(
          <button key={t} onClick={()=>setTab(t)} className={`tab-btn capitalize ${tab===t?'tab-btn-active':''}`}>{t}</button>
        ))}
      </div>

      {tab==='profile' && (
        <div className="max-w-lg space-y-4">
          <div className="bg-ash p-5 border border-white/5 space-y-3 text-sm">
            {[['Type',provider.type],['City',provider.location?.city],['Country',provider.location?.country],['Rating',`${provider.ratingsAvg || '—'} ★`]].map(([l,v])=>(
              <div key={l} className="flex justify-between border-b border-white/4 last:border-0 pb-2 last:pb-0">
                <span className="text-smoke">{l}</span><span className="text-cream capitalize">{v}</span>
              </div>
            ))}
          </div>
          <div>
            <p className="input-label mb-2">Services</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(provider.services||{}).filter(([,v])=>v).map(([k])=>(
                <span key={k} className="badge text-xs capitalize">{k}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab==='requests' && (
        <div>
          <p className="text-sm text-smoke mb-6">Open requests in your area for dishes you serve.</p>
          {incoming.length===0 ? (
            <div className="text-center py-16"><p className="font-serif text-3xl text-smoke/30">No incoming requests</p></div>
          ) : (
            <div className="space-y-4">
              {incoming.map((req:any) => (
                <div key={req._id} className="card p-5">
                  <div className="flex items-start justify-between gap-4 mb-3 flex-wrap">
                    <div>
                      <h4 className="font-serif text-xl text-cream">{req.recipe?.title}</h4>
                      <p className="text-xs text-smoke mt-1">{req.location?.city}, {req.location?.country} · {req.serviceType} · {req.servings} servings · {req.spiceLevel}</p>
                      {req.dietaryNotes && <p className="text-xs text-smoke/60 mt-1 italic">"{req.dietaryNotes}"</p>}
                      {req.budget && <p className="text-xs text-turmeric mt-1">Budget: ₹{req.budget}</p>}
                    </div>
                    <button onClick={()=>setRespondingTo(req._id)} className="btn-primary text-xs py-2 px-4">Respond</button>
                  </div>
                  <p className="text-xs text-smoke/50">Requested {new Date(req.createdAt).toLocaleDateString()}</p>

                  {respondingTo===req._id && (
                    <div className="mt-4 p-4 bg-saffron/5 border border-saffron/15 space-y-3">
                      <textarea value={responseMsg} onChange={e=>setResponseMsg(e.target.value)} rows={2} className="input-base resize-none text-sm" placeholder="Your offer message..." />
                      <div className="flex gap-3">
                        <input type="number" value={responsePrice} onChange={e=>setResponsePrice(e.target.value)} className="input-base text-sm w-32" placeholder="Price ₹" />
                        <button onClick={()=>respondMutation.mutate({id:req._id,data:{message:responseMsg,price:responsePrice?+responsePrice:null}})} disabled={!responseMsg} className="btn-primary text-xs disabled:opacity-50">Send Response</button>
                        <button onClick={()=>setRespondingTo(null)} className="btn-ghost text-xs">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab==='recipes' && (
        <div>
          <p className="text-sm text-smoke mb-6">Link recipes you can prepare. They'll appear in search results for your area.</p>
          <div className="space-y-2">
            {provider.servedRecipes?.map((r:any) => (
              <div key={r._id} className="flex items-center gap-4 p-4 bg-ash border border-white/4">
                <div className="w-10 h-10 bg-coal overflow-hidden flex-shrink-0">
                  {r.coverImage?<img src={r.coverImage} className="w-full h-full object-cover" alt=""/>:<span className="text-xl flex items-center justify-center h-full">🍽️</span>}
                </div>
                <span className="text-sm text-cream flex-1">{r.title}</span>
                <button onClick={()=>providerApi.linkRecipe(r._id).then(()=>qc.invalidateQueries({queryKey:['my-provider']}))} className="text-xs text-red-400 hover:text-red-300 transition-colors">Unlink</button>
              </div>
            ))}
            {(!provider.servedRecipes || provider.servedRecipes.length===0) && (
              <p className="text-smoke text-sm italic">No recipes linked yet. Search and link your recipes.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
