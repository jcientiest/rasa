'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pantryApi } from '@/lib/api';
import { PantryItem } from '@/types';
import toast from 'react-hot-toast';

const CATS = ['all','produce','protein','dairy','grain','spice','oil','other'];

export default function PantryPage() {
  const qc = useQueryClient();
  const [cat,      setCat]    = useState('all');
  const [search,   setSearch] = useState('');
  const [showLow,  setShowLow]= useState(false);
  const [showExp,  setShowExp]= useState(false);
  const [modal,    setModal]  = useState(false);
  const [editing,  setEditing]= useState<PantryItem | null>(null);
  const [form, setForm] = useState({ name:'', category:'produce', quantity:0, unit:'', lowStockThreshold:0, expiryDate:'', notes:'' });
  // Deduct state
  const [deductModal,  setDeductModal]  = useState(false);
  const [deductInput,  setDeductInput]  = useState('');
  const [deductPreview,setDeductPreview]= useState<any>(null);

  const params: any = { category: cat === 'all' ? undefined : cat, search: search || undefined, isLow: showLow || undefined, isExpired: showExp || undefined };
  const { data, isLoading } = useQuery({ queryKey: ['pantry', params], queryFn: () => pantryApi.list(params) });
  const { data: shoppingData } = useQuery({ queryKey: ['shopping-list'], queryFn: pantryApi.shoppingList });
  const { data: expiryData }   = useQuery({ queryKey: ['expiry'],         queryFn: () => pantryApi.expiryAlerts(7) });

  const items: PantryItem[]   = data?.data?.data || [];
  const stats                 = data?.data?.stats || { total: 0, low: 0, expired: 0 };
  const shopping: any[]       = shoppingData?.data?.data || [];
  const expiring: PantryItem[]= expiryData?.data?.data || [];

  const deductMutation = useMutation({
    mutationFn: (data: any) => pantryApi.deduct(data),
    onSuccess: (res) => {
      if (res.data.requiresConfirmation) {
        setDeductPreview(res.data.preview);
      } else {
        qc.invalidateQueries({ queryKey: ['pantry'] });
        setDeductModal(false);
        setDeductPreview(null);
        setDeductInput('');
        toast.success(`Deducted ${res.data.deducted} ingredients from pantry.`);
        if (res.data.notifications > 0) toast(`⚠ ${res.data.notifications} low-stock alert(s) triggered`, { icon: '⚠️' });
      }
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error'),
  });

  const parseDeductInput = () => {
    // Parse format: "200g Yellow Lentils, 2tbsp Ghee" or structured
    const lines = deductInput.split('\n').filter(Boolean);
    return lines.map(line => {
      const match = line.match(/^([0-9.]+)\s*([a-zA-Z]+)\s+(.+)$/);
      if (match) return { qty: parseFloat(match[1]), unit: match[2], name: match[3].trim() };
      return null;
    }).filter(Boolean);
  };

  const addMutation = useMutation({
    mutationFn: (d: any) => editing ? pantryApi.update(editing._id, d) : pantryApi.add(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pantry'] }); setModal(false); setEditing(null); toast.success(editing ? 'Updated!' : 'Added!'); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Error'),
  });
  const deleteMutation = useMutation({
    mutationFn: pantryApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pantry'] }); toast.success('Removed.'); },
  });
  const restockMutation = useMutation({
    mutationFn: ({ id, qty }: any) => pantryApi.restock(id, { quantity: qty }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pantry'] }); toast.success('Restocked!'); },
  });

  const openAdd = () => { setEditing(null); setForm({ name:'',category:'produce',quantity:0,unit:'',lowStockThreshold:0,expiryDate:'',notes:'' }); setModal(true); };
  const openEdit = (item: PantryItem) => { setEditing(item); setForm({ name: item.name, category: item.category, quantity: item.quantity, unit: item.unit, lowStockThreshold: item.lowStockThreshold, expiryDate: item.expiryDate?.slice(0,10)||'', notes: item.notes }); setModal(true); };

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-7xl mx-auto">
      {/* Header */}
      <div className="py-12 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
        <div>
          <p className="section-label">Kitchen</p>
          <h1 className="section-title text-6xl">Pantry<br/><em className="text-saffron">Manager</em></h1>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setDeductModal(true)} className="btn-secondary">- Deduct Used</button>
          <button onClick={openAdd} className="btn-primary">+ Add Ingredient</button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-0.5 mb-8">
        {[
          { v: stats.total, l: 'Ingredients', col: 'text-cream' },
          { v: stats.low,   l: 'Low Stock',   col: 'text-saffron', click: () => setShowLow(l => !l) },
          { v: stats.expired, l: 'Expired',   col: 'text-red-400', click: () => setShowExp(l => !l) },
        ].map(s => (
          <div key={s.l} className={`stat-block bg-ash border border-white/5 cursor-pointer hover:border-saffron/20 transition-colors ${s.click ? '' : ''}`} onClick={s.click}>
            <span className={`stat-val ${s.col}`}>{s.v}</span>
            <span className="stat-lbl">{s.l}</span>
          </div>
        ))}
      </div>

      {/* Expiry alerts */}
      {expiring.length > 0 && (
        <div className="mb-6 p-4 bg-red-900/10 border border-red-500/20">
          <p className="text-xs tracking-widest uppercase text-red-400 mb-3">Expiring within 7 days</p>
          <div className="flex flex-wrap gap-3">
            {expiring.map(item => (
              <span key={item._id} className="text-xs px-3 py-1.5 border border-red-500/30 text-red-300">
                {item.name} — {new Date(item.expiryDate!).toLocaleDateString()}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar filters */}
        <aside>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search pantry..." className="input-base mb-4 text-sm" />
          <div className="space-y-1">
            {CATS.map(c => (
              <button key={c} onClick={() => setCat(c)}
                className={`block w-full text-left py-2 px-3 text-xs tracking-wider uppercase transition-colors capitalize ${cat === c ? 'text-saffron bg-saffron/5' : 'text-smoke hover:text-cream'}`}>
                {c}
              </button>
            ))}
          </div>

          {/* Shopping list */}
          {shopping.length > 0 && (
            <div className="mt-8">
              <p className="text-xs tracking-widest uppercase text-saffron mb-3">Need to Buy ({shopping.length})</p>
              {shopping.map(s => (
                <div key={s.name} className="py-2 border-b border-white/4 last:border-b-0">
                  <p className="text-xs text-cream">{s.name}</p>
                  <p className="text-xs text-smoke">{s.reason} · Buy {s.toBuy} {s.unit}</p>
                </div>
              ))}
              <button onClick={() => {
                const txt = shopping.map(s => `• ${s.name}: ${s.toBuy} ${s.unit}`).join('\n');
                navigator.clipboard.writeText(txt).then(() => toast.success('Shopping list copied!'));
              }} className="btn-secondary w-full mt-3 text-xs py-2">Copy List</button>
            </div>
          )}
        </aside>

        {/* Ingredient table */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="space-y-2">{Array.from({length:5}).map((_,i) => <div key={i} className="skeleton h-16" />)}</div>
          ) : items.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-serif text-4xl text-smoke/30 mb-3">Empty pantry</p>
              <button onClick={openAdd} className="btn-primary">Add your first ingredient</button>
            </div>
          ) : (
            <div className="space-y-0.5">
              {/* Header */}
              <div className="grid grid-cols-12 gap-2 px-4 py-2 text-xs tracking-widest uppercase text-smoke border-b border-white/6">
                <span className="col-span-4">Ingredient</span>
                <span className="col-span-2">Quantity</span>
                <span className="col-span-2">Category</span>
                <span className="col-span-2">Expiry</span>
                <span className="col-span-2 text-right">Actions</span>
              </div>
              {items.map(item => (
                <div key={item._id} className={`grid grid-cols-12 gap-2 px-4 py-3 items-center bg-ash border-b border-white/4 last:border-b-0 hover:bg-white/2 transition-colors ${item.isExpired ? 'border-l-2 border-l-red-500' : item.isLow ? 'border-l-2 border-l-saffron' : ''}`}>
                  <div className="col-span-4">
                    <p className="text-sm text-cream">{item.name}</p>
                    {item.isLow && <span className="text-xs text-saffron">Low stock</span>}
                    {item.isExpired && <span className="text-xs text-red-400">Expired</span>}
                  </div>
                  <div className="col-span-2 text-sm">
                    <span className={item.isLow ? 'text-saffron' : 'text-cream'}>{item.quantity}</span>
                    <span className="text-smoke ml-1 text-xs">{item.unit}</span>
                  </div>
                  <div className="col-span-2 text-xs text-smoke capitalize">{item.category}</div>
                  <div className="col-span-2 text-xs text-smoke">
                    {item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : '—'}
                  </div>
                  <div className="col-span-2 flex gap-1 justify-end">
                    <button onClick={() => restockMutation.mutate({ id: item._id, qty: item.preferredQty || 100 })} className="text-xs px-2 py-1 border border-teal/30 text-teal hover:bg-teal hover:text-white transition-all">+</button>
                    <button onClick={() => openEdit(item)} className="text-xs px-2 py-1 border border-white/10 text-smoke hover:border-saffron hover:text-saffron transition-all">Edit</button>
                    <button onClick={() => { if (confirm('Remove?')) deleteMutation.mutate(item._id); }} className="text-xs px-2 py-1 border border-white/10 text-smoke hover:border-red-500 hover:text-red-400 transition-all">×</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modal && (
        <div className="fixed inset-0 bg-coal/90 z-50 flex items-center justify-center p-4">
          <div className="bg-ash border border-saffron/20 p-8 w-full max-w-md">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-2xl text-cream">{editing ? 'Edit' : 'Add'} Ingredient</h3>
              <button onClick={() => setModal(false)} className="text-smoke hover:text-cream text-xl">✕</button>
            </div>
            <div className="space-y-4">
              {[['name','Name','text'],['unit','Unit (g, ml, pcs...)','text']].map(([k,l,t]) => (
                <div key={k}>
                  <label className="input-label">{l}</label>
                  <input type={t} value={(form as any)[k]} onChange={e => setForm(f => ({...f,[k]:e.target.value}))} className="input-base" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="input-label">Quantity</label>
                  <input type="number" value={form.quantity} onChange={e => setForm(f => ({...f,quantity:+e.target.value}))} className="input-base" />
                </div>
                <div>
                  <label className="input-label">Low Stock Alert</label>
                  <input type="number" value={form.lowStockThreshold} onChange={e => setForm(f => ({...f,lowStockThreshold:+e.target.value}))} className="input-base" />
                </div>
              </div>
              <div>
                <label className="input-label">Category</label>
                <select value={form.category} onChange={e => setForm(f => ({...f,category:e.target.value}))} className="input-base">
                  {['produce','protein','dairy','grain','spice','oil','other'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="input-label">Expiry Date (optional)</label>
                <input type="date" value={form.expiryDate} onChange={e => setForm(f => ({...f,expiryDate:e.target.value}))} className="input-base" />
              </div>
              <button onClick={() => addMutation.mutate(form)} disabled={!form.name||!form.unit} className="btn-primary w-full flex justify-center disabled:opacity-50">
                {editing ? 'Update' : 'Add to Pantry'} →
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Deduct Modal */}
      {deductModal && (
        <div className="fixed inset-0 bg-coal/90 z-50 flex items-center justify-center p-4">
          <div className="bg-ash border border-saffron/20 p-8 w-full max-w-lg">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-serif text-2xl text-cream">Deduct Used Ingredients</h3>
              <button onClick={() => { setDeductModal(false); setDeductPreview(null); setDeductInput(''); }} className="text-smoke hover:text-cream text-xl">✕</button>
            </div>

            {!deductPreview ? (
              <>
                <p className="text-smoke text-xs mb-4 leading-relaxed">Enter ingredients used (one per line):<br/>Format: <span className="text-turmeric">200 g Yellow Lentils</span></p>
                <textarea value={deductInput} onChange={e => setDeductInput(e.target.value)} rows={5} className="input-base resize-none mb-4" placeholder={'200 g Yellow Lentils\n2 tbsp Ghee\n3 pcs Tomatoes'}/>
                <button onClick={() => {
                  const parsed = parseDeductInput();
                  if (!parsed.length) { toast.error('No valid ingredients found. Use format: 200 g Lentils'); return; }
                  deductMutation.mutate({ ingredients: parsed.map((p:any) => ({ name: p.name, qty: p.qty, unit: p.unit })), confirmed: false });
                }} disabled={!deductInput.trim() || deductMutation.isPending} className="btn-primary w-full flex justify-center disabled:opacity-50">
                  Preview Changes →
                </button>
              </>
            ) : (
              <>
                <p className="text-xs tracking-widest uppercase text-smoke mb-4">Review deductions</p>
                <div className="space-y-2 mb-5">
                  {deductPreview.map((item: any, i: number) => (
                    <div key={i} className={`flex justify-between items-center p-3 text-sm ${item.found ? 'bg-coal border border-white/5' : 'bg-red-900/10 border border-red-500/20'}`}>
                      <div>
                        <span className="text-cream">{item.name}</span>
                        {!item.found && <span className="text-xs text-red-400 ml-2">Not in pantry</span>}
                      </div>
                      {item.found && (
                        <div className="text-right">
                          <div className="text-xs text-smoke">{item.current} → <span className={item.willGoLow ? 'text-saffron font-medium' : 'text-teal'}>{item.after} {item.unit}</span></div>
                          {item.willGoLow && <div className="text-xs text-saffron">⚠ Will go low</div>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => deductMutation.mutate({ ingredients: deductPreview.filter((p:any) => p.found).map((p:any) => ({ name: p.name, qty: p.deduct, unit: p.unit })), confirmed: true })}
                    disabled={deductMutation.isPending} className="btn-primary flex-1 flex justify-center disabled:opacity-50">
                    {deductMutation.isPending ? 'Deducting...' : 'Confirm Deduct →'}
                  </button>
                  <button onClick={() => setDeductPreview(null)} className="btn-ghost">Back</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
