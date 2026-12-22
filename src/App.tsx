// src/App.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { AboutPage, ObjectivesPage } from './components/AboutAndAimsPages';
import { ProgrammesPage } from './components/ProgrammesPage';
import { YouthEmpowermentPage } from './components/YouthEmpowermentPage';
import { MembershipPage } from './components/MembershipPage';
import {
  ContactPage,
  GalleryPage,
  NewsPage,
  PartnershipsPage,
} from './components/MediaAndContactPages';
import { MarathonPortal } from './components/MarathonPortal';
import { AdminDashboard } from './components/AdminDashboard';
import { MarathonTab, PageKey, PublicBootstrapData } from './types';

const VALID_PAGES: PageKey[] = [
  'home',
  'about',
  'objectives',
  'programmes',
  'empowerment',
  'membership',
  'news',
  'gallery',
  'partnerships',
  'marathon',
  'contact',
  'admin',
];

const VALID_MARATHON_TABS: MarathonTab[] = [
  'overview',
  'register',
  'dashboard',
  'route',
  'schedule',
  'results',
  'volunteers',
  'sponsorship',
];

type MemberSubTab = 'apply' | 'portal' | 'update';

function readInitialRoute(): {
  page: PageKey;
  memberTab: MemberSubTab | undefined;
  marathonTab: MarathonTab;
} {
  if (typeof window === 'undefined') {
    return { page: 'home', memberTab: undefined, marathonTab: 'overview' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawPage = params.get('page') as PageKey | null;
  const page = rawPage && VALID_PAGES.includes(rawPage) ? rawPage : 'home';
  const rawTab = params.get('tab');
  const memberTab: MemberSubTab | undefined =
    rawTab === 'apply' || rawTab === 'portal' || rawTab === 'update' ? rawTab : undefined;
  const marathonTab: MarathonTab =
    page === 'marathon' && rawTab && VALID_MARATHON_TABS.includes(rawTab as MarathonTab)
      ? (rawTab as MarathonTab)
      : 'overview';
  return { page, memberTab, marathonTab };
}

function syncUrl(page: PageKey, tab?: string) {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams();
    if (page !== 'home') {
      params.set('page', page);
      if (tab) {
        params.set('tab', tab);
      }
    }
    const next = params.toString();
    const target = next ? `${window.location.pathname}?${next}` : window.location.pathname;
    window.history.replaceState(null, '', target);
  } catch {
    // Ignore history API errors inside restricted frames
  }
}

function AppShell() {
  const initialRoute = readInitialRoute();
  const [currentPage, setCurrentPage] = useState<PageKey>(initialRoute.page);
  const [memberSubTab, setMemberSubTab] = useState<MemberSubTab | undefined>(initialRoute.memberTab);
  const [marathonTab, setMarathonTab] = useState<MarathonTab>(initialRoute.marathonTab);
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/public/bootstrap');
      if (!res.ok) {
        throw new Error('Failed to load KPYF platform data');
      }
      const json = (await res.json()) as PublicBootstrapData;
      setBootstrap(json);
      setLoadError(null);
    } catch (err) {
      console.error('Bootstrap error:', err);
      setLoadError('Unable to connect to the KPYF database right now. Please refresh.');
    }
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  const handleNavigate = (page: PageKey, mTab?: MarathonTab, nextMemberTab?: MemberSubTab) => {
    setCurrentPage(page);
    if (page === 'marathon') {
      const targetTab = mTab || marathonTab;
      if (mTab) setMarathonTab(mTab);
      syncUrl(page, targetTab);
    } else if (page === 'membership') {
      if (nextMemberTab) {
        setMemberSubTab(nextMemberTab);
      }
      syncUrl(page, nextMemberTab || memberSubTab);
    } else {
      syncUrl(page);
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9F7] p-6">
        <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 max-w-md text-center space-y-4">
          <h1 className="font-serif text-2xl font-bold text-[#0F1F2E]">
            Kwara Progressive Youth Forum
          </h1>
          <p className="text-sm text-[#5A6B62]">{loadError}</p>
          <button
            type="button"
            onClick={() => loadBootstrap()}
            className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9F7]">
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/NEW_UPDATED_LOGO_7b984e82.jpeg"
            alt="KPYF Logo"
            className="w-16 h-16 rounded-full mx-auto object-cover border border-[#E2E7E3]"
          />
          <p className="text-sm font-medium text-[#5A6B62]">
            Loading Kwara Progressive Youth Forum Platform...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#111814]">
      <Navbar
        currentPage={currentPage}
        onNavigate={(p, nextMemberTab) => handleNavigate(p, undefined, nextMemberTab)}
        branding={bootstrap.settings.branding}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage data={bootstrap} onNavigate={handleNavigate} />
        )}
        {currentPage === 'about' && (
          <AboutPage data={bootstrap} onNavigate={(p) => handleNavigate(p)} />
        )}
        {currentPage === 'objectives' && (
          <ObjectivesPage data={bootstrap} onNavigate={(p) => handleNavigate(p)} />
        )}
        {currentPage === 'programmes' && (
          <ProgrammesPage
            programmes={bootstrap.programmes}
            onNavigate={(p) => handleNavigate(p)}
          />
        )}
        {currentPage === 'empowerment' && (
          <YouthEmpowermentPage data={bootstrap} onRefresh={loadBootstrap} />
        )}
        {currentPage === 'membership' && (
          <MembershipPage
            data={bootstrap}
            onRefresh={loadBootstrap}
            initialSubTab={memberSubTab}
            onSubTabChange={(t) => {
              setMemberSubTab(t);
              syncUrl('membership', t);
            }}
          />
        )}
        {currentPage === 'news' && <NewsPage news={bootstrap.news} />}
        {currentPage === 'gallery' && <GalleryPage gallery={bootstrap.gallery} />}
        {currentPage === 'partnerships' && <PartnershipsPage data={bootstrap} />}
        {currentPage === 'marathon' && (
          <MarathonPortal
            data={bootstrap}
            activeTab={marathonTab}
            onChangeTab={(t) => {
              setMarathonTab(t);
              syncUrl('marathon', t);
            }}
            onRefresh={loadBootstrap}
          />
        )}
        {currentPage === 'contact' && <ContactPage data={bootstrap} />}
        {currentPage === 'admin' && (
          <AdminDashboard bootstrap={bootstrap} onRefreshPublic={loadBootstrap} />
        )}
      </main>

      <Footer
        branding={bootstrap.settings.branding}
        onNavigate={(p, nextMemberTab) => handleNavigate(p, undefined, nextMemberTab)}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
