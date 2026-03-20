'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi, socialApi, recipeApi, api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Recipe, Post } from '@/types';
import Link from 'next/link';
import RecipeCard from '@/components/recipe/RecipeCard';
import toast from 'react-hot-toast';

export default function ProfilePage({ params }: { params: { username: string } }) {
  const { user: currentUser, isAuthenticated, updateUser } = useAuthStore();
  const qc = useQueryClient();
  const [tab, setTab]   = useState<'recipes'|'posts'|'saved'|'badges'>('recipes');
  const [editModal, setEM] = useState(false);
  const [editForm, setEF]  = useState({ name:'', bio:'', country:'' });

  const isOwn = currentUser?.username === params.username;

  // Fetch profile by username (public endpoint)
  const { data: profileData, isLoading } = useQuery({
    queryKey: ['profile', params.username],
    queryFn: () => isOwn ? authApi.me() : api.get(`/search?q=${params.username}&type=users`),
  });

  // For own profile use auth store; for others extract from search result
  const profileUser = isOwn
    ? profileData?.data?.data?.user
    : profileData?.data?.data?.users?.[0];

  const { data: postsData }  = useQuery({ queryKey: ['user-posts', params.username], queryFn: () => socialApi.userPosts(params.username), enabled: tab === 'posts' });
  const { data: recipesData }= useQuery({ queryKey: ['user-recipes', profileUser?._id], queryFn: () => recipeApi.list({ author: profileUser?._id, limit: 18 }), enabled: tab === 'recipes' && !!profileUser?._id });
  const { data: savedData }  = useQuery({ queryKey: ['saved-recipes'], queryFn: () => recipeApi.list({ saved: true, limit: 18 }), enabled: tab === 'saved' && isOwn });
  const { data: badgesData } = useQuery({ queryKey: ['badges', profileUser?._id], queryFn: () => api.get(`/gamification/badges/${profileUser?._id}`), enabled: tab === 'badges' && !!profileUser?._id });

  const followMut = useMutation({
    mutationFn: () => socialApi.follow(profileUser?._id || ''),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile', params.username] }); toast.success('Updated!'); },
  });
  const updateMut = useMutation({
    mutationFn: (data: FormData) => authApi.update(data),
    onSuccess: (res) => { updateUser(res.data.data.user); setEM(false); toast.success('Profile updated!'); },
  });

  const posts:   Post[]   = postsData?.data?.data   || [];
  const recipes: Recipe[] = recipesData?.data?.data  || [];
  const saved:   Recipe[] = savedData?.data?.data    || [];
  const earnedBadges: any[]  = badgesData?.data?.data?.earned  || [];
  const pendingBadges: any[] = badgesData?.data?.data?.pending || [];

  const isFollowing = profileUser?.followers?.some((f: any) => (typeof f === 'string' ? f : f._id) === currentUser?._id);

  const openEdit = () => {
    setEF({ name: currentUser?.name||'', bio: currentUser?.bio||'', country: currentUser?.country||'' });
    setEM(true);
  };
  const handleUpdate = () => {
    const fd = new FormData();
    Object.entries(editForm).forEach(([k,v]) => fd.append(k, v));
    updateMut.mutate(fd);
  };

  if (isLoading) return (
    <div className="pt-20 min-h-screen flex items-center justify-center">
      <div className="text-center"><div className="font-serif text-saffron text-5xl animate-pulse-soft">RASA</div></div>
    </div>
  );

  if (!profileUser) return (
    <div className="pt-20 min-h-screen flex items-center justify-center text-center px-6">
      <div>
        <p className="font-serif text-4xl text-smoke/30 mb-4">User not found</p>
        <Link href="/search?type=users" className="btn-secondary">Search Users</Link>
      </div>
    </div>
  );

  return (
    <div className="pt-20 min-h-screen">
      {/* Profile header */}
      <div className="bg-gradient-to-b from-ash to-coal border-b border-white/5 px-6 lg:px-12 py-12">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row gap-8 items-start md:items-end">
          <div className="w-24 h-24 bg-ash border-2 border-saffron/40 flex-shrink-0 overflow-hidden flex items-center justify-center text-saffron text-3xl font-serif">
            {profileUser.avatar
              ? <img src={profileUser.avatar} className="w-full h-full object-cover" alt=""/>
              : profileUser.name?.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="font-serif text-3xl font-light text-cream">{profileUser.name}</h1>
              {profileUser.isVerifiedChef && <span className="badge-green text-xs">✓ Verified Chef</span>}
              {profileUser.role === 'admin' && <span className="badge text-xs">Admin</span>}
            </div>
            <p className="text-smoke text-xs mb-3">@{profileUser.username}{profileUser.country ? ` · ${profileUser.country}` : ''}</p>
            {profileUser.bio && <p className="text-sm text-bone leading-relaxed max-w-lg mb-4">{profileUser.bio}</p>}
            <div className="flex gap-6 text-xs">
              {[
                { v: profileUser.followers?.length || 0, l: 'Followers' },
                { v: profileUser.following?.length || 0, l: 'Following' },
              ].map(s => (
                <div key={s.l}><span className="font-serif text-xl text-saffron mr-1">{s.v}</span><span className="text-smoke uppercase tracking-wider">{s.l}</span></div>
              ))}
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {isOwn ? (
              <>
                <button onClick={openEdit} className="btn-secondary text-xs py-2 px-4">Edit Profile</button>
                <Link href="/recipes/create" className="btn-primary text-xs py-2 px-4">+ Recipe</Link>
                <Link href="/chef/apply" className="btn-ghost text-xs">
                  {profileUser.chefVerifyStatus==='pending'?'Pending Chef ✓':profileUser.isVerifiedChef?'✓ Verified':'Apply as Chef'}
                </Link>
              </>
            ) : isAuthenticated ? (
              <button onClick={() => followMut.mutate()} className={isFollowing ? 'btn-ghost text-xs' : 'btn-primary text-xs py-2 px-4'}>
                {followMut.isPending ? '...' : isFollowing ? 'Following' : 'Follow'}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Preferences (own profile) */}
      {isOwn && (
        <div className="max-w-4xl mx-auto px-6 lg:px-12 py-4 border-b border-white/5">
          <div className="flex flex-wrap gap-5 text-xs text-smoke">
            <span>Diet: <span className="text-cream capitalize">{currentUser?.preferences?.dietType||'Any'}</span></span>
            <span>Spice: <span className="text-saffron capitalize">{currentUser?.preferences?.spiceLevel}</span></span>
            <span>Goal: <span className="text-cream capitalize">{currentUser?.healthGoals?.goal?.replace(/([A-Z])/g,' $1')}</span></span>
            <span>Calories: <span className="text-cream">{currentUser?.healthGoals?.dailyCalories} kcal/day</span></span>
            <Link href="/auth/settings" className="text-saffron hover:underline ml-auto">Edit Goals →</Link>
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto px-6 lg:px-12">
        <div className="flex border-b border-white/6 mb-8">
          {(['recipes','posts','badges',...(isOwn?['saved']:[])] as const).map(t=>(
            <button key={t} onClick={()=>setTab(t as any)} className={`tab-btn capitalize ${tab===t?'tab-btn-active':''}`}>{t}</button>
          ))}
        </div>

        {/* Recipes */}
        {tab === 'recipes' && (
          recipes.length === 0
            ? <div className="text-center py-16">
                <p className="font-serif text-3xl text-smoke/30 mb-4">No recipes published yet</p>
                {isOwn && <Link href="/recipes/create" className="btn-primary">Create Your First Recipe →</Link>}
              </div>
            : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5">
                {recipes.map(r => <RecipeCard key={r._id} recipe={r}/>)}
              </div>
        )}

        {/* Posts */}
        {tab === 'posts' && (
          posts.length === 0
            ? <div className="text-center py-16"><p className="font-serif text-3xl text-smoke/30">No posts yet</p></div>
            : <div className="grid grid-cols-2 md:grid-cols-3 gap-0.5">
                {posts.map(p => (
                  <div key={p._id} className="aspect-square bg-ash overflow-hidden relative group cursor-pointer">
                    {p.images?.[0]
                      ? <img src={p.images[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt=""/>
                      : <div className="w-full h-full flex items-center justify-center text-smoke/30 text-sm p-4 text-center">{p.caption?.slice(0,60)}</div>
                    }
                    <div className="absolute inset-0 bg-coal/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="text-cream text-xs">♥ {p.likeCount||p.likes?.length||0}</span>
                    </div>
                  </div>
                ))}
              </div>
        )}

        {/* Badges */}
        {tab === 'badges' && (
          <div className="py-4">
            {earnedBadges.length > 0 && (
              <div className="mb-8">
                <p className="text-xs tracking-widest uppercase text-smoke mb-4">Earned ({earnedBadges.length})</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {earnedBadges.map((b:any) => (
                    <div key={b.id} className="bg-ash border border-teal/20 p-4 text-center">
                      <div className="text-3xl mb-2">{b.icon}</div>
                      <p className="text-xs font-medium text-cream mb-1">{b.label}</p>
                      <p className="text-xs text-smoke leading-relaxed">{b.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {pendingBadges.length > 0 && (
              <div>
                <p className="text-xs tracking-widest uppercase text-smoke mb-4">To Earn ({pendingBadges.length})</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {pendingBadges.map((b:any) => (
                    <div key={b.id} className="bg-ash border border-white/5 p-4 text-center opacity-40">
                      <div className="text-3xl mb-2 grayscale">{b.icon}</div>
                      <p className="text-xs font-medium text-smoke mb-1">{b.label}</p>
                      <p className="text-xs text-smoke/60 leading-relaxed">{b.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {earnedBadges.length === 0 && pendingBadges.length === 0 && (
              <div className="text-center py-16"><p className="font-serif text-3xl text-smoke/30">No badges data</p></div>
            )}
          </div>
        )}

        {/* Saved */}
        {tab === 'saved' && isOwn && (
          saved.length === 0
            ? <div className="text-center py-16"><p className="font-serif text-3xl text-smoke/30">No saved recipes</p></div>
            : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5">
                {saved.map(r => <RecipeCard key={r._id} recipe={r}/>)}
              </div>
        )}
      </div>

      {/* Edit modal */}
      {editModal && (
        <div className="fixed inset-0 bg-coal/90 z-50 flex items-center justify-center p-4">
          <div className="bg-ash border border-saffron/20 p-8 w-full max-w-md">
            <div className="flex justify-between mb-6">
              <h3 className="font-serif text-2xl text-cream">Edit Profile</h3>
              <button onClick={() => setEM(false)} className="text-smoke hover:text-cream text-xl">✕</button>
            </div>
            <div className="space-y-4">
              {([['name','Name'],['bio','Bio'],['country','Country']] as const).map(([k,l]) => (
                <div key={k}>
                  <label className="input-label">{l}</label>
                  {k === 'bio'
                    ? <textarea value={editForm[k]} onChange={e=>setEF(f=>({...f,[k]:e.target.value}))} rows={3} className="input-base resize-none"/>
                    : <input value={editForm[k]} onChange={e=>setEF(f=>({...f,[k]:e.target.value}))} className="input-base"/>
                  }
                </div>
              ))}
              <button onClick={handleUpdate} disabled={updateMut.isPending} className="btn-primary w-full flex justify-center disabled:opacity-50">
                {updateMut.isPending?'Saving...':'Save Changes →'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
