// src/components/Navbar.tsx
import React, { useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { BrandingSettings, PageKey } from '../types';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  currentPage: PageKey;
  onNavigate: (page: PageKey, memberSubTab?: 'apply' | 'portal' | 'update') => void;
  branding: BrandingSettings;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  branding,
}) => {
  const { account, firebaseUser, signInWithGoogle, signingIn, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  const handleGo = (page: PageKey, memberSubTab?: 'apply' | 'portal' | 'update') => {
    onNavigate(page, memberSubTab);
    setMobileOpen(false);
    setOpenMenu(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E2E7E3] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6E4F]"
        >
          <img
            src={
              !branding.logoUrl || branding.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                ? '/assets/aistudio/kpyf_logo_transparent.png'
                : branding.logoUrl
            }
            alt="KPYF Logo"
            referrerPolicy="no-referrer"
            className="h-12 w-12 object-contain shrink-0"
          />
          <span className="font-serif text-base sm:text-lg xl:text-xl font-bold tracking-tight text-[#0F1F2E] whitespace-nowrap shrink-0">
            Kwara Progressive Youth Forum
          </span>
        </button>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-4 xl:gap-6 text-sm font-medium text-[#3B4A42]"
        >
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('about')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => handleGo('about')}
              className={`inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 transition-colors hover:text-[#0B6E4F] ${
                currentPage === 'about' || currentPage === 'objectives'
                  ? 'text-[#0B6E4F] font-semibold'
                  : ''
              }`}
            >
              <span>About</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {openMenu === 'about' && (
              <div className="absolute left-0 top-full pt-1 w-56 z-50">
                <div className="bg-white border border-[#E2E7E3] rounded-lg shadow-lg py-2">
                  <button
                    type="button"
                    onClick={() => handleGo('about')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    About KPYF & Leadership
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGo('objectives')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Our Aims & Objectives
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGo('partnerships')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Partnerships
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleGo('programmes')}
            className={`py-2 whitespace-nowrap shrink-0 transition-colors hover:text-[#0B6E4F] ${
              currentPage === 'programmes' ? 'text-[#0B6E4F] font-semibold' : ''
            }`}
          >
            Programmes
          </button>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('youth')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => handleGo('empowerment')}
              className={`inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 transition-colors hover:text-[#0B6E4F] ${
                currentPage === 'empowerment' ||
                currentPage === 'membership' ||
                currentPage === 'admin'
                  ? 'text-[#0B6E4F] font-semibold'
                  : ''
              }`}
            >
              <span>Youth Portal</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {openMenu === 'youth' && (
              <div className="absolute left-0 top-full pt-1 w-60 z-50">
                <div className="bg-white border border-[#E2E7E3] rounded-lg shadow-lg py-2">
                  <button
                    type="button"
                    onClick={() => handleGo('empowerment')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Youth Empowerment Hub
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGo('membership', 'portal')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Membership &amp; Digital ID
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGo('membership', 'update')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Update Profile &amp; ID Card
                  </button>
                  {account?.isAdmin ? (
                    <button
                      type="button"
                      onClick={() => handleGo('admin')}
                      className="w-full text-left px-4 py-2 text-sm font-semibold text-[#0B6E4F] hover:bg-[#F3F6F4]"
                    >
                      Admin Dashboard
                    </button>
                  ) : !firebaseUser ? (
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={() => {
                        setOpenMenu(null);
                        signInWithGoogle();
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-[#0F1F2E] hover:bg-[#F3F6F4] disabled:opacity-60"
                    >
                      {signingIn ? 'Signing in...' : 'Sign In (Member / Admin)'}
                    </button>
                  ) : null}
                  {firebaseUser && (
                    <div className="mt-1 pt-1 border-t border-[#E2E7E3]">
                      <p className="px-4 py-1 text-[11px] text-[#5A6B62] truncate">
                        {firebaseUser.email}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          logout();
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-rose-700 hover:bg-rose-50"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleGo('marathon')}
            className={`py-2 whitespace-nowrap shrink-0 font-semibold transition-colors ${
              currentPage === 'marathon'
                ? 'text-[#A67410] underline underline-offset-8 decoration-2'
                : 'text-[#0B6E4F] hover:text-[#A67410]'
            }`}
          >
            Harmony Marathon 2027
          </button>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu('media')}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => handleGo('news')}
              className={`inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 transition-colors hover:text-[#0B6E4F] ${
                currentPage === 'news' ||
                currentPage === 'gallery' ||
                currentPage === 'contact'
                  ? 'text-[#0B6E4F] font-semibold'
                  : ''
              }`}
            >
              <span>Media & Contact</span>
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {openMenu === 'media' && (
              <div className="absolute right-0 top-full pt-1 w-52 z-50">
                <div className="bg-white border border-[#E2E7E3] rounded-lg shadow-lg py-2">
                  <button
                    type="button"
                    onClick={() => handleGo('news')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    News & Updates
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGo('gallery')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Media Gallery
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGo('contact')}
                    className="w-full text-left px-4 py-2 text-sm text-[#1F2D27] hover:bg-[#F3F6F4] hover:text-[#0B6E4F]"
                  >
                    Contact & Grievance
                  </button>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Direct Access Actions + Mobile Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!firebaseUser ? (
            <button
              type="button"
              disabled={signingIn}
              onClick={() => signInWithGoogle()}
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-[#0F1F2E] border border-[#CBD5CF] bg-white hover:bg-[#F3F6F4] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
          ) : !account?.isAdmin ? (
            <button
              type="button"
              onClick={() => handleGo('membership', 'portal')}
              className="hidden sm:inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-[#0B6E4F] border border-[#0B6E4F]/30 bg-emerald-50/70 hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              My Digital ID
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => handleGo(account?.isAdmin ? 'admin' : 'membership', account?.isAdmin ? undefined : 'apply')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#0B6E4F] hover:bg-[#08543C] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6E4F]"
          >
            {account?.isAdmin ? 'Admin Console' : 'Join KPYF'}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E2E7E3] text-[#0F1F2E] hover:bg-[#F3F6F4]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#E2E7E3] px-4 py-4 space-y-2 max-h-[82vh] overflow-y-auto">
          <div className="pb-3 border-b border-[#E2E7E3] flex flex-col gap-2">
            {account?.isAdmin ? (
              <button
                type="button"
                onClick={() => handleGo('admin')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F1F2E] text-white text-sm font-semibold"
              >
                Open Admin Console
              </button>
            ) : !firebaseUser ? (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setMobileOpen(false);
                  signInWithGoogle();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F1F2E] text-white text-sm font-semibold disabled:opacity-60"
              >
                {signingIn ? 'Signing in...' : 'Sign In (Member / Admin)'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleGo('membership', 'portal')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold"
              >
                My Digital ID Card
              </button>
            )}
          </div>
          {(
            [
              ['home', 'Home'],
              ['about', 'About KPYF'],
              ['objectives', 'Our Aims and Objectives'],
              ['programmes', 'Programmes and Projects'],
              ['empowerment', 'Youth Empowerment'],
              ['membership', 'Membership'],
              ['news', 'News and Updates'],
              ['gallery', 'Gallery'],
              ['partnerships', 'Partnerships'],
              ['marathon', 'Harmony Marathon 2027'],
              ['contact', 'Contact Us'],
            ] as Array<[PageKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleGo(key)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                currentPage === key
                  ? 'bg-[#0B6E4F]/10 text-[#0B6E4F] font-semibold'
                  : 'text-[#1F2D27] hover:bg-[#F3F6F4]'
              }`}
            >
              {label}
            </button>
          ))}

          <div className="pt-3 border-t border-[#E2E7E3] flex flex-col gap-2">
            {account?.isAdmin && (
              <button
                type="button"
                onClick={() => handleGo('admin')}
                className="w-full py-2.5 px-4 rounded-lg bg-[#0F1F2E] text-white text-sm font-semibold"
              >
                Open Admin Dashboard
              </button>
            )}
            {!firebaseUser ? (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => {
                  setMobileOpen(false);
                  signInWithGoogle();
                }}
                className="w-full py-2.5 px-4 rounded-lg border border-[#E2E7E3] text-[#0F1F2E] text-sm font-medium disabled:opacity-60"
              >
                {signingIn ? 'Signing in...' : 'Sign In with Google'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="w-full py-2.5 px-4 rounded-lg border border-rose-200 text-rose-700 text-sm font-medium"
              >
                Sign Out ({firebaseUser.email})
              </button>
            )}
            <button
              type="button"
              onClick={() => handleGo('membership', 'update')}
              className="w-full py-2.5 px-4 rounded-lg border border-[#0B6E4F]/30 text-[#0B6E4F] text-sm font-semibold"
            >
              Update Profile &amp; Digital ID
            </button>
            <button
              type="button"
              onClick={() => handleGo('membership')}
              className="w-full py-2.5 px-4 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold"
            >
              Join KPYF
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
