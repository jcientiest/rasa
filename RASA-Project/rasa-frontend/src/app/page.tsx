'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { recipeApi, searchApi } from '@/lib/api';
import RecipeCard from '@/components/recipe/RecipeCard';
import { Recipe } from '@/types';

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { data: trending } = useQuery({
    queryKey: ['trending'],
    queryFn:  () => searchApi.trending({ limit: 4 }),
  });

  const { data: recentRes } = useQuery({
    queryKey: ['recipes-recent'],
    queryFn:  () => recipeApi.list({ limit: 6, sort: '-createdAt' }),
  });

  const trendingRecipes: Recipe[] = trending?.data?.data || [];
  const recentRecipes:   Recipe[] = recentRes?.data?.data || [];

  return (
    <div className="min-h-screen">
      {/* ── Hero ── */}
      <section className="min-h-screen flex flex-col justify-center items-center relative overflow-hidden px-6 pt-20">
        {/* Background rings */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          {[400, 650, 900].map((size, i) => (
            <div
              key={i}
              className="absolute rounded-full border border-saffron/10 animate-pulse-soft"
              style={{ width: size, height: size, animationDelay: `${i * -2}s` }}
            />
          ))}
        </div>

        {/* Radial gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_40%,rgba(232,102,10,0.1),transparent)] pointer-events-none" />

        <div className={`text-center z-10 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
          <p className="section-label justify-center mb-6 text-xs">Global Culinary Ecosystem</p>

          <h1 className="font-serif font-light leading-none mb-6" style={{ fontSize: 'clamp(72px, 12vw, 160px)' }}>
            <span className="text-saffron italic">RASA</span>
          </h1>

          <p className="font-display text-xl md:text-2xl font-light italic text-smoke max-w-lg mx-auto mb-8 leading-relaxed">
            The Essence of Taste, Shared Worldwide
          </p>

          <div className="border border-saffron/30 px-8 py-4 inline-block mb-10">
            <p className="font-serif text-lg italic font-light text-turmeric">"Ena ann ek, ena man ek"</p>
            <span className="text-smoke text-xs tracking-widest uppercase block mt-1">Whose food is equal, their mind is equal</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/recipes" className="btn-primary">Explore Recipes</Link>
            <Link href="/auth/register" className="btn-secondary">Join RASA</Link>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          <span className="text-xs tracking-widest uppercase text-smoke">Scroll</span>
          <div className="w-px h-12 bg-gradient-to-b from-saffron to-transparent" />
        </div>
      </section>

      {/* ── Trending ── */}
      {trendingRecipes.length > 0 && (
        <section className="px-6 lg:px-12 py-20 max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <div>
              <p className="section-label">Trending this week</p>
              <h2 className="section-title text-5xl md:text-6xl">What the world<br/><em className="text-saffron">is cooking</em></h2>
            </div>
            <Link href="/recipes" className="btn-ghost hidden md:block">View all →</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0.5">
            {trendingRecipes.map(r => <RecipeCard key={r._id} recipe={r} />)}
          </div>
        </section>
      )}

      <div className="divider" />

      {/* ── Stats ── */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 border-x border-white/5">
          {[
            { val: '50+', lbl: 'Cuisines' },
            { val: '5 🌍', lbl: 'Continents' },
            { val: '100%', lbl: 'Authentic' },
            { val: '∞', lbl: 'Possibilities' },
          ].map(s => (
            <div key={s.lbl} className="stat-block">
              <span className="stat-val">{s.val}</span>
              <span className="stat-lbl">{s.lbl}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="divider" />

      {/* ── Recent Recipes ── */}
      {recentRecipes.length > 0 && (
        <section className="px-6 lg:px-12 py-20 max-w-7xl mx-auto">
          <div className="mb-10">
            <p className="section-label">Latest additions</p>
            <h2 className="section-title text-5xl md:text-6xl">Recently<br/><em className="text-saffron">added</em></h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0.5">
            {recentRecipes.map(r => <RecipeCard key={r._id} recipe={r} />)}
          </div>
          <div className="text-center mt-10">
            <Link href="/recipes" className="btn-secondary">Browse all recipes →</Link>
          </div>
        </section>
      )}

      {/* ── Mission ── */}
      <section className="bg-saffron py-20 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-5">
          <span className="font-serif font-bold text-coal" style={{ fontSize: '20vw' }}>RASA</span>
        </div>
        <p className="section-label justify-center text-coal/60 mb-4 before:bg-coal/60">Our Mission</p>
        <blockquote className="font-serif font-light italic text-coal text-3xl md:text-5xl max-w-3xl mx-auto leading-tight relative z-10">
          "Cultural coherence in society, across the globe."
        </blockquote>
        <p className="text-coal/70 mt-6 max-w-xl mx-auto font-display text-lg font-light italic leading-relaxed relative z-10">
          When we share food, we share understanding. RASA is built to connect cultures through the universal language of taste.
        </p>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-white/6 px-6 lg:px-12 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
        <span className="font-serif text-saffron text-3xl font-bold tracking-widest">RASA</span>
        <div className="flex gap-8">
          {[['Recipes', '/recipes'], ['Explore', '/search'], ['About', '/about']].map(([l, h]) => (
            <Link key={h} href={h} className="text-smoke hover:text-saffron transition-colors text-xs tracking-widest uppercase">{l}</Link>
          ))}
        </div>
        <p className="text-smoke text-xs tracking-wider">Cultural Coherence · Worldwide · by RA</p>
      </footer>
    </div>
  );
}
