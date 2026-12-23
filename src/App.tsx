import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Index from "./pages/Index";
import TopDonorsPage from "./pages/TopDonorsPage";
import QRPage from "./pages/QRPage";
import NotFound from "./pages/NotFound";
import LoginPage from "./pages/LoginPage";
import PrivacyPage from "./pages/PrivacyPage";
import BackendUnavailablePage from "./pages/BackendUnavailablePage";
import { useAuth } from "./hooks/useAuth";
import { useBackendStatus } from "./hooks/useBackendStatus";

const queryClient = new QueryClient();

const RequireBackend = ({ children }: { children: ReactNode }) => {
  const status = useBackendStatus();

  if (status !== "ready") {
    return <BackendUnavailablePage reason={status} />;
  }

  return <>{children}</>;
};

const RequireAuth = ({ children }: { children: ReactNode }) => {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
        Checking sign-in…
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={(
              <RequireBackend>
                <RequireAuth>
                  <Index />
                </RequireAuth>
              </RequireBackend>
            )}
          />
          <Route
            path="/login"
            element={(
              <RequireBackend>
                <LoginPage />
              </RequireBackend>
            )}
          />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route
            path="/top-donors"
            element={(
              <RequireBackend>
                <TopDonorsPage />
              </RequireBackend>
            )}
          />
          <Route
            path="/qr"
            element={(
              <RequireBackend>
                <QRPage />
              </RequireBackend>
            )}
          />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
