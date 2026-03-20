'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { socialApi } from '@/lib/api';
import { Post as PostType } from '@/types';
import { useAuthStore } from '@/store/authStore';
import Link from 'next/link';
import toast from 'react-hot-toast';

function PostCard({ post, onLike }: { post: PostType; onLike: (id: string) => void }) {
  const { user } = useAuthStore();
  const liked = post.likes?.includes(user?._id || '');
  return (
    <div className="card p-0 overflow-hidden">
      {post.images?.[0] && (
        <img src={post.images[0]} alt="" className="w-full h-64 object-cover" />
      )}
      <div className="p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 bg-ash border border-saffron/20 overflow-hidden flex items-center justify-center text-saffron text-sm flex-shrink-0">
            {post.author?.avatar ? <img src={post.author.avatar} className="w-full h-full object-cover" alt="" /> : post.author?.name?.charAt(0)}
          </div>
          <div>
            <Link href={`/profile/${post.author?.username}`} className="text-sm text-cream hover:text-saffron transition-colors">
              {post.author?.name}
              {post.author?.isVerifiedChef && <span className="text-teal text-xs ml-1">✓</span>}
            </Link>
            <p className="text-xs text-smoke">{new Date(post.createdAt).toLocaleDateString()}</p>
          </div>
          {post.linkedRecipe && (
            <Link href={`/recipes/${(post.linkedRecipe as any)._id}`} className="ml-auto badge text-xs">View Recipe</Link>
          )}
        </div>
        {post.caption && <p className="text-sm text-smoke leading-relaxed mb-4">{post.caption}</p>}
        <div className="flex items-center gap-4">
          <button onClick={() => onLike(post._id)} className={`flex items-center gap-1.5 text-xs transition-colors ${liked ? 'text-saffron' : 'text-smoke hover:text-saffron'}`}>
            ♥ {post.likeCount || post.likes?.length || 0}
          </button>
          <span className="text-xs text-smoke">👁 {post.viewCount}</span>
        </div>
      </div>
    </div>
  );
}

export default function SocialPage() {
  const qc = useQueryClient();
  const { isAuthenticated } = useAuthStore();
  const [tab, setTab] = useState<'feed'|'explore'>('feed');
  const [postModal, setPostModal] = useState(false);
  const [caption, setCaption] = useState('');

  const { data: feedData } = useQuery({
    queryKey: ['feed'],
    queryFn: socialApi.feed,
    enabled: isAuthenticated && tab === 'feed',
  });
  const { data: exploreData } = useQuery({
    queryKey: ['explore'],
    queryFn: socialApi.explore,
    enabled: tab === 'explore' || !isAuthenticated,
  });

  const likeMutation = useMutation({
    mutationFn: socialApi.likePost,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['feed'] }),
  });
  const createPostMutation = useMutation({
    mutationFn: (data: FormData) => socialApi.createPost(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['feed'] }); setPostModal(false); setCaption(''); toast.success('Posted!'); },
  });

  const posts: PostType[] = (tab === 'feed' && isAuthenticated ? feedData : exploreData)?.data?.data || [];

  const handlePost = () => {
    if (!caption.trim()) return;
    const fd = new FormData();
    fd.append('caption', caption);
    fd.append('type', 'post');
    createPostMutation.mutate(fd);
  };

  return (
    <div className="pt-20 min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-serif text-4xl font-light text-cream">Social <em className="text-saffron">Feed</em></h1>
          {isAuthenticated && (
            <button onClick={() => setPostModal(true)} className="btn-primary text-xs py-2 px-4">+ Post</button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/6 mb-6">
          {([['feed','My Feed'],['explore','Explore']] as const).map(([k,l]) => (
            <button key={k} onClick={() => setTab(k)} className={`tab-btn ${tab === k ? 'tab-btn-active' : ''}`}>{l}</button>
          ))}
        </div>

        {/* Posts */}
        {posts.length === 0 ? (
          <div className="text-center py-20">
            <p className="font-serif text-4xl text-smoke/30 mb-4">
              {tab === 'feed' && isAuthenticated ? 'Follow chefs to see their posts' : 'No posts yet'}
            </p>
            <Link href="/recipes" className="btn-secondary">Explore Recipes</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map(p => <PostCard key={p._id} post={p} onLike={id => likeMutation.mutate(id)} />)}
          </div>
        )}
      </div>

      {/* Create post modal */}
      {postModal && (
        <div className="fixed inset-0 bg-coal/90 z-50 flex items-center justify-center p-4">
          <div className="bg-ash border border-saffron/20 p-8 w-full max-w-md">
            <div className="flex justify-between mb-6">
              <h3 className="font-serif text-2xl text-cream">Create Post</h3>
              <button onClick={() => setPostModal(false)} className="text-smoke hover:text-cream">✕</button>
            </div>
            <textarea
              value={caption}
              onChange={e => setCaption(e.target.value)}
              placeholder="Share a recipe experience, tip, or food moment..."
              rows={4}
              className="input-base resize-none mb-4"
            />
            <button onClick={handlePost} disabled={!caption.trim() || createPostMutation.isPending} className="btn-primary w-full flex justify-center disabled:opacity-50">
              {createPostMutation.isPending ? 'Posting...' : 'Post →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
