'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { searchApi } from '@/lib/api';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const pathname = usePathname();
  const router   = useRouter();
  const [scrolled,    setScrolled]    = useState(false);
  const [searchOpen,  setSearchOpen]  = useState(false);
  const [searchQ,     setSearchQ]     = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [menuOpen,    setMenuOpen]    = useState(false);
  const notifCount = user?.notifications?.filter((n:any) => !n.isRead).length || 0;

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', fn);
    return () => window.removeEventListener('scroll', fn);
  }, []);

  useEffect(() => {
    if (searchQ.length < 2) { setSuggestions([]); return; }
    const t = setTimeout(async () => {
      try { const r = await searchApi.suggestions(searchQ); setSuggestions(r.data.data); } catch {}
    }, 300);
    return () => clearTimeout(t);
  }, [searchQ]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQ.trim()) { router.push(`/search?q=${encodeURIComponent(searchQ)}`); setSearchOpen(false); setSearchQ(''); }
  };

  const isHero = pathname === '/';

  const NAV_LINKS = [
    { href:'/recipes',      label:'Recipes' },
    { href:'/search',       label:'Explore' },
    ...(isAuthenticated ? [
      { href:'/social',     label:'Feed' },
      { href:'/pantry',     label:'Kitchen' },
      { href:'/diet',       label:'Diet' },
    ] : []),
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled||!isHero?'bg-coal/96 border-b border-saffron/15 backdrop-blur-sm':'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
        <Link href="/" className="font-serif text-2xl font-bold tracking-widest text-saffron uppercase">
          RASA<span className="block text-turmeric font-light italic text-xs tracking-widest -mt-1">by RA</span>
        </Link>

        <div className="hidden md:flex items-center gap-8">
          {NAV_LINKS.map(l => (
            <Link key={l.href} href={l.href}
              className={`text-xs tracking-widest uppercase transition-colors duration-200 ${pathname.startsWith(l.href)?'text-saffron':'text-smoke hover:text-cream'}`}>
              {l.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button onClick={()=>setSearchOpen(!searchOpen)} className="text-smoke hover:text-cream transition-colors w-8 h-8 flex items-center justify-center">
            <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          </button>

          {isAuthenticated ? (
            <div className="relative">
              <button onClick={()=>setMenuOpen(!menuOpen)} className="flex items-center gap-2">
                <div className="relative">
                  {notifCount > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-saffron text-coal text-xs flex items-center justify-center rounded-full font-medium">{notifCount>9?'9+':notifCount}</span>}
                  <div className="w-8 h-8 bg-ash border border-saffron/30 overflow-hidden flex items-center justify-center text-saffron text-xs font-medium">
                    {user?.avatar?<img src={user.avatar} alt="" className="w-full h-full object-cover"/>:user?.name?.charAt(0).toUpperCase()}
                  </div>
                </div>
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 w-52 bg-ash border border-white/10 py-1 z-50">
                  {[
                    { href:`/profile/${user?.username}`, label:'Profile' },
                    { href:'/notifications', label:`Notifications${notifCount>0?` (${notifCount})`:''}` },
                    { href:'/provider', label:'Provider Dashboard' },
                    { href:'/chef/apply', label: user?.isVerifiedChef?'✓ Verified Chef':'Apply as Chef' },
                    { href:'/recipes/create', label:'Create Recipe' },
                    ...(user?.role==='admin'?[{href:'/admin',label:'Admin'}]:[]),
                    { href:'/auth/settings', label:'Settings' },
                  ].map(item=>(
                    <Link key={item.href} href={item.href} className="block px-4 py-2.5 text-xs tracking-wider uppercase text-smoke hover:text-cream hover:bg-white/5 transition-colors" onClick={()=>setMenuOpen(false)}>
                      {item.label}
                    </Link>
                  ))}
                  <div className="border-t border-white/5 mt-1 pt-1">
                    <button onClick={()=>{logout();toast.success('Logged out.');router.push('/');}} className="block w-full text-left px-4 py-2.5 text-xs tracking-wider uppercase text-smoke hover:text-saffron hover:bg-white/5 transition-colors">
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/auth/login" className="btn-ghost text-xs">Login</Link>
              <Link href="/auth/register" className="btn-primary text-xs py-2 px-4">Join</Link>
            </div>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-white/5 bg-coal/98 px-6 lg:px-12 py-4">
          <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
            <input autoFocus value={searchQ} onChange={e=>setSearchQ(e.target.value)} placeholder="Search recipes, chefs, cuisines..." className="w-full bg-ash border border-white/10 text-cream px-5 py-3 text-sm focus:border-saffron transition-colors placeholder:text-smoke"/>
            <button type="submit" className="absolute right-4 top-1/2 -translate-y-1/2 text-smoke hover:text-saffron transition-colors">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </button>
          </form>
          {suggestions.length>0 && (
            <div className="max-w-2xl mx-auto mt-1 bg-ash border border-white/10">
              {suggestions.map((s,i)=>(
                <button key={i} onClick={()=>{ if(s.type==='recipe')router.push(`/recipes/${s.id}`); else router.push(`/search?q=${s.label}`); setSearchOpen(false);setSearchQ(''); }}
                  className="block w-full text-left px-5 py-3 text-sm text-smoke hover:bg-white/5 hover:text-cream transition-colors border-b border-white/5 last:border-0 flex items-center gap-3">
                  <span className="text-xs text-saffron uppercase tracking-wider">{s.type}</span>
                  <span>{s.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
