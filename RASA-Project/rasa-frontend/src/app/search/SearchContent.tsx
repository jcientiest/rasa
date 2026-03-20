import { Suspense } from 'react';
import SearchContent from './SearchContent';

export default function SearchContent() {
  return (
    <Suspense fallback={
      <div className="pt-20 min-h-screen flex items-center justify-center">
        <div className="font-serif text-saffron text-5xl animate-pulse-soft">RASA</div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
