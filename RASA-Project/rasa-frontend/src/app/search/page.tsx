import { Suspense } from 'react';
import SearchContent from './SearchContent';

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="font-serif text-saffron text-5xl" style={{ animation: 'pulse 2s ease-in-out infinite' }}>RASA</div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
