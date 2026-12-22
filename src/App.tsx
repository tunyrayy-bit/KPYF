// src/App.tsx
import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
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
import { DEFAULT_PUBLIC_BOOTSTRAP } from './data/defaultBootstrap';
import { MarathonTab, PageKey, PublicBootstrapData } from './types';

declare global {
  interface Window {
    __KPYF_INITIAL_BOOTSTRAP__?: PublicBootstrapData;
  }
}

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

function isValidBootstrap(value: unknown): value is PublicBootstrapData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PublicBootstrapData>;
  return Boolean(
    candidate.settings &&
      candidate.settings.branding &&
      candidate.settings.organizationProfile &&
      candidate.settings.marathonConfig &&
      candidate.liveCounts
  );
}

function readInitialBootstrap(): { data: PublicBootstrapData; isFallback: boolean } {
  if (typeof window !== 'undefined') {
    if (isValidBootstrap(window.__KPYF_INITIAL_BOOTSTRAP__)) {
      return { data: window.__KPYF_INITIAL_BOOTSTRAP__, isFallback: false };
    }
    try {
      const raw = window.localStorage.getItem(BOOTSTRAP_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidBootstrap(parsed)) {
          return { data: parsed, isFallback: false };
        }
      }
    } catch {
      // Ignore storage access or parse errors in restricted frames
    }
  }
  return { data: DEFAULT_PUBLIC_BOOTSTRAP, isFallback: true };
}

function writeCachedBootstrap(data: PublicBootstrapData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function extractApiErrorMessage(body: unknown, status: number): string {
  if (body && typeof body === 'object') {
    const obj = body as { error?: unknown; detail?: unknown; message?: unknown };
    if (typeof obj.error === 'string' && obj.error.trim()) {
      return typeof obj.detail === 'string' && obj.detail.trim()
        ? `${obj.error} (${obj.detail})`
        : obj.error;
    }
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as { message?: unknown; code?: unknown };
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return nested.message;
      }
      if (typeof nested.code === 'string' && nested.code.trim()) {
        return nested.code;
      }
    }
    if (typeof obj.message === 'string' && obj.message.trim()) {
      return obj.message;
    }
    if (typeof obj.detail === 'string' && obj.detail.trim()) {
      return obj.detail;
    }
  }
  return `HTTP ${status}`;
}

function describeFetchError(err: unknown): string {
  if (err instanceof Error) {
    if (err.name === 'AbortError') return 'Connection timed out while contacting the server.';
    return err.message;
  }
  return 'Unable to reach the live KPYF server.';
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected display error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8F9F7] text-[#111814] p-6">
          <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 max-w-md w-full text-center space-y-4">
            <img
              src="/assets/aistudio/kpyf_logo_transparent.png"
              alt="KPYF Logo"
              className="w-24 h-24 mx-auto object-contain"
            />
            <h1 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Kwara Progressive Youth Forum
            </h1>
            <p className="text-sm text-[#5A6B62]">
              Something interrupted the page view. Please reload to continue.
            </p>
            {this.state.message && (
              <p className="text-xs text-[#5A6B62] bg-[#F8F9F7] border border-[#E2E7E3] rounded-lg px-3 py-2 break-words">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold"
            >
              Reload Portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { authError, clearAuthError, signInWithGoogle, signingIn } = useAuth();
  const initialRoute = readInitialRoute();
  const [initialState] = useState(() => readInitialBootstrap());
  const [currentPage, setCurrentPage] = useState<PageKey>(initialRoute.page);
  const [memberSubTab, setMemberSubTab] = useState<MemberSubTab | undefined>(initialRoute.memberTab);
  const [marathonTab, setMarathonTab] = useState<MarathonTab>(initialRoute.marathonTab);
  const [bootstrap, setBootstrap] = useState<PublicBootstrapData>(initialState.data);
  const [isFallbackData, setIsFallbackData] = useState<boolean>(initialState.isFallback);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const loadBootstrap = useCallback(async (withRetries = false) => {
    const maxAttempts = withRetries ? 3 : 2;
    if (withRetries) setRetrying(true);
    let lastError: unknown = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);
      try {
        const res = await fetch('/api/public/bootstrap', {
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        window.clearTimeout(timeoutId);

        const contentType = res.headers.get('content-type') || '';
        if (!res.ok) {
          let serverDetail = `HTTP ${res.status}`;
          if (res.status === 404) {
            serverDetail =
              'Backend API not found on this domain (HTTP 404). Open the official published KPYF app URL for live database, sign-in, and registrations.';
          } else if (contentType.includes('application/json')) {
            try {
              const errBody = await res.json();
              serverDetail = extractApiErrorMessage(errBody, res.status);
            } catch {
              // Keep HTTP status fallback
            }
          }
          throw new Error(serverDetail);
        }

        if (!contentType.includes('application/json')) {
          throw new Error(
            'Session check returned a web page instead of live data. Please reload this window.'
          );
        }

        const json = await res.json();
        if (!isValidBootstrap(json)) {
          throw new Error('Received an incomplete data response from the server.');
        }

        setBootstrap(json);
        setIsFallbackData(false);
        writeCachedBootstrap(json);
        setLoadError(null);
        setRetrying(false);
        return;
      } catch (err) {
        window.clearTimeout(timeoutId);
        lastError = err;
        if (attempt < maxAttempts) {
          const delay = 1000 * attempt;
          await new Promise((r) => setTimeout(r, delay));
        }
      }
    }

    console.error('Bootstrap error:', lastError);
    setRetrying(false);
    setLoadError(describeFetchError(lastError));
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9F7] text-[#111814]">
      <Navbar
        currentPage={currentPage}
        onNavigate={(p, nextMemberTab) => handleNavigate(p, undefined, nextMemberTab)}
        branding={bootstrap.settings.branding}
      />

      {authError && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 text-xs text-rose-950 no-print">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{authError}</span>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => signInWithGoogle(true)}
                disabled={signingIn}
                className="font-semibold text-[#0B6E4F] hover:underline disabled:opacity-60"
              >
                Use Redirect Sign-In
              </button>
              <button
                type="button"
                onClick={clearAuthError}
                className="font-semibold text-rose-800 hover:underline"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {loadError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950 no-print">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              {isFallbackData
                ? `Live database records are temporarily unavailable (${loadError}).`
                : `Showing saved copy while reconnecting (${loadError}).`}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => loadBootstrap(true)}
                disabled={retrying}
                className="font-semibold text-[#0B6E4F] hover:underline disabled:opacity-60"
              >
                {retrying ? 'Reconnecting...' : 'Retry now'}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="font-semibold text-[#0F1F2E] hover:underline"
              >
                Reload page
              </button>
            </div>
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
    <AppErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </AppErrorBoundary>
  );
}
