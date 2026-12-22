// src/components/HomePage.tsx
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  Compass,
  Flag,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { MarathonTab, PageKey, PublicBootstrapData } from '../types';

interface HomePageProps {
  data: PublicBootstrapData;
  onNavigate: (page: PageKey, marathonTab?: MarathonTab) => void;
}

function getCountdownParts(targetDateIso: string) {
  const target = new Date(`${targetDateIso}T06:30:00+01:00`).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return { days, hours, mins, secs };
}

export const HomePage: React.FC<HomePageProps> = ({ data, onNavigate }) => {
  const { settings, programmes, events, news, opportunities, confirmedSponsors, liveCounts } = data;
  const { branding, organizationProfile, objectives, marathonConfig, verifiedStats } = settings;

  const [countdown, setCountdown] = useState(() =>
    getCountdownParts(marathonConfig.eventDate || '2027-05-27')
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getCountdownParts(marathonConfig.eventDate || '2027-05-27'));
    }, 1000);
    return () => clearInterval(timer);
  }, [marathonConfig.eventDate]);

  const go = (page: PageKey, mTab?: MarathonTab) => {
    onNavigate(page, mTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="bg-[#F8F9F7]">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#091722] text-white">
        <img
          src={branding.heroImageUrl || '/src/assets/images/hero_kpyf_youth_1795702464068.jpg'}
          alt="Kwara Progressive Youth Forum members collaborating in Ilorin"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#091722]/95 via-[#091722]/85 to-[#0B6E4F]/55" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8 space-y-6">
            <div className="flex items-center gap-4">
              <img
                src={
                  !branding.logoUrl || branding.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                    ? '/assets/aistudio/kpyf_logo_transparent.png'
                    : branding.logoUrl
                }
                alt="Kwara Progressive Youth Forum Official Logo"
                referrerPolicy="no-referrer"
                className="h-24 w-24 sm:h-28 sm:w-28 object-contain shrink-0"
              />
              <div className="text-xs sm:text-sm text-slate-300 space-y-0.5">
                <p className="font-semibold text-[#E5A928] tracking-wide">
                  {branding.motto}
                </p>
                <p>
                  Established {branding.establishedDate} · Ilorin, Kwara State
                </p>
              </div>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08] max-w-3xl">
              Advancing Empowered, Responsible & Progressive Youth in Kwara State
            </h1>

            <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              {organizationProfile.mission}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => go('membership')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#0D825D] text-white text-sm font-semibold transition-colors"
              >
                <span>Become a Member</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => go('marathon', 'overview')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E5A928] hover:bg-[#D1961C] text-[#091722] text-sm font-bold transition-colors"
              >
                <span>Explore Harmony Marathon 2027</span>
              </button>
              <button
                type="button"
                onClick={() => go('about')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/30 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <span>Explore KPYF</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-6 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#E5A928] font-semibold">
              Institutional Secretariat
            </p>
            <div className="space-y-3 text-sm text-slate-200">
              <div>
                <p className="text-xs text-slate-400">Head Office</p>
                <p className="font-medium text-white">{branding.headOffice}</p>
              </div>
              <div className="pt-2 border-t border-white/10">
                <p className="text-xs text-slate-400">Official Registration</p>
                <p className="font-mono text-xs text-white">{branding.registrationNo}</p>
              </div>
              <div className="pt-2 border-t border-white/10">
                <p className="text-xs text-slate-400">Official Email</p>
                <p className="text-xs text-white break-all">{branding.email}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Database Metrics Strip */}
      <section className="bg-white border-b border-[#E2E7E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-1">
              <p className="text-xs text-[#5A6B62]">Organisational Heritage</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0F1F2E] tabular-nums">
                {verifiedStats.foundedYear || '2015'}
              </p>
              <p className="text-xs text-[#5A6B62]">Founded {branding.establishedDate}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#5A6B62]">Verified Approved Members</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B6E4F] tabular-nums">
                {liveCounts.approvedMembers.toLocaleString()}
              </p>
              <p className="text-xs text-[#5A6B62] tabular-nums">
                {liveCounts.totalMemberApplications} total applications logged
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#5A6B62]">Published Programmes</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0F1F2E] tabular-nums">
                {liveCounts.activeProgrammes}
              </p>
              <p className="text-xs text-[#5A6B62] tabular-nums">
                {liveCounts.upcomingEvents} upcoming calendar events
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#5A6B62]">Marathon Athlete Entries</p>
              <p className="font-mono text-2xl sm:text-3xl font-bold text-[#A67410] tabular-nums">
                {liveCounts.marathonRegistrations.toLocaleString()} /{' '}
                {marathonConfig.targetAthletes.toLocaleString()}
              </p>
              <p className="text-xs text-[#5A6B62] tabular-nums">
                {liveCounts.verifiedAthletes} verified · Target 2,000
              </p>
            </div>
          </div>
          {verifiedStats.customMilestones && verifiedStats.customMilestones.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#E2E7E3] grid grid-cols-2 lg:grid-cols-4 gap-6">
              {verifiedStats.customMilestones.map((m, idx) => (
                <div key={idx} className="space-y-0.5">
                  <p className="text-xs text-[#5A6B62]">{m.label}</p>
                  <p className="font-mono text-xl font-bold text-[#0F1F2E] tabular-nums">
                    {m.value}
                  </p>
                  <p className="text-[11px] text-[#5A6B62]">{m.sourceNote}</p>
                </div>
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-[#5A6B62]">
            {verifiedStats.demonstrationNotice}
          </p>
        </div>
      </section>

      {/* Introduction, Vision & Strategic Aims */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
              Introduction to the Forum
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F1F2E]">
              A Credible Civic Platform for Youth Advancement
            </h2>
            <p className="text-sm sm:text-base text-[#3B4A42] leading-relaxed">
              {organizationProfile.history}
            </p>
            <div className="p-5 bg-white rounded-xl border border-[#E2E7E3] space-y-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">
                  Vision
                </p>
                <p className="text-sm text-[#1F2D27] mt-1 leading-relaxed">
                  {organizationProfile.vision}
                </p>
              </div>
              <div className="pt-3 border-t border-[#E2E7E3]">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A67410]">
                  Constitutional Alignment
                </p>
                <p className="text-xs text-[#5A6B62] mt-1 leading-relaxed">
                  {organizationProfile.constitutionApproved
                    ? 'Aligned with the officially approved KPYF Constitution.'
                    : organizationProfile.constitutionNote}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => go('objectives')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B6E4F] hover:text-[#08543C]"
            >
              <span>View all 10 Strategic Aims & Objectives</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {objectives.slice(0, 6).map((obj) => (
              <div
                key={obj.number}
                className="bg-white p-5 rounded-xl border border-[#E2E7E3] space-y-2 hover:border-[#0B6E4F]/40 transition-colors"
              >
                <p className="font-mono text-xs font-semibold text-[#0B6E4F] tabular-nums">
                  {obj.number}. {obj.approved ? 'Approved' : 'Proposed Focus'}
                </p>
                <h3 className="text-base font-semibold text-[#0F1F2E]">{obj.title}</h3>
                <p className="text-sm text-[#5A6B62] leading-relaxed">{obj.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dedicated Harmony Marathon 2027 Promotional Banner */}
      <section className="bg-[#091722] text-white border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs font-semibold tracking-wider uppercase text-[#E5A928]">
              {marathonConfig.celebration} · {marathonConfig.location}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight uppercase text-white">
              {marathonConfig.eventName}
            </h2>
            <p className="text-lg sm:text-xl font-medium text-emerald-300">
              “{marathonConfig.theme}”
            </p>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {marathonConfig.distance} · {marathonConfig.eventDateDisplay} · Proposed Start:{' '}
              {marathonConfig.startPoint}. {marathonConfig.authorityDisclaimer}
            </p>

            {/* Live Countdown */}
            <div className="grid grid-cols-4 gap-3 max-w-md pt-2">
              {[
                { label: 'Days', val: countdown.days },
                { label: 'Hours', val: countdown.hours },
                { label: 'Minutes', val: countdown.mins },
                { label: 'Seconds', val: countdown.secs },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white/10 border border-white/15 rounded-lg p-3 text-center"
                >
                  <p className="font-display text-2xl sm:text-3xl font-bold text-[#E5A928] tabular-nums">
                    {String(item.val).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] text-slate-300 uppercase tracking-wider">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => go('marathon', 'register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#E5A928] hover:bg-[#D1961C] text-[#091722] text-sm font-bold transition-colors"
              >
                <span>Register as an Athlete</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => go('marathon', 'overview')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                <span>Open Marathon Portal</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-xl overflow-hidden border border-white/15 aspect-[16/10]">
              <img
                src={
                  branding.marathonHeroImageUrl ||
                  '/src/assets/images/hero_harmony_marathon_1795702464111.jpg'
                }
                alt="Harmony Marathon 2027 road race preview in Ilorin"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4">
                <p className="text-xs text-slate-200">
                  Target Participation: ~{marathonConfig.targetAthletes.toLocaleString()} Athletes · Proposed Route Subject to Certification
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Programmes & Projects */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
              Programmes & Community Impact
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F1F2E]">
              Featured KPYF Initiatives
            </h2>
          </div>
          <button
            type="button"
            onClick={() => go('programmes')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B6E4F] hover:text-[#08543C]"
          >
            <span>Browse All Programmes</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {programmes.slice(0, 4).map((prog) => (
            <article
              key={prog.id}
              onClick={() => go('programmes')}
              className="cursor-pointer bg-white rounded-xl border border-[#E2E7E3] overflow-hidden hover:border-[#0B6E4F]/50 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                {prog.imageUrl ? (
                  <img
                    src={prog.imageUrl}
                    alt={prog.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#0B6E4F]/10 text-[#0B6E4F]">
                    <Compass className="w-8 h-8" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <p className="text-xs text-[#5A6B62]">
                    {prog.category} · {prog.eventDate || 'Ongoing'}
                  </p>
                  <h3 className="text-base font-semibold text-[#0F1F2E] leading-snug">
                    {prog.title}
                  </h3>
                  <p className="text-sm text-[#5A6B62] line-clamp-3">{prog.description}</p>
                </div>
                <p className="text-xs font-medium text-[#0B6E4F] pt-2 border-t border-[#E2E7E3]">
                  {prog.location}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Youth Empowerment + Upcoming Events + News Split */}
      <section className="bg-white border-y border-[#E2E7E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Youth Opportunities */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
                  Youth Empowerment
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F1F2E] mt-1">
                  Youth Opportunity Centre
                </h2>
              </div>
              <button
                type="button"
                onClick={() => go('empowerment')}
                className="text-xs font-semibold text-[#0B6E4F] hover:underline"
              >
                Explore All
              </button>
            </div>

            <div className="divide-y divide-[#E2E7E3] border border-[#E2E7E3] rounded-xl">
              {opportunities.slice(0, 3).map((opp) => (
                <div key={opp.id} className="p-4 space-y-1.5">
                  <p className="text-xs text-[#5A6B62]">
                    {opp.type} · {opp.location} · Deadline: {opp.deadline || 'Open'}
                  </p>
                  <h3 className="text-sm font-semibold text-[#0F1F2E]">{opp.title}</h3>
                  <p className="text-xs text-[#5A6B62] line-clamp-2">{opp.description}</p>
                </div>
              ))}
              {opportunities.length === 0 && (
                <div className="p-6 text-sm text-[#5A6B62]">
                  New scholarships, internships, and training calls will appear here when published.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => go('empowerment')}
                className="p-3.5 rounded-lg border border-[#E2E7E3] text-left hover:border-[#0B6E4F]/50 transition-colors"
              >
                <Users className="w-4 h-4 text-[#0B6E4F] mb-1.5" />
                <p className="text-xs font-semibold text-[#0F1F2E]">Mentorship Network</p>
                <p className="text-[11px] text-[#5A6B62]">Connect with approved mentors</p>
              </button>
              <button
                type="button"
                onClick={() => go('empowerment')}
                className="p-3.5 rounded-lg border border-[#E2E7E3] text-left hover:border-[#0B6E4F]/50 transition-colors"
              >
                <Award className="w-4 h-4 text-[#A67410] mb-1.5" />
                <p className="text-xs font-semibold text-[#0F1F2E]">Innovation & Ideas Hub</p>
                <p className="text-[11px] text-[#5A6B62]">Propose local solutions</p>
              </button>
            </div>
          </div>

          {/* Upcoming Events */}
          <div className="lg:col-span-3 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
                  Calendar
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#0F1F2E] mt-1">
                  Upcoming Events
                </h2>
              </div>
              <button
                type="button"
                onClick={() => go('empowerment')}
                className="text-xs font-semibold text-[#0B6E4F] hover:underline"
              >
                Register
              </button>
            </div>

            <div className="space-y-3">
              {events.slice(0, 3).map((evt) => (
                <div
                  key={evt.id}
                  className="p-4 rounded-xl bg-[#F8F9F7] border border-[#E2E7E3] space-y-1.5"
                >
                  <p className="text-xs font-mono text-[#0B6E4F] flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{evt.eventDate}</span>
                  </p>
                  <h3 className="text-sm font-semibold text-[#0F1F2E]">{evt.title}</h3>
                  <p className="text-xs text-[#5A6B62] flex items-start gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{evt.location}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Latest News */}
          <div className="lg:col-span-4 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
                  Press & Notices
                </p>
                <h2 className="font-serif text-2xl font-bold text-[#0F1F2E] mt-1">
                  Latest News
                </h2>
              </div>
              <button
                type="button"
                onClick={() => go('news')}
                className="text-xs font-semibold text-[#0B6E4F] hover:underline"
              >
                All Updates
              </button>
            </div>

            <div className="space-y-4">
              {news.slice(0, 3).map((post) => (
                <article
                  key={post.id}
                  onClick={() => go('news')}
                  className="cursor-pointer p-4 rounded-xl border border-[#E2E7E3] hover:border-[#0B6E4F]/50 transition-colors space-y-1.5"
                >
                  <p className="text-xs text-[#5A6B62]">
                    {post.category} · {post.publishedAt}
                  </p>
                  <h3 className="text-sm font-semibold text-[#0F1F2E] leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-xs text-[#5A6B62] line-clamp-2">{post.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Institutional Partnerships Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white rounded-xl border border-[#E2E7E3] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
              Institutional Collaboration
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F1F2E]">
              Partner with KPYF & Harmony Marathon 2027
            </h2>
            <p className="text-sm text-[#5A6B62] leading-relaxed">
              We welcome formal partnerships with government institutions, corporate organisations, financial institutions, telecoms, NGOs, and civic stakeholders. Only formally confirmed partners are displayed publicly.
            </p>
            {confirmedSponsors.length > 0 && (
              <div className="pt-3 flex flex-wrap gap-3">
                {confirmedSponsors.map((sp) => (
                  <span
                    key={sp.id}
                    className="text-xs font-semibold text-[#0F1F2E] border border-[#E2E7E3] px-3 py-1.5 rounded-lg bg-[#F8F9F7]"
                  >
                    {sp.organisationName} · {sp.packageTier}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => go('partnerships')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F1F2E] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Explore Partnerships</span>
            </button>
            <button
              type="button"
              onClick={() => go('marathon', 'sponsorship')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E2E7E3] hover:bg-[#F3F6F4] text-[#0F1F2E] text-sm font-semibold transition-colors"
            >
              <Flag className="w-4 h-4 text-[#0B6E4F]" />
              <span>Marathon Sponsorship</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
