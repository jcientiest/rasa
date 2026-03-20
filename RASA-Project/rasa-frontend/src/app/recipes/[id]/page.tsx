'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { recipeApi, socialApi, providerApi } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { ScaledIngredient } from '@/types';
import toast from 'react-hot-toast';
import Link from 'next/link';

const TABS = ['Ingredients & Cost','Diet Calculator','Method & Timers','Video','Reviews & Comments','Find / Request'];

function StarPicker({ val, onChange, size = 'lg' }: { val: number; onChange: (v: number) => void; size?: 'sm'|'lg' }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(n => (
        <button key={n} onClick={() => onChange(n)}
          className={`transition-colors ${size==='lg'?'text-2xl':'text-lg'} ${n <= val ? 'text-turmeric' : 'text-smoke/25 hover:text-turmeric/50'}`}>★</button>
      ))}
    </div>
  );
}

export default function RecipeDetailPage({ params }: { params: { id: string } }) {
  const { isAuthenticated, user } = useAuthStore();
  const qc = useQueryClient();

  const [persons,    setPersons]    = useState(2);
  const [spiceLevel, setSpiceLevel] = useState<'mild'|'medium'|'spicy'>('medium');
  const [tab,        setTab]        = useState(0);
  const [haveAt,     setHaveAt]     = useState<Record<number,boolean>>({});
  const [nutPortions,setNutPortions]= useState(1);
  const [timers,     setTimers]     = useState<Record<number,{remaining:number;running:boolean}>>({});
  const timerRefs = useRef<Record<number,ReturnType<typeof setInterval>>>({});

  const [myRating,  setMyRating]   = useState({ overall:0, taste:0, difficulty:0, costAccuracy:0, review:'' });
  const [hasRated,  setHasRated]   = useState(false);
  const [commentTxt,setCommentTxt] = useState('');
  const [replyTo,   setReplyTo]    = useState<string|null>(null);
  const [replyTxt,  setReplyTxt]   = useState('');
  const [reqForm,   setReqForm]    = useState({ city:'', country:'', serviceType:'delivery', dietaryNotes:'', budget:'' });

  const { data, isLoading } = useQuery({
    queryKey: ['recipe', params.id, persons, spiceLevel],
    queryFn:  () => recipeApi.get(params.id, { persons, spiceLevel }),
  });
  const { data: ratingsData } = useQuery({
    queryKey: ['recipe-ratings', params.id],
    queryFn:  () => recipeApi.getRatings(params.id, { limit: 20 }),
    enabled:  tab === 4,
  });
  const { data: myRatingData } = useQuery({
    queryKey: ['my-rating', params.id],
    queryFn:  () => recipeApi.getMyRating(params.id),
    enabled:  isAuthenticated && tab === 4,
  });
  const { data: commentsData } = useQuery({
    queryKey: ['recipe-comments', params.id],
    queryFn:  () => socialApi.getComments('Recipe', params.id),
    enabled:  tab === 4,
  });
  const { data: pantryCheck } = useQuery({
    queryKey: ['pantry-check', params.id, persons, spiceLevel],
    queryFn:  () => recipeApi.pantryCheck(params.id, { persons, spiceLevel }),
    enabled:  isAuthenticated && tab === 0,
  });
  const { data: providersData } = useQuery({
    queryKey: ['providers-for-recipe', params.id, reqForm.city],
    queryFn:  () => providerApi.forRecipe(params.id, { city: reqForm.city || undefined }),
    enabled:  tab === 5,
  });

  const likeMut    = useMutation({ mutationFn: () => recipeApi.like(params.id), onSuccess: () => qc.invalidateQueries({ queryKey: ['recipe', params.id] }) });
  const saveMut    = useMutation({ mutationFn: () => recipeApi.save(params.id), onSuccess: () => toast.success('Saved!') });
  const ratingMut  = useMutation({
    mutationFn: (d: any) => recipeApi.rate(params.id, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipe-ratings', params.id] }); qc.invalidateQueries({ queryKey: ['my-rating', params.id] }); qc.invalidateQueries({ queryKey: ['recipe', params.id] }); setHasRated(true); toast.success('Rating submitted!'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error'),
  });
  const commentMut = useMutation({
    mutationFn: (d: any) => socialApi.addComment(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['recipe-comments', params.id] }); setCommentTxt(''); setReplyTo(null); setReplyTxt(''); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error'),
  });
  const requestMut = useMutation({
    mutationFn: providerApi.createRequest,
    onSuccess: () => toast.success('Requirement raised! Providers will be notified.'),
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error'),
  });

  useEffect(() => {
    if (!pantryCheck?.data?.data?.ingredients) return;
    const h: Record<number,boolean> = {};
    pantryCheck.data.data.ingredients.forEach((item: any, i: number) => { if (item.hasEnough) h[i] = true; });
    setHaveAt(h);
  }, [pantryCheck?.data]);

  useEffect(() => {
    const ex = myRatingData?.data?.data;
    if (ex) { setMyRating({ overall:ex.overall, taste:ex.taste||0, difficulty:ex.difficulty||0, costAccuracy:ex.costAccuracy||0, review:ex.review||'' }); setHasRated(true); }
  }, [myRatingData?.data]);

  const r      = data?.data?.data?.recipe;
  const scaled = data?.data?.data?.scaled;
  const ings: ScaledIngredient[] = scaled?.ingredients || [];

  if (isLoading) return (
    <div className="pt-16 min-h-screen flex items-center justify-center">
      <div className="text-center"><div className="font-serif text-saffron text-6xl animate-pulse-soft mb-4">RASA</div><p className="text-smoke text-xs tracking-widest uppercase">Loading...</p></div>
    </div>
  );
  if (!r) return null;

  const fullCost  = scaled?.fullCost || 0;
  const shopCost  = ings.reduce((s,ing,i) => s + (haveAt[i] ? 0 : ing.scaledPrice), 0);
  const savings   = fullCost - shopCost;
  const nutrition = scaled?.nutrition || r.nutrition;
  const nut = { calories:Math.round(nutrition.calories*nutPortions), protein:Math.round(nutrition.protein*nutPortions), carbs:Math.round(nutrition.carbs*nutPortions), fat:Math.round(nutrition.fat*nutPortions), fiber:Math.round(nutrition.fiber*nutPortions) };

  const toggleTimer = (i: number, total: number) => {
    const cur = timers[i] || { remaining: total, running: false };
    if (cur.running) { clearInterval(timerRefs.current[i]); setTimers(t => ({ ...t, [i]: { ...t[i], running: false } })); return; }
    if (cur.remaining <= 0) { setTimers(t => ({ ...t, [i]: { remaining: total, running: false } })); return; }
    setTimers(t => ({ ...t, [i]: { remaining: cur.remaining, running: true } }));
    timerRefs.current[i] = setInterval(() => {
      setTimers(t => {
        const c = t[i]; if (!c || c.remaining <= 0) { clearInterval(timerRefs.current[i]); return { ...t, [i]: { ...c, running: false, remaining: 0 } }; }
        return { ...t, [i]: { ...c, remaining: c.remaining - 1 } };
      });
    }, 1000);
  };
  const fmt = (s: number) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

  const ratings   = ratingsData?.data?.data?.data || [];
  const rSummary  = ratingsData?.data?.data?.summary;
  const comments  = commentsData?.data?.data || [];
  const providers = providersData?.data?.data || [];

  return (
    <div className="min-h-screen pt-16">
      {/* HERO */}
      <div className="h-96 relative overflow-hidden flex items-end">
        <div className="absolute inset-0" style={{ background: r.coverImage ? undefined : 'linear-gradient(135deg,#3A1F07,#6B3A12,#D4A017)' }}>
          {r.coverImage && <img src={r.coverImage} alt={r.title} className="w-full h-full object-cover brightness-50"/>}
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-coal/30 to-coal/90"/>
        <div className="relative z-10 px-6 lg:px-12 pb-8 w-full">
          <p className="text-xs tracking-widest uppercase text-saffron mb-2">{r.region||r.cuisine}</p>
          <h1 className="font-serif text-5xl md:text-7xl font-light text-cream mb-4 leading-none">{r.title}</h1>
          <div className="flex flex-wrap gap-2">
            {['⏱ '+r.totalTime+' min','👥 '+r.baseServings+' base',r.difficulty,r.cuisine].map(p=>(
              <span key={p} className="border border-saffron/30 text-bone text-xs px-3 py-1.5">{p}</span>
            ))}
            {r.author?.isVerifiedChef && <span className="badge-green text-xs">✓ Verified Chef</span>}
          </div>
        </div>
        {isAuthenticated && (
          <div className="absolute top-6 right-6 z-10 flex gap-2">
            <button onClick={() => likeMut.mutate()} className="w-10 h-10 bg-coal/70 border border-white/10 flex items-center justify-center text-sm hover:border-saffron transition-colors">♥</button>
            <button onClick={() => saveMut.mutate()} className="w-10 h-10 bg-coal/70 border border-white/10 flex items-center justify-center text-sm hover:border-saffron transition-colors">🔖</button>
          </div>
        )}
      </div>

      {/* STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 border-b border-white/6">
        {[{v:r.totalTime+' min',l:'Time'},{v:'₹'+fullCost,l:'Est. Cost'},{v:r.nutrition.calories,l:'Calories'},{v:r.nutrition.protein+'g',l:'Protein'}].map(s=>(
          <div key={s.l} className="stat-block border-r border-white/6 last:border-r-0"><span className="stat-val">{s.v}</span><span className="stat-lbl">{s.l}</span></div>
        ))}
      </div>

      {/* TABS */}
      <div className="flex border-b border-white/6 bg-ash overflow-x-auto px-4">
        {TABS.map((t,i) => <button key={t} onClick={() => setTab(i)} className={`tab-btn ${tab===i?'tab-btn-active':''}`}>{t}</button>)}
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-10">

        {/* TAB 0 — INGREDIENTS & COST */}
        {tab === 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            <div className="lg:col-span-2">
              {/* Scaler */}
              <div className="flex items-center gap-4 mb-5 p-4 bg-ash border border-saffron/15">
                <span className="text-xs tracking-widest uppercase text-smoke flex-1">Persons</span>
                <button onClick={() => setPersons(p=>Math.max(1,p-1))} className="w-8 h-8 border border-saffron/30 text-saffron hover:bg-saffron hover:text-coal transition-all flex items-center justify-center text-lg">−</button>
                <span className="font-serif text-2xl text-cream w-8 text-center">{persons}</span>
                <button onClick={() => setPersons(p=>Math.min(30,p+1))} className="w-8 h-8 border border-saffron/30 text-saffron hover:bg-saffron hover:text-coal transition-all flex items-center justify-center text-lg">+</button>
                {persons !== r.baseServings && <span className="text-xs text-turmeric italic">~{(persons/r.baseServings).toFixed(1)}× base</span>}
              </div>
              {/* Spice level */}
              <div className="flex gap-2 mb-5">
                {(['mild','medium','spicy'] as const).map(l => (
                  <button key={l} onClick={() => setSpiceLevel(l)} className={`px-4 py-2 text-xs tracking-wider uppercase transition-all border ${spiceLevel===l?'bg-saffron text-coal border-saffron':'border-white/10 text-smoke hover:border-saffron/50'}`}>{l}</button>
                ))}
              </div>
              {scaled?.spiceLevelNote && <p className="text-xs text-turmeric italic mb-4 border-l-2 border-turmeric pl-3">{scaled.spiceLevelNote}</p>}
              {/* Legend */}
              <div className="flex gap-4 text-xs mb-4 text-smoke">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-teal inline-block"/>Have at home</span>
              </div>
              {/* Ingredients */}
              <ul>
                {ings.map((ing,i) => (
                  <li key={i} className="flex items-center gap-3 py-3 border-b border-white/4 last:border-0">
                    <button onClick={() => setHaveAt(h=>({...h,[i]:!h[i]}))} className={`w-5 h-5 border flex items-center justify-center flex-shrink-0 transition-all rounded-sm ${haveAt[i]?'bg-teal border-teal':'border-teal/40'}`}>
                      {haveAt[i] && <span className="text-white text-xs">✓</span>}
                    </button>
                    <span className={`font-display text-lg flex-1 ${haveAt[i]?'text-smoke/50':'text-cream'}`}>
                      {ing.name}{ing.isSpice && persons > r.baseServings*1.5 && <span className="text-turmeric text-xs ml-1">~</span>}
                    </span>
                    <span className="text-xs text-turmeric">{ing.scaledQty} {ing.unit}</span>
                    <span className={`text-xs min-w-[48px] text-right ${haveAt[i]?'text-teal line-through opacity-60':'text-smoke'}`}>₹{ing.scaledPrice}</span>
                  </li>
                ))}
              </ul>
              {/* Substitutions */}
              {ings.some(i=>i.substitutes?.length>0) && (
                <div className="mt-8 p-5 border-l-2 border-turmeric bg-turmeric/5">
                  <p className="text-xs tracking-widest uppercase text-turmeric mb-3">Substitutions</p>
                  {ings.filter(i=>i.substitutes?.length).flatMap(ing=>ing.substitutes.map(sub=>(
                    <div key={sub.name} className="flex gap-2 py-2 border-b border-white/4 last:border-0 text-sm items-start">
                      <span className="text-cream">{ing.name}</span><span className="text-turmeric">→</span>
                      <span className="text-smoke">{sub.name}{sub.note&&<em className="text-smoke/60 text-xs ml-1">({sub.note})</em>}</span>
                    </div>
                  )))}
                </div>
              )}
            </div>
            {/* Cost Panel */}
            <div>
              <div className="bg-ash border border-saffron/20 p-6 sticky top-20">
                <p className="text-xs tracking-widest uppercase text-saffron mb-4">Cost Calculator</p>
                <div className="space-y-1.5 mb-4">
                  {ings.map((ing,i) => (
                    <div key={i} className={`flex justify-between text-xs py-1.5 border-b border-white/4 last:border-0 ${haveAt[i]?'opacity-40':''}`}>
                      <span className="text-smoke truncate max-w-[140px]">{ing.name}</span>
                      <span className={haveAt[i]?'text-teal line-through':'text-cream'}>₹{ing.scaledPrice}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-white/8 pt-4 space-y-3">
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs uppercase tracking-wider text-smoke">Full Recipe</span>
                    <span className="font-serif text-xl text-smoke">₹{fullCost}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-xs uppercase tracking-wider text-smoke">Shopping Cost</span>
                    <span className="font-serif text-3xl text-saffron">₹{shopCost}</span>
                  </div>
                  {savings > 0 && (
                    <div className="flex justify-between items-center p-2 border-l-2 border-teal bg-teal/5">
                      <span className="text-xs text-teal uppercase tracking-wider">You save</span>
                      <span className="font-serif text-lg text-teal">₹{savings}</span>
                    </div>
                  )}
                </div>
                <button onClick={() => {
                  const txt = `RASA Shopping List — ${r.title} (${persons} servings)\n\n`+ings.filter((_,i)=>!haveAt[i]).map(i=>`• ${i.name}: ${i.scaledQty} ${i.unit} — ₹${i.scaledPrice}`).join('\n')+`\n\nTotal: ₹${shopCost}`;
                  navigator.clipboard.writeText(txt).then(()=>toast.success('Copied!'));
                }} className="btn-secondary w-full mt-4 text-xs py-2.5">Copy Shopping List</button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1 — DIET CALCULATOR */}
        {tab === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="flex flex-col items-center">
              <div className="relative w-48 h-48">
                <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10"/>
                  {(() => {
                    const total = nut.protein*4+nut.carbs*4+nut.fat*9; const C=2*Math.PI*40;
                    const pP=total?(nut.protein*4/total):0.33; const cP=total?(nut.carbs*4/total):0.33; const fP=total?(nut.fat*9/total):0.33;
                    return(<><circle cx="50" cy="50" r="40" fill="none" stroke="#E8660A" strokeWidth="10" strokeDasharray={`${C*pP} ${C*(1-pP)}`} strokeDashoffset="0"/>
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#D4A017" strokeWidth="10" strokeDasharray={`${C*cP} ${C*(1-cP)}`} strokeDashoffset={`${-C*pP}`}/>
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#7B9E4A" strokeWidth="10" strokeDasharray={`${C*fP} ${C*(1-fP)}`} strokeDashoffset={`${-C*(pP+cP)}`}/></>);
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-serif text-3xl text-cream font-light">{nut.calories}</span>
                  <span className="text-xs tracking-widest uppercase text-smoke">cal</span>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-5">
                <button onClick={()=>setNutPortions(p=>Math.max(1,p-1))} className="w-8 h-8 border border-saffron/30 text-saffron flex items-center justify-center hover:bg-saffron hover:text-coal transition-all">−</button>
                <span className="font-serif text-xl text-cream w-6 text-center">{nutPortions}</span>
                <span className="text-xs text-smoke">serving</span>
                <button onClick={()=>setNutPortions(p=>Math.min(10,p+1))} className="w-8 h-8 border border-saffron/30 text-saffron flex items-center justify-center hover:bg-saffron hover:text-coal transition-all">+</button>
              </div>
              <div className="flex flex-wrap gap-2 mt-5 justify-center">{r.dietType?.map((d:string)=><span key={d} className="badge-green text-xs">{d}</span>)}</div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[{label:'Protein',val:nut.protein,unit:'g',color:'#E8660A'},{label:'Carbohydrates',val:nut.carbs,unit:'g',color:'#D4A017'},{label:'Total Fat',val:nut.fat,unit:'g',color:'#7B9E4A'},{label:'Dietary Fiber',val:nut.fiber,unit:'g',color:'#5BA4A4'}].map(m=>(
                <div key={m.label} className="bg-ash p-5 border-l-2" style={{borderLeftColor:m.color}}>
                  <div className="font-serif text-3xl font-light text-cream">{m.val}<span className="text-sm text-smoke ml-0.5">{m.unit}</span></div>
                  <div className="text-xs tracking-widest uppercase text-smoke mt-1">{m.label}</div>
                  <div className="mt-3 h-0.5 bg-white/6"><div className="h-full transition-all duration-700" style={{background:m.color,width:`${Math.min(100,(m.val/100)*100)}%`}}/></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2 — METHOD & TIMERS */}
        {tab === 2 && (
          <ol className="space-y-0 max-w-3xl">
            {r.steps?.map((step:any,i:number) => {
              const ts = timers[i]||{remaining:step.timerSeconds,running:false};
              return (
                <li key={i} className="flex gap-6 py-7 border-b border-white/5 last:border-0">
                  <span className="font-serif text-5xl font-light text-saffron/20 leading-none w-14 flex-shrink-0 pt-1">0{i+1}</span>
                  <div className="flex-1">
                    <h4 className="font-display text-xl font-light text-cream mb-2">{step.title}</h4>
                    <p className="text-sm text-smoke leading-relaxed">{step.description}</p>
                    {step.tip && <div className="mt-3 pl-3 border-l-2 border-turmeric bg-turmeric/5 py-2 pr-3 text-xs text-turmeric italic">💡 {step.tip}</div>}
                    {step.timerSeconds > 0 && (
                      <div className="flex items-center gap-3 mt-4">
                        <span className={`font-serif text-xl ${ts.remaining<=0?'text-leaf':'text-saffron'}`}>{ts.remaining<=0?'✓ Done!':fmt(ts.remaining)}</span>
                        {ts.remaining > 0 && <button onClick={()=>toggleTimer(i,step.timerSeconds)} className={`px-3 py-1.5 border text-xs tracking-wider uppercase transition-all ${ts.running?'border-leaf text-leaf hover:bg-leaf hover:text-white':'border-saffron/40 text-saffron hover:bg-saffron hover:text-coal'}`}>{ts.running?'Pause':'Start'}</button>}
                        {ts.remaining<=0 && <button onClick={()=>setTimers(t=>({...t,[i]:{remaining:step.timerSeconds,running:false}}))} className="px-3 py-1.5 border border-white/20 text-smoke text-xs tracking-wider uppercase hover:border-saffron transition-all">Reset</button>}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {/* TAB 3 — VIDEO */}
        {tab === 3 && (
          <div className="max-w-3xl">
            {r.videos?.length > 0 ? (
              <>
                <div className="relative w-full" style={{paddingBottom:'56.25%'}}>
                  <iframe src={`https://www.youtube.com/embed/${r.videos[0].youtubeId}?rel=0`} className="absolute inset-0 w-full h-full border border-saffron/20" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowFullScreen/>
                </div>
                {r.videos.length > 1 && (
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    {r.videos.map((v:any,i:number) => (
                      <div key={i} className="card p-4 flex gap-3 items-center cursor-pointer hover:border-saffron/30 transition-colors">
                        <div className="w-10 h-10 bg-saffron/10 border border-saffron/20 flex items-center justify-center text-saffron flex-shrink-0">▶</div>
                        <div><p className="text-sm text-cream">{v.title}</p><p className="text-xs text-smoke">{v.duration}</p></div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : <p className="text-smoke text-sm">No videos linked yet.</p>}
          </div>
        )}

        {/* TAB 4 — REVIEWS & COMMENTS */}
        {tab === 4 && (
          <div className="space-y-10 max-w-4xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Rating summary */}
              <div className="bg-ash border border-saffron/20 p-8 text-center">
                <div className="font-serif text-7xl font-light text-saffron">{r.ratingsAvg?.toFixed(1)||'—'}</div>
                <div className="text-turmeric text-xl my-2">{'★'.repeat(Math.round(r.ratingsAvg||0))}{'☆'.repeat(5-Math.round(r.ratingsAvg||0))}</div>
                <div className="text-smoke text-xs tracking-widest uppercase">{r.ratingsCount} ratings</div>
                {rSummary && (
                  <div className="mt-4 space-y-1.5">
                    {[5,4,3,2,1].map(n=>(
                      <div key={n} className="flex items-center gap-2 text-xs">
                        <span className="text-smoke w-3">{n}</span>
                        <div className="flex-1 h-1 bg-white/6"><div className="h-full bg-saffron" style={{width:`${rSummary.distribution?.[n]?(rSummary.distribution[n]/r.ratingsCount*100):0}%`}}/></div>
                        <span className="text-smoke w-6 text-right">{rSummary.distribution?.[n]||0}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Rating form */}
              <div>
                <p className="text-xs tracking-widest uppercase text-smoke mb-4">{hasRated?'Your Rating':'Rate This Recipe'}</p>
                {!isAuthenticated ? (
                  <p className="text-smoke text-sm"><Link href="/auth/login" className="text-saffron hover:underline">Log in</Link> to rate.</p>
                ) : (
                  <div className="space-y-4">
                    <div><label className="input-label text-xs">Overall *</label><StarPicker val={myRating.overall} onChange={v=>setMyRating(r=>({...r,overall:v}))}/></div>
                    <div className="grid grid-cols-3 gap-3">
                      {([['taste','Taste'],['difficulty','Difficulty'],['costAccuracy','Cost']] as const).map(([k,l])=>(
                        <div key={k}><label className="input-label text-xs">{l}</label>
                          <StarPicker val={(myRating as any)[k]} onChange={v=>setMyRating(r=>({...r,[k]:v}))} size="sm"/>
                        </div>
                      ))}
                    </div>
                    <div><label className="input-label text-xs">Review</label>
                      <textarea value={myRating.review} onChange={e=>setMyRating(r=>({...r,review:e.target.value}))} rows={3} className="input-base resize-none text-sm" placeholder="Share your experience..."/>
                    </div>
                    <button onClick={()=>{if(!myRating.overall){toast.error('Select overall rating.');return;} ratingMut.mutate({...myRating,taste:myRating.taste||null,difficulty:myRating.difficulty||null,costAccuracy:myRating.costAccuracy||null});}}
                      disabled={ratingMut.isPending||!myRating.overall} className="btn-primary text-xs disabled:opacity-50">
                      {ratingMut.isPending?'Submitting...':(hasRated?'Update Rating →':'Submit Rating →')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Reviews list */}
            {ratings.length > 0 && (
              <div>
                <p className="text-xs tracking-widest uppercase text-smoke mb-4">Community Reviews</p>
                <div className="space-y-4">
                  {ratings.map((rv:any) => (
                    <div key={rv._id} className="card p-5">
                      <div className="flex justify-between mb-2">
                        <div><p className="font-display text-lg text-cream">{rv.user?.name}</p><p className="text-xs text-smoke">@{rv.user?.username}</p></div>
                        <span className="text-turmeric">{'★'.repeat(rv.overall)}</span>
                      </div>
                      {rv.review && <p className="text-sm text-smoke italic leading-relaxed">"{rv.review}"</p>}
                      <div className="flex gap-4 mt-2 text-xs text-smoke/50">
                        {rv.taste&&<span>Taste: {rv.taste}★</span>}{rv.difficulty&&<span>Difficulty: {rv.difficulty}★</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Comments */}
            <div>
              <p className="text-xs tracking-widest uppercase text-smoke mb-4">Discussion ({comments.length})</p>
              {isAuthenticated && (
                <div className="flex gap-3 mb-6">
                  <div className="w-8 h-8 bg-ash border border-saffron/20 flex-shrink-0 flex items-center justify-center text-saffron text-xs font-medium">{user?.name?.charAt(0).toUpperCase()}</div>
                  <div className="flex-1">
                    <textarea value={commentTxt} onChange={e=>setCommentTxt(e.target.value)} rows={2} className="input-base resize-none text-sm mb-2" placeholder="Share a thought..."/>
                    <button onClick={()=>{if(!commentTxt.trim())return;commentMut.mutate({content:commentTxt,refType:'Recipe',refId:params.id});}} disabled={!commentTxt.trim()||commentMut.isPending} className="btn-primary text-xs py-2 px-4 disabled:opacity-50">Post Comment</button>
                  </div>
                </div>
              )}
              <div className="space-y-5">
                {comments.map((c:any) => (
                  <div key={c._id} className="flex gap-3">
                    <div className="w-8 h-8 bg-ash border border-white/10 flex-shrink-0 flex items-center justify-center text-smoke text-xs overflow-hidden">
                      {c.author?.avatar?<img src={c.author.avatar} className="w-full h-full object-cover" alt=""/>:c.author?.name?.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-cream font-medium">{c.author?.name}</span>
                        <span className="text-xs text-smoke/40">{new Date(c.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-sm text-smoke leading-relaxed">{c.content}</p>
                      {isAuthenticated && <button onClick={()=>setReplyTo(replyTo===c._id?null:c._id)} className="text-xs text-smoke/40 hover:text-saffron transition-colors mt-1">Reply</button>}
                      {replyTo===c._id && (
                        <div className="flex gap-2 mt-2">
                          <textarea value={replyTxt} onChange={e=>setReplyTxt(e.target.value)} rows={1} className="input-base resize-none text-xs flex-1" placeholder={`Reply to ${c.author?.name}...`}/>
                          <button onClick={()=>{if(!replyTxt.trim())return;commentMut.mutate({content:replyTxt,refType:'Recipe',refId:params.id,parentComment:c._id});}} disabled={!replyTxt.trim()} className="btn-primary text-xs py-1.5 px-3 disabled:opacity-50">Reply</button>
                        </div>
                      )}
                      {c.replies?.length > 0 && (
                        <div className="mt-3 pl-4 border-l border-white/8 space-y-3">
                          {c.replies.map((rep:any)=>(
                            <div key={rep._id} className="flex gap-2">
                              <div className="w-6 h-6 bg-ash border border-white/8 flex-shrink-0 flex items-center justify-center text-smoke text-xs overflow-hidden">
                                {rep.author?.avatar?<img src={rep.author.avatar} className="w-full h-full object-cover" alt=""/>:rep.author?.name?.charAt(0)}
                              </div>
                              <div><span className="text-xs text-cream font-medium">{rep.author?.name}</span><p className="text-xs text-smoke leading-relaxed mt-0.5">{rep.content}</p></div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {comments.length===0 && <p className="text-smoke/40 text-sm italic">No comments yet. Start the discussion!</p>}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5 — FIND / REQUEST */}
        {tab === 5 && (
          <div className="max-w-3xl space-y-8">
            <div>
              <h3 className="font-serif text-3xl font-light text-cream mb-2">Find This Dish Near You</h3>
              <p className="text-smoke text-sm mb-4 leading-relaxed">Restaurants and chefs who prepare this recipe. Enter your city to search locally.</p>
              <input value={reqForm.city} onChange={e=>setReqForm(f=>({...f,city:e.target.value}))} className="input-base max-w-xs" placeholder="Your city..."/>
            </div>
            {providers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {providers.map((p:any) => (
                  <div key={p._id} className="card card-hover p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-coal border border-saffron/20 flex-shrink-0 flex items-center justify-center text-saffron overflow-hidden">
                        {p.avatar?<img src={p.avatar} className="w-full h-full object-cover" alt=""/>:p.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm text-cream">{p.name}{p.isVerified&&<span className="text-teal text-xs ml-1">✓</span>}</p>
                        <p className="text-xs text-smoke capitalize">{p.type} · {p.location?.city}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(p.services||{}).filter(([,v])=>v).map(([k])=><span key={k} className="badge text-xs py-0.5 px-2 capitalize">{k}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            ) : reqForm.city && <p className="text-smoke text-sm italic">No providers found in {reqForm.city}.</p>}

            {/* Raise request */}
            <div className="p-6 bg-saffron/5 border border-saffron/20">
              <h4 className="font-serif text-xl text-cream mb-2">Raise a Requirement</h4>
              <p className="text-smoke text-xs mb-5 leading-relaxed">No one serves this dish near you? Post a request — local chefs respond directly.</p>
              {isAuthenticated ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className="input-label">City *</label><input value={reqForm.city} onChange={e=>setReqForm(f=>({...f,city:e.target.value}))} className="input-base text-sm"/></div>
                    <div><label className="input-label">Country *</label><input value={reqForm.country} onChange={e=>setReqForm(f=>({...f,country:e.target.value}))} className="input-base text-sm"/></div>
                  </div>
                  <div>
                    <label className="input-label">Service Type</label>
                    <select value={reqForm.serviceType} onChange={e=>setReqForm(f=>({...f,serviceType:e.target.value}))} className="input-base text-sm">
                      {['delivery','dineIn','takeaway','virtual','mealKit'].map(s=><option key={s} value={s} className="capitalize">{s}</option>)}
                    </select>
                  </div>
                  <input value={reqForm.dietaryNotes} onChange={e=>setReqForm(f=>({...f,dietaryNotes:e.target.value}))} className="input-base text-sm" placeholder="Dietary notes..."/>
                  <input type="number" value={reqForm.budget} onChange={e=>setReqForm(f=>({...f,budget:e.target.value}))} className="input-base text-sm" placeholder="Max budget ₹ (optional)"/>
                  <button onClick={()=>{
                    if(!reqForm.city||!reqForm.country){toast.error('City and country required.');return;}
                    requestMut.mutate({recipe:params.id,location:{city:reqForm.city,country:reqForm.country},serviceType:reqForm.serviceType,dietaryNotes:reqForm.dietaryNotes,budget:reqForm.budget?+reqForm.budget:null,servings:persons,spiceLevel});
                  }} disabled={requestMut.isPending} className="btn-primary disabled:opacity-50">
                    {requestMut.isPending?'Raising...':'Raise Requirement →'}
                  </button>
                </div>
              ) : <p className="text-smoke text-sm"><Link href="/auth/login" className="text-saffron hover:underline">Log in</Link> to raise a requirement.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
