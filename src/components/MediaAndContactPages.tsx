// src/components/MediaAndContactPages.tsx
import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { SPONSORSHIP_PACKAGES } from '../data/kwaraData';
import { GalleryItem, NewsPost, PublicBootstrapData } from '../types';
import { NotificationNotice, NotificationStatusPayload } from './RegistrationReminderBar';

/* ==================== NEWS & UPDATES ==================== */
export const NewsPage: React.FC<{ news: NewsPost[] }> = ({ news }) => {
  const [category, setCategory] = useState('All');
  const [selectedPost, setSelectedPost] = useState<NewsPost | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const filtered = useMemo(
    () => news.filter((n) => category === 'All' || n.category === category),
    [news, category]
  );

  const shareText = (post: NewsPost) =>
    `${post.title} — Kwara Progressive Youth Forum (KPYF): ${window.location.origin}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
            News, Press & Announcements
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
            News & Updates
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white p-1 border border-[#E2E7E3] rounded-xl">
          {['All', 'KPYF News', 'Harmony Marathon', 'Press Release', 'Announcement'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                category === c ? 'bg-[#0B6E4F] text-white' : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((post) => (
          <article
            key={post.id}
            className="bg-white border border-[#E2E7E3] rounded-xl overflow-hidden flex flex-col justify-between"
          >
            <div>
              {post.imageUrl && (
                <div className="aspect-[16/10] bg-slate-100">
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 space-y-2">
                <p className="text-xs text-[#5A6B62]">
                  {post.category} · {post.publishedAt}
                </p>
                <h2 className="text-lg font-semibold text-[#0F1F2E]">{post.title}</h2>
                <p className="text-sm text-[#3B4A42] line-clamp-3">{post.summary}</p>
              </div>
            </div>
            <div className="px-5 pb-5 pt-3 border-t border-[#E2E7E3] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setSelectedPost(post)}
                className="text-xs font-semibold text-[#0B6E4F] hover:underline"
              >
                Read Full Update
              </button>
              <div className="flex items-center gap-2 text-xs text-[#5A6B62]">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText(post))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0B6E4F]"
                >
                  WhatsApp
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    window.location.origin
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#0B6E4F]"
                >
                  LinkedIn
                </a>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(shareText(post));
                    setCopiedId(post.id);
                    setTimeout(() => setCopiedId(null), 2000);
                  }}
                  className="hover:text-[#0B6E4F]"
                >
                  {copiedId === post.id ? 'Copied' : 'Share'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {selectedPost && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E2E7E3] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#0B6E4F] font-semibold">
                  {selectedPost.category} · {selectedPost.publishedAt}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F1F2E]">
                  {selectedPost.title}
                </h2>
                <p className="text-xs text-[#5A6B62] mt-1">By {selectedPost.authorName}</p>
              </div>
              <button
                type="button"
                aria-label="Close article"
                onClick={() => setSelectedPost(null)}
                className="p-2 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {selectedPost.imageUrl && (
              <img
                src={selectedPost.imageUrl}
                alt={selectedPost.title}
                referrerPolicy="no-referrer"
                className="w-full rounded-lg aspect-[16/9] object-cover"
              />
            )}
            <p className="text-sm sm:text-base text-[#1F2D27] leading-relaxed whitespace-pre-line">
              {selectedPost.content}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== GALLERY ==================== */
export const GalleryPage: React.FC<{ gallery: GalleryItem[] }> = ({ gallery }) => {
  const [album, setAlbum] = useState('All');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const filtered = useMemo(
    () => gallery.filter((g) => album === 'All' || g.album === album),
    [gallery, album]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
            Media & Community Archive
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
            Photo & Media Gallery
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-white p-1 border border-[#E2E7E3] rounded-xl">
          {['All', 'KPYF Civic', 'Youth Empowerment', 'Harmony Marathon', 'Community Impact', 'Media & Press'].map(
            (a) => (
              <button
                key={a}
                type="button"
                onClick={() => setAlbum(a)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  album === a ? 'bg-[#0B6E4F] text-white' : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
                }`}
              >
                {a}
              </button>
            )
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item) => (
          <figure
            key={item.id}
            onClick={() => setLightbox(item)}
            className="cursor-pointer bg-white border border-[#E2E7E3] rounded-xl overflow-hidden group"
          >
            <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
              <img
                src={item.imageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
              />
            </div>
            <figcaption className="p-4 space-y-1">
              <p className="text-xs text-[#0B6E4F] font-medium">{item.album}</p>
              <h2 className="text-sm font-semibold text-[#0F1F2E]">{item.title}</h2>
              {item.caption && <p className="text-xs text-[#5A6B62]">{item.caption}</p>}
            </figcaption>
          </figure>
        ))}
      </div>

      {lightbox && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full overflow-hidden">
            <div className="relative bg-black">
              <img
                src={lightbox.imageUrl}
                alt={lightbox.title}
                referrerPolicy="no-referrer"
                className="w-full max-h-[70vh] object-contain mx-auto"
              />
              <button
                type="button"
                aria-label="Close photo"
                onClick={() => setLightbox(null)}
                className="absolute top-3 right-3 p-2 rounded-full bg-white text-[#0F1F2E]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#0B6E4F] font-semibold">{lightbox.album}</p>
                <h3 className="text-base font-bold text-[#0F1F2E]">{lightbox.title}</h3>
                <p className="text-xs text-[#5A6B62]">{lightbox.caption}</p>
              </div>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${lightbox.title} — KPYF Gallery`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F]"
              >
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ==================== PARTNERSHIPS ==================== */
export const PartnershipsPage: React.FC<{ data: PublicBootstrapData }> = ({ data }) => {
  const [form, setForm] = useState({
    organisationName: '',
    contactPerson: '',
    email: '',
    phone: '',
    sector: '',
    packageTier: 'Emerald Gold',
    contributionDetails: '',
    websiteUrl: '',
  });
  const [sent, setSent] = useState(false);
  const [notifyStatus, setNotifyStatus] = useState<NotificationStatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch('/api/sponsors/enquire', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || 'Unable to submit partnership enquiry.');
    } else {
      setNotifyStatus(json.notificationStatus || null);
      setSent(true);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
          Institutional Collaboration & CSR
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
          Partnerships & Sponsorships
        </h1>
        <p className="text-sm text-[#5A6B62] leading-relaxed">
          KPYF partners with government agencies, financial institutions, telecommunications providers, NGOs, and corporate organisations to deliver youth development programmes and Harmony Marathon 2027. Only formally confirmed partners are displayed publicly.
        </p>
      </div>

      {/* Confirmed Partners */}
      <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
        <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
          Confirmed Institutional & Event Partners
        </h2>
        {data.confirmedSponsors.length === 0 ? (
          <p className="text-sm text-[#5A6B62]">
            Official partners will be listed here once formal sponsorship agreements are ratified by the KPYF Sponsorship Officer. Submit an enquiry below to initiate collaboration.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.confirmedSponsors.map((sp) => (
              <div key={sp.id} className="p-4 rounded-lg border border-[#E2E7E3] space-y-1">
                <p className="text-xs text-[#0B6E4F] font-semibold">{sp.packageTier}</p>
                <h3 className="text-base font-bold text-[#0F1F2E]">{sp.organisationName}</h3>
                <p className="text-xs text-[#5A6B62]">{sp.sector}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Packages + Enquiry Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
            Partnership & Sponsorship Opportunities
          </h2>
          {SPONSORSHIP_PACKAGES.map((pkg) => (
            <div key={pkg.tier} className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-2">
              <h3 className="text-base font-bold text-[#0F1F2E]">{pkg.tier}</h3>
              <p className="text-sm text-[#3B4A42]">{pkg.summary}</p>
              <ul className="text-xs text-[#5A6B62] space-y-1 pt-1">
                {pkg.benefits.map((b, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B6E4F] shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <form
          onSubmit={submit}
          className="lg:col-span-6 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4 h-fit"
        >
          <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
            Online Partnership & Sponsorship Enquiry
          </h2>
          {sent ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
              <p>
                Thank you. Your partnership enquiry has been logged for follow-up by our Sponsorship & Institutional Relations Desk.
              </p>
              <NotificationNotice status={notifyStatus} email={form.email} />
            </div>
          ) : (
            <>
              {error && <p className="text-xs text-rose-700">{error}</p>}
              <input
                required
                placeholder="Organisation / Institution Name *"
                value={form.organisationName}
                onChange={(e) => setForm({ ...form, organisationName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Contact Person *"
                  value={form.contactPerson}
                  onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  placeholder="Industry / Sector"
                  value={form.sector}
                  onChange={(e) => setForm({ ...form, sector: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Official Email *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  placeholder="Phone Number *"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
              </div>
              <select
                value={form.packageTier}
                onChange={(e) => setForm({ ...form, packageTier: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
              >
                {SPONSORSHIP_PACKAGES.map((p) => (
                  <option key={p.tier}>{p.tier}</option>
                ))}
              </select>
              <input
                placeholder="Website URL (https://...)"
                value={form.websiteUrl}
                onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="Outline proposed financial, CSR, or in-kind collaboration..."
                value={form.contributionDetails}
                onChange={(e) => setForm({ ...form, contributionDetails: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold"
              >
                Submit Partnership Enquiry
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

/* ==================== CONTACT & GRIEVANCE CHANNEL ==================== */
export const ContactPage: React.FC<{ data: PublicBootstrapData }> = ({ data }) => {
  const { branding } = data.settings;
  const [form, setForm] = useState({
    channel: 'Contact',
    fullName: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [done, setDone] = useState(false);
  const [notifyStatus, setNotifyStatus] = useState<NotificationStatusPayload | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error || 'Could not send message.');
    } else {
      setNotifyStatus(json.notificationStatus || null);
      setDone(true);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
          Secretariat & Feedback Channel
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
          Contact Us & Grievance Desk
        </h1>
        <p className="text-sm text-[#5A6B62]">
          Reach the Kwara Progressive Youth Forum Secretariat for enquiries, media requests, suggestions, or formal grievance resolution.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">Official Secretariat</h2>
            <div className="space-y-3 text-sm text-[#3B4A42]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-1" />
                <span>{branding.headOffice}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#0B6E4F] shrink-0" />
                <a href={`mailto:${branding.email}`} className="underline">
                  {branding.email}
                </a>
              </p>
            </div>
            <div className="pt-3 border-t border-[#E2E7E3] space-y-2">
              <a
                href={`https://wa.me/${branding.whatsappNumber || '2348000000000'}?text=${encodeURIComponent(
                  'Hello KPYF Secretariat, I have an enquiry.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open WhatsApp Enquiry Link</span>
              </a>
              <p className="text-[11px] text-[#5A6B62]">
                Direct link to KPYF enquiry desk (manual staff response during Secretariat hours).
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="lg:col-span-7 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4"
        >
          <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
            Send Enquiry, Feedback, or Grievance
          </h2>
          {done ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
              <p>
                Your submission has been logged in our tracking system. Our Secretariat team will review and respond promptly.
              </p>
              <NotificationNotice status={notifyStatus} email={form.email} />
            </div>
          ) : (
            <>
              {err && <p className="text-xs text-rose-700">{err}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={form.channel}
                  onChange={(e) => setForm({ ...form, channel: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                >
                  <option value="Contact">General Enquiry</option>
                  <option value="Feedback">Programme Feedback</option>
                  <option value="Suggestion">Suggestion</option>
                  <option value="Grievance">Formal Grievance / Complaint</option>
                </select>
                <input
                  required
                  placeholder="Full Name *"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address *"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                />
              </div>
              <input
                required
                placeholder="Subject *"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="Describe your enquiry, feedback, or complaint..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold"
              >
                Submit Message
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
};
