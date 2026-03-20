'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { useState } from 'react';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#2C2215',
            color: '#F5EDD6',
            border: '1px solid rgba(232,102,10,0.3)',
            fontFamily: 'DM Mono, monospace',
            fontSize: '12px',
            letterSpacing: '0.05em',
          },
          success: { iconTheme: { primary: '#E8660A', secondary: '#1A1007' } },
        }}
      />
    </QueryClientProvider>
  );
}
