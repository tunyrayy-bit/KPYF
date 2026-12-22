// src/components/Footer.tsx
import React, { useState } from 'react';
import { Mail, MapPin, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { BrandingSettings, PageKey } from '../types';
import { useAuth } from '../context/AuthContext';

interface FooterProps {
  branding: BrandingSettings;
  onNavigate: (page: PageKey, memberSubTab?: 'apply' | 'portal' | 'update') => void;
}

export const Footer: React.FC<FooterProps> = ({ branding, onNavigate }) => {
  const { firebaseUser, account, signInWithGoogle, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [subStatus, setSubStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubStatus(null);
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, fullName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubStatus({ type: 'err', text: data.error || 'Subscription failed.' });
      } else {
        const delivery = data.notificationStatus?.deliveryStatus;
        const emailNote =
          delivery === 'sent'
            ? ' A welcome confirmation email has been sent to your inbox.'
            : delivery === 'queued'
              ? ' A confirmation notice has been queued (live inbox delivery activates once SMTP or webhook mail credentials are configured).'
              : '';
        setSubStatus({
          type: 'ok',
          text: `Subscribed. You will receive verified KPYF and Harmony Marathon 2027 announcements.${emailNote}`,
        });
        setEmail('');
        setFullName('');
      }
    } catch {
      setSubStatus({ type: 'err', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const navGo = (page: PageKey, memberSubTab?: 'apply' | 'portal' | 'update') => {
    onNavigate(page, memberSubTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#0F1F2E] text-slate-200 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {/* Newsletter Band */}
        <div className="pb-12 mb-12 border-b border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-2">
            <p className="text-xs uppercase tracking-widest text-[#E5A928] font-medium">
              Official Communications
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
              Subscribe to KPYF & Harmony Marathon 2027 Updates
            </h2>
            <p className="text-sm text-slate-300 max-w-xl">
              Receive verified programme calls, youth empowerment notices, and Kwara @ 60 half-marathon updates directly from our Ilorin Secretariat.
            </p>
          </div>
          <form onSubmit={handleSubscribe} className="lg:col-span-6 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <input
                type="text"
                placeholder="Full name (optional)"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="sm:col-span-4 px-3.5 py-2.5 rounded-lg bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E5A928]"
              />
              <input
                type="email"
                required
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sm:col-span-5 px-3.5 py-2.5 rounded-lg bg-slate-900/90 border border-slate-700 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#E5A928]"
              />
              <button
                type="submit"
                disabled={submitting}
                className="sm:col-span-3 px-4 py-2.5 rounded-lg bg-[#0B6E4F] hover:bg-[#0D825D] text-white text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? 'Saving...' : 'Subscribe'}
              </button>
            </div>
            {subStatus && (
              <p
                className={`text-xs ${
                  subStatus.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {subStatus.text}
              </p>
            )}
          </form>
        </div>

        {/* Main Footer Directory */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={
                  !branding.logoUrl || branding.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                    ? '/assets/aistudio/kpyf_logo_transparent.png'
                    : branding.logoUrl
                }
                alt="KPYF Emblem"
                referrerPolicy="no-referrer"
                className="h-16 w-16 object-contain shrink-0"
              />
              <div>
                <h3 className="font-serif text-xl font-bold text-white">{branding.orgName}</h3>
                <p className="text-xs text-[#E5A928] font-medium">{branding.motto}</p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              Established {branding.establishedDate}. Youth development, civic engagement, community development, and social impact platform across Kwara State, Nigeria.
            </p>
            <div className="space-y-2 text-xs text-slate-300">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#E5A928] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{branding.headOffice}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#E5A928] shrink-0" aria-hidden="true" />
                <a href={`mailto:${branding.email}`} className="hover:text-white underline underline-offset-2">
                  {branding.email}
                </a>
              </p>
              <p className="font-mono text-[11px] text-slate-400">
                Reg. No: {branding.registrationNo}
              </p>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
              Organisation
            </h4>
            <ul className="space-y-2 text-sm">
              <li><button type="button" onClick={() => navGo('home')} className="hover:text-white">Home</button></li>
              <li><button type="button" onClick={() => navGo('about')} className="hover:text-white">About KPYF</button></li>
              <li><button type="button" onClick={() => navGo('objectives')} className="hover:text-white">Our Aims and Objectives</button></li>
              <li><button type="button" onClick={() => navGo('programmes')} className="hover:text-white">Programmes and Projects</button></li>
              <li><button type="button" onClick={() => navGo('empowerment')} className="hover:text-white">Youth Empowerment</button></li>
              <li><button type="button" onClick={() => navGo('membership', 'portal')} className="hover:text-white">Membership &amp; Digital ID Portal</button></li>
              <li><button type="button" onClick={() => navGo('membership', 'update')} className="hover:text-white text-emerald-300">Update Member Profile &amp; ID</button></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
              Marathon & Engagement
            </h4>
            <ul className="space-y-2 text-sm">
              <li><button type="button" onClick={() => navGo('marathon')} className="text-[#E5A928] hover:text-amber-300 font-medium">Harmony Marathon 2027</button></li>
              <li><button type="button" onClick={() => navGo('news')} className="hover:text-white">News and Updates</button></li>
              <li><button type="button" onClick={() => navGo('gallery')} className="hover:text-white">Gallery</button></li>
              <li><button type="button" onClick={() => navGo('partnerships')} className="hover:text-white">Partnerships & Sponsorship</button></li>
              <li><button type="button" onClick={() => navGo('contact')} className="hover:text-white">Contact & Grievance Channel</button></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
              Portal Access
            </h4>
            <div className="space-y-2 text-sm">
              {firebaseUser ? (
                <>
                  <p className="text-xs text-slate-400 truncate">{firebaseUser.email}</p>
                  {account?.isAdmin && (
                    <button
                      type="button"
                      onClick={() => navGo('admin')}
                      className="block w-full text-left font-semibold text-emerald-300 hover:text-emerald-200"
                    >
                      Admin Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="block text-left text-slate-300 hover:text-white"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => signInWithGoogle()}
                  className="inline-flex items-center gap-2 text-left text-emerald-300 hover:text-emerald-200 font-medium"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Google Sign-In</span>
                </button>
              )}
              <a
                href={`https://wa.me/${branding.whatsappNumber || '2348000000000'}?text=${encodeURIComponent(
                  'Hello KPYF Secretariat, I would like to make an enquiry.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-slate-300 hover:text-white pt-1"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {branding.orgName} ({branding.shortName}). All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-white">
              Privacy Policy (NDPA)
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-white">
              Terms of Use & Event Rules
            </button>
          </div>
        </div>
      </div>

      {/* Privacy & Terms Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-[#111814] max-w-2xl w-full rounded-xl border border-[#E2E7E3] shadow-xl max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E7E3] pb-3">
              <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                {legalModal === 'privacy'
                  ? 'Privacy Policy & Nigerian Data Protection Compliance'
                  : 'Terms of Use & Governance Disclosures'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setLegalModal(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {legalModal === 'privacy' ? (
              <div className="space-y-3 text-sm text-[#3B4A42] leading-relaxed">
                <p>
                  Kwara Progressive Youth Forum (KPYF) collects membership, volunteer, mentorship, and Harmony Marathon 2027 athlete registration records strictly for legitimate civic engagement, programme coordination, emergency safety preparedness, and event administration in accordance with Nigerian data protection principles (NDPA 2023).
                </p>
                <p>
                  Sensitive medical and emergency contact details collected during Harmony Marathon registration are restricted solely to authorised medical and race verification officers and are never published publicly.
                </p>
                <p>
                  Members and athletes may request correction or deletion of personal records by contacting the KPYF Secretariat at {branding.email}.
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-sm text-[#3B4A42] leading-relaxed">
                <p>
                  Published aims, objectives, leadership profiles, and Harmony Marathon 2027 technical logistics remain subject to formal ratification under KPYF’s approved constitution and confirmation by relevant Kwara State government and athletics authorities.
                </p>
                <p>
                  By registering for KPYF membership, programmes, or Harmony Marathon 2027, participants confirm that submitted information is accurate and agree to abide by safety, non-partisan civic conduct, and race regulations.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </footer>
  );
};
