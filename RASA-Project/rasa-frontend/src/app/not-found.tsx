import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <p className="font-serif text-[120px] font-light text-saffron/20 leading-none">404</p>
        <h1 className="font-serif text-4xl font-light text-cream mb-3">Page not found</h1>
        <p className="text-smoke text-sm mb-8">This recipe doesn't exist — or it was moved somewhere else.</p>
        <Link href="/" className="btn-primary">Back to RASA →</Link>
      </div>
    </div>
  );
}
