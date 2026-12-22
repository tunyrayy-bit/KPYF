// src/components/MarathonPortal.tsx
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  CheckCircle2,
  Download,
  Flag,
  HeartPulse,
  MapPin,
  Printer,
  Search,
  ShieldCheck,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import { KWARA_LGAS, NIGERIAN_STATES, SPONSORSHIP_PACKAGES } from '../data/kwaraData';
import {
  AthleteRecord,
  MarathonTab,
  PublicBootstrapData,
  RaceResult,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  AccountNotificationsList,
  NotificationNotice,
  NotificationStatusPayload,
  RegistrationReminderBar,
} from './RegistrationReminderBar';

interface MarathonPortalProps {
  data: PublicBootstrapData;
  activeTab: MarathonTab;
  onChangeTab: (tab: MarathonTab) => void;
  onRefresh: () => Promise<void>;
}

function computeCountdown(eventDate: string) {
  const target = new Date(`${eventDate}T06:30:00+01:00`).getTime();
  const diff = Math.max(0, target - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    mins: Math.floor((diff / (1000 * 60)) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

const FAQS = [
  {
    q: 'When and where is Harmony Marathon 2027 proposed to hold?',
    a: 'Harmony Marathon 2027 is proposed for 27 May 2027 in Ilorin, Kwara State, Nigeria, celebrating Kwara State at 60 – Diamond Jubilee. Proposed start and finish points are First Gate and Second Gate of the Kwara State Stadium Complex, Ilorin, subject to official confirmation.',
  },
  {
    q: 'Is the 21 KM half-marathon route officially certified?',
    a: 'Route measurements, road closures, and technical certifications are currently subject to assessment and formal approval by relevant athletics and Kwara State government authorities. The official course map will be published on this portal immediately upon certification.',
  },
  {
    q: 'How do athletes receive their Bib Numbers and Race Kits?',
    a: 'Verified athletes will receive bib allocation notices via their Athlete Dashboard and registered email ahead of kit collection week in Ilorin.',
  },
  {
    q: 'How are race results and digital finisher certificates issued?',
    a: 'Only officially timed and verified finishers recorded by the Results & Timing Officer after 27 May 2027 receive verified leaderboard rankings and downloadable digital participation certificates.',
  },
];

export const MarathonPortal: React.FC<MarathonPortalProps> = ({
  data,
  activeTab,
  onChangeTab,
  onRefresh,
}) => {
  const { firebaseUser, account, signInWithGoogle, signingIn, authError, authFetch, refreshAccount } = useAuth();
  const { marathonConfig, branding } = data.settings;
  const { liveCounts } = data;

  const [countdown, setCountdown] = useState(() =>
    computeCountdown(marathonConfig.eventDate || '2027-05-27')
  );
  useEffect(() => {
    const t = setInterval(
      () => setCountdown(computeCountdown(marathonConfig.eventDate || '2027-05-27')),
      1000
    );
    return () => clearInterval(t);
  }, [marathonConfig.eventDate]);

  // Athlete registration state
  const [athForm, setAthForm] = useState({
    fullName: firebaseUser?.displayName || '',
    dateOfBirth: '',
    gender: 'Male' as 'Male' | 'Female',
    nationality: 'Nigerian',
    stateOfOrigin: 'Kwara',
    countryOfResidence: 'Nigeria',
    phone: '',
    email: firebaseUser?.email || '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    clubOrOrganisation: '',
    previousRaceExperience: '',
    medicalInfo: '',
    consentAgreed: false,
    websiteHoneypot: '',
  });
  const [athSubmitting, setAthSubmitting] = useState(false);
  const [athError, setAthError] = useState<string | null>(null);
  const [createdAthlete, setCreatedAthlete] = useState<AthleteRecord | null>(null);
  const [athNotify, setAthNotify] = useState<NotificationStatusPayload | null>(null);

  // Results filters
  const [resultGender, setResultGender] = useState('All');
  const [resultSearch, setResultSearch] = useState('');
  const [certificatePreview, setCertificatePreview] = useState<RaceResult | null>(null);

  // Route interactive filter
  const [selectedPointId, setSelectedPointId] = useState<number | null>(null);

  // Volunteer form
  const [volForm, setVolForm] = useState({
    roleType: 'Volunteer',
    fullName: firebaseUser?.displayName || '',
    email: firebaseUser?.email || '',
    phone: '',
    lga: 'Ilorin West',
    skills: '',
    availability: 'Pre-event & Race Day (27 May 2027)',
    preferredRole: '',
  });
  const [volMsg, setVolMsg] = useState<string | null>(null);
  const [volNotify, setVolNotify] = useState<NotificationStatusPayload | null>(null);
  const [volNotifyEmail, setVolNotifyEmail] = useState<string>('');

  // Sponsor form
  const [spForm, setSpForm] = useState({
    organisationName: '',
    contactPerson: '',
    email: '',
    phone: '',
    sector: '',
    packageTier: 'Diamond Jubilee Title',
    contributionDetails: '',
    websiteUrl: '',
  });
  const [spMsg, setSpMsg] = useState<string | null>(null);
  const [spNotify, setSpNotify] = useState<NotificationStatusPayload | null>(null);
  const [spNotifyEmail, setSpNotifyEmail] = useState<string>('');

  const downloadEventBrief = () => {
    const brief = [
      `HARMONY MARATHON 2027 — OFFICIAL EVENT INFORMATION BRIEF`,
      `Organiser: ${marathonConfig.organiser}`,
      `Celebration: ${marathonConfig.celebration}`,
      `Theme: "${marathonConfig.theme}"`,
      `Proposed Date: ${marathonConfig.eventDateDisplay}`,
      `Proposed Location: ${marathonConfig.location}`,
      `Proposed Distance: ${marathonConfig.distance}`,
      `Proposed Start: ${marathonConfig.startPoint}`,
      `Proposed Finish: ${marathonConfig.finishPoint}`,
      `Target Participation: ~${marathonConfig.targetAthletes} athletes`,
      ``,
      `AUTHORITY NOTICE:`,
      `${marathonConfig.authorityDisclaimer}`,
      ``,
      `ELIGIBILITY & FEES:`,
      `${marathonConfig.eligibilityNote}`,
      `${marathonConfig.feeNote}`,
      ``,
      `Contact: ${branding.email} | ${branding.headOffice}`,
    ].join('\n');

    const blob = new Blob([brief], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Harmony-Marathon-2027-Information-Brief.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAthleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAthSubmitting(true);
    setAthError(null);
    setAthNotify(null);
    try {
      const res = await authFetch('/api/athletes/register', {
        method: 'POST',
        body: JSON.stringify(athForm),
      });
      const json = await res.json();
      if (!res.ok) {
        setAthError(json.error || 'Athlete registration failed.');
      } else {
        setCreatedAthlete(json.athlete);
        setAthNotify(json.notificationStatus || null);
        await refreshAccount();
        await onRefresh();
      }
    } catch {
      setAthError('Network error submitting registration.');
    } finally {
      setAthSubmitting(false);
    }
  };

  const submitVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    setVolMsg(null);
    setVolNotify(null);
    const submittedEmail = volForm.email;
    const res = await authFetch('/api/volunteers/apply', {
      method: 'POST',
      body: JSON.stringify(volForm),
    });
    const json = await res.json();
    if (res.ok) {
      setVolNotifyEmail(submittedEmail);
      setVolNotify(json.notificationStatus || null);
      setVolMsg('Application received! The Harmony Marathon Volunteer Coordinator will review and assign teams.');
      setVolForm({
        roleType: 'Volunteer',
        fullName: '',
        email: '',
        phone: '',
        lga: 'Ilorin West',
        skills: '',
        availability: 'Pre-event & Race Day (27 May 2027)',
        preferredRole: '',
      });
      await onRefresh();
    } else {
      setVolMsg(json.error || 'Unable to submit volunteer application.');
    }
  };

  const submitSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSpMsg(null);
    setSpNotify(null);
    const submittedEmail = spForm.email;
    const res = await fetch('/api/sponsors/enquire', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(spForm),
    });
    const json = await res.json();
    if (res.ok) {
      setSpNotifyEmail(submittedEmail);
      setSpNotify(json.notificationStatus || null);
      setSpMsg('Sponsorship enquiry submitted. Our Sponsorship Officer will follow up directly.');
      setSpForm({
        organisationName: '',
        contactPerson: '',
        email: '',
        phone: '',
        sector: '',
        packageTier: 'Diamond Jubilee Title',
        contributionDetails: '',
        websiteUrl: '',
      });
    } else {
      setSpMsg(json.error || 'Unable to submit sponsorship enquiry.');
    }
  };

  const { athMissingFields, athCompletionPct } = useMemo(() => {
    const checks: Array<[string, boolean]> = [
      ['Full Name', Boolean(athForm.fullName.trim())],
      ['Date of Birth', Boolean(athForm.dateOfBirth.trim())],
      ['Nationality', Boolean(athForm.nationality.trim())],
      ['Country of Residence', Boolean(athForm.countryOfResidence.trim())],
      ['Phone Number', Boolean(athForm.phone.trim())],
      ['Email Address', Boolean(athForm.email.trim())],
      ['Emergency Contact Name', Boolean(athForm.emergencyContactName.trim())],
      ['Emergency Contact Phone', Boolean(athForm.emergencyContactPhone.trim())],
      ['Fitness & Medical Consent', Boolean(athForm.consentAgreed)],
    ];
    const done = checks.filter(([, ok]) => ok).length;
    return {
      athMissingFields: checks.filter(([, ok]) => !ok).map(([label]) => label),
      athCompletionPct: Math.min(99, Math.round((done / checks.length) * 100)),
    };
  }, [athForm]);

  const { volMissingFields, volCompletionPct } = useMemo(() => {
    const checks: Array<[string, boolean]> = [
      ['Full Name', Boolean(volForm.fullName.trim())],
      ['Email Address', Boolean(volForm.email.trim())],
      ['Phone Number', Boolean(volForm.phone.trim())],
      ['Availability', Boolean(volForm.availability.trim())],
      ['Skills / Credentials', Boolean(volForm.skills.trim())],
    ];
    const done = checks.filter(([, ok]) => ok).length;
    return {
      volMissingFields: checks.filter(([, ok]) => !ok).map(([label]) => label),
      volCompletionPct: Math.min(99, Math.round((done / checks.length) * 100)),
    };
  }, [volForm]);

  const filteredResults = useMemo(() => {
    return data.raceResults.filter((r) => {
      const gOk = resultGender === 'All' || r.gender === resultGender;
      const q = resultSearch.trim().toLowerCase();
      const qOk =
        !q ||
        r.athleteName.toLowerCase().includes(q) ||
        r.bibNumber.toLowerCase().includes(q);
      return gOk && qOk;
    });
  }, [data.raceResults, resultGender, resultSearch]);

  const downloadResultsCsv = () => {
    const header = 'Rank,Bib,Athlete,Gender,Category,Time,Status\n';
    const rows = filteredResults
      .map(
        (r) =>
          `${r.overallRank},"${r.bibNumber}","${r.athleteName}",${r.gender},"${r.ageCategory}","${r.finishTimeFormatted}",${r.status}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'harmony-marathon-2027-verified-results.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeAthlete = account?.athleteProfile || createdAthlete;
  const capacityPct = Math.min(
    100,
    Math.round((liveCounts.marathonRegistrations / Math.max(1, marathonConfig.maxCapacity)) * 100)
  );

  return (
    <div className="bg-[#F4F6F4] min-h-screen">
      {/* Dedicated Athletic Event Header Band */}
      <div className="bg-[#091722] text-white border-b border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src={
                  !(branding.marathonLogoUrl || branding.logoUrl) ||
                  (branding.marathonLogoUrl || branding.logoUrl).includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                    ? '/assets/aistudio/kpyf_logo_transparent.png'
                    : branding.marathonLogoUrl || branding.logoUrl
                }
                alt="Harmony Marathon 2027 Logo"
                referrerPolicy="no-referrer"
                className="w-16 h-16 object-contain shrink-0"
              />
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#E5A928] font-semibold">
                  {marathonConfig.celebration} · Organised by KPYF
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
                  {marathonConfig.eventName}
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={downloadEventBrief}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/25 hover:bg-white/10 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Event Info Brief</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('register')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#E5A928] hover:bg-[#D1961C] text-[#091722] text-xs font-bold"
              >
                <span>Register for Marathon</span>
              </button>
            </div>
          </div>

          {/* Sub-Portal Tab Rail */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(
              [
                ['overview', 'Overview'],
                ['register', 'Athlete Registration'],
                ['dashboard', 'Athlete Dashboard'],
                ['route', 'Route & Ilorin Map'],
                ['schedule', 'Event Schedule'],
                ['results', 'Results & Certificates'],
                ['volunteers', 'Volunteers & Officials'],
                ['sponsorship', 'Sponsorships'],
              ] as Array<[MarathonTab, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => onChangeTab(k)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  activeTab === k
                    ? 'bg-[#0B6E4F] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Authority Confirmation Disclaimer Bar */}
      <div className="bg-amber-50 border-b border-amber-200 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-start sm:items-center gap-2.5 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
          <p>{marathonConfig.authorityDisclaimer}</p>
        </div>
      </div>

      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-12 pb-16">
          {/* Marathon Hero */}
          <section className="relative bg-[#091722] text-white overflow-hidden">
            <img
              src={
                branding.marathonHeroImageUrl ||
                '/src/assets/images/hero_harmony_marathon_1795702464111.jpg'
              }
              alt="Harmony Marathon 2027 Ilorin Road Race"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#091722] via-[#091722]/70 to-transparent" />
            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
              <div className="lg:col-span-7 space-y-5">
                <p className="text-xs uppercase tracking-widest text-[#E5A928] font-semibold">
                  {marathonConfig.eventDateDisplay} · {marathonConfig.location} · {marathonConfig.distance}
                </p>
                <h2 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-none">
                  “{marathonConfig.theme}”
                </h2>
                <p className="text-sm sm:text-base text-slate-200 max-w-2xl leading-relaxed">
                  Proposed Start: {marathonConfig.startPoint} · Proposed Finish:{' '}
                  {marathonConfig.finishPoint} · Participation Target: ~
                  {marathonConfig.targetAthletes.toLocaleString()} athletes.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onChangeTab('register')}
                    className="px-6 py-3 rounded-lg bg-[#E5A928] hover:bg-[#D1961C] text-[#091722] text-sm font-bold"
                  >
                    Register for the Marathon
                  </button>
                  <button
                    type="button"
                    onClick={downloadEventBrief}
                    className="px-5 py-3 rounded-lg border border-white/30 hover:bg-white/10 text-white text-sm font-semibold"
                  >
                    Download Event Information
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-6 space-y-4">
                <p className="text-xs uppercase tracking-widest text-[#E5A928] font-semibold">
                  Countdown to {marathonConfig.eventDateDisplay}
                </p>
                <div className="grid grid-cols-4 gap-2.5">
                  {[
                    { l: 'Days', v: countdown.days },
                    { l: 'Hours', v: countdown.hours },
                    { l: 'Mins', v: countdown.mins },
                    { l: 'Secs', v: countdown.secs },
                  ].map((c) => (
                    <div key={c.l} className="bg-[#091722]/70 border border-white/10 rounded-lg p-3 text-center">
                      <p className="font-display text-3xl font-bold text-[#E5A928] tabular-nums">
                        {String(c.v).padStart(2, '0')}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-300">{c.l}</p>
                    </div>
                  ))}
                </div>
                <div className="pt-2 space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-200 tabular-nums">
                    <span>Registered Athletes</span>
                    <span>
                      {liveCounts.marathonRegistrations.toLocaleString()} /{' '}
                      {marathonConfig.maxCapacity.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#E5A928]"
                      style={{ width: `${capacityPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Why Harmony Marathon & Kwara @ 60 */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2.5">
              <Trophy className="w-6 h-6 text-[#E5A928]" />
              <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Why Harmony Marathon 2027?
              </h3>
              <p className="text-sm text-[#3B4A42] leading-relaxed">
                Designed by KPYF to promote preventive health, grassroots athletics discovery, youth unity, and civic pride across Kwara State’s 16 Local Government Areas.
              </p>
            </div>
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2.5">
              <Award className="w-6 h-6 text-[#0B6E4F]" />
              <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Kwara State at 60 – Diamond Jubilee
              </h3>
              <p className="text-sm text-[#3B4A42] leading-relaxed">
                Created on 27 May 1967, Kwara State marks 60 years in 2027. Harmony Marathon commemorates six decades of the State of Harmony through healthy community participation.
              </p>
            </div>
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2.5">
              <HeartPulse className="w-6 h-6 text-[#0B6E4F]" />
              <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Youth, Sports & Community Impact
              </h3>
              <p className="text-sm text-[#3B4A42] leading-relaxed">
                Engages ~2,000 runners alongside volunteer medical corps, route marshals, local hospitality, and corporate CSR partners in Ilorin.
              </p>
            </div>
          </section>

          {/* FAQ & Support */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
              <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Frequently Asked Questions
              </h3>
              <div className="divide-y divide-[#E2E7E3]">
                {FAQS.map((item, idx) => (
                  <div key={idx} className="py-4 space-y-1.5">
                    <h4 className="text-sm font-semibold text-[#0F1F2E]">{item.q}</h4>
                    <p className="text-sm text-[#5A6B62] leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                  Eligibility & Participation Notes
                </h3>
                <p className="text-xs text-[#3B4A42] leading-relaxed">
                  {marathonConfig.eligibilityNote}
                </p>
                <p className="text-xs text-[#5A6B62] leading-relaxed border-t border-[#E2E7E3] pt-3">
                  {marathonConfig.feeNote}
                </p>
              </div>
              <div className="bg-[#0B6E4F] text-white rounded-xl p-6 space-y-3">
                <h3 className="font-serif text-xl font-bold">
                  Support the Marathon
                </h3>
                <p className="text-xs text-emerald-100 leading-relaxed">
                  Apply as a route marshal, medical volunteer, or submit a corporate sponsorship enquiry.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeTab('volunteers')}
                    className="px-3.5 py-2 rounded-lg bg-white text-[#0B6E4F] text-xs font-bold"
                  >
                    Volunteer Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTab('sponsorship')}
                    className="px-3.5 py-2 rounded-lg border border-white/30 text-white text-xs font-semibold"
                  >
                    Sponsor Event
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: ATHLETE REGISTRATION ==================== */}
      {activeTab === 'register' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 bg-white border border-[#E2E7E3] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E7E3] pb-4">
              <div>
                <h2 className="font-display text-3xl font-bold uppercase text-[#0F1F2E]">
                  Online Athlete Registration
                </h2>
                <p className="text-xs text-[#5A6B62]">
                  Registration Window: {marathonConfig.registrationOpenDate} to{' '}
                  {marathonConfig.registrationCloseDate} · Capacity:{' '}
                  {liveCounts.marathonRegistrations} / {marathonConfig.maxCapacity}
                </p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  marathonConfig.registrationOpen ? 'text-[#0B6E4F]' : 'text-rose-700'
                }`}
              >
                {marathonConfig.registrationOpen ? 'Registration Open' : 'Registration Closed'}
              </span>
            </div>

            {athError && (
              <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-900">
                {athError}
              </div>
            )}

            {createdAthlete ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4 print-only-card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[#0B6E4F]">
                    <CheckCircle2 className="w-6 h-6" />
                    <h3 className="text-xl font-bold">Athlete Registration Recorded</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] no-print"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Confirmation</span>
                  </button>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm border-t border-emerald-200 pt-4">
                  <div>
                    <dt className="text-xs text-[#5A6B62]">Registration Number</dt>
                    <dd className="font-mono text-lg font-bold text-[#0F1F2E]">
                      {createdAthlete.registrationCode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5A6B62]">Verification Status</dt>
                    <dd className="font-semibold uppercase text-[#A67410]">
                      {createdAthlete.status}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5A6B62]">Athlete Name</dt>
                    <dd className="font-semibold">{createdAthlete.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#5A6B62]">Category / Event</dt>
                    <dd>{createdAthlete.gender} · 21 KM Half-Marathon (Proposed)</dd>
                  </div>
                </dl>
                <NotificationNotice
                  status={athNotify}
                  email={createdAthlete.email}
                  className="no-print"
                />
                <button
                  type="button"
                  onClick={() => onChangeTab('dashboard')}
                  className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold no-print"
                >
                  Open Athlete Dashboard
                </button>
              </div>
            ) : (
              <form onSubmit={handleAthleteSubmit} className="space-y-4">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={athForm.websiteHoneypot}
                  onChange={(e) => setAthForm({ ...athForm, websiteHoneypot: e.target.value })}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Full Legal Name *
                    </label>
                    <input
                      required
                      value={athForm.fullName}
                      onChange={(e) => setAthForm({ ...athForm, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Date of Birth *
                    </label>
                    <input
                      required
                      type="date"
                      value={athForm.dateOfBirth}
                      onChange={(e) => setAthForm({ ...athForm, dateOfBirth: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Competition Gender *
                    </label>
                    <select
                      value={athForm.gender}
                      onChange={(e) =>
                        setAthForm({ ...athForm, gender: e.target.value as 'Male' | 'Female' })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      <option value="Male">Men&apos;s Category</option>
                      <option value="Female">Women&apos;s Category</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Nationality *
                    </label>
                    <input
                      required
                      value={athForm.nationality}
                      onChange={(e) => setAthForm({ ...athForm, nationality: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      State of Origin *
                    </label>
                    <select
                      value={athForm.stateOfOrigin}
                      onChange={(e) => setAthForm({ ...athForm, stateOfOrigin: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      {NIGERIAN_STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Country of Residence *
                    </label>
                    <input
                      required
                      value={athForm.countryOfResidence}
                      onChange={(e) =>
                        setAthForm({ ...athForm, countryOfResidence: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Phone Number *
                    </label>
                    <input
                      required
                      value={athForm.phone}
                      onChange={(e) => setAthForm({ ...athForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Email Address *
                    </label>
                    <input
                      required
                      type="email"
                      value={athForm.email}
                      onChange={(e) => setAthForm({ ...athForm, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Emergency Contact Name *
                    </label>
                    <input
                      required
                      value={athForm.emergencyContactName}
                      onChange={(e) =>
                        setAthForm({ ...athForm, emergencyContactName: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Emergency Contact Phone *
                    </label>
                    <input
                      required
                      value={athForm.emergencyContactPhone}
                      onChange={(e) =>
                        setAthForm({ ...athForm, emergencyContactPhone: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Athletics Club or Organisation (Optional)
                    </label>
                    <input
                      value={athForm.clubOrOrganisation}
                      onChange={(e) =>
                        setAthForm({ ...athForm, clubOrOrganisation: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Previous Race Experience (Optional)
                    </label>
                    <input
                      placeholder="e.g. 10 km Ilorin run, First half-marathon"
                      value={athForm.previousRaceExperience}
                      onChange={(e) =>
                        setAthForm({ ...athForm, previousRaceExperience: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                    Relevant Medical / Allergy Notes for Emergency Response (Stored Confidentially)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="List only essential medical conditions, allergies, or blood group if relevant for race-day safety..."
                    value={athForm.medicalInfo}
                    onChange={(e) => setAthForm({ ...athForm, medicalInfo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                  />
                </div>

                <label className="flex items-start gap-3 text-xs text-[#3B4A42] leading-relaxed">
                  <input
                    type="checkbox"
                    required
                    checked={athForm.consentAgreed}
                    onChange={(e) => setAthForm({ ...athForm, consentAgreed: e.target.checked })}
                    className="mt-0.5"
                  />
                  <span>
                    I confirm I am medically fit to participate in a 21 KM half-marathon, consent to confidential emergency processing of my medical details by authorised race officers, and agree that event schedules and routes remain subject to official athletics and government confirmation.
                  </span>
                </label>

                <RegistrationReminderBar
                  registrationType="athlete"
                  email={athForm.email}
                  fullName={athForm.fullName}
                  targetLabel={marathonConfig.eventName}
                  completionPct={athCompletionPct}
                  missingFields={athMissingFields}
                  disabled={!marathonConfig.registrationOpen}
                  variant="marathon"
                />

                <button
                  type="submit"
                  disabled={athSubmitting || !marathonConfig.registrationOpen}
                  className="px-8 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-bold disabled:opacity-50"
                >
                  {athSubmitting ? 'Submitting Registration...' : 'Complete Athlete Registration'}
                </button>
              </form>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
              <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                Registration Safeguards
              </h3>
              <ul className="space-y-2 text-xs text-[#3B4A42]">
                <li>· Duplicate registration prevention by email or name &amp; date of birth</li>
                <li>· Confidential handling of medical &amp; emergency information</li>
                <li>· Real-time capacity cap at {marathonConfig.maxCapacity.toLocaleString()} athletes</li>
                <li>· Unique downloadable registration confirmation pass</li>
              </ul>
            </div>
            <div className="bg-[#091722] text-white rounded-xl p-6 space-y-3">
              <p className="text-xs uppercase tracking-wider text-[#E5A928] font-semibold">
                Registered Already?
              </p>
              <p className="text-xs text-slate-300 leading-relaxed">
                Sign in with Google using your registration email to access your Athlete Dashboard, Bib number, and post-event finisher certificate.
              </p>
              <button
                type="button"
                onClick={() => onChangeTab('dashboard')}
                className="w-full py-2.5 rounded-lg bg-[#E5A928] text-[#091722] text-xs font-bold"
              >
                Go to Athlete Dashboard
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== TAB 3: ATHLETE DASHBOARD ==================== */}
      {activeTab === 'dashboard' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {!firebaseUser && !activeAthlete ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-10 text-center space-y-4 max-w-xl mx-auto">
              <ShieldCheck className="w-10 h-10 text-[#0B6E4F] mx-auto" />
              <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Sign In to Access Your Athlete Dashboard
              </h2>
              <p className="text-sm text-[#5A6B62]">
                Use Google Sign-In with the email address from your Harmony Marathon 2027 registration.
              </p>
              {authError && (
                <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-900 text-left">
                  {authError}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => signInWithGoogle()}
                  className="px-6 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {signingIn ? 'Signing in...' : 'Sign In with Google'}
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => signInWithGoogle(true)}
                  className="px-5 py-3 rounded-lg border border-[#CBD5CF] bg-white hover:bg-[#F3F6F4] text-[#0F1F2E] text-xs font-semibold disabled:opacity-60"
                >
                  Use Redirect Sign-In
                </button>
              </div>
            </div>
          ) : !activeAthlete ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 text-center space-y-3">
              <p className="text-base font-semibold text-[#0F1F2E]">
                No athlete registration found for {firebaseUser?.email}
              </p>
              <button
                type="button"
                onClick={() => onChangeTab('register')}
                className="px-5 py-2.5 rounded-lg bg-[#E5A928] text-[#091722] text-xs font-bold"
              >
                Register for Harmony Marathon 2027
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-[#091722] text-white rounded-xl p-6 space-y-4 print-only-card">
                  <div className="flex items-center justify-between border-b border-white/15 pb-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#E5A928] font-semibold">
                        Harmony Marathon 2027
                      </p>
                      <h2 className="font-display text-2xl font-bold uppercase">
                        Athlete Entry Pass
                      </h2>
                    </div>
                    <Flag className="w-6 h-6 text-[#E5A928]" />
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <dt className="text-slate-400">Registration ID</dt>
                      <dd className="font-mono text-base font-bold text-[#E5A928]">
                        {activeAthlete.registrationCode}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Official Bib Number</dt>
                      <dd className="font-mono text-base font-bold text-white">
                        {activeAthlete.bibNumber || 'Pending Allocation'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Athlete Name</dt>
                      <dd className="font-semibold text-sm">{activeAthlete.fullName}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Verification Status</dt>
                      <dd className="font-semibold uppercase text-emerald-300">
                        {activeAthlete.status}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Category</dt>
                      <dd>{activeAthlete.gender} · 21 KM</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Club / State</dt>
                      <dd>{activeAthlete.clubOrOrganisation || activeAthlete.stateOfOrigin}</dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold no-print"
                  >
                    Print Registration Pass
                  </button>
                </div>

                {/* Digital Certificate Card */}
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Digital Participation Certificate
                  </h3>
                  {account?.athleteResult ? (
                    <div className="space-y-3">
                      <p className="text-xs text-[#0B6E4F] font-semibold">
                        Verified Finisher · Time: {account.athleteResult.finishTimeFormatted} · Overall Rank #{account.athleteResult.overallRank}
                      </p>
                      <button
                        type="button"
                        onClick={() => setCertificatePreview(account.athleteResult)}
                        className="w-full py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                      >
                        View & Print Official Finisher Certificate
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#5A6B62] leading-relaxed">
                      Digital certificates become downloadable after 27 May 2027 once official finish timing is verified by the Results & Timing Officer.
                    </p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Race Instructions & Logistics
                  </h3>
                  <div className="space-y-3 text-sm text-[#3B4A42]">
                    <div>
                      <p className="text-xs font-semibold uppercase text-[#0B6E4F]">Race Briefing</p>
                      <p>{marathonConfig.raceInstructions}</p>
                    </div>
                    <div className="pt-2 border-t border-[#E2E7E3]">
                      <p className="text-xs font-semibold uppercase text-[#0B6E4F]">Kit Collection</p>
                      <p>{marathonConfig.kitCollectionInfo}</p>
                    </div>
                    <div className="pt-2 border-t border-[#E2E7E3]">
                      <p className="text-xs font-semibold uppercase text-rose-700">Emergency & Medical</p>
                      <p>{marathonConfig.emergencyInstructions}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Key Race Schedule
                  </h3>
                  <ul className="divide-y divide-[#E2E7E3] text-xs">
                    {data.marathonSchedule.map((s) => (
                      <li key={s.id} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span className="font-semibold text-[#0F1F2E]">{s.title}</span>
                        <span className="font-mono text-[#5A6B62]">{s.dateTimeLabel}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <AccountNotificationsList
                  notifications={account?.notifications || []}
                  title="Your Race & Event Email Notifications"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: ROUTE & INTERACTIVE ILORIN MAP ==================== */}
      {activeTab === 'route' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
                Ilorin Course Management
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#0F1F2E]">
                Race Route & Interactive Ilorin Map
              </h2>
              <p className="text-sm text-[#5A6B62]">
                {marathonConfig.routeApproved
                  ? 'Official certified 21 KM half-marathon course and race-day support stations.'
                  : 'Proposed Start and Finish anchors at Kwara State Stadium Complex, Ilorin. Official road course, kilometre markers, and checkpoints will be published ONLY after technical assessment and certification by relevant authorities.'}
              </p>
            </div>
            <span
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                marathonConfig.routeApproved
                  ? 'bg-emerald-50 border-emerald-200 text-[#0B6E4F]'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              {marathonConfig.routeApproved
                ? 'Route Certified & Published'
                : 'Pending Authority Certification'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Interactive SVG Precinct Map */}
            <div className="lg:col-span-8 bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-4">
              <div className="relative w-full aspect-[16/10] bg-[#ECF1EE] rounded-lg border border-[#D4DDD7] overflow-hidden">
                <svg viewBox="0 0 800 500" className="w-full h-full">
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#DCE5DF" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="800" height="500" fill="url(#grid)" />
                  {/* Stadium Complex Landmark Footprint */}
                  <rect
                    x="140"
                    y="190"
                    width="520"
                    height="130"
                    rx="18"
                    fill="#FFFFFF"
                    stroke="#0B6E4F"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                  <text
                    x="400"
                    y="250"
                    textAnchor="middle"
                    className="fill-[#0F1F2E] text-[14px] font-semibold"
                  >
                    Kwara State Stadium Complex, Ilorin
                  </text>
                  <text
                    x="400"
                    y="272"
                    textAnchor="middle"
                    className="fill-[#5A6B62] text-[11px]"
                  >
                    {marathonConfig.routeApproved
                      ? 'Certified 21.0975 KM Half-Marathon Precinct'
                      : 'Course route pending official athletics measurement & government approval'}
                  </text>

                  {/* Certified polyline ONLY when routeApproved === true */}
                  {marathonConfig.routeApproved && data.marathonRoutePoints.length >= 2 && (
                    <polyline
                      fill="none"
                      stroke="#0B6E4F"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={data.marathonRoutePoints
                        .map((pt) => `${(pt.xPercent / 100) * 800},${(pt.yPercent / 100) * 500}`)
                        .join(' ')}
                    />
                  )}
                </svg>

                {/* Interactive Markers */}
                {data.marathonRoutePoints.map((pt) => {
                  const color =
                    pt.pointType === 'start'
                      ? 'bg-[#0B6E4F] text-white'
                      : pt.pointType === 'finish'
                        ? 'bg-[#E5A928] text-[#091722]'
                        : pt.pointType === 'medical'
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#0F1F2E] text-white';
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setSelectedPointId(pt.id)}
                      style={{ left: `${pt.xPercent}%`, top: `${pt.yPercent}%` }}
                      className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1 rounded-md text-[11px] font-bold shadow-md transition-transform hover:scale-105 ${color} ${
                        selectedPointId === pt.id ? 'ring-2 ring-offset-2 ring-[#0F1F2E]' : ''
                      }`}
                    >
                      {pt.kmMark || pt.pointType.toUpperCase()}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-[#5A6B62]">
                Select any marker on the map to inspect station details. Authorised administrators can publish approved checkpoints, hydration stations, medical points, and traffic advisories in the Admin Dashboard.
              </p>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3">
                <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                  {marathonConfig.routeApproved ? 'Published Course Stations' : 'Proposed Anchors'}
                </h3>
                <div className="divide-y divide-[#E2E7E3]">
                  {data.marathonRoutePoints.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setSelectedPointId(pt.id)}
                      className={`w-full text-left py-3 px-2 rounded-lg transition-colors ${
                        selectedPointId === pt.id ? 'bg-[#0B6E4F]/5' : 'hover:bg-[#F8F9F7]'
                      }`}
                    >
                      <p className="text-xs font-mono text-[#0B6E4F]">
                        {pt.pointType.replace('_', ' ').toUpperCase()} · {pt.kmMark || 'TBD'}
                      </p>
                      <p className="text-sm font-semibold text-[#0F1F2E]">{pt.label}</p>
                      <p className="text-xs text-[#5A6B62] mt-0.5">{pt.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-bold text-[#0F1F2E]">
                  Road Closure & Traffic Advisory
                </h3>
                <p className="text-xs text-[#5A6B62] leading-relaxed">
                  {marathonConfig.trafficAdvisory}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: EVENT SCHEDULE ==================== */}
      {activeTab === 'schedule' && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
              Editable Event Programme
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#0F1F2E]">
              Harmony Marathon 2027 Schedule
            </h2>
          </div>

          <div className="bg-white border border-[#E2E7E3] rounded-xl divide-y divide-[#E2E7E3]">
            {data.marathonSchedule.map((item) => (
              <div key={item.id} className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-3 space-y-1">
                  <p className="text-xs font-semibold uppercase text-[#0B6E4F]">{item.phase}</p>
                  <p className="font-mono text-xs text-[#5A6B62]">{item.dateTimeLabel}</p>
                </div>
                <div className="md:col-span-7 space-y-1">
                  <h3 className="text-base font-bold text-[#0F1F2E]">{item.title}</h3>
                  <p className="text-xs text-[#5A6B62] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{item.location}</span>
                  </p>
                  <p className="text-sm text-[#3B4A42]">{item.description}</p>
                </div>
                <div className="md:col-span-2 md:text-right">
                  <span className="text-xs font-semibold text-[#0F1F2E]">{item.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 6: RESULTS, TIMING & LEADERBOARD ==================== */}
      {activeTab === 'results' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
                Official Timing & Certificates
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold uppercase text-[#0F1F2E]">
                Verified Race Results & Leaderboard
              </h2>
              <p className="text-sm text-[#5A6B62]">
                Only officially timed and verified finishers are listed here. No provisional or unverified finish claims are published.
              </p>
            </div>
            {filteredResults.length > 0 && (
              <button
                type="button"
                onClick={downloadResultsCsv}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F1F2E] text-white text-xs font-semibold"
              >
                <Download className="w-4 h-4" />
                <span>Download Verified Results CSV</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex gap-1.5 bg-white p-1 border border-[#E2E7E3] rounded-xl w-fit">
              {['All', 'Male', 'Female'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setResultGender(g)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                    resultGender === g
                      ? 'bg-[#0B6E4F] text-white'
                      : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
                  }`}
                >
                  {g === 'All' ? 'Overall' : `${g}'s Category`}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#5A6B62] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={resultSearch}
                onChange={(e) => setResultSearch(e.target.value)}
                placeholder="Search by athlete name or bib..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#E2E7E3] text-sm"
              />
            </div>
          </div>

          {filteredResults.length === 0 ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-12 text-center space-y-3">
              <Timer className="w-10 h-10 text-[#0B6E4F] mx-auto" />
              <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Official Results Will Be Published After Race Day
              </h3>
              <p className="text-sm text-[#5A6B62] max-w-lg mx-auto">
                Harmony Marathon 2027 is scheduled for {marathonConfig.eventDateDisplay}. Once official timing data is imported and verified by the Results & Timing Officer, rankings and digital finisher certificates will appear here.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E7E3] text-xs uppercase text-[#5A6B62]">
                  <tr>
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Bib #</th>
                    <th className="py-3 px-4">Athlete</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Official Time</th>
                    <th className="py-3 px-4 text-right">Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7E3]">
                  {filteredResults.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F8F9F7]">
                      <td className="py-3 px-4 font-mono font-bold tabular-nums">#{r.overallRank}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{r.bibNumber}</td>
                      <td className="py-3 px-4 font-semibold text-[#0F1F2E]">{r.athleteName}</td>
                      <td className="py-3 px-4 text-xs text-[#5A6B62]">
                        {r.gender} · {r.ageCategory}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-[#0B6E4F] tabular-nums">
                        {r.finishTimeFormatted}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setCertificatePreview(r)}
                          className="text-xs font-semibold text-[#0B6E4F] hover:underline"
                        >
                          Certificate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 7: VOLUNTEERS & OFFICIALS ==================== */}
      {activeTab === 'volunteers' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={submitVolunteer}
            className="lg:col-span-7 bg-white border border-[#E2E7E3] rounded-xl p-6 sm:p-8 space-y-4"
          >
            <h2 className="font-display text-3xl font-bold uppercase text-[#0F1F2E]">
              Volunteers & Technical Officials Application
            </h2>
            {volMsg && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 space-y-1">
                <p>{volMsg}</p>
                <NotificationNotice status={volNotify} email={volNotifyEmail} />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                  Application Category *
                </label>
                <select
                  value={volForm.roleType}
                  onChange={(e) => setVolForm({ ...volForm, roleType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                >
                  <option>Volunteer</option>
                  <option>Medical Personnel</option>
                  <option>Technical Official</option>
                  <option>Route Marshal</option>
                  <option>Media Personnel</option>
                  <option>Event Support Team</option>
                  <option>Community Support Group</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                  Kwara LGA / Location
                </label>
                <select
                  value={volForm.lga}
                  onChange={(e) => setVolForm({ ...volForm, lga: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                >
                  {KWARA_LGAS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                  <option>Outside Kwara State</option>
                </select>
              </div>
              <input
                required
                placeholder="Full Name *"
                value={volForm.fullName}
                onChange={(e) => setVolForm({ ...volForm, fullName: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email Address *"
                value={volForm.email}
                onChange={(e) => setVolForm({ ...volForm, email: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <input
                required
                placeholder="Phone Number *"
                value={volForm.phone}
                onChange={(e) => setVolForm({ ...volForm, phone: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <input
                required
                placeholder="Availability (e.g. Kit Week & Race Day)"
                value={volForm.availability}
                onChange={(e) => setVolForm({ ...volForm, availability: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
            </div>
            <input
              placeholder="Preferred Team / Station (e.g. Hydration Point, Finish Chute, First Aid)"
              value={volForm.preferredRole}
              onChange={(e) => setVolForm({ ...volForm, preferredRole: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Relevant certifications, medical/officiating credentials, or skills..."
              value={volForm.skills}
              onChange={(e) => setVolForm({ ...volForm, skills: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <RegistrationReminderBar
              registrationType="volunteer"
              email={volForm.email}
              fullName={volForm.fullName}
              targetLabel={`${marathonConfig.eventName} — ${volForm.roleType}`}
              completionPct={volCompletionPct}
              missingFields={volMissingFields}
              variant="marathon"
            />
            <button
              type="submit"
              className="px-7 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-bold"
            >
              Submit Volunteer / Official Application
            </button>
          </form>

          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
              <Users className="w-6 h-6 text-[#0B6E4F]" />
              <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                Operational Support Teams
              </h3>
              <p className="text-sm text-[#5A6B62] leading-relaxed">
                Delivering a safe 2,000-runner half-marathon in Ilorin requires trained medical volunteers, certified athletics officials, route marshals, hydration crews, and media documentation teams.
              </p>
              <p className="font-mono text-xs text-[#0B6E4F] tabular-nums">
                Current Applications Logged: {liveCounts.volunteerApplications}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 8: SPONSORSHIP PORTAL ==================== */}
      {activeTab === 'sponsorship' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display text-3xl font-bold uppercase text-[#0F1F2E]">
              Harmony Marathon Sponsorship Packages
            </h2>
            {SPONSORSHIP_PACKAGES.map((pkg) => (
              <div key={pkg.tier} className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-2">
                <h3 className="text-base font-bold text-[#0F1F2E]">{pkg.tier}</h3>
                <p className="text-sm text-[#3B4A42]">{pkg.summary}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={submitSponsor}
            className="lg:col-span-6 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4 h-fit"
          >
            <h3 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Marathon Sponsorship Enquiry
            </h3>
            {spMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p>{spMsg}</p>
                <NotificationNotice status={spNotify} email={spNotifyEmail} />
              </div>
            )}
            <input
              required
              placeholder="Organisation Name *"
              value={spForm.organisationName}
              onChange={(e) => setSpForm({ ...spForm, organisationName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Contact Person *"
                value={spForm.contactPerson}
                onChange={(e) => setSpForm({ ...spForm, contactPerson: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email *"
                value={spForm.email}
                onChange={(e) => setSpForm({ ...spForm, email: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <input
                required
                placeholder="Phone *"
                value={spForm.phone}
                onChange={(e) => setSpForm({ ...spForm, phone: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
              />
              <select
                value={spForm.packageTier}
                onChange={(e) => setSpForm({ ...spForm, packageTier: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
              >
                {SPONSORSHIP_PACKAGES.map((p) => (
                  <option key={p.tier}>{p.tier}</option>
                ))}
              </select>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Outline sponsorship interest or in-kind CSR support..."
              value={spForm.contributionDetails}
              onChange={(e) => setSpForm({ ...spForm, contributionDetails: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#0B6E4F] text-white text-sm font-bold"
            >
              Submit Sponsorship Enquiry
            </button>
          </form>
        </div>
      )}

      {/* Digital Finisher Certificate Modal */}
      {certificatePreview && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-8 border-4 border-[#0B6E4F] space-y-5 text-center print-only-card">
            <img
              src={
                !branding.logoUrl || branding.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                  ? '/assets/aistudio/kpyf_logo_transparent.png'
                  : branding.logoUrl
              }
              alt="KPYF Logo"
              referrerPolicy="no-referrer"
              className="w-24 h-24 mx-auto object-contain"
            />
            <p className="text-xs uppercase tracking-widest text-[#A67410] font-bold">
              {marathonConfig.celebration} · Official Certificate of Participation
            </p>
            <h2 className="font-display text-4xl font-extrabold uppercase text-[#091722]">
              {marathonConfig.eventName}
            </h2>
            <p className="text-sm text-[#5A6B62]">This certifies that</p>
            <p className="font-serif text-3xl font-bold text-[#0B6E4F]">
              {certificatePreview.athleteName}
            </p>
            <p className="text-sm text-[#3B4A42]">
              Completed the 21 KM Half-Marathon Road Race in Ilorin, Kwara State, Nigeria
            </p>
            <div className="grid grid-cols-3 gap-4 border-y border-[#E2E7E3] py-4 text-xs">
              <div>
                <p className="text-[#5A6B62]">Bib Number</p>
                <p className="font-mono font-bold text-[#0F1F2E]">{certificatePreview.bibNumber}</p>
              </div>
              <div>
                <p className="text-[#5A6B62]">Official Time</p>
                <p className="font-mono font-bold text-[#0B6E4F]">
                  {certificatePreview.finishTimeFormatted}
                </p>
              </div>
              <div>
                <p className="text-[#5A6B62]">Verified Rank</p>
                <p className="font-mono font-bold text-[#0F1F2E]">
                  #{certificatePreview.overallRank} ({certificatePreview.gender})
                </p>
              </div>
            </div>
            <div className="flex justify-center gap-3 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
              >
                Print / Save PDF Certificate
              </button>
              <button
                type="button"
                onClick={() => setCertificatePreview(null)}
                className="px-5 py-2.5 rounded-lg border border-[#E2E7E3] text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
