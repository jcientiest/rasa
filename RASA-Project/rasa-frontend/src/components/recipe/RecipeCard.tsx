'use client';

import Link from 'next/link';
import { Recipe } from '@/types';

interface Props { recipe: Recipe; size?: 'sm' | 'md'; }

export default function RecipeCard({ recipe, size = 'md' }: Props) {
  const imgH = size === 'sm' ? 'h-44' : 'h-56';

  return (
    <Link
      href={`/recipes/${recipe._id}`}
      className="card card-hover group block overflow-hidden"
    >
      {/* Thumb */}
      <div className={`${imgH} relative overflow-hidden bg-gradient-to-br from-ash to-coal`}>
        {recipe.coverImage ? (
          <img
            src={recipe.coverImage}
            alt={recipe.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 brightness-90"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-5xl">
            🍽️
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-coal/70 to-transparent" />

        {/* Badges */}
        <div className="absolute top-3 left-3">
          <span className="badge-solid text-xs py-1 px-2">{recipe.cuisine}</span>
        </div>
        <div className="absolute top-3 right-3">
          <span className="bg-coal/70 text-cream text-xs px-2 py-1 tracking-wide">⏱ {recipe.totalTime}m</span>
        </div>

        {recipe.author?.isVerifiedChef && (
          <div className="absolute bottom-3 left-3">
            <span className="badge-green text-xs py-0.5 px-2">✓ Verified Chef</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-5">
        <p className="text-xs tracking-widest uppercase text-saffron mb-1.5">{recipe.region || recipe.cuisine}</p>
        <h3 className="font-serif text-xl font-light text-cream leading-tight mb-2 group-hover:text-saffron transition-colors">
          {recipe.title}
        </h3>
        <p className="text-xs text-smoke line-clamp-2 leading-relaxed mb-4">{recipe.description}</p>

        <div className="flex items-center gap-4 text-xs text-smoke">
          <span className="text-turmeric font-medium">{recipe.nutrition?.protein}g</span> protein
          <span className="text-turmeric font-medium">{recipe.nutrition?.calories}</span> cal
          <div className="ml-auto flex items-center gap-1">
            <span className="text-turmeric">★</span>
            <span className="text-cream">{recipe.ratingsAvg?.toFixed(1) || '—'}</span>
            <span className="text-smoke/60">({recipe.ratingsCount})</span>
          </div>
        </div>

        {recipe.dietType?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {recipe.dietType.slice(0, 3).map(d => (
              <span key={d} className="text-xs px-2 py-0.5 border border-white/10 text-smoke/70 uppercase tracking-wide">{d}</span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
