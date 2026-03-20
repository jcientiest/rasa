'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { recipeApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

const DIET_TYPES  = ['vegetarian','vegan','keto','paleo','glutenFree','dairyFree'];
const CATEGORIES  = ['breakfast','lunch','dinner','snack','dessert','drink','other'];
const CUISINES    = ['Indian','Lebanese','Japanese','Italian','Mexican','Chinese','French','Thai','Greek','Middle Eastern','Other'];
const ING_CATS    = ['produce','protein','dairy','grain','spice','oil','other'];

interface Ingredient { name:string; baseQty:number; unit:string; pricePerBase:number; isSpice:boolean; category:string; substitutes:{name:string;note:string}[]; }
interface Step       { stepNumber:number; title:string; description:string; timerSeconds:number; tip:string; }

export default function CreateRecipePage() {
  const router = useRouter();
  const [step, setStep] = useState(1); // wizard step 1-4

  // Basic info
  const [basic, setBasic] = useState({
    title:'', description:'', cuisine:'', region:'', category:'dinner',
    prepTime:10, cookTime:20, baseServings:2, difficulty:'easy',
    defaultSpiceLevel:'medium',
    spiceLevelNotes:{ mild:'', medium:'', spicy:'' },
    dietType:[] as string[], tags:'',
  });

  // Ingredients
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name:'', baseQty:1, unit:'', pricePerBase:0, isSpice:false, category:'produce', substitutes:[] },
  ]);

  // Steps
  const [steps, setSteps] = useState<Step[]>([
    { stepNumber:1, title:'', description:'', timerSeconds:0, tip:'' },
  ]);

  // Media
  const [coverImage, setCoverImage] = useState<File|null>(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [videos, setVideos] = useState([{ youtubeId:'', title:'', duration:'' }]);

  const createMutation = useMutation({
    mutationFn: (fd: FormData) => recipeApi.create(fd),
    onSuccess: (res) => { toast.success('Recipe published!'); router.push(`/recipes/${res.data.data._id}`); },
    onError:   (e:any) => toast.error(e?.response?.data?.message || 'Error publishing recipe.'),
  });

  const handleSubmit = () => {
    if (!basic.title || !basic.cuisine || !basic.description) { toast.error('Please fill in title, description, and cuisine.'); return; }
    if (ingredients.some(i => !i.name || !i.unit)) { toast.error('All ingredients need a name and unit.'); return; }
    if (steps.some(s => !s.title || !s.description)) { toast.error('All steps need a title and description.'); return; }

    const fd = new FormData();
    if (coverImage) fd.append('coverImage', coverImage);
    Object.entries(basic).forEach(([k,v]) => {
      if (k === 'dietType') fd.append(k, JSON.stringify(v));
      else if (k === 'spiceLevelNotes') fd.append(k, JSON.stringify(v));
      else fd.append(k, String(v));
    });
    fd.append('ingredients', JSON.stringify(ingredients));
    fd.append('steps', JSON.stringify(steps.map((s,i) => ({ ...s, stepNumber: i+1 }))));
    fd.append('videos', JSON.stringify(videos.filter(v => v.youtubeId)));
    fd.append('tags', basic.tags.split(',').map(t=>t.trim()).filter(Boolean).join(','));
    createMutation.mutate(fd);
  };

  // Ingredient helpers
  const addIng = () => setIngredients(i => [...i, { name:'',baseQty:1,unit:'',pricePerBase:0,isSpice:false,category:'produce',substitutes:[] }]);
  const delIng = (i:number) => setIngredients(ings => ings.filter((_,idx)=>idx!==i));
  const setIng = (i:number, k:string, v:any) => setIngredients(ings => ings.map((ing,idx)=>idx===i?{...ing,[k]:v}:ing));

  // Step helpers
  const addStep = () => setSteps(s => [...s, { stepNumber:s.length+1, title:'', description:'', timerSeconds:0, tip:'' }]);
  const delStep = (i:number) => setSteps(s => s.filter((_,idx)=>idx!==i));
  const setStepF = (i:number, k:string, v:any) => setSteps(s => s.map((step,idx)=>idx===i?{...step,[k]:v}:step));

  const WIZARD_STEPS = ['Basic Info','Ingredients','Method','Media & Publish'];

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-4xl mx-auto">
      <div className="py-10">
        <p className="section-label">Share your recipe</p>
        <h1 className="section-title text-5xl">Create<br/><em className="text-saffron">Recipe</em></h1>
      </div>

      {/* Wizard progress */}
      <div className="flex items-center gap-2 mb-10">
        {WIZARD_STEPS.map((l,i) => (
          <div key={i} className="flex items-center gap-2">
            <button onClick={() => setStep(i+1)}
              className={`w-7 h-7 text-xs font-medium transition-all flex items-center justify-center ${step===i+1?'bg-saffron text-coal':step>i+1?'bg-leaf/30 text-leaf border border-leaf/30':'border border-white/10 text-smoke'}`}>
              {step>i+1 ? '✓' : i+1}
            </button>
            <span className={`text-xs tracking-wider uppercase hidden sm:block ${step===i+1?'text-cream':'text-smoke/50'}`}>{l}</span>
            {i<3 && <div className={`hidden sm:block w-8 h-px ${step>i+1?'bg-leaf/40':'bg-white/8'}`}/>}
          </div>
        ))}
      </div>

      {/* ── STEP 1: Basic Info ── */}
      {step===1 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="input-label">Recipe Title *</label>
              <input value={basic.title} onChange={e=>setBasic(b=>({...b,title:e.target.value}))} className="input-base text-lg" placeholder="Dal Tadka" />
            </div>
            <div className="md:col-span-2">
              <label className="input-label">Description *</label>
              <textarea value={basic.description} onChange={e=>setBasic(b=>({...b,description:e.target.value}))} rows={3} className="input-base resize-none" placeholder="Tell the story of this dish..." />
            </div>
            <div>
              <label className="input-label">Cuisine *</label>
              <select value={basic.cuisine} onChange={e=>setBasic(b=>({...b,cuisine:e.target.value}))} className="input-base">
                <option value="">Select cuisine</option>
                {CUISINES.map(c=><option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Region / Origin</label>
              <input value={basic.region} onChange={e=>setBasic(b=>({...b,region:e.target.value}))} className="input-base" placeholder="Punjab, North India" />
            </div>
            <div>
              <label className="input-label">Category</label>
              <select value={basic.category} onChange={e=>setBasic(b=>({...b,category:e.target.value}))} className="input-base">
                {CATEGORIES.map(c=><option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Difficulty</label>
              <select value={basic.difficulty} onChange={e=>setBasic(b=>({...b,difficulty:e.target.value}))} className="input-base">
                {['easy','medium','hard'].map(d=><option key={d} value={d} className="capitalize">{d}</option>)}
              </select>
            </div>
            <div>
              <label className="input-label">Prep Time (min)</label>
              <input type="number" min={0} value={basic.prepTime} onChange={e=>setBasic(b=>({...b,prepTime:+e.target.value}))} className="input-base" />
            </div>
            <div>
              <label className="input-label">Cook Time (min)</label>
              <input type="number" min={0} value={basic.cookTime} onChange={e=>setBasic(b=>({...b,cookTime:+e.target.value}))} className="input-base" />
            </div>
            <div>
              <label className="input-label">Base Servings</label>
              <input type="number" min={1} value={basic.baseServings} onChange={e=>setBasic(b=>({...b,baseServings:+e.target.value}))} className="input-base" />
            </div>
            <div>
              <label className="input-label">Default Spice Level</label>
              <div className="flex gap-2">
                {(['mild','medium','spicy'] as const).map(l=>(
                  <button key={l} onClick={()=>setBasic(b=>({...b,defaultSpiceLevel:l}))}
                    className={`px-4 py-2.5 text-xs tracking-wider uppercase border transition-all flex-1 ${basic.defaultSpiceLevel===l?'bg-saffron text-coal border-saffron':'border-white/10 text-smoke hover:border-saffron/40'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Spice level notes */}
          <div>
            <p className="input-label mb-3">Spice level notes (shown to users)</p>
            {(['mild','medium','spicy'] as const).map(l=>(
              <div key={l} className="mb-2">
                <label className="text-xs text-smoke capitalize mb-1 block">{l}</label>
                <input value={basic.spiceLevelNotes[l]} onChange={e=>setBasic(b=>({...b,spiceLevelNotes:{...b.spiceLevelNotes,[l]:e.target.value}}))} className="input-base text-sm" placeholder={`Describe the ${l} version...`} />
              </div>
            ))}
          </div>

          {/* Diet types */}
          <div>
            <label className="input-label">Dietary Tags</label>
            <div className="flex flex-wrap gap-2">
              {DIET_TYPES.map(d=>(
                <button key={d} onClick={()=>setBasic(b=>({...b,dietType:b.dietType.includes(d)?b.dietType.filter(x=>x!==d):[...b.dietType,d]}))}
                  className={`px-3 py-1.5 text-xs tracking-wider border transition-all capitalize ${basic.dietType.includes(d)?'bg-teal/20 border-teal text-teal':'border-white/10 text-smoke hover:border-teal/40'}`}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="input-label">Tags (comma separated)</label>
            <input value={basic.tags} onChange={e=>setBasic(b=>({...b,tags:e.target.value}))} className="input-base" placeholder="dal, lentils, indian, highprotein" />
          </div>

          <div className="flex justify-end"><button onClick={()=>setStep(2)} className="btn-primary">Next: Ingredients →</button></div>
        </div>
      )}

      {/* ── STEP 2: Ingredients ── */}
      {step===2 && (
        <div>
          <p className="text-sm text-smoke mb-6 leading-relaxed">Add all ingredients. Mark spices separately — they scale differently when portions change.</p>

          <div className="space-y-3 mb-4">
            {ingredients.map((ing,i) => (
              <div key={i} className="bg-ash border border-white/5 p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                  <div className="md:col-span-2">
                    <label className="input-label text-xs">Name</label>
                    <input value={ing.name} onChange={e=>setIng(i,'name',e.target.value)} className="input-base text-sm" placeholder="Yellow Lentils" />
                  </div>
                  <div>
                    <label className="input-label text-xs">Quantity</label>
                    <input type="number" min={0} step={0.1} value={ing.baseQty} onChange={e=>setIng(i,'baseQty',+e.target.value)} className="input-base text-sm" />
                  </div>
                  <div>
                    <label className="input-label text-xs">Unit</label>
                    <input value={ing.unit} onChange={e=>setIng(i,'unit',e.target.value)} className="input-base text-sm" placeholder="g, ml, tsp..." />
                  </div>
                  <div>
                    <label className="input-label text-xs">Price (₹)</label>
                    <input type="number" min={0} value={ing.pricePerBase} onChange={e=>setIng(i,'pricePerBase',+e.target.value)} className="input-base text-sm" />
                  </div>
                  <div>
                    <label className="input-label text-xs">Category</label>
                    <select value={ing.category} onChange={e=>setIng(i,'category',e.target.value)} className="input-base text-sm">
                      {ING_CATS.map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="flex items-end pb-0.5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-smoke">
                      <div onClick={()=>setIng(i,'isSpice',!ing.isSpice)} className={`w-5 h-5 border flex items-center justify-center transition-all rounded-sm ${ing.isSpice?'bg-turmeric border-turmeric':'border-white/30'}`}>
                        {ing.isSpice&&<span className="text-coal text-xs">✓</span>}
                      </div>
                      Is Spice
                    </label>
                  </div>
                  <div className="flex items-end">
                    {ingredients.length>1 && (
                      <button onClick={()=>delIng(i)} className="text-xs px-3 py-2 border border-red-500/20 text-red-400 hover:bg-red-900/20 transition-colors">Remove</button>
                    )}
                  </div>
                </div>
                {/* Substitution */}
                <div>
                  <label className="input-label text-xs">Substitution (optional)</label>
                  <input
                    placeholder="e.g. butter (instead of ghee)"
                    className="input-base text-xs"
                    onBlur={e => {
                      if (e.target.value) {
                        const [name, ...rest] = e.target.value.split('(');
                        setIng(i, 'substitutes', [{ name: name.trim(), note: rest.join('(').replace(')','').trim() }]);
                        e.target.value = '';
                      }
                    }}
                  />
                  {ing.substitutes.length>0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ing.substitutes.map((s,si)=>(
                        <span key={si} className="text-xs px-2 py-1 bg-turmeric/10 border border-turmeric/20 text-turmeric flex items-center gap-1">
                          {s.name} {s.note && <span className="text-smoke/60">({s.note})</span>}
                          <button onClick={()=>setIng(i,'substitutes',ing.substitutes.filter((_,x)=>x!==si))} className="text-smoke/50 hover:text-red-400 ml-1">×</button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button onClick={addIng} className="btn-secondary text-xs mb-8">+ Add Ingredient</button>

          <div className="flex justify-between">
            <button onClick={()=>setStep(1)} className="btn-ghost">← Back</button>
            <button onClick={()=>setStep(3)} className="btn-primary">Next: Method →</button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Method ── */}
      {step===3 && (
        <div>
          <p className="text-sm text-smoke mb-6">Add cooking steps in order. Include a timer for steps that require waiting.</p>

          <div className="space-y-4 mb-4">
            {steps.map((s,i) => (
              <div key={i} className="bg-ash border border-white/5 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <span className="font-serif text-3xl text-saffron/30 font-light w-8">0{i+1}</span>
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="input-label text-xs">Step Title</label>
                      <input value={s.title} onChange={e=>setStepF(i,'title',e.target.value)} className="input-base text-sm" placeholder="Soak the lentils" />
                    </div>
                    <div>
                      <label className="input-label text-xs">Timer (seconds, 0 = none)</label>
                      <input type="number" min={0} value={s.timerSeconds} onChange={e=>setStepF(i,'timerSeconds',+e.target.value)} className="input-base text-sm" placeholder="1200" />
                    </div>
                  </div>
                  {steps.length>1 && (
                    <button onClick={()=>delStep(i)} className="text-smoke/40 hover:text-red-400 transition-colors text-lg mt-4">×</button>
                  )}
                </div>
                <div className="space-y-2">
                  <div>
                    <label className="input-label text-xs">Instructions</label>
                    <textarea value={s.description} onChange={e=>setStepF(i,'description',e.target.value)} rows={2} className="input-base text-sm resize-none" placeholder="Describe exactly what to do..." />
                  </div>
                  <div>
                    <label className="input-label text-xs">Pro Tip (optional)</label>
                    <input value={s.tip} onChange={e=>setStepF(i,'tip',e.target.value)} className="input-base text-sm" placeholder="The tadka is the soul of this dish..." />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button onClick={addStep} className="btn-secondary text-xs mb-8">+ Add Step</button>

          <div className="flex justify-between">
            <button onClick={()=>setStep(2)} className="btn-ghost">← Back</button>
            <button onClick={()=>setStep(4)} className="btn-primary">Next: Media →</button>
          </div>
        </div>
      )}

      {/* ── STEP 4: Media & Publish ── */}
      {step===4 && (
        <div className="space-y-6">
          {/* Cover image */}
          <div>
            <label className="input-label">Cover Image</label>
            <div
              className="border-2 border-dashed border-white/10 hover:border-saffron/40 transition-colors p-8 text-center cursor-pointer relative"
              onClick={() => document.getElementById('cover-upload')?.click()}
            >
              {coverPreview ? (
                <img src={coverPreview} alt="" className="max-h-48 mx-auto object-cover" />
              ) : (
                <div>
                  <p className="text-smoke text-sm mb-1">Click to upload cover image</p>
                  <p className="text-smoke/50 text-xs">JPG, PNG, WEBP — max 5MB</p>
                </div>
              )}
              <input
                id="cover-upload" type="file" accept="image/*" className="hidden"
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) { setCoverImage(file); setCoverPreview(URL.createObjectURL(file)); }
                }}
              />
            </div>
          </div>

          {/* YouTube videos */}
          <div>
            <label className="input-label">YouTube Videos (optional)</label>
            {videos.map((v,i) => (
              <div key={i} className="grid grid-cols-3 gap-3 mb-2">
                <input value={v.youtubeId} onChange={e=>setVideos(vs=>vs.map((vid,idx)=>idx===i?{...vid,youtubeId:e.target.value}:vid))} className="input-base text-sm" placeholder="YouTube Video ID" />
                <input value={v.title} onChange={e=>setVideos(vs=>vs.map((vid,idx)=>idx===i?{...vid,title:e.target.value}:vid))} className="input-base text-sm" placeholder="Video title" />
                <input value={v.duration} onChange={e=>setVideos(vs=>vs.map((vid,idx)=>idx===i?{...vid,duration:e.target.value}:vid))} className="input-base text-sm" placeholder="8:24" />
              </div>
            ))}
            <button onClick={()=>setVideos(v=>[...v,{youtubeId:'',title:'',duration:''}])} className="text-xs text-smoke hover:text-saffron transition-colors">+ Add another video</button>
          </div>

          {/* Summary */}
          <div className="bg-ash border border-saffron/15 p-6">
            <p className="text-xs tracking-widest uppercase text-smoke mb-4">Recipe Summary</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {[
                { l:'Title',       v:basic.title || '—' },
                { l:'Cuisine',     v:basic.cuisine || '—' },
                { l:'Servings',    v:basic.baseServings },
                { l:'Total Time',  v:`${basic.prepTime + basic.cookTime} min` },
                { l:'Ingredients', v:ingredients.filter(i=>i.name).length },
                { l:'Steps',       v:steps.filter(s=>s.title).length },
                { l:'Diet Tags',   v:basic.dietType.length || '—' },
                { l:'Videos',      v:videos.filter(v=>v.youtubeId).length },
              ].map(s => (
                <div key={s.l}>
                  <p className="font-serif text-xl text-saffron">{s.v}</p>
                  <p className="text-xs text-smoke uppercase tracking-wider">{s.l}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button onClick={()=>setStep(3)} className="btn-ghost">← Back</button>
            <button onClick={handleSubmit} disabled={createMutation.isPending} className="btn-primary disabled:opacity-50">
              {createMutation.isPending ? 'Publishing...' : 'Publish Recipe →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
