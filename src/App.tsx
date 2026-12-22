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

const BOOTSTRAP_CACHE_KEY = 'kpyf_bootstrap_cache_v1';

function readCachedBootstrap(): PublicBootstrapData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PublicBootstrapData;
    return parsed && parsed.settings && parsed.liveCounts ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedBootstrap(data: PublicBootstrapData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function AppShell() {
  const initialRoute = readInitialRoute();
  const [currentPage, setCurrentPage] = useState<PageKey>(initialRoute.page);
  const [memberSubTab, setMemberSubTab] = useState<MemberSubTab | undefined>(initialRoute.memberTab);
  const [marathonTab, setMarathonTab] = useState<MarathonTab>(initialRoute.marathonTab);
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData | null>(() => readCachedBootstrap());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const loadBootstrap = useCallback(async (withRetries = false) => {
    const maxAttempts = withRetries ? 4 : 2;
    if (withRetries) setRetrying(true);
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch('/api/public/bootstrap', { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const json = (await res.json()) as PublicBootstrapData;
        setBootstrap(json);
        writeCachedBootstrap(json);
        setLoadError(null);
        setRetrying(false);
        return;
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts) {
          const delay = Math.min(6000, 1000 * attempt * 1.5);
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }

    console.error('Bootstrap error:', lastError);
    setRetrying(false);
    setLoadError('Connecting to the live KPYF database is taking longer than expected.');
  }, []);

  useEffect(() => {
    loadBootstrap(true);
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

  if (!bootstrap && loadError) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#111814]">
        <header className="bg-white border-b border-[#E2E7E3]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/NEW_UPDATED_LOGO_7b984e82.jpeg"
                alt="KPYF Logo"
                className="h-9 w-9 rounded-full object-cover border border-[#E2E7E3]"
              />
              <span className="font-serif text-lg sm:text-xl font-bold text-[#0F1F2E]">
                Kwara Progressive Youth Forum
              </span>
            </div>
            <button
              type="button"
              onClick={() => loadBootstrap(true)}
              className="px-4 py-2 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold"
            >
              Reconnect
            </button>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 max-w-md w-full text-center space-y-4">
            <img
              src="/assets/aistudio/NEW_UPDATED_LOGO_7b984e82.jpeg"
              alt="KPYF Logo"
              className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#E5A928]"
            />
            <h1 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Kwara Progressive Youth Forum
            </h1>
            <p className="text-sm text-[#5A6B62]">
              Our database is waking up from idle mode. Please click retry to load the full portal.
            </p>
            <button
              type="button"
              onClick={() => loadBootstrap(true)}
              disabled={retrying}
              className="px-6 py-2.5 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold disabled:opacity-60"
            >
              {retrying ? 'Reconnecting...' : 'Retry Connection'}
            </button>
            <p className="text-xs text-[#5A6B62] pt-2 border-t border-[#E2E7E3]">
              Secretariat: kwaraprogressiveyouthforum@gmail.com
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (!bootstrap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9F7] p-6">
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/NEW_UPDATED_LOGO_7b984e82.jpeg"
            alt="KPYF Logo"
            className="w-16 h-16 rounded-full mx-auto object-cover border-2 border-[#E5A928]"
          />
          <p className="font-serif text-lg font-bold text-[#0F1F2E]">
            Kwara Progressive Youth Forum
          </p>
          <p className="text-xs font-medium text-[#5A6B62]">
            Loading KPYF &amp; Harmony Marathon 2027 Portal...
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

      {loadError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950 no-print">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>Showing your saved copy while reconnecting to the live KPYF database.</span>
            <button
              type="button"
              onClick={() => loadBootstrap(true)}
              disabled={retrying}
              className="font-semibold text-[#0B6E4F] hover:underline disabled:opacity-60"
            >
              {retrying ? 'Reconnecting...' : 'Retry now'}
            </button>
          </div>
        </div>
      )}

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
          <YouthEmpowermentPage data={bootstrap} onRefresh={() => loadBootstrap(false)} />
        )}
        {currentPage === 'membership' && (
          <MembershipPage
            data={bootstrap}
            onRefresh={() => loadBootstrap(false)}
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
            onRefresh={() => loadBootstrap(false)}
          />
        )}
        {currentPage === 'contact' && <ContactPage data={bootstrap} />}
        {currentPage === 'admin' && (
          <AdminDashboard bootstrap={bootstrap} onRefreshPublic={() => loadBootstrap(false)} />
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
