/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AssetsProvider } from './context/AssetsContext';
import { AppModalProvider, useAppModal } from './context/AppModalContext';
import { useWardrobe } from './hooks/useWardrobe';
import { useStudio } from './hooks/useStudio';
import type { AppView } from './types/studio';
import { AmbientBackdrop } from './components/layout/AmbientBackdrop';
import { TopBar } from './components/layout/TopBar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { SiteFooter } from './components/layout/SiteFooter';
import { AuthModal } from './components/auth/AuthModal';
import { AssistantModal } from './components/assistant/AssistantModal';
import { AssistantLauncher } from './components/assistant/AssistantLauncher';
import { LandingPage } from './pages/LandingPage';
import { WardrobePage } from './pages/WardrobePage';
import { StudioPage } from './pages/StudioPage';
import { ProfilePage } from './pages/ProfilePage';
import { SystemAdminPage } from './pages/SystemAdminPage';

function ProfileRouteByParam({
  wardrobeCount,
  looksCount,
  onLoggedOut,
}: {
  wardrobeCount: number;
  looksCount: number;
  onLoggedOut: () => void;
}) {
  const { uid } = useParams();
  return (
    <ProfilePage
      uidParam={uid}
      wardrobeCount={wardrobeCount}
      looksCount={looksCount}
      onLoggedOut={onLoggedOut}
    />
  );
}

function WildcardProfileOrRedirect({
  wardrobeCount,
  looksCount,
  onLoggedOut,
}: {
  wardrobeCount: number;
  looksCount: number;
  onLoggedOut: () => void;
}) {
  const location = useLocation();
  const compactMatch = /^\/profile(\d{11})\/?$/.exec(location.pathname);
  if (compactMatch) {
    return (
      <ProfilePage
        uidParam={compactMatch[1]}
        wardrobeCount={wardrobeCount}
        looksCount={looksCount}
        onLoggedOut={onLoggedOut}
      />
    );
  }
  return <Navigate to="/" replace />;
}

function SiimsAppShell() {
  const { user } = useAuth();
  const { openAuth } = useAppModal();
  const location = useLocation();
  const routerNavigate = useNavigate();

  const wardrobe = useWardrobe(Boolean(user));
  const studio = useStudio(Boolean(user));

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const resetToken = params.get('resetToken');
    if (resetToken) {
      openAuth('reset', resetToken);
      routerNavigate(location.pathname, { replace: true });
    }
  }, [location.pathname, location.search, openAuth, routerNavigate]);

  const activeView: AppView = location.pathname.startsWith('/wardrobe')
    ? 'wardrobe'
    : location.pathname.startsWith('/studio')
    ? 'studio'
    : location.pathname.startsWith('/profile')
    ? 'profile'
    : 'landing';

  const navigate = (view: AppView) => {
    if (view === 'landing') {
      routerNavigate('/');
    } else if (view === 'wardrobe') {
      routerNavigate('/wardrobe');
    } else if (view === 'studio') {
      routerNavigate('/studio');
    } else if (view === 'profile') {
      routerNavigate(user?.uid ? `/profile${user.uid}` : '/profile');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip">
      <AmbientBackdrop />
      <TopBar currentView={activeView} onNavigate={navigate} />

      <main className="flex-1 w-full">
        <Routes>
          <Route path="/" element={<LandingPage onNavigate={navigate} />} />
          <Route
            path="/wardrobe"
            element={
              <WardrobePage
                items={wardrobe.items}
                loading={wardrobe.loading}
                error={wardrobe.error}
                onAdd={wardrobe.addItem}
                onUpdate={wardrobe.updateItem}
                onRecognize={wardrobe.recognizeItem}
                onDelete={wardrobe.deleteItem}
              />
            }
          />
          <Route
            path="/studio"
            element={
              <StudioPage
                items={wardrobe.items}
                looks={studio.looks}
                generating={studio.generating}
                error={studio.error}
                onAddPortrait={wardrobe.addItem}
                onGenerate={studio.generateLook}
                onDeleteLook={studio.deleteLook}
              />
            }
          />
          <Route
            path="/profile"
            element={
              <ProfilePage
                wardrobeCount={wardrobe.items.length}
                looksCount={studio.looks.length}
                onLoggedOut={() => navigate('landing')}
              />
            }
          />
          <Route
            path="/profile/:uid"
            element={
              <ProfileRouteByParam
                wardrobeCount={wardrobe.items.length}
                looksCount={studio.looks.length}
                onLoggedOut={() => navigate('landing')}
              />
            }
          />
          <Route path="/system-admin" element={<SystemAdminPage />} />
          <Route
            path="*"
            element={
              <WildcardProfileOrRedirect
                wardrobeCount={wardrobe.items.length}
                looksCount={studio.looks.length}
                onLoggedOut={() => navigate('landing')}
              />
            }
          />
        </Routes>
      </main>

      <SiteFooter onNavigate={navigate} />
      <MobileBottomNav currentView={activeView} onNavigate={navigate} />
      <AssistantLauncher />

      <AuthModal onAuthenticated={() => navigate('wardrobe')} />
      <AssistantModal />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AssetsProvider>
        <AuthProvider>
          <AppModalProvider>
            <SiimsAppShell />
          </AppModalProvider>
        </AuthProvider>
      </AssetsProvider>
    </BrowserRouter>
  );
}
