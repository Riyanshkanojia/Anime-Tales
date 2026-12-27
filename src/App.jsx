import { Suspense, lazy, useEffect, useMemo } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import Layout from './components/layout/Layout';
import { PageTransition } from './components/ui/MotionPrimitives';
import WebGLErrorBoundary from './three/WebGLErrorBoundary';
import { detectWebGLSupport } from './utils/webgl';
import { useReducedMotion } from './hooks/useMediaQuery';
import Home from './pages/Home';
import Browse from './pages/Browse';
import AnimeDetail from './pages/AnimeDetail';
import MyList from './pages/MyList';
import { PrivacyPage, TermsPage } from './pages/Legal';

const WorldBackground3D = lazy(() => import('./three/WorldBackground3D'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function AppShell() {
  const location = useLocation();
  const reducedMotion = useReducedMotion();
  const webglOk = useMemo(() => detectWebGLSupport(), []);

  return (
    <>
      {webglOk && !reducedMotion && (
        <WebGLErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <WorldBackground3D routePath={location.pathname} />
          </Suspense>
        </WebGLErrorBoundary>
      )}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Layout>
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route
                path="/"
                element={
                  <PageTransition>
                    <Home />
                  </PageTransition>
                }
              />
              <Route
                path="/browse"
                element={
                  <PageTransition>
                    <Browse />
                  </PageTransition>
                }
              />
              <Route
                path="/anime/:id"
                element={
                  <PageTransition>
                    <AnimeDetail />
                  </PageTransition>
                }
              />
              <Route
                path="/my-list"
                element={
                  <PageTransition>
                    <MyList />
                  </PageTransition>
                }
              />
              <Route
                path="/privacy"
                element={
                  <PageTransition>
                    <PrivacyPage />
                  </PageTransition>
                }
              />
              <Route
                path="/terms"
                element={
                  <PageTransition>
                    <TermsPage />
                  </PageTransition>
                }
              />
              <Route
                path="*"
                element={
                  <PageTransition>
                    <Home />
                  </PageTransition>
                }
              />
            </Routes>
          </AnimatePresence>
        </Layout>
      </div>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppShell />
    </BrowserRouter>
  );
}
