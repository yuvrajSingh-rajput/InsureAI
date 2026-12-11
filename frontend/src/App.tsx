import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { Toaster } from './components/ui/Toast';
import { TopLoadingBar } from './components/TopLoadingBar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProductsPage } from './pages/ProductsPage';
import { RegisterPolicyPage } from './pages/RegisterPolicyPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { SearchPage } from './pages/SearchPage';
import { ClaimsListPage } from './pages/ClaimsListPage';
import { ClaimRegisterPage } from './pages/ClaimRegisterPage';
import { ClaimDetailPage } from './pages/ClaimDetailPage';
import { ClaimsReviewPage } from './pages/ClaimsReviewPage';
import { ENABLE_ANIMATIONS } from './config/motion';
import { useDocumentVisible } from './lib/motion';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export const App: React.FC = () => {
  useDocumentVisible();

  useEffect(() => {
    document.documentElement.classList.toggle('no-motion', !ENABLE_ANIMATIONS);
  }, []);

  return (
    <MotionConfig reducedMotion={ENABLE_ANIMATIONS ? 'user' : 'always'}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <TopLoadingBar />
            <Routes>
              <Route path="/login" element={<LoginPage />} />

              <Route element={<Layout />}>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/products" element={<ProductsPage />} />
                <Route path="/policies/register" element={<RegisterPolicyPage />} />
                <Route path="/policies/register/:productCode" element={<RegisterPolicyPage />} />
                <Route path="/recommendations" element={<RecommendationsPage />} />
                <Route path="/payments" element={<PaymentsPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/claims" element={<ClaimsListPage />} />
                <Route path="/claims/new" element={<ClaimRegisterPage />} />
                <Route path="/claims/:claimNumber" element={<ClaimDetailPage />} />
                <Route path="/claims/review" element={<ClaimsReviewPage />} />
              </Route>

              <Route
                path="*"
                element={
                  <div className="min-h-screen flex items-center justify-center p-6 text-center bg-background">
                    <div className="rounded-2xl border border-border bg-card p-8 shadow-card max-w-sm">
                      <h1 className="text-4xl font-display font-extrabold text-foreground">404</h1>
                      <p className="text-sm text-muted-foreground mt-2">The requested page does not exist.</p>
                      <a href="/dashboard" className="mt-5 inline-flex items-center px-4 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-xl transition">
                        Return to Dashboard
                      </a>
                    </div>
                  </div>
                }
              />
            </Routes>
            <Toaster />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
};
