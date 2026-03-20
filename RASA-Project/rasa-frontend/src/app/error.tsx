'use client';

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <p className="font-serif text-6xl text-saffron/30 mb-4">Oops</p>
        <h1 className="font-serif text-3xl font-light text-cream mb-3">Something went wrong</h1>
        <p className="text-smoke text-sm mb-8 max-w-sm mx-auto">{error.message || 'An unexpected error occurred. Please try again.'}</p>
        <button onClick={reset} className="btn-primary">Try Again →</button>
      </div>
    </div>
  );
}
