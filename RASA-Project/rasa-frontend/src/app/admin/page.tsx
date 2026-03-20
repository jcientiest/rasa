'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chefApi, api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);

const adminApi = {
  stats:      () => api.get('/admin/stats'),
  userGrowth: (period: number) => api.get('/admin/analytics/users', { params: { period } }),
  recipes:    () => api.get('/admin/analytics/recipes'),
  engagement: () => api.get('/admin/analytics/engagement'),
  users:      (params?: any) => api.get('/admin/users', { params }),
  toggleUser: (id: string) => api.put(`/admin/users/${id}/toggle`),
};

const CHART_OPTS = {
  responsive: true,
  plugins: { legend: { display: false } },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#9C8C78', font: { size: 10 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#9C8C78', font: { size: 10 } } },
  },
};

export default function AdminPage() {
  const { user }  = useAuthStore();
  const router    = useRouter();
  const qc        = useQueryClient();
  const [tab, setTab]         = useState<'overview'|'analytics'|'chefs'|'users'>('overview');
  const [period, setPeriod]   = useState(30);
  const [userSearch, setUS]   = useState('');
  const [rejectingId, setRI]  = useState<string|null>(null);
  const [rejectReason, setRR] = useState('');

  if (user?.role !== 'admin') { router.push('/'); return null; }

  const { data: statsData }   = useQuery({ queryKey: ['admin-stats'],          queryFn: adminApi.stats,               enabled: tab === 'overview' });
  const { data: growthData }  = useQuery({ queryKey: ['admin-growth', period], queryFn: () => adminApi.userGrowth(period), enabled: tab === 'analytics' });
  const { data: recipeData }  = useQuery({ queryKey: ['admin-recipes'],        queryFn: adminApi.recipes,             enabled: tab === 'analytics' });
  const { data: engageData }  = useQuery({ queryKey: ['admin-engage'],         queryFn: adminApi.engagement,          enabled: tab === 'analytics' });
  const { data: appsData }    = useQuery({ queryKey: ['chef-apps'],            queryFn: () => chefApi.applications({ status: 'pending' }), enabled: tab === 'chefs' });
  const { data: usersData }   = useQuery({ queryKey: ['admin-users', userSearch], queryFn: () => adminApi.users({ search: userSearch || undefined }), enabled: tab === 'users' });

  const approveMut = useMutation({ mutationFn: chefApi.approve,   onSuccess: () => { qc.invalidateQueries({ queryKey: ['chef-apps'] }); toast.success('Chef approved!'); } });
  const rejectMut  = useMutation({ mutationFn: ({ id, reason }: any) => chefApi.reject(id, { reason }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['chef-apps'] }); setRI(null); toast.success('Rejected.'); } });
  const toggleMut  = useMutation({ mutationFn: adminApi.toggleUser, onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }) });

  const stats     = statsData?.data?.data;
  const growth    = growthData?.data?.data || [];
  const recipes   = recipeData?.data?.data || {};
  const engage    = engageData?.data?.data || {};
  const apps      = appsData?.data?.data  || [];
  const usersList = usersData?.data?.data || [];

  // Chart datasets
  const growthChart = {
    labels:   growth.map((d: any) => d._id?.slice(5)), // MM-DD
    datasets: [{ label: 'New Users', data: growth.map((d: any) => d.count), borderColor: '#E8660A', backgroundColor: 'rgba(232,102,10,0.1)', fill: true, tension: 0.4, pointRadius: 2 }],
  };

  const cuisineChart = {
    labels:   (recipes.byCuisine || []).slice(0, 8).map((c: any) => c._id),
    datasets: [{ data: (recipes.byCuisine || []).slice(0, 8).map((c: any) => c.count), backgroundColor: ['#E8660A','#D4A017','#7B9E4A','#5BA4A4','#8B3A1E','#3D5A2E','#9C8C78','#2C2215'] }],
  };

  const postsChart = {
    labels:   (engage.postsOverTime || []).map((d: any) => d._id?.slice(5)),
    datasets: [{ label: 'Posts', data: (engage.postsOverTime || []).map((d: any) => d.count), backgroundColor: 'rgba(232,102,10,0.6)', borderRadius: 2 }],
  };

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-7xl mx-auto">
      <div className="py-10">
        <p className="section-label">Administration</p>
        <h1 className="section-title text-6xl">Admin<br/><em className="text-saffron">Dashboard</em></h1>
      </div>

      <div className="flex border-b border-white/6 mb-8 overflow-x-auto">
        {(['overview','analytics','chefs','users'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`tab-btn capitalize ${tab === t ? 'tab-btn-active' : ''}`}>{t}</button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {tab === 'overview' && (
        <div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-0.5 mb-10">
            {[
              { v: stats?.totalUsers,    l: 'Total Users',      col: 'text-cream' },
              { v: stats?.totalRecipes,  l: 'Recipes',          col: 'text-saffron' },
              { v: stats?.verifiedChefs, l: 'Verified Chefs',   col: 'text-teal' },
              { v: stats?.pendingChefs,  l: 'Pending Reviews',  col: 'text-turmeric' },
              { v: stats?.newUsers,      l: 'New (30 days)',     col: 'text-cream' },
              { v: stats?.totalPosts,    l: 'Total Posts',      col: 'text-cream' },
              { v: stats?.totalRatings,  l: 'Ratings',          col: 'text-cream' },
              { v: stats?.pendingChefs > 0 ? '⚠ Action needed' : '✓ All reviewed', l: 'Chef Queue', col: stats?.pendingChefs > 0 ? 'text-saffron text-sm' : 'text-teal text-sm' },
            ].map((s, i) => (
              <div key={i} className="stat-block bg-ash border border-white/5">
                <span className={`stat-val ${s.col}`}>{s.v ?? '—'}</span>
                <span className="stat-lbl">{s.l}</span>
              </div>
            ))}
          </div>

          {stats?.pendingChefs > 0 && (
            <div className="p-4 bg-saffron/5 border border-saffron/20 flex items-center justify-between mb-8">
              <p className="text-sm text-saffron">{stats.pendingChefs} chef application{stats.pendingChefs > 1 ? 's' : ''} waiting for review</p>
              <button onClick={() => setTab('chefs')} className="btn-primary text-xs py-2 px-4">Review Now →</button>
            </div>
          )}
        </div>
      )}

      {/* ── ANALYTICS ── */}
      {tab === 'analytics' && (
        <div className="space-y-10">
          {/* Period selector */}
          <div className="flex gap-2">
            {[7, 14, 30, 90].map(d => (
              <button key={d} onClick={() => setPeriod(d)}
                className={`px-4 py-2 text-xs tracking-wider uppercase border transition-all ${period === d ? 'bg-saffron text-coal border-saffron' : 'border-white/10 text-smoke hover:border-saffron/40'}`}>
                {d}d
              </button>
            ))}
          </div>

          {/* User growth line chart */}
          <div>
            <p className="text-xs tracking-widest uppercase text-smoke mb-4">User Growth — Last {period} Days</p>
            <div className="bg-ash p-6 border border-white/5">
              {growth.length > 0
                ? <Line data={growthChart} options={CHART_OPTS} height={80} />
                : <p className="text-smoke text-sm text-center py-10">No data for this period</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Cuisine distribution donut */}
            <div>
              <p className="text-xs tracking-widest uppercase text-smoke mb-4">Recipes by Cuisine</p>
              <div className="bg-ash p-6 border border-white/5 flex items-center justify-center" style={{ height: 280 }}>
                {(recipes.byCuisine || []).length > 0
                  ? <Doughnut data={cuisineChart} options={{ responsive: true, plugins: { legend: { position: 'right', labels: { color: '#9C8C78', font: { size: 11 }, boxWidth: 12 } } } }} />
                  : <p className="text-smoke text-sm">No data</p>}
              </div>
            </div>

            {/* Posts per day bar chart */}
            <div>
              <p className="text-xs tracking-widest uppercase text-smoke mb-4">Posts Activity</p>
              <div className="bg-ash p-6 border border-white/5">
                {(engage.postsOverTime || []).length > 0
                  ? <Bar data={postsChart} options={CHART_OPTS} height={200} />
                  : <p className="text-smoke text-sm text-center py-10">No data</p>}
              </div>
            </div>
          </div>

          {/* Top recipes table */}
          {(recipes.topViewed || []).length > 0 && (
            <div>
              <p className="text-xs tracking-widest uppercase text-smoke mb-4">Top Recipes by Views</p>
              <div className="bg-ash border border-white/5">
                <div className="grid grid-cols-12 px-5 py-2.5 text-xs tracking-widest uppercase text-smoke border-b border-white/6">
                  <span className="col-span-5">Recipe</span>
                  <span className="col-span-3">Cuisine</span>
                  <span className="col-span-2 text-right">Views</span>
                  <span className="col-span-2 text-right">Rating</span>
                </div>
                {(recipes.topViewed || []).map((r: any) => (
                  <div key={r._id} className="grid grid-cols-12 px-5 py-3 text-sm border-b border-white/4 last:border-0 items-center">
                    <span className="col-span-5 text-cream truncate">{r.title}</span>
                    <span className="col-span-3 text-smoke text-xs">{r.cuisine}</span>
                    <span className="col-span-2 text-right text-turmeric">{r.viewCount?.toLocaleString()}</span>
                    <span className="col-span-2 text-right text-saffron">★ {r.ratingsAvg?.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CHEF APPLICATIONS ── */}
      {tab === 'chefs' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-serif text-2xl text-cream">Pending Applications</h3>
            <span className="badge">{apps.length} pending</span>
          </div>
          {apps.length === 0 ? (
            <div className="text-center py-16"><p className="font-serif text-3xl text-smoke/30">No pending applications</p></div>
          ) : (
            <div className="space-y-4">
              {apps.map((a: any) => (
                <div key={a._id} className="card p-6">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 bg-coal border border-saffron/20 flex-shrink-0 flex items-center justify-center text-saffron text-lg overflow-hidden">
                      {a.avatar ? <img src={a.avatar} className="w-full h-full object-cover" alt="" /> : a.name?.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div>
                          <h4 className="font-serif text-xl text-cream">{a.name}</h4>
                          <p className="text-xs text-smoke">@{a.username} · {a.email} · {a.country}</p>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => approveMut.mutate(a._id)} disabled={approveMut.isPending} className="btn-primary text-xs py-2 px-4 disabled:opacity-50">Approve ✓</button>
                          <button onClick={() => setRI(a._id)} className="btn-secondary text-xs py-2 px-4">Reject ✕</button>
                        </div>
                      </div>
                      {a.bio && <p className="text-sm text-smoke mt-3 leading-relaxed">{a.bio}</p>}
                      <p className="text-xs text-smoke/50 mt-2">Applied {new Date(a.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  {rejectingId === a._id && (
                    <div className="mt-4 p-4 bg-red-900/10 border border-red-500/20 space-y-3">
                      <label className="input-label text-red-400">Rejection reason</label>
                      <input value={rejectReason} onChange={e => setRR(e.target.value)} className="input-base border-red-500/30 focus:border-red-500" placeholder="Application did not meet requirements..." />
                      <div className="flex gap-2">
                        <button onClick={() => rejectMut.mutate({ id: a._id, reason: rejectReason || 'Application did not meet requirements.' })}
                          className="px-4 py-2 bg-red-900/40 border border-red-500/40 text-red-300 text-xs tracking-wider uppercase hover:bg-red-900/60 transition-colors">
                          Confirm Reject
                        </button>
                        <button onClick={() => setRI(null)} className="btn-ghost text-xs">Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── USERS ── */}
      {tab === 'users' && (
        <div>
          <input value={userSearch} onChange={e => setUS(e.target.value)} placeholder="Search by name or email..." className="input-base max-w-sm mb-6" />
          <div className="bg-ash border border-white/5">
            <div className="grid grid-cols-12 px-5 py-2.5 text-xs tracking-widest uppercase text-smoke border-b border-white/6">
              <span className="col-span-3">Name</span>
              <span className="col-span-3">Email</span>
              <span className="col-span-2">Role</span>
              <span className="col-span-2">Country</span>
              <span className="col-span-1">Joined</span>
              <span className="col-span-1 text-right">Action</span>
            </div>
            {usersList.map((u: any) => (
              <div key={u._id} className={`grid grid-cols-12 px-5 py-3 text-xs border-b border-white/4 last:border-0 items-center ${!u.isActive ? 'opacity-40' : ''}`}>
                <span className="col-span-3 text-cream truncate">
                  {u.name} {u.isVerifiedChef && <span className="text-teal">✓</span>}
                </span>
                <span className="col-span-3 text-smoke truncate">{u.email}</span>
                <span className="col-span-2">
                  <span className={`badge text-xs py-0.5 px-2 ${u.role === 'admin' ? 'text-saffron border-saffron/30' : u.role === 'chef' ? 'text-teal border-teal/30' : 'text-smoke border-white/10'}`}>{u.role}</span>
                </span>
                <span className="col-span-2 text-smoke">{u.country || '—'}</span>
                <span className="col-span-1 text-smoke">{new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                <div className="col-span-1 flex justify-end">
                  {u.role !== 'admin' && (
                    <button onClick={() => toggleMut.mutate(u._id)}
                      className={`text-xs px-2 py-1 border transition-colors ${u.isActive ? 'border-red-500/20 text-red-400 hover:bg-red-900/20' : 'border-teal/20 text-teal hover:bg-teal/10'}`}>
                      {u.isActive ? 'Ban' : 'Restore'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
