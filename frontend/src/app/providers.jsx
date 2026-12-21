import { Provider } from 'react-redux';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { store } from '@/app/store';
import { queryClient } from '@/lib/queryClient';
import { ErrorBoundary } from '@/components/ui';
import { AuthBootstrap } from '@/features/auth/components/AuthBootstrap';

export function AppProviders({ children }) {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ErrorBoundary>
          <AuthBootstrap>{children}</AuthBootstrap>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                borderRadius: '10px',
                background: '#1c1917',
                color: '#fafaf9',
                fontSize: '14px'
              }
            }}
          />
        </ErrorBoundary>
      </QueryClientProvider>
    </Provider>
  );
}
