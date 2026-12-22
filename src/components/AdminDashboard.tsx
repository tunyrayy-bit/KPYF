// src/components/AdminDashboard.tsx
import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  Download,
  FileText,
  Flag,
  HeartHandshake,
  Image as ImageIcon,
  Layers,
  Link2,
  Mail,
  Map as MapIcon,
  MessageSquare,
  Settings,
  Shield,
  Timer,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { PROGRAMME_CATEGORIES, ROLE_LABELS } from '../data/kwaraData';
import { PublicBootstrapData } from '../types';
import { useAuth } from '../context/AuthContext';
import { AdminNotificationsPanel } from './AdminNotificationsPanel';

interface AdminDashboardProps {
  bootstrap: PublicBootstrapData;
  onRefreshPublic: () => Promise<void>;
}

type AdminSection =
  | 'overview'
  | 'branding'
  | 'governance'
  | 'members'
  | 'programmes'
  | 'events'
  | 'marathon_cfg'
  | 'athletes'
  | 'route_schedule'
  | 'volunteers'
  | 'results'
  | 'sponsors'
  | 'empowerment'
  | 'media'
  | 'enquiries'
  | 'donations'
  | 'subscribers'
  | 'notifications'
  | 'users_audit'
  | 'guide';

interface AdminOverviewPayload {
  metrics: Record<string, number>;
  members: Array<Record<string, any>>;
  athletes: Array<Record<string, any>>;
  programmes: Array<Record<string, any>>;
  events: Array<Record<string, any>>;
  eventRegistrations: Array<Record<string, any>>;
  raceResults: Array<Record<string, any>>;
  volunteers: Array<Record<string, any>>;
  sponsors: Array<Record<string, any>>;
  news: Array<Record<string, any>>;
  publications: Array<Record<string, any>>;
  gallery: Array<Record<string, any>>;
  opportunities: Array<Record<string, any>>;
  mentors: Array<Record<string, any>>;
  mentorshipRequests: Array<Record<string, any>>;
  ideas: Array<Record<string, any>>;
  enquiries: Array<Record<string, any>>;
  donations: Array<Record<string, any>>;
  subscribers: Array<Record<string, any>>;
  users: Array<Record<string, any>>;
  auditLogs: Array<Record<string, any>>;
  routePoints: Array<Record<string, any>>;
  schedule: Array<Record<string, any>>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  bootstrap,
  onRefreshPublic,
}) => {
  const { account, authFetch, signInWithGoogle, signingIn, authError } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [adminData, setAdminData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Editable settings state
  const [brandingForm, setBrandingForm] = useState(bootstrap.settings.branding);
  const [orgForm, setOrgForm] = useState(bootstrap.settings.organizationProfile);
  const [objectivesForm, setObjectivesForm] = useState(bootstrap.settings.objectives);
  const [marathonForm, setMarathonForm] = useState(bootstrap.settings.marathonConfig);
  const [categoriesForm, setCategoriesForm] = useState(
    bootstrap.settings.membershipCategories
  );
  const [statsForm, setStatsForm] = useState(bootstrap.settings.verifiedStats);

  // New programme / event / news / result / route / schedule forms
  const [newProg, setNewProg] = useState({
    title: '',
    category: PROGRAMME_CATEGORIES[0],
    description: '',
    objectives: '',
    targetAudience: 'Kwara Youth',
    imageUrl: '/src/assets/images/program_digital_skills_1795702463601.jpg',
    eventDate: '',
    location: 'Ilorin, Kwara State',
    featured: true,
  });

  const [newEvent, setNewEvent] = useState({
    title: '',
    category: 'Workshop',
    description: '',
    eventDate: '2027-03-15',
    timeRange: '10:00 AM WAT',
    location: 'Ilorin, Kwara State',
    capacity: 200,
  });

  const [newResult, setNewResult] = useState({
    bibNumber: '',
    athleteName: '',
    gender: 'Male',
    ageCategory: 'Open',
    finishTimeFormatted: '01:08:42',
    finishTimeMs: 4122000,
    overallRank: 1,
    status: 'verified',
    notes: '',
  });

  const [newRoutePt, setNewRoutePt] = useState({
    sortOrder: 3,
    pointType: 'hydration',
    label: '',
    kmMark: '5.0 km',
    description: '',
    xPercent: 40,
    yPercent: 35,
    approved: true,
  });

  const [newSched, setNewSched] = useState({
    sortOrder: 7,
    phase: 'Race Day',
    title: '',
    dateTimeLabel: '',
    location: '',
    description: '',
    status: 'Scheduled',
  });

  const [newNews, setNewNews] = useState({
    title: '',
    category: 'KPYF News',
    summary: '',
    content: '',
    publishedAt: new Date().toISOString().slice(0, 10),
    imageUrl: '/src/assets/images/hero_kpyf_youth_1795702464068.jpg',
  });

  const [newPub, setNewPub] = useState({
    title: '',
    docType: 'Constitution',
    description: '',
    fileUrl: '',
    versionLabel: 'Ratified v1.0',
    isOfficialApproved: true,
    publishedAt: new Date().toISOString().slice(0, 10),
  });

  const [newOpp, setNewOpp] = useState({
    title: '',
    type: 'Scholarship',
    provider: 'KPYF Education Desk',
    deadline: '',
    location: 'Kwara State',
    description: '',
    eligibility: '',
  });

  const [newGal, setNewGal] = useState({
    title: '',
    album: 'KPYF Civic',
    caption: '',
    imageUrl: '',
  });

  const [athleteSearch, setAthleteSearch] = useState('');
  const [memberSearch, setMemberSearch] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/admin/overview');
      if (res.ok) {
        const json = (await res.json()) as AdminOverviewPayload;
        setAdminData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (account?.isAdmin) {
      loadAdminOverview();
    } else {
      setLoading(false);
    }
  }, [account?.isAdmin, loadAdminOverview]);

  const handleFileUpload = async (
    file: File,
    onDone: (url: string) => void
  ) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          dataUrl: reader.result,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        onDone(json.url);
        showToast('File uploaded securely.');
      } else {
        showToast(json.error || 'Upload failed.');
      }
    };
    reader.readAsDataURL(file);
  };

  const saveSetting = async (key: string, value: unknown) => {
    const res = await authFetch(`/api/admin/settings/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ value }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(`Saved ${key} configuration.`);
      await onRefreshPublic();
      await loadAdminOverview();
    } else {
      showToast(json.error || 'Failed to save configuration.');
    }
  };

  const downloadCsv = async () => {
    const res = await authFetch('/api/admin/athletes/export.csv');
    if (!res.ok) {
      showToast('You do not have permission to export athletes.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'harmony-marathon-2027-athletes.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!account) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Shield className="w-10 h-10 text-[#0B6E4F] mx-auto" />
        <h1 className="font-serif text-3xl font-bold text-[#0F1F2E]">
          KPYF Administrative Console
        </h1>
        <p className="text-sm text-[#5A6B62]">
          Sign in with an authorised KPYF Google account to manage content, memberships, athlete registrations, and race results.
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
    );
  }

  if (!account.isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <Shield className="w-10 h-10 text-amber-600 mx-auto" />
        <h1 className="font-serif text-3xl font-bold text-[#0F1F2E]">
          Access Restricted
        </h1>
        <p className="text-sm text-[#5A6B62]">
          Your account ({account.user.email}) currently holds the{' '}
          <span className="font-semibold">{ROLE_LABELS[account.user.role] || account.user.role}</span>{' '}
          role. Administrative access requires an assigned staff or officer role from the Super Administrator.
        </p>
      </div>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: '01. Overview & Analytics', icon: Activity },
    { id: 'branding', label: '02. Branding & Settings', icon: Settings },
    { id: 'governance', label: '03. Profile & Constitution', icon: Shield },
    { id: 'members', label: '04. Membership Registry', icon: Users },
    { id: 'programmes', label: '05. Programmes & Projects', icon: Layers },
    { id: 'events', label: '06. Events & Calendar', icon: Calendar },
    { id: 'marathon_cfg', label: '07. Marathon Settings', icon: Flag },
    { id: 'athletes', label: '08. Athletes & Bibs', icon: Award },
    { id: 'route_schedule', label: '09. Route & Schedule', icon: MapIcon },
    { id: 'volunteers', label: '10. Volunteers & Officials', icon: Users },
    { id: 'results', label: '11. Results & Timing', icon: Timer },
    { id: 'sponsors', label: '12. Sponsors & Partners', icon: HeartHandshake },
    { id: 'empowerment', label: '13. Opportunities & Ideas', icon: BookOpen },
    { id: 'media', label: '14. News, Docs & Gallery', icon: ImageIcon },
    { id: 'enquiries', label: '15. Contact & Grievances', icon: MessageSquare },
    { id: 'donations', label: '16. Donations & Pledges', icon: HeartHandshake },
    { id: 'subscribers', label: '17. Newsletter Subscribers', icon: Mail },
    { id: 'notifications', label: '18. Email & Reminders', icon: Mail },
    { id: 'users_audit', label: '19. RBAC Roles & Audit', icon: FileText },
    { id: 'guide', label: 'Administrator Guide', icon: BookOpen },
  ];

  const metrics = adminData?.metrics || {};

  return (
    <div className="min-h-screen bg-[#F4F6F4] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="lg:w-72 bg-[#091722] text-slate-200 border-r border-slate-800 shrink-0">
        <div className="p-5 border-b border-slate-800 space-y-1">
          <p className="text-[11px] uppercase tracking-widest text-[#E5A928] font-semibold">
            Administrative Console
          </p>
          <p className="text-sm font-bold text-white truncate">{account.user.email}</p>
          <p className="text-xs text-emerald-300">
            {ROLE_LABELS[account.user.role] || account.user.role}
          </p>
        </div>
        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-y-auto lg:max-h-[calc(100vh-110px)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap text-left transition-colors ${
                  section === item.id
                    ? 'bg-[#0B6E4F] text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-5 sm:p-8 space-y-6 overflow-x-hidden">
        {toast && (
          <div className="p-3.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold shadow-sm">
            {toast}
          </div>
        )}

        {loading && !adminData ? (
          <div className="bg-white border border-[#E2E7E3] rounded-xl p-10 text-sm text-[#5A6B62]">
            Loading live PostgreSQL administrative metrics...
          </div>
        ) : (
          <>
            {/* 1. OVERVIEW */}
            {section === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-serif text-3xl font-bold text-[#0F1F2E]">
                    Live Platform Analytics
                  </h1>
                  <p className="text-xs text-[#5A6B62]">
                    All metrics are queried directly from the PostgreSQL database.
                  </p>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {[
                    ['Total Members', metrics.totalMembers ?? 0],
                    ['Pending Members', metrics.pendingMembers ?? 0],
                    ['Approved Members', metrics.approvedMembers ?? 0],
                    ['Active Programmes', metrics.activeProgrammes ?? 0],
                    ['Upcoming Events', metrics.upcomingEvents ?? 0],
                    ['Marathon Entries', metrics.marathonRegistrations ?? 0],
                    ['Verified Athletes', metrics.verifiedAthletes ?? 0],
                    ['Volunteers', metrics.volunteerApplications ?? 0],
                    ['Sponsor Enquiries', metrics.sponsorEnquiries ?? 0],
                    ['Subscribers', metrics.newsletterSubscribers ?? 0],
                  ].map(([label, val]) => (
                    <div
                      key={String(label)}
                      className="bg-white border border-[#E2E7E3] rounded-xl p-4 space-y-1"
                    >
                      <p className="text-xs text-[#5A6B62]">{label}</p>
                      <p className="font-mono text-2xl font-bold text-[#0F1F2E] tabular-nums">
                        {Number(val).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Live Bar Distribution Chart */}
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#0F1F2E]">
                    Registration & Engagement Distribution (Live Database)
                  </h2>
                  <div className="space-y-3">
                    {[
                      { label: 'Marathon Athlete Entries', val: metrics.marathonRegistrations ?? 0, max: 2000 },
                      { label: 'Total Membership Applications', val: metrics.totalMembers ?? 0, max: 500 },
                      { label: 'Volunteer & Official Applications', val: metrics.volunteerApplications ?? 0, max: 200 },
                      { label: 'Newsletter Subscribers', val: metrics.newsletterSubscribers ?? 0, max: 500 },
                    ].map((row) => {
                      const pct = Math.min(100, Math.round((row.val / Math.max(1, row.max)) * 100));
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-[#1F2D27]">{row.label}</span>
                            <span className="font-mono tabular-nums text-[#5A6B62]">
                              {row.val} / {row.max} capacity target
                            </span>
                          </div>
                          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#0B6E4F]"
                              style={{ width: `${Math.max(pct, row.val > 0 ? 3 : 0)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 2. BRANDING & WEBSITE SETTINGS */}
            {section === 'branding' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-5 max-w-3xl">
                <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                  Website Settings & Logo Management
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Organisation Name</label>
                    <input
                      value={brandingForm.orgName}
                      onChange={(e) => setBrandingForm({ ...brandingForm, orgName: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Motto</label>
                    <input
                      value={brandingForm.motto}
                      onChange={(e) => setBrandingForm({ ...brandingForm, motto: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Official Email</label>
                    <input
                      value={brandingForm.email}
                      onChange={(e) => setBrandingForm({ ...brandingForm, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">WhatsApp Desk Number</label>
                    <input
                      value={brandingForm.whatsappNumber}
                      onChange={(e) =>
                        setBrandingForm({ ...brandingForm, whatsappNumber: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Head Office Address</label>
                  <input
                    value={brandingForm.headOffice}
                    onChange={(e) => setBrandingForm({ ...brandingForm, headOffice: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2E7E3]">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold">Official KPYF Logo</p>
                    <img
                      src={
                        !brandingForm.logoUrl || brandingForm.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                          ? '/assets/aistudio/kpyf_logo_transparent.png'
                          : brandingForm.logoUrl
                      }
                      alt="Current Logo"
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 object-contain"
                    />
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Replacement Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleFileUpload(f, (url) => setBrandingForm({ ...brandingForm, logoUrl: url }));
                        }}
                      />
                    </label>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold">Harmony Marathon Logo</p>
                    <img
                      src={brandingForm.marathonLogoUrl}
                      alt="Marathon Logo"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover border"
                    />
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Marathon Logo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f)
                            handleFileUpload(f, (url) =>
                              setBrandingForm({ ...brandingForm, marathonLogoUrl: url })
                            );
                        }}
                      />
                    </label>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => saveSetting('branding', brandingForm)}
                  className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                >
                  Save Branding & Settings
                </button>
              </div>
            )}

            {/* 3. ORGANISATION PROFILE, CONSTITUTION & OBJECTIVES */}
            {section === 'governance' && (
              <div className="space-y-6 max-w-4xl">
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Organisation Profile & Constitutional Governance
                  </h2>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#0B6E4F]">
                    <input
                      type="checkbox"
                      checked={orgForm.constitutionApproved}
                      onChange={(e) =>
                        setOrgForm({ ...orgForm, constitutionApproved: e.target.checked })
                      }
                    />
                    <span>Mark Official KPYF Constitution as Uploaded & Approved</span>
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E2E7E3] text-xs font-semibold cursor-pointer">
                      <Upload className="w-4 h-4 text-[#0B6E4F]" />
                      <span>Upload Official Constitution PDF</span>
                      <input
                        type="file"
                        accept="application/pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f)
                            handleFileUpload(f, (url) =>
                              setOrgForm({ ...orgForm, constitutionDocUrl: url })
                            );
                        }}
                      />
                    </label>
                    {orgForm.constitutionDocUrl && (
                      <span className="text-xs text-[#0B6E4F] font-mono">
                        {orgForm.constitutionDocUrl}
                      </span>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    value={orgForm.history}
                    onChange={(e) => setOrgForm({ ...orgForm, history: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    placeholder="Organisation History"
                  />
                  <textarea
                    rows={2}
                    value={orgForm.vision}
                    onChange={(e) => setOrgForm({ ...orgForm, vision: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    placeholder="Vision"
                  />
                  <textarea
                    rows={2}
                    value={orgForm.mission}
                    onChange={(e) => setOrgForm({ ...orgForm, mission: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    placeholder="Mission"
                  />
                  <button
                    type="button"
                    onClick={() => saveSetting('organizationProfile', orgForm)}
                    className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Save Organisation Profile
                  </button>
                </div>

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Edit 10 Strategic Aims & Objectives
                  </h3>
                  <div className="space-y-3">
                    {objectivesForm.map((obj, idx) => (
                      <div key={obj.number} className="grid grid-cols-1 sm:grid-cols-12 gap-2 border-b border-[#E2E7E3] pb-3">
                        <input
                          value={obj.title}
                          onChange={(e) => {
                            const next = [...objectivesForm];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setObjectivesForm(next);
                          }}
                          className="sm:col-span-4 px-3 py-1.5 rounded border border-[#E2E7E3] text-xs font-semibold"
                        />
                        <input
                          value={obj.description}
                          onChange={(e) => {
                            const next = [...objectivesForm];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setObjectivesForm(next);
                          }}
                          className="sm:col-span-6 px-3 py-1.5 rounded border border-[#E2E7E3] text-xs"
                        />
                        <label className="sm:col-span-2 flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={obj.approved}
                            onChange={(e) => {
                              const next = [...objectivesForm];
                              next[idx] = { ...next[idx], approved: e.target.checked };
                              setObjectivesForm(next);
                            }}
                          />
                          <span>Approved</span>
                        </label>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => saveSetting('objectives', objectivesForm)}
                    className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Save Objectives
                  </button>
                </div>

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Verified Homepage Milestones
                  </h3>
                  <textarea
                    rows={2}
                    value={statsForm.demonstrationNotice}
                    onChange={(e) =>
                      setStatsForm({ ...statsForm, demonstrationNotice: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => saveSetting('verifiedStats', statsForm)}
                    className="px-4 py-2 rounded-lg bg-[#0F1F2E] text-white text-xs font-semibold"
                  >
                    Save Statistics Notice
                  </button>
                </div>
              </div>
            )}

            {/* 4. MEMBERSHIP MANAGEMENT */}
            {section === 'members' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Membership Applications &amp; Registry
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const link = `${window.location.origin}/?page=membership&tab=update`;
                        try {
                          await navigator.clipboard.writeText(link);
                          showToast('Copied Member Update & Digital ID portal link!');
                        } catch {
                          showToast(link);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Copy Update &amp; ID Link</span>
                    </button>
                    <input
                      type="search"
                      placeholder="Search member name, code, or LGA..."
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      className="px-3.5 py-2 rounded-lg bg-white border border-[#E2E7E3] text-sm sm:w-64"
                    />
                  </div>
                </div>
                <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E7E3] text-[#5A6B62] uppercase">
                      <tr>
                        <th className="py-3 px-4">Code</th>
                        <th className="py-3 px-4">Member</th>
                        <th className="py-3 px-4">LGA / Category</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Review Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7E3]">
                      {(adminData?.members || [])
                        .filter(
                          (m) =>
                            !memberSearch ||
                            m.fullName.toLowerCase().includes(memberSearch.toLowerCase()) ||
                            m.memberCode.toLowerCase().includes(memberSearch.toLowerCase()) ||
                            m.lga.toLowerCase().includes(memberSearch.toLowerCase())
                        )
                        .map((m) => (
                          <tr key={m.id}>
                            <td className="py-3 px-4 font-mono font-semibold">{m.memberCode}</td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#0F1F2E]">{m.fullName}</p>
                              <p className="text-[#5A6B62]">{m.email} · {m.phone}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p>{m.lga}, {m.stateOfOrigin}</p>
                              <p className="text-[#5A6B62]">{m.category}</p>
                            </td>
                            <td className="py-3 px-4 uppercase font-semibold text-[#0B6E4F]">
                              {m.status}
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              {['approved', 'rejected', 'suspended'].map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={async () => {
                                    await authFetch(`/api/admin/members/${m.id}/status`, {
                                      method: 'PUT',
                                      body: JSON.stringify({ status: st }),
                                    });
                                    showToast(`Member ${m.memberCode} updated to ${st}.`);
                                    await loadAdminOverview();
                                  }}
                                  className="px-2.5 py-1 rounded border border-[#E2E7E3] hover:bg-[#F3F6F4] capitalize"
                                >
                                  {st}
                                </button>
                              ))}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* Configurable Categories */}
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <h3 className="text-base font-bold text-[#0F1F2E]">
                    Configure Membership Categories
                  </h3>
                  {categoriesForm.map((c, idx) => (
                    <div key={c.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        value={c.name}
                        onChange={(e) => {
                          const next = [...categoriesForm];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setCategoriesForm(next);
                        }}
                        className="sm:col-span-4 px-3 py-1.5 rounded border border-[#E2E7E3] text-xs"
                      />
                      <input
                        value={c.description}
                        onChange={(e) => {
                          const next = [...categoriesForm];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setCategoriesForm(next);
                        }}
                        className="sm:col-span-6 px-3 py-1.5 rounded border border-[#E2E7E3] text-xs"
                      />
                      <label className="sm:col-span-2 flex items-center gap-1.5 text-xs">
                        <input
                          type="checkbox"
                          checked={c.active}
                          onChange={(e) => {
                            const next = [...categoriesForm];
                            next[idx] = { ...next[idx], active: e.target.checked };
                            setCategoriesForm(next);
                          }}
                        />
                        <span>Active</span>
                      </label>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => saveSetting('membershipCategories', categoriesForm)}
                    className="px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Save Categories
                  </button>
                </div>
              </div>
            )}

            {/* 5. PROGRAMMES MANAGER */}
            {section === 'programmes' && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/programmes', {
                      method: 'POST',
                      body: JSON.stringify(newProg),
                    });
                    if (res.ok) {
                      showToast('Programme created and published.');
                      setNewProg({ ...newProg, title: '', description: '' });
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Add New KPYF Programme
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Programme Title *"
                      value={newProg.title}
                      onChange={(e) => setNewProg({ ...newProg, title: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                    <select
                      value={newProg.category}
                      onChange={(e) => setNewProg({ ...newProg, category: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      {PROGRAMME_CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      placeholder="Schedule / Date"
                      value={newProg.eventDate}
                      onChange={(e) => setNewProg({ ...newProg, eventDate: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                    <input
                      placeholder="Location"
                      value={newProg.location}
                      onChange={(e) => setNewProg({ ...newProg, location: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Programme description *"
                    value={newProg.description}
                    onChange={(e) => setNewProg({ ...newProg, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Publish Programme
                  </button>
                </form>

                <div className="bg-white border border-[#E2E7E3] rounded-xl divide-y divide-[#E2E7E3]">
                  {(adminData?.programmes || []).map((p) => (
                    <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#0F1F2E]">{p.title}</p>
                        <p className="text-xs text-[#5A6B62]">
                          {p.category} · Status: {p.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/programmes/${p.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({
                                ...p,
                                status: p.status === 'published' ? 'archived' : 'published',
                              }),
                            });
                            await onRefreshPublic();
                            await loadAdminOverview();
                          }}
                          className="px-3 py-1.5 rounded border border-[#E2E7E3] text-xs"
                        >
                          {p.status === 'published' ? 'Archive' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await authFetch(`/api/admin/programmes/${p.id}`, { method: 'DELETE' });
                            await onRefreshPublic();
                            await loadAdminOverview();
                          }}
                          className="p-1.5 text-rose-700 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. EVENTS MANAGER */}
            {section === 'events' && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/events', {
                      method: 'POST',
                      body: JSON.stringify(newEvent),
                    });
                    if (res.ok) {
                      showToast('Event added to calendar.');
                      setNewEvent({ ...newEvent, title: '', description: '' });
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Create Calendar Event
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Event Title *"
                      value={newEvent.title}
                      onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                    <input
                      required
                      type="date"
                      value={newEvent.eventDate}
                      onChange={(e) => setNewEvent({ ...newEvent, eventDate: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                    <input
                      required
                      placeholder="Location *"
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                    <input
                      placeholder="Time Range"
                      value={newEvent.timeRange}
                      onChange={(e) => setNewEvent({ ...newEvent, timeRange: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Event description *"
                    value={newEvent.description}
                    onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Create Event
                  </button>
                </form>

                <div className="bg-white border border-[#E2E7E3] rounded-xl divide-y divide-[#E2E7E3]">
                  {(adminData?.events || []).map((ev) => (
                    <div key={ev.id} className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#0F1F2E]">{ev.title}</p>
                        <p className="text-xs text-[#5A6B62]">
                          {ev.eventDate} · {ev.location}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/events/${ev.id}`, { method: 'DELETE' });
                          await onRefreshPublic();
                          await loadAdminOverview();
                        }}
                        className="p-1.5 text-rose-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. MARATHON SETTINGS & CAPACITY */}
            {section === 'marathon_cfg' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4 max-w-3xl">
                <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                  Harmony Marathon 2027 Registration & Rules Configuration
                </h2>
                <label className="flex items-center gap-2 text-sm font-semibold text-[#0B6E4F]">
                  <input
                    type="checkbox"
                    checked={marathonForm.registrationOpen}
                    onChange={(e) =>
                      setMarathonForm({ ...marathonForm, registrationOpen: e.target.checked })
                    }
                  />
                  <span>Online Athlete Registration Open</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Open Date</label>
                    <input
                      type="date"
                      value={marathonForm.registrationOpenDate}
                      onChange={(e) =>
                        setMarathonForm({ ...marathonForm, registrationOpenDate: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Close Date</label>
                    <input
                      type="date"
                      value={marathonForm.registrationCloseDate}
                      onChange={(e) =>
                        setMarathonForm({ ...marathonForm, registrationCloseDate: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Max Capacity</label>
                    <input
                      type="number"
                      value={marathonForm.maxCapacity}
                      onChange={(e) =>
                        setMarathonForm({ ...marathonForm, maxCapacity: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm font-mono"
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={marathonForm.eligibilityNote}
                  onChange={(e) =>
                    setMarathonForm({ ...marathonForm, eligibilityNote: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs"
                  placeholder="Eligibility requirements"
                />
                <textarea
                  rows={2}
                  value={marathonForm.feeNote}
                  onChange={(e) => setMarathonForm({ ...marathonForm, feeNote: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs"
                  placeholder="Registration fees note"
                />
                <textarea
                  rows={2}
                  value={marathonForm.kitCollectionInfo}
                  onChange={(e) =>
                    setMarathonForm({ ...marathonForm, kitCollectionInfo: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs"
                  placeholder="Kit collection instructions"
                />
                <button
                  type="button"
                  onClick={() => saveSetting('marathonConfig', marathonForm)}
                  className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                >
                  Save Marathon Settings
                </button>
              </div>
            )}

            {/* 8. ATHLETE VERIFICATION & CSV EXPORT */}
            {section === 'athletes' && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Athlete Verification & Database
                  </h2>
                  <div className="flex gap-2">
                    <input
                      type="search"
                      placeholder="Search athlete, code, or bib..."
                      value={athleteSearch}
                      onChange={(e) => setAthleteSearch(e.target.value)}
                      className="px-3 py-2 rounded-lg bg-white border border-[#E2E7E3] text-xs"
                    />
                    <button
                      type="button"
                      onClick={downloadCsv}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F1F2E] text-white text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export CSV / Excel</span>
                    </button>
                  </div>
                </div>
                <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E7E3] text-[#5A6B62] uppercase">
                      <tr>
                        <th className="py-3 px-4">Reg Code</th>
                        <th className="py-3 px-4">Athlete</th>
                        <th className="py-3 px-4">Origin / Club</th>
                        <th className="py-3 px-4">Bib #</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Verify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7E3]">
                      {(adminData?.athletes || [])
                        .filter(
                          (a) =>
                            !athleteSearch ||
                            a.fullName.toLowerCase().includes(athleteSearch.toLowerCase()) ||
                            a.registrationCode.toLowerCase().includes(athleteSearch.toLowerCase())
                        )
                        .map((a) => (
                          <tr key={a.id}>
                            <td className="py-3 px-4 font-mono font-semibold">{a.registrationCode}</td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#0F1F2E]">{a.fullName}</p>
                              <p className="text-[#5A6B62]">{a.gender} · {a.email}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p>{a.stateOfOrigin}</p>
                              <p className="text-[#5A6B62]">{a.clubOrOrganisation || 'Independent'}</p>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold">{a.bibNumber || '—'}</td>
                            <td className="py-3 px-4 uppercase font-semibold text-[#0B6E4F]">
                              {a.status}
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  const bib = window.prompt(
                                    `Assign Bib Number for ${a.fullName}:`,
                                    a.bibNumber || `HM-${String(a.id).padStart(4, '0')}`
                                  );
                                  if (bib === null) return;
                                  const res = await authFetch(`/api/admin/athletes/${a.id}/verify`, {
                                    method: 'PUT',
                                    body: JSON.stringify({ status: 'verified', bibNumber: bib }),
                                  });
                                  const json = await res.json();
                                  if (res.ok) {
                                    showToast(`Athlete ${a.registrationCode} verified.`);
                                    await loadAdminOverview();
                                  } else {
                                    showToast(json.error || 'Error verifying athlete.');
                                  }
                                }}
                                className="px-2.5 py-1 rounded bg-[#0B6E4F] text-white font-semibold"
                              >
                                Verify & Bib
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await authFetch(`/api/admin/athletes/${a.id}/verify`, {
                                    method: 'PUT',
                                    body: JSON.stringify({ status: 'rejected', bibNumber: '' }),
                                  });
                                  await loadAdminOverview();
                                }}
                                className="px-2.5 py-1 rounded border border-[#E2E7E3]"
                              >
                                Reject
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 9. ROUTE & SCHEDULE EDITOR */}
            {section === 'route_schedule' && (
              <div className="space-y-6">
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Route Certification & Traffic Advisory
                  </h2>
                  <label className="flex items-center gap-2 text-sm font-semibold text-[#0B6E4F]">
                    <input
                      type="checkbox"
                      checked={marathonForm.routeApproved}
                      onChange={(e) =>
                        setMarathonForm({ ...marathonForm, routeApproved: e.target.checked })
                      }
                    />
                    <span>Route Technically Assessed & Officially Approved for Public Map</span>
                  </label>
                  <textarea
                    rows={2}
                    value={marathonForm.trafficAdvisory}
                    onChange={(e) =>
                      setMarathonForm({ ...marathonForm, trafficAdvisory: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-xs"
                    placeholder="Official Road Closure & Traffic Advisory"
                  />
                  <button
                    type="button"
                    onClick={() => saveSetting('marathonConfig', marathonForm)}
                    className="px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Save Route Approval & Advisory
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await authFetch('/api/admin/marathon/route', {
                        method: 'POST',
                        body: JSON.stringify(newRoutePt),
                      });
                      if (res.ok) {
                        showToast('Checkpoint added.');
                        setNewRoutePt({ ...newRoutePt, label: '', description: '' });
                        await onRefreshPublic();
                        await loadAdminOverview();
                      }
                    }}
                    className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
                  >
                    <h3 className="text-base font-bold text-[#0F1F2E]">Add Course Checkpoint</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newRoutePt.pointType}
                        onChange={(e) => setNewRoutePt({ ...newRoutePt, pointType: e.target.value })}
                        className="px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                      >
                        <option value="km_marker">KM Marker</option>
                        <option value="hydration">Hydration Station</option>
                        <option value="medical">Medical Point</option>
                        <option value="security">Security / Traffic</option>
                        <option value="spectator">Spectator Zone</option>
                        <option value="emergency">Emergency Access</option>
                      </select>
                      <input
                        placeholder="KM Mark (e.g. 5.0 km)"
                        value={newRoutePt.kmMark}
                        onChange={(e) => setNewRoutePt({ ...newRoutePt, kmMark: e.target.value })}
                        className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                      />
                    </div>
                    <input
                      required
                      placeholder="Station Label *"
                      value={newRoutePt.label}
                      onChange={(e) => setNewRoutePt({ ...newRoutePt, label: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={5}
                        max={95}
                        value={newRoutePt.xPercent}
                        onChange={(e) =>
                          setNewRoutePt({ ...newRoutePt, xPercent: Number(e.target.value) })
                        }
                        className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                        placeholder="Map X %"
                      />
                      <input
                        type="number"
                        min={5}
                        max={95}
                        value={newRoutePt.yPercent}
                        onChange={(e) =>
                          setNewRoutePt({ ...newRoutePt, yPercent: Number(e.target.value) })
                        }
                        className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                        placeholder="Map Y %"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                    >
                      Add Checkpoint
                    </button>
                  </form>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const res = await authFetch('/api/admin/marathon/schedule', {
                        method: 'POST',
                        body: JSON.stringify(newSched),
                      });
                      if (res.ok) {
                        showToast('Schedule item added.');
                        setNewSched({ ...newSched, title: '', dateTimeLabel: '' });
                        await onRefreshPublic();
                        await loadAdminOverview();
                      }
                    }}
                    className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
                  >
                    <h3 className="text-base font-bold text-[#0F1F2E]">Add Schedule Item</h3>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newSched.phase}
                        onChange={(e) => setNewSched({ ...newSched, phase: e.target.value })}
                        className="px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                      >
                        <option>Pre-Event</option>
                        <option>Registration & Kit</option>
                        <option>Race Day</option>
                        <option>Post-Event</option>
                      </select>
                      <input
                        required
                        placeholder="Date / Time Label *"
                        value={newSched.dateTimeLabel}
                        onChange={(e) =>
                          setNewSched({ ...newSched, dateTimeLabel: e.target.value })
                        }
                        className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                      />
                    </div>
                    <input
                      required
                      placeholder="Activity Title *"
                      value={newSched.title}
                      onChange={(e) => setNewSched({ ...newSched, title: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                    />
                    <input
                      placeholder="Location"
                      value={newSched.location}
                      onChange={(e) => setNewSched({ ...newSched, location: e.target.value })}
                      className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#0F1F2E] text-white text-xs font-semibold"
                    >
                      Add Schedule Item
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* 10. VOLUNTEERS */}
            {section === 'volunteers' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E7E3] uppercase text-[#5A6B62]">
                    <tr>
                      <th className="py-3 px-4">Applicant</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Skills / Availability</th>
                      <th className="py-3 px-4">Team / Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E7E3]">
                    {(adminData?.volunteers || []).map((v) => (
                      <tr key={v.id}>
                        <td className="py-3 px-4">
                          <p className="font-semibold">{v.fullName}</p>
                          <p className="text-[#5A6B62]">{v.email} · {v.phone}</p>
                        </td>
                        <td className="py-3 px-4">{v.roleType}</td>
                        <td className="py-3 px-4">{v.skills}</td>
                        <td className="py-3 px-4">
                          <span className="font-semibold uppercase text-[#0B6E4F]">{v.status}</span>
                          {v.assignedTeam && <p className="text-[#5A6B62]">{v.assignedTeam}</p>}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const team = window.prompt('Assign Team / Station:', v.assignedTeam || v.roleType);
                              if (team === null) return;
                              await authFetch(`/api/admin/volunteers/${v.id}`, {
                                method: 'PUT',
                                body: JSON.stringify({ status: 'assigned', assignedTeam: team }),
                              });
                              await loadAdminOverview();
                            }}
                            className="px-2.5 py-1 rounded bg-[#0B6E4F] text-white"
                          >
                            Assign Team
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* 11. RACE RESULTS */}
            {section === 'results' && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/results', {
                      method: 'POST',
                      body: JSON.stringify(newResult),
                    });
                    if (res.ok) {
                      showToast('Race result recorded.');
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Record / Verify Official Race Timing Result
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <input
                      required
                      placeholder="Bib Number *"
                      value={newResult.bibNumber}
                      onChange={(e) => setNewResult({ ...newResult, bibNumber: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs font-mono"
                    />
                    <input
                      required
                      placeholder="Athlete Name *"
                      value={newResult.athleteName}
                      onChange={(e) => setNewResult({ ...newResult, athleteName: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                    />
                    <select
                      value={newResult.gender}
                      onChange={(e) => setNewResult({ ...newResult, gender: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                    >
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                    <input
                      required
                      placeholder="Finish Time (HH:MM:SS)"
                      value={newResult.finishTimeFormatted}
                      onChange={(e) =>
                        setNewResult({ ...newResult, finishTimeFormatted: e.target.value })
                      }
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Overall Rank"
                      value={newResult.overallRank}
                      onChange={(e) =>
                        setNewResult({ ...newResult, overallRank: Number(e.target.value) })
                      }
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs font-mono"
                    />
                    <select
                      value={newResult.status}
                      onChange={(e) => setNewResult({ ...newResult, status: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                    >
                      <option value="provisional">Provisional</option>
                      <option value="verified">Verified (Publish)</option>
                      <option value="disqualified">Disqualified</option>
                      <option value="corrected">Corrected</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Save Timing Record
                  </button>
                </form>

                <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E7E3] uppercase text-[#5A6B62]">
                      <tr>
                        <th className="py-3 px-4">Bib</th>
                        <th className="py-3 px-4">Athlete</th>
                        <th className="py-3 px-4">Time</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E7E3]">
                      {(adminData?.raceResults || []).map((r) => (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-mono">{r.bibNumber}</td>
                          <td className="py-3 px-4 font-semibold">{r.athleteName}</td>
                          <td className="py-3 px-4 font-mono">{r.finishTimeFormatted}</td>
                          <td className="py-3 px-4 uppercase font-semibold">{r.status}</td>
                          <td className="py-3 px-4 text-right space-x-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/results/${r.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ ...r, status: 'verified' }),
                                });
                                await onRefreshPublic();
                                await loadAdminOverview();
                              }}
                              className="px-2 py-1 rounded bg-[#0B6E4F] text-white"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/results/${r.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ ...r, status: 'disqualified' }),
                                });
                                await onRefreshPublic();
                                await loadAdminOverview();
                              }}
                              className="px-2 py-1 rounded border border-[#E2E7E3]"
                            >
                              DQ
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 12. SPONSORS */}
            {section === 'sponsors' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E7E3] uppercase text-[#5A6B62]">
                    <tr>
                      <th className="py-3 px-4">Organisation</th>
                      <th className="py-3 px-4">Package</th>
                      <th className="py-3 px-4">Details</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E7E3]">
                    {(adminData?.sponsors || []).map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 px-4">
                          <p className="font-semibold">{s.organisationName}</p>
                          <p className="text-[#5A6B62]">{s.contactPerson} · {s.email}</p>
                        </td>
                        <td className="py-3 px-4">{s.packageTier}</td>
                        <td className="py-3 px-4 max-w-xs">{s.contributionDetails}</td>
                        <td className="py-3 px-4 uppercase font-semibold text-[#0B6E4F]">
                          {s.status}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          {['in_review', 'confirmed', 'declined'].map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={async () => {
                                await authFetch(`/api/admin/sponsors/${s.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ status: st }),
                                });
                                await onRefreshPublic();
                                await loadAdminOverview();
                              }}
                              className="px-2.5 py-1 rounded border border-[#E2E7E3] capitalize"
                            >
                              {st.replace('_', ' ')}
                            </button>
                          ))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* 13. EMPOWERMENT */}
            {section === 'empowerment' && (
              <div className="space-y-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/opportunities', {
                      method: 'POST',
                      body: JSON.stringify(newOpp),
                    });
                    if (res.ok) {
                      showToast('Opportunity published.');
                      setNewOpp({ ...newOpp, title: '', description: '' });
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3"
                >
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Add Youth Opportunity
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      required
                      placeholder="Title *"
                      value={newOpp.title}
                      onChange={(e) => setNewOpp({ ...newOpp, title: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                    />
                    <select
                      value={newOpp.type}
                      onChange={(e) => setNewOpp({ ...newOpp, type: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                    >
                      <option>Scholarship</option>
                      <option>Internship</option>
                      <option>Job</option>
                      <option>Skills Acquisition</option>
                      <option>Fellowship</option>
                      <option>Entrepreneurship</option>
                      <option>Training</option>
                    </select>
                    <input
                      required
                      placeholder="Provider *"
                      value={newOpp.provider}
                      onChange={(e) => setNewOpp({ ...newOpp, provider: e.target.value })}
                      className="px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Description *"
                    value={newOpp.description}
                    onChange={(e) => setNewOpp({ ...newOpp, description: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Publish Opportunity
                  </button>
                </form>

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3">
                  <h3 className="text-base font-bold text-[#0F1F2E]">
                    Mentors & Innovation Ideas Review
                  </h3>
                  {(adminData?.mentors || []).map((m) => (
                    <div key={m.id} className="flex items-center justify-between border-b border-[#E2E7E3] pb-2 text-xs">
                      <span>
                        <strong>{m.fullName}</strong> ({m.expertise}) — {m.status}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/mentors/${m.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ status: 'approved' }),
                          });
                          await onRefreshPublic();
                          await loadAdminOverview();
                        }}
                        className="px-2.5 py-1 rounded bg-[#0B6E4F] text-white"
                      >
                        Approve Mentor
                      </button>
                    </div>
                  ))}
                  {(adminData?.ideas || []).map((idea) => (
                    <div key={idea.id} className="flex items-center justify-between border-b border-[#E2E7E3] pb-2 text-xs">
                      <span>
                        <strong>{idea.title}</strong> by {idea.authorName} ({idea.status})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const fb = window.prompt('Committee feedback:', idea.feedback || 'Shortlisted for review');
                          if (fb === null) return;
                          await authFetch(`/api/admin/ideas/${idea.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ status: 'shortlisted', feedback: fb }),
                          });
                          await onRefreshPublic();
                          await loadAdminOverview();
                        }}
                        className="px-2.5 py-1 rounded border border-[#E2E7E3]"
                      >
                        Shortlist & Feedback
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 14. NEWS, PUBLICATIONS & GALLERY */}
            {section === 'media' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/news', {
                      method: 'POST',
                      body: JSON.stringify(newNews),
                    });
                    if (res.ok) {
                      showToast('News post published.');
                      setNewNews({ ...newNews, title: '', summary: '', content: '' });
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-base font-bold text-[#0F1F2E]">Publish News Post</h3>
                  <input
                    required
                    placeholder="Headline *"
                    value={newNews.title}
                    onChange={(e) => setNewNews({ ...newNews, title: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <select
                    value={newNews.category}
                    onChange={(e) => setNewNews({ ...newNews, category: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                  >
                    <option>KPYF News</option>
                    <option>Harmony Marathon</option>
                    <option>Press Release</option>
                    <option>Announcement</option>
                  </select>
                  <input
                    required
                    placeholder="Summary *"
                    value={newNews.summary}
                    onChange={(e) => setNewNews({ ...newNews, summary: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder="Full Article Content *"
                    value={newNews.content}
                    onChange={(e) => setNewNews({ ...newNews, content: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Publish News
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/publications', {
                      method: 'POST',
                      body: JSON.stringify(newPub),
                    });
                    if (res.ok) {
                      showToast('Publication added.');
                      setNewPub({ ...newPub, title: '', description: '' });
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-base font-bold text-[#0F1F2E]">Upload Official Document</h3>
                  <input
                    required
                    placeholder="Document Title *"
                    value={newPub.title}
                    onChange={(e) => setNewPub({ ...newPub, title: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <select
                    value={newPub.docType}
                    onChange={(e) => setNewPub({ ...newPub, docType: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                  >
                    <option>Constitution</option>
                    <option>Annual Report</option>
                    <option>Policy Document</option>
                    <option>Event Proposal</option>
                    <option>Newsletter</option>
                  </select>
                  <textarea
                    required
                    rows={2}
                    placeholder="Description *"
                    value={newPub.description}
                    onChange={(e) => setNewPub({ ...newPub, description: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-[#E2E7E3] text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload PDF File</span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, (url) => setNewPub({ ...newPub, fileUrl: url }));
                      }}
                    />
                  </label>
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-[#0F1F2E] text-white text-xs font-semibold"
                  >
                    Add Publication
                  </button>
                </form>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await authFetch('/api/admin/gallery', {
                      method: 'POST',
                      body: JSON.stringify(newGal),
                    });
                    if (res.ok) {
                      showToast('Gallery photo added.');
                      setNewGal({ ...newGal, title: '', caption: '' });
                      await onRefreshPublic();
                      await loadAdminOverview();
                    }
                  }}
                  className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
                >
                  <h3 className="text-base font-bold text-[#0F1F2E]">Add Gallery Photo</h3>
                  <input
                    required
                    placeholder="Photo Title *"
                    value={newGal.title}
                    onChange={(e) => setNewGal({ ...newGal, title: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <select
                    value={newGal.album}
                    onChange={(e) => setNewGal({ ...newGal, album: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs bg-white"
                  >
                    <option>KPYF Civic</option>
                    <option>Youth Empowerment</option>
                    <option>Harmony Marathon</option>
                    <option>Community Impact</option>
                    <option>Media & Press</option>
                  </select>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-[#E2E7E3] text-xs cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, (url) => setNewGal({ ...newGal, imageUrl: url }));
                      }}
                    />
                  </label>
                  <input
                    required
                    placeholder="Or Image URL *"
                    value={newGal.imageUrl}
                    onChange={(e) => setNewGal({ ...newGal, imageUrl: e.target.value })}
                    className="w-full px-3 py-2 rounded border border-[#E2E7E3] text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold"
                  >
                    Save to Gallery
                  </button>
                </form>
              </div>
            )}

            {/* 15. ENQUIRIES & GRIEVANCES */}
            {section === 'enquiries' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl divide-y divide-[#E2E7E3]">
                {(adminData?.enquiries || []).map((q) => (
                  <div key={q.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-[#0B6E4F]">
                        {q.channel} · {q.status.toUpperCase()}
                      </p>
                      <p className="text-sm font-bold text-[#0F1F2E]">{q.subject}</p>
                      <p className="text-[#5A6B62]">{q.fullName} ({q.email})</p>
                      <p className="text-[#3B4A42]">{q.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const resp = window.prompt('Resolution note:', q.adminResponse || 'Resolved by Secretariat');
                        if (resp === null) return;
                        await authFetch(`/api/admin/enquiries/${q.id}`, {
                          method: 'PUT',
                          body: JSON.stringify({ status: 'resolved', adminResponse: resp }),
                        });
                        await loadAdminOverview();
                      }}
                      className="px-3 py-1.5 rounded bg-[#0B6E4F] text-white h-fit shrink-0"
                    >
                      Mark Resolved
                    </button>
                  </div>
                ))}
                {(adminData?.enquiries || []).length === 0 && (
                  <p className="p-8 text-sm text-[#5A6B62]">No enquiries or grievances logged yet.</p>
                )}
              </div>
            )}

            {/* 16. DONATIONS */}
            {section === 'donations' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E7E3] uppercase text-[#5A6B62]">
                    <tr>
                      <th className="py-3 px-4">Reference</th>
                      <th className="py-3 px-4">Donor</th>
                      <th className="py-3 px-4">Programme</th>
                      <th className="py-3 px-4">Amount (NGN)</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E7E3]">
                    {(adminData?.donations || []).map((d) => (
                      <tr key={d.id}>
                        <td className="py-3 px-4 font-mono">{d.referenceCode}</td>
                        <td className="py-3 px-4">{d.donorName}</td>
                        <td className="py-3 px-4">{d.programmeTitle}</td>
                        <td className="py-3 px-4 font-mono">₦{Number(d.amountNgn).toLocaleString()}</td>
                        <td className="py-3 px-4 uppercase font-semibold">{d.status}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await authFetch(`/api/admin/donations/${d.id}`, {
                                method: 'PUT',
                                body: JSON.stringify({ status: 'verified' }),
                              });
                              await loadAdminOverview();
                            }}
                            className="px-2.5 py-1 rounded bg-[#0B6E4F] text-white"
                          >
                            Verify Pledge
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* 17. SUBSCRIBERS */}
            {section === 'subscribers' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                  Newsletter Subscribers ({adminData?.subscribers.length ?? 0})
                </h2>
                <ul className="divide-y divide-[#E2E7E3] text-xs">
                  {(adminData?.subscribers || []).map((s) => (
                    <li key={s.id} className="py-2 flex justify-between">
                      <span className="font-medium text-[#0F1F2E]">{s.email}</span>
                      <span className="text-[#5A6B62]">{s.fullName || '—'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 18. EMAIL NOTIFICATIONS & REMINDERS */}
            {section === 'notifications' && (
              <AdminNotificationsPanel
                events={(adminData?.events || []).map((ev) => ({
                  id: Number(ev.id),
                  title: String(ev.title || ''),
                  eventDate: String(ev.eventDate || ''),
                }))}
                onToast={showToast}
              />
            )}

            {/* 19. RBAC USERS & AUDIT LOGS */}
            {section === 'users_audit' && (
              <div className="space-y-6">
                {account.user.role === 'super_admin' && (
                  <div className="bg-white border border-[#E2E7E3] rounded-xl overflow-x-auto">
                    <div className="p-4 border-b border-[#E2E7E3]">
                      <h2 className="font-serif text-xl font-bold text-[#0F1F2E]">
                        User & Role Management (10 RBAC Roles)
                      </h2>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E2E7E3] uppercase text-[#5A6B62]">
                        <tr>
                          <th className="py-3 px-4">Email</th>
                          <th className="py-3 px-4">Display Name</th>
                          <th className="py-3 px-4">Assigned Role</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E7E3]">
                        {(adminData?.users || []).map((u) => (
                          <tr key={u.id}>
                            <td className="py-3 px-4 font-medium">{u.email}</td>
                            <td className="py-3 px-4">{u.displayName || '—'}</td>
                            <td className="py-3 px-4">
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  await authFetch(`/api/admin/users/${u.id}/role`, {
                                    method: 'PUT',
                                    body: JSON.stringify({ role: e.target.value }),
                                  });
                                  showToast(`Updated role for ${u.email}`);
                                  await loadAdminOverview();
                                }}
                                className="px-2.5 py-1.5 rounded border border-[#E2E7E3] bg-white text-xs"
                              >
                                {Object.entries(ROLE_LABELS).map(([k, label]) => (
                                  <option key={k} value={k}>
                                    {label}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Administrative Audit Trail
                  </h3>
                  <div className="divide-y divide-[#E2E7E3] text-xs">
                    {(adminData?.auditLogs || []).map((log) => (
                      <div key={log.id} className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                        <span>
                          <strong className="text-[#0B6E4F]">{log.action}</strong> on{' '}
                          {log.targetType}#{log.targetId} — {log.details}
                        </span>
                        <span className="font-mono text-[#5A6B62]">
                          {log.actorEmail} ({log.actorRole})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* BUILT-IN ADMIN USER GUIDE */}
            {section === 'guide' && (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 sm:p-8 space-y-5 max-w-4xl">
                <h2 className="font-serif text-3xl font-bold text-[#0F1F2E]">
                  KPYF Administrator Operating Guide (No Coding Required)
                </h2>
                <div className="space-y-4 text-sm text-[#3B4A42] leading-relaxed">
                  <div>
                    <h3 className="font-bold text-[#0F1F2E]">1. Replacing Logos & Contact Details</h3>
                    <p>Open <strong>02. Branding &amp; Settings</strong>, upload your new KPYF or Harmony Marathon logo image, edit Head Office or Email details, and click Save. Changes reflect immediately across the public website.</p>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F1F2E]">2. Uploading the Official Constitution & Updating Objectives</h3>
                    <p>Open <strong>03. Profile &amp; Constitution</strong>, upload the ratified PDF document, check the Constitutional Approval toggle, and update any of the 10 Strategic Objectives or Leadership Roles.</p>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F1F2E]">3. Reviewing Members & Exporting Marathon Athletes</h3>
                    <p>Use <strong>04. Membership Registry</strong> to approve, reject, or configure membership categories. Use <strong>08. Athletes &amp; Bibs</strong> to verify athletes, assign unique bib numbers, and export Excel-compatible CSV spreadsheets.</p>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F1F2E]">4. Publishing the Certified Marathon Route & Official Results</h3>
                    <p>In <strong>09. Route &amp; Schedule</strong>, add hydration, medical, and security stations, then check <em>Route Technically Assessed &amp; Officially Approved</em> only after receiving athletics and government certification. After 27 May 2027, enter and verify finish times in <strong>11. Results &amp; Timing</strong> to unlock public rankings and athlete finisher certificates.</p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
