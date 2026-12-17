import React from 'react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {createRoot} from 'react-dom/client';
import {HelmetProvider} from 'react-helmet-async';
import {BrowserRouter} from 'react-router';
import App from '@/App';
import {AuthProvider} from '@/contexts/AuthProvider';
import GlobalStyles from '@/GlobalStyles';
import '@/i18n/i18n';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('index.html has no #root element');
}

createRoot(rootElement).render(
  <React.StrictMode>
    <QueryClientProvider
      client={
        // Load once per screen, no retry or cache; networkMode 'always' fails offline, not pauses.
        new QueryClient({
          defaultOptions: {
            queries: {
              retry: false,
              refetchOnWindowFocus: false,
              refetchOnReconnect: false,
              gcTime: 0,
              networkMode: 'always',
            },
            mutations: {networkMode: 'always'},
          },
        })
      }
    >
      <HelmetProvider>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
        <GlobalStyles />
      </HelmetProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
