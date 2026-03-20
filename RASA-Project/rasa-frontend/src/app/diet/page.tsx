'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dietApi, recipeApi } from '@/lib/api';
import { DietPlan, DayPlan, Recipe } from '@/types';
import { format, addDays } from 'date-fns';
import toast from 'react-hot-toast';

const MEALS = ['breakfast','lunch','dinner','snack'] as const;

export default function DietPage() {
  const qc = useQueryClient();
  const [selectedPlan, setSelectedPlan] = useState<string|null>(null);
  const [selectedDay,  setSelectedDay]  = useState<number>(1);
  const [showCreate,   setShowCreate]   = useState(false);
  const [newPlan, setNewPlan] = useState({ title: '', startDate: format(new Date(), 'yyyy-MM-dd'), duration: 30 });
  const [addingMeal, setAddingMeal] = useState<{dayNumber:number;mealType:string}|null>(null);
  const [mealForm, setMealForm] = useState({ recipeId:'', customMeal:'', servings:1, spiceLevel:'medium' });
  const [recipeSearch, setRecipeSearch] = useState('');

  const { data: plansData } = useQuery({ queryKey: ['diet-plans'], queryFn: dietApi.list });
  const plans: DietPlan[] = plansData?.data?.data || [];

  const { data: planData, isLoading } = useQuery({
    queryKey: ['diet-plan', selectedPlan],
    queryFn:  () => dietApi.get(selectedPlan!),
    enabled:  !!selectedPlan,
  });
  const plan: DietPlan | undefined = planData?.data?.data;

  const { data: recipeSearchData } = useQuery({
    queryKey: ['recipe-search-diet', recipeSearch],
    queryFn:  () => recipeApi.list({ q: recipeSearch, limit: 8 }),
    enabled:  recipeSearch.length > 1,
  });
  const searchedRecipes: Recipe[] = recipeSearchData?.data?.data || [];

  const createMutation = useMutation({
    mutationFn: dietApi.create,
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: ['diet-plans'] }); setSelectedPlan(res.data.data._id); setShowCreate(false); toast.success('Plan created!'); },
  });
  const setMealMutation = useMutation({
    mutationFn: ({ planId, data }: any) => dietApi.setMeal(planId, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['diet-plan', selectedPlan] }); setAddingMeal(null); toast.success('Meal set!'); },
  });
  const completeMutation = useMutation({
    mutationFn: ({ planId, dayNumber, mealType }: any) => dietApi.completeMeal(planId, { dayNumber, mealType }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['diet-plan', selectedPlan] }),
  });
  const removeMealMutation = useMutation({
    mutationFn: ({ planId, dayNumber, mealType }: any) => dietApi.removeMeal(planId, { dayNumber, mealType }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['diet-plan', selectedPlan] }); toast.success('Meal removed.'); },
  });

  const currentDay: DayPlan | undefined = plan?.days.find(d => d.dayNumber === selectedDay);
  const goalCalories = plan?.goals.dailyCalories || 2000;
  const calPct = currentDay ? Math.min(100, Math.round((currentDay.totalCalories / goalCalories) * 100)) : 0;

  // Mini calendar — show 5 weeks
  const weeks: number[][] = [];
  for (let w = 0; w < Math.ceil((plan?.duration || 30) / 7); w++) {
    weeks.push(Array.from({ length: 7 }, (_, d) => w * 7 + d + 1).filter(n => n <= (plan?.duration || 30)));
  }

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-7xl mx-auto">
      <div className="py-12 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
        <div>
          <p className="section-label">Nutrition</p>
          <h1 className="section-title text-6xl">Diet<br/><em className="text-saffron">Planner</em></h1>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">+ New Plan</button>
      </div>

      {/* Plan selector */}
      {plans.length > 0 && (
        <div className="flex gap-2 flex-wrap mb-8">
          {plans.map(p => (
            <button key={p._id} onClick={() => setSelectedPlan(p._id)}
              className={`px-4 py-2 text-xs tracking-wider uppercase border transition-all ${selectedPlan === p._id ? 'bg-saffron text-coal border-saffron' : 'border-white/10 text-smoke hover:border-saffron/50'}`}>
              {p.title}
            </button>
          ))}
        </div>
      )}

      {!selectedPlan ? (
        <div className="text-center py-24">
          <p className="font-serif text-5xl text-smoke/30 mb-4">No plan selected</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">Create your first plan →</button>
        </div>
      ) : isLoading ? (
        <div className="skeleton h-96" />
      ) : plan && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Calendar ── */}
          <div className="lg:col-span-1">
            <p className="text-xs tracking-widest uppercase text-smoke mb-4">{plan.title} · {plan.duration} days</p>

            {/* Goals summary */}
            <div className="bg-ash border border-saffron/15 p-5 mb-4">
              <p className="text-xs tracking-widest uppercase text-smoke mb-3">Daily Goals</p>
              {[
                { l: 'Calories', v: plan.goals.dailyCalories, unit: 'kcal' },
                { l: 'Protein',  v: plan.goals.proteinTarget, unit: 'g' },
                { l: 'Carbs',    v: plan.goals.carbTarget,    unit: 'g' },
                { l: 'Fat',      v: plan.goals.fatTarget,     unit: 'g' },
              ].map(g => (
                <div key={g.l} className="flex justify-between text-xs py-1 border-b border-white/4 last:border-0">
                  <span className="text-smoke">{g.l}</span>
                  <span className="text-cream">{g.v} {g.unit}</span>
                </div>
              ))}
              <div className="mt-3">
                <p className="text-xs text-smoke mb-1">Adherence: <span className="text-saffron">{plan.adherencePercent}%</span></p>
                <div className="h-1 bg-white/6"><div className="h-full bg-saffron transition-all" style={{ width: `${plan.adherencePercent}%` }} /></div>
              </div>
            </div>

            {/* Mini calendar */}
            <div>
              <div className="grid grid-cols-7 gap-0.5 mb-0.5">
                {['M','T','W','T','F','S','S'].map(d => <div key={d} className="text-center text-xs text-smoke/50 py-1">{d}</div>)}
              </div>
              {weeks.map((week, wi) => (
                <div key={wi} className="grid grid-cols-7 gap-0.5 mb-0.5">
                  {week.map(dayNum => {
                    const day = plan.days.find(d => d.dayNumber === dayNum);
                    const hasMeals  = (day?.meals.length || 0) > 0;
                    const allDone   = hasMeals && day!.meals.every(m => m.isCompleted);
                    const isSelected = dayNum === selectedDay;
                    return (
                      <button key={dayNum} onClick={() => setSelectedDay(dayNum)}
                        className={`aspect-square flex items-center justify-center text-xs transition-all ${
                          isSelected ? 'bg-saffron text-coal font-medium' :
                          allDone    ? 'bg-leaf/30 text-leaf border border-leaf/20' :
                          hasMeals   ? 'bg-ash border border-saffron/20 text-cream' :
                          'bg-ash border border-white/4 text-smoke/50 hover:border-saffron/30'
                        }`}>
                        {dayNum}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* ── Day view ── */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-serif text-3xl font-light text-cream">
                Day {selectedDay}
                {plan.startDate && <span className="text-smoke text-lg ml-3 font-sans font-normal">{format(addDays(new Date(plan.startDate), selectedDay-1), 'MMM d')}</span>}
              </h3>
              {currentDay && (
                <div className="text-right">
                  <p className="text-xs text-smoke">Calories: <span className="text-saffron">{currentDay.totalCalories}</span> / {goalCalories}</p>
                  <div className="w-32 h-1 bg-white/6 mt-1"><div className="h-full bg-saffron transition-all" style={{ width: `${calPct}%` }} /></div>
                </div>
              )}
            </div>

            {/* Meals grid */}
            <div className="space-y-3">
              {MEALS.map(mealType => {
                const meal = currentDay?.meals.find(m => m.mealType === mealType);
                return (
                  <div key={mealType} className={`bg-ash border p-5 transition-all ${meal ? 'border-saffron/15' : 'border-white/5'}`}>
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs tracking-widest uppercase text-smoke capitalize">{mealType}</p>
                      <div className="flex gap-2">
                        {meal && (
                          <>
                            <button onClick={() => completeMutation.mutate({ planId: selectedPlan, dayNumber: selectedDay, mealType })}
                              className={`text-xs px-2 py-1 border transition-all ${meal.isCompleted ? 'border-leaf text-leaf' : 'border-white/10 text-smoke hover:border-leaf hover:text-leaf'}`}>
                              {meal.isCompleted ? '✓ Done' : 'Mark done'}
                            </button>
                            <button onClick={() => removeMealMutation.mutate({ planId: selectedPlan, dayNumber: selectedDay, mealType })}
                              className="text-xs px-2 py-1 border border-white/10 text-smoke hover:border-red-500 hover:text-red-400 transition-all">×</button>
                          </>
                        )}
                        <button onClick={() => { setAddingMeal({ dayNumber: selectedDay, mealType }); setMealForm({ recipeId:'',customMeal:'',servings:1,spiceLevel: plan.goals.defaultSpiceLevel||'medium' }); setRecipeSearch(''); }}
                          className="text-xs px-2 py-1 border border-saffron/30 text-saffron hover:bg-saffron hover:text-coal transition-all">
                          {meal ? 'Change' : '+ Add'}
                        </button>
                      </div>
                    </div>

                    {meal ? (
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <p className="text-sm text-cream font-medium">{meal.recipe?.title || meal.customMeal}</p>
                          <p className="text-xs text-smoke mt-1">{meal.servings} serving · {meal.spiceLevel} · {meal.calories} kcal</p>
                        </div>
                        <div className="flex gap-3 text-xs text-smoke">
                          <span><span className="text-saffron">{meal.protein}g</span> protein</span>
                          <span><span className="text-turmeric">{meal.carbs}g</span> carbs</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-smoke/40 text-xs italic">No meal planned</p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Day totals */}
            {currentDay && currentDay.meals.length > 0 && (
              <div className="mt-4 p-4 bg-saffron/5 border border-saffron/15 grid grid-cols-4 gap-4 text-center">
                {[
                  { l:'Calories', v: currentDay.totalCalories },
                  { l:'Protein',  v: currentDay.totalProtein + 'g' },
                  { l:'Carbs',    v: currentDay.totalCarbs + 'g' },
                  { l:'Fat',      v: currentDay.totalFat + 'g' },
                ].map(s => (
                  <div key={s.l}>
                    <p className="text-saffron font-serif text-xl">{s.v}</p>
                    <p className="text-smoke text-xs uppercase tracking-wider">{s.l}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create plan modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-coal/90 z-50 flex items-center justify-center p-4">
          <div className="bg-ash border border-saffron/20 p-8 w-full max-w-sm">
            <div className="flex justify-between mb-6">
              <h3 className="font-serif text-2xl text-cream">New Diet Plan</h3>
              <button onClick={() => setShowCreate(false)} className="text-smoke hover:text-cream">✕</button>
            </div>
            <div className="space-y-4">
              <div><label className="input-label">Plan Title</label><input value={newPlan.title} onChange={e => setNewPlan(p => ({...p,title:e.target.value}))} className="input-base" placeholder="March 2025 — High Protein" /></div>
              <div><label className="input-label">Start Date</label><input type="date" value={newPlan.startDate} onChange={e => setNewPlan(p => ({...p,startDate:e.target.value}))} className="input-base" /></div>
              <div>
                <label className="input-label">Duration</label>
                <select value={newPlan.duration} onChange={e => setNewPlan(p => ({...p,duration:+e.target.value}))} className="input-base">
                  {[7,14,21,30,60,90].map(d => <option key={d} value={d}>{d} days</option>)}
                </select>
              </div>
              <button onClick={() => createMutation.mutate(newPlan)} disabled={!newPlan.title} className="btn-primary w-full flex justify-center disabled:opacity-50">Create Plan →</button>
            </div>
          </div>
        </div>
      )}

      {/* Add meal modal */}
      {addingMeal && (
        <div className="fixed inset-0 bg-coal/90 z-50 flex items-center justify-center p-4">
          <div className="bg-ash border border-saffron/20 p-8 w-full max-w-md">
            <div className="flex justify-between mb-6">
              <h3 className="font-serif text-2xl text-cream capitalize">Add {addingMeal.mealType}</h3>
              <button onClick={() => setAddingMeal(null)} className="text-smoke hover:text-cream">✕</button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="input-label">Search Recipe</label>
                <input value={recipeSearch} onChange={e => setRecipeSearch(e.target.value)} className="input-base" placeholder="Type recipe name..." />
                {searchedRecipes.length > 0 && (
                  <div className="bg-coal border border-white/10 mt-1 max-h-48 overflow-y-auto">
                    {searchedRecipes.map(r => (
                      <button key={r._id} onClick={() => { setMealForm(f => ({...f,recipeId:r._id})); setRecipeSearch(r.title); }}
                        className={`block w-full text-left px-4 py-2.5 text-sm transition-colors border-b border-white/5 last:border-0 ${mealForm.recipeId === r._id ? 'text-saffron bg-saffron/5' : 'text-smoke hover:text-cream hover:bg-white/3'}`}>
                        {r.title} <span className="text-xs text-smoke/60 ml-2">{r.cuisine} · {r.nutrition.calories} kcal</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div><label className="input-label">Or Custom Meal</label><input value={mealForm.customMeal} onChange={e => setMealForm(f => ({...f,customMeal:e.target.value}))} className="input-base" placeholder="E.g. Greek yogurt with berries" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="input-label">Servings</label><input type="number" min={1} value={mealForm.servings} onChange={e => setMealForm(f => ({...f,servings:+e.target.value}))} className="input-base" /></div>
                <div>
                  <label className="input-label">Spice Level</label>
                  <select value={mealForm.spiceLevel} onChange={e => setMealForm(f => ({...f,spiceLevel:e.target.value}))} className="input-base">
                    {['mild','medium','spicy'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <button
                onClick={() => setMealMutation.mutate({ planId: selectedPlan, data: { dayNumber: addingMeal.dayNumber, mealType: addingMeal.mealType, ...mealForm } })}
                disabled={!mealForm.recipeId && !mealForm.customMeal}
                className="btn-primary w-full flex justify-center disabled:opacity-50">
                Set Meal →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
