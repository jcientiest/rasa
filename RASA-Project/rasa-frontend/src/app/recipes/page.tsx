'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchApi } from '@/lib/api';
import RecipeCard from '@/components/recipe/RecipeCard';
import { Recipe } from '@/types';

const DIETS      = ['vegetarian', 'vegan', 'keto', 'glutenFree', 'paleo'];
const CATEGORIES = ['breakfast', 'lunch', 'dinner', 'snack', 'dessert'];
const SORTS      = [
  { label: 'Top Rated',  val: '-ratingsAvg' },
  { label: 'Newest',     val: '-createdAt' },
  { label: 'Most Viewed',val: '-viewCount' },
  { label: 'Quick',      val: 'totalTime' },
];

export default function RecipesPage() {
  const [filters, setFilters] = useState({
    q: '', cuisine: '', category: '', dietType: '', difficulty: '',
    maxTime: '', minCalories: '', maxCalories: '',
    sort: '-ratingsAvg', page: 1,
  });

  const setF = (k: string, v: any) => setFilters(f => ({ ...f, [k]: v, page: 1 }));

  const { data, isLoading } = useQuery({
    queryKey: ['search-recipes', filters],
    queryFn:  () => searchApi.recipes({ ...filters, limit: 12 }),
  });

  const { data: facetData } = useQuery({
    queryKey: ['recipe-facets'],
    queryFn:  () => searchApi.recipes({ limit: 1 }),
  });

  const recipes: Recipe[] = data?.data?.data || [];
  const total:   number   = data?.data?.total || 0;
  const pages:   number   = data?.data?.pages || 1;
  const cuisines: any[]   = facetData?.data?.facets?.cuisines || [];

  return (
    <div className="pt-20 min-h-screen">
      {/* Hero */}
      <div className="px-6 lg:px-12 py-16 max-w-7xl mx-auto">
        <p className="section-label">Discover</p>
        <h1 className="section-title text-6xl md:text-8xl mb-6">
          World<br/><em className="text-saffron">Recipes</em>
        </h1>

        {/* Search bar */}
        <div className="relative max-w-xl">
          <input
            value={filters.q}
            onChange={e => setF('q', e.target.value)}
            placeholder="Search by name, cuisine, ingredient..."
            className="input-base pl-5 pr-12 py-4"
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-smoke">
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
          </span>
        </div>
      </div>

      <div className="divider" />

      <div className="flex flex-col lg:flex-row max-w-7xl mx-auto">
        {/* ── Filter sidebar ── */}
        <aside className="w-full lg:w-64 px-6 lg:px-8 py-8 border-b lg:border-b-0 lg:border-r border-white/5 flex-shrink-0">
          {/* Sort */}
          <div className="mb-8">
            <p className="text-xs tracking-widest uppercase text-smoke mb-3">Sort by</p>
            {SORTS.map(s => (
              <button
                key={s.val}
                onClick={() => setF('sort', s.val)}
                className={`block w-full text-left py-2 text-xs tracking-wider transition-colors ${
                  filters.sort === s.val ? 'text-saffron' : 'text-smoke hover:text-cream'
                }`}
              >
                {filters.sort === s.val ? '→ ' : '  '}{s.label}
              </button>
            ))}
          </div>

          {/* Cuisine */}
          {cuisines.length > 0 && (
            <div className="mb-8">
              <p className="text-xs tracking-widest uppercase text-smoke mb-3">Cuisine</p>
              <button
                onClick={() => setF('cuisine', '')}
                className={`block w-full text-left py-1.5 text-xs tracking-wider transition-colors ${!filters.cuisine ? 'text-saffron' : 'text-smoke hover:text-cream'}`}
              >All</button>
              {cuisines.slice(0, 10).map((c: any) => (
                <button
                  key={c._id}
                  onClick={() => setF('cuisine', c._id === filters.cuisine ? '' : c._id)}
                  className={`block w-full text-left py-1.5 text-xs tracking-wider transition-colors ${filters.cuisine === c._id ? 'text-saffron' : 'text-smoke hover:text-cream'}`}
                >
                  {c._id} <span className="text-smoke/50">({c.count})</span>
                </button>
              ))}
            </div>
          )}

          {/* Diet */}
          <div className="mb-8">
            <p className="text-xs tracking-widest uppercase text-smoke mb-3">Diet</p>
            {DIETS.map(d => (
              <button
                key={d}
                onClick={() => setF('dietType', d === filters.dietType ? '' : d)}
                className={`block w-full text-left py-1.5 text-xs tracking-wider transition-colors capitalize ${filters.dietType === d ? 'text-saffron' : 'text-smoke hover:text-cream'}`}
              >{d}</button>
            ))}
          </div>

          {/* Category */}
          <div className="mb-8">
            <p className="text-xs tracking-widest uppercase text-smoke mb-3">Category</p>
            <button onClick={() => setF('category', '')} className={`block w-full text-left py-1.5 text-xs tracking-wider transition-colors ${!filters.category ? 'text-saffron' : 'text-smoke hover:text-cream'}`}>All</button>
            {CATEGORIES.map(c => (
              <button key={c} onClick={() => setF('category', c === filters.category ? '' : c)}
                className={`block w-full text-left py-1.5 text-xs tracking-wider transition-colors capitalize ${filters.category === c ? 'text-saffron' : 'text-smoke hover:text-cream'}`}
              >{c}</button>
            ))}
          </div>

          {/* Time */}
          <div className="mb-8">
            <p className="text-xs tracking-widest uppercase text-smoke mb-3">Max Time</p>
            {[['Any', ''], ['15 min', '15'], ['30 min', '30'], ['60 min', '60']].map(([l, v]) => (
              <button key={v} onClick={() => setF('maxTime', v)}
                className={`block w-full text-left py-1.5 text-xs tracking-wider transition-colors ${filters.maxTime === v ? 'text-saffron' : 'text-smoke hover:text-cream'}`}
              >{l}</button>
            ))}
          </div>

          {/* Reset */}
          <button onClick={() => setFilters({ q:'',cuisine:'',category:'',dietType:'',difficulty:'',maxTime:'',minCalories:'',maxCalories:'',sort:'-ratingsAvg',page:1 })}
            className="text-xs tracking-wider uppercase text-smoke/50 hover:text-saffron transition-colors">
            Reset filters
          </button>
        </aside>

        {/* ── Results ── */}
        <div className="flex-1 px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between mb-6">
            <p className="text-xs text-smoke tracking-wider">
              {isLoading ? 'Loading...' : `${total} recipe${total !== 1 ? 's' : ''} found`}
            </p>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-0.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="skeleton h-80" />
              ))}
            </div>
          ) : recipes.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-serif text-4xl text-smoke/40 mb-4">No recipes found</p>
              <p className="text-smoke text-sm">Try adjusting your filters</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-0.5">
                {recipes.map(r => <RecipeCard key={r._id} recipe={r} />)}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  {Array.from({ length: Math.min(pages, 7) }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}
                      className={`w-8 h-8 text-xs transition-colors ${
                        filters.page === i + 1
                          ? 'bg-saffron text-coal'
                          : 'border border-white/10 text-smoke hover:border-saffron hover:text-saffron'
                      }`}
                    >{i + 1}</button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
