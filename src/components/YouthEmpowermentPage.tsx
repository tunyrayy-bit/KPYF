// src/components/YouthEmpowermentPage.tsx
import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  HeartHandshake,
  Lightbulb,
  MapPin,
  Printer,
  Search,
  Users,
  X,
} from 'lucide-react';
import { KWARA_LGAS } from '../data/kwaraData';
import { KpyfEvent, PublicBootstrapData } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  NotificationNotice,
  NotificationStatusPayload,
  RegistrationReminderBar,
} from './RegistrationReminderBar';

interface YouthEmpowermentPageProps {
  data: PublicBootstrapData;
  onRefresh: () => Promise<void>;
}

type HubTab =
  | 'opportunities'
  | 'mentorship'
  | 'ideas'
  | 'events'
  | 'resources'
  | 'support';

export const YouthEmpowermentPage: React.FC<YouthEmpowermentPageProps> = ({
  data,
  onRefresh,
}) => {
  const { authFetch, firebaseUser } = useAuth();
  const [tab, setTab] = useState<HubTab>('opportunities');
  const [oppFilter, setOppFilter] = useState('All');
  const [oppSearch, setOppSearch] = useState('');

  // Event registration modal
  const [selectedEvent, setSelectedEvent] = useState<KpyfEvent | null>(null);
  const [evtForm, setEvtForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    organisation: '',
  });
  const [evtMsg, setEvtMsg] = useState<{
    ok: boolean;
    text: string;
    notify?: NotificationStatusPayload | null;
    email?: string;
  } | null>(null);

  // Mentorship forms
  const [menteeForm, setMenteeForm] = useState({
    menteeName: '',
    menteeEmail: '',
    areaOfInterest: '',
    goals: '',
    mentorId: '',
  });
  const [mentorForm, setMentorForm] = useState({
    fullName: '',
    roleTitle: '',
    organisation: '',
    expertise: '',
    bio: '',
    availability: 'Monthly Sessions',
  });
  const [mentorFeedback, setMentorFeedback] = useState<{
    text: string;
    notify?: NotificationStatusPayload | null;
    email?: string;
  } | null>(null);

  // Innovation idea form
  const [ideaForm, setIdeaForm] = useState({
    authorName: '',
    authorEmail: '',
    title: '',
    category: 'Digital & Tech',
    lgaTarget: 'Ilorin West',
    problemStatement: '',
    proposedSolution: '',
  });
  const [ideaMsg, setIdeaMsg] = useState<{
    text: string;
    notify?: NotificationStatusPayload | null;
    email?: string;
  } | null>(null);

  // Support / Donation pledge form
  const [supportForm, setSupportForm] = useState({
    donorName: '',
    donorEmail: '',
    programmeTitle: 'Youth Digital Literacy & Tech Readiness Cohort',
    supportType: 'Financial Pledge' as 'Financial Pledge' | 'In-Kind Support',
    amountNgn: '25000',
  });
  const [receipt, setReceipt] = useState<{
    referenceCode: string;
    donorName: string;
    donorEmail?: string;
    programmeTitle: string;
    amountNgn: number;
    supportType: string;
    notify?: NotificationStatusPayload | null;
  } | null>(null);

  const filteredOpps = useMemo(() => {
    return data.opportunities.filter((o) => {
      const typeOk = oppFilter === 'All' || o.type === oppFilter;
      const q = oppSearch.trim().toLowerCase();
      const qOk =
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.provider.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q);
      return typeOk && qOk;
    });
  }, [data.opportunities, oppFilter, oppSearch]);

  const submitEventReg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setEvtMsg(null);
    const submittedEmail = evtForm.email;
    const res = await authFetch(`/api/events/${selectedEvent.id}/register`, {
      method: 'POST',
      body: JSON.stringify(evtForm),
    });
    const json = await res.json();
    if (!res.ok) {
      setEvtMsg({ ok: false, text: json.error || 'Registration failed.' });
    } else {
      setEvtMsg({
        ok: true,
        text: `Confirmed! Registration recorded for ${selectedEvent.title}.`,
        notify: json.notificationStatus || null,
        email: submittedEmail,
      });
      setEvtForm({ fullName: '', email: '', phone: '', organisation: '' });
      await onRefresh();
    }
  };

  const submitMentee = async (e: React.FormEvent) => {
    e.preventDefault();
    setMentorFeedback(null);
    const submittedEmail = menteeForm.menteeEmail;
    const res = await authFetch('/api/mentorship/request', {
      method: 'POST',
      body: JSON.stringify({
        ...menteeForm,
        mentorId: menteeForm.mentorId ? Number(menteeForm.mentorId) : null,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setMentorFeedback({
        text: 'Mentorship interest submitted. A coordinator will review and match your request.',
        notify: json.notificationStatus || null,
        email: submittedEmail,
      });
      setMenteeForm({ menteeName: '', menteeEmail: '', areaOfInterest: '', goals: '', mentorId: '' });
    } else {
      setMentorFeedback({ text: json.error || 'Unable to submit mentorship request.' });
    }
  };

  const submitMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    setMentorFeedback(null);
    const res = await authFetch('/api/mentors/apply', {
      method: 'POST',
      body: JSON.stringify(mentorForm),
    });
    const json = await res.json();
    if (res.ok) {
      setMentorFeedback({ text: 'Mentor profile submitted for administrative approval.' });
      setMentorForm({
        fullName: '',
        roleTitle: '',
        organisation: '',
        expertise: '',
        bio: '',
        availability: 'Monthly Sessions',
      });
    } else {
      setMentorFeedback({ text: json.error || 'Unable to submit mentor profile.' });
    }
  };

  const submitIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    setIdeaMsg(null);
    const submittedEmail = ideaForm.authorEmail;
    const res = await authFetch('/api/ideas', {
      method: 'POST',
      body: JSON.stringify(ideaForm),
    });
    const json = await res.json();
    if (res.ok) {
      setIdeaMsg({
        text: 'Your community innovation proposal has been published to the Ideas Hub.',
        notify: json.notificationStatus || null,
        email: submittedEmail,
      });
      setIdeaForm({
        authorName: '',
        authorEmail: '',
        title: '',
        category: 'Digital & Tech',
        lgaTarget: 'Ilorin West',
        problemStatement: '',
        proposedSolution: '',
      });
      await onRefresh();
    } else {
      setIdeaMsg({ text: json.error || 'Unable to submit proposal.' });
    }
  };

  const submitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    const submittedEmail = supportForm.donorEmail;
    const res = await fetch('/api/donations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        donorName: supportForm.donorName,
        donorEmail: supportForm.donorEmail,
        programmeTitle: supportForm.programmeTitle,
        supportType: supportForm.supportType,
        amountNgn: Number(supportForm.amountNgn || 0),
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setReceipt({
        ...json.donation,
        donorEmail: submittedEmail,
        notify: json.notificationStatus || null,
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
          Kwara Youth Development Ecosystem
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
          Youth Empowerment & Resource Hub
        </h1>
        <p className="text-sm text-[#5A6B62]">
          Access verified opportunities, connect with mentors, pitch community innovation ideas, register for upcoming events, read KPYF documents, or support approved programmes.
        </p>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-[#E2E7E3] rounded-xl">
        {(
          [
            ['opportunities', 'Opportunity Centre'],
            ['mentorship', 'Mentorship Network'],
            ['ideas', 'Innovation & Ideas Hub'],
            ['events', 'Events & Calendar'],
            ['resources', 'Publications & Constitution'],
            ['support', 'Programme Support'],
          ] as Array<[HubTab, string]>
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              tab === k
                ? 'bg-[#0B6E4F] text-white'
                : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* A. Opportunity Centre */}
      {tab === 'opportunities' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              {[
                'All',
                'Scholarship',
                'Internship',
                'Job',
                'Skills Acquisition',
                'Fellowship',
                'Entrepreneurship',
                'Training',
              ].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOppFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    oppFilter === t
                      ? 'bg-[#0F1F2E] text-white border-[#0F1F2E]'
                      : 'bg-white text-[#3B4A42] border-[#E2E7E3] hover:bg-[#F3F6F4]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#5A6B62] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={oppSearch}
                onChange={(e) => setOppSearch(e.target.value)}
                placeholder="Filter opportunities..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#E2E7E3] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOpps.map((opp) => (
              <div
                key={opp.id}
                className="bg-white border border-[#E2E7E3] rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-[#0B6E4F] font-semibold">
                    {opp.type} · {opp.status === 'open' ? 'Open' : 'Closed'}
                  </p>
                  <h2 className="text-base font-semibold text-[#0F1F2E]">{opp.title}</h2>
                  <p className="text-xs text-[#5A6B62]">
                    {opp.provider} · {opp.location}
                  </p>
                  <p className="text-sm text-[#3B4A42]">{opp.description}</p>
                  {opp.eligibility && (
                    <p className="text-xs text-[#5A6B62] pt-1">
                      <span className="font-semibold text-[#0F1F2E]">Eligibility:</span>{' '}
                      {opp.eligibility}
                    </p>
                  )}
                </div>
                <div className="pt-3 border-t border-[#E2E7E3] flex items-center justify-between text-xs">
                  <span className="text-[#5A6B62]">
                    Deadline: {opp.deadline || 'Rolling'}
                  </span>
                  {opp.applyUrl ? (
                    <a
                      href={opp.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#0B6E4F] hover:underline"
                    >
                      Apply Online
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setTab('mentorship')}
                      className="font-semibold text-[#0B6E4F] hover:underline"
                    >
                      Request Guidance
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* B. Mentorship & Professional Network */}
      {tab === 'mentorship' && (
        <div className="space-y-8">
          {mentorFeedback && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
              <p>{mentorFeedback.text}</p>
              <NotificationNotice status={mentorFeedback.notify} email={mentorFeedback.email} />
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Approved Mentors Directory
              </h2>
              {data.mentors.length === 0 ? (
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 text-sm text-[#5A6B62]">
                  Approved mentor profiles will appear here once vetted by KPYF Programme Coordinators. Professionals may apply on the right.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.mentors.map((m) => (
                    <div key={m.id} className="bg-white border border-[#E2E7E3] rounded-xl p-4 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#0F1F2E]">{m.fullName}</h3>
                        <span className="text-xs text-[#0B6E4F]">{m.availability}</span>
                      </div>
                      <p className="text-xs text-[#5A6B62]">
                        {m.roleTitle} · {m.organisation}
                      </p>
                      <p className="text-xs font-medium text-[#0F1F2E]">Expertise: {m.expertise}</p>
                      <p className="text-xs text-[#3B4A42]">{m.bio}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
              <form
                onSubmit={submitMentee}
                className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center gap-2 text-[#0B6E4F]">
                  <Users className="w-4 h-4" />
                  <h3 className="text-base font-semibold text-[#0F1F2E]">
                    Express Mentorship Interest
                  </h3>
                </div>
                <input
                  required
                  placeholder="Your full name"
                  value={menteeForm.menteeName}
                  onChange={(e) => setMenteeForm({ ...menteeForm, menteeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  type="email"
                  placeholder="Email address"
                  value={menteeForm.menteeEmail}
                  onChange={(e) => setMenteeForm({ ...menteeForm, menteeEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  placeholder="Career or leadership area of interest"
                  value={menteeForm.areaOfInterest}
                  onChange={(e) => setMenteeForm({ ...menteeForm, areaOfInterest: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                {data.mentors.length > 0 && (
                  <select
                    value={menteeForm.mentorId}
                    onChange={(e) => setMenteeForm({ ...menteeForm, mentorId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                  >
                    <option value="">Preferred Mentor (Optional)</option>
                    {data.mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} — {m.expertise}
                      </option>
                    ))}
                  </select>
                )}
                <textarea
                  required
                  rows={3}
                  placeholder="Describe your learning goals..."
                  value={menteeForm.goals}
                  onChange={(e) => setMenteeForm({ ...menteeForm, goals: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#08543C]"
                >
                  Request Mentorship
                </button>
              </form>

              <form
                onSubmit={submitMentor}
                className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center gap-2 text-[#A67410]">
                  <BookOpen className="w-4 h-4" />
                  <h3 className="text-base font-semibold text-[#0F1F2E]">
                    Apply as a Mentor
                  </h3>
                </div>
                <input
                  required
                  placeholder="Full name"
                  value={mentorForm.fullName}
                  onChange={(e) => setMentorForm({ ...mentorForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  placeholder="Role / Profession"
                  value={mentorForm.roleTitle}
                  onChange={(e) => setMentorForm({ ...mentorForm, roleTitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  placeholder="Organisation"
                  value={mentorForm.organisation}
                  onChange={(e) => setMentorForm({ ...mentorForm, organisation: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <input
                  required
                  placeholder="Key expertise (e.g. AgriTech, Law, Software)"
                  value={mentorForm.expertise}
                  onChange={(e) => setMentorForm({ ...mentorForm, expertise: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="Short professional bio..."
                  value={mentorForm.bio}
                  onChange={(e) => setMentorForm({ ...mentorForm, bio: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#0F1F2E] text-white text-sm font-semibold hover:bg-slate-800"
                >
                  Submit Mentor Profile
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* C. Youth Innovation & Ideas Hub */}
      {tab === 'ideas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={submitIdea}
            className="lg:col-span-5 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2 text-[#0B6E4F]">
              <Lightbulb className="w-5 h-5" />
              <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Submit an Innovation or Community Project
              </h2>
            </div>
            {ideaMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                <p>{ideaMsg.text}</p>
                <NotificationNotice status={ideaMsg.notify} email={ideaMsg.email} />
              </div>
            )}
            <input
              required
              placeholder="Your full name"
              value={ideaForm.authorName}
              onChange={(e) => setIdeaForm({ ...ideaForm, authorName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email address"
              value={ideaForm.authorEmail}
              onChange={(e) => setIdeaForm({ ...ideaForm, authorEmail: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <input
              required
              placeholder="Project or innovation title"
              value={ideaForm.title}
              onChange={(e) => setIdeaForm({ ...ideaForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={ideaForm.category}
                onChange={(e) => setIdeaForm({ ...ideaForm, category: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm bg-white"
              >
                <option>Digital & Tech</option>
                <option>Agriculture & Food</option>
                <option>Education & Skills</option>
                <option>Health & Sanitation</option>
                <option>Civic Governance</option>
                <option>Green Energy</option>
              </select>
              <select
                value={ideaForm.lgaTarget}
                onChange={(e) => setIdeaForm({ ...ideaForm, lgaTarget: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm bg-white"
              >
                {KWARA_LGAS.map((lga) => (
                  <option key={lga}>{lga}</option>
                ))}
                <option>Statewide (All 16 LGAs)</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              placeholder="Local challenge / problem statement..."
              value={ideaForm.problemStatement}
              onChange={(e) => setIdeaForm({ ...ideaForm, problemStatement: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Proposed practical solution..."
              value={ideaForm.proposedSolution}
              onChange={(e) => setIdeaForm({ ...ideaForm, proposedSolution: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#08543C]"
            >
              Submit Proposal
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Community Proposals & Innovation Feed
            </h2>
            {data.ideas.length === 0 ? (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 text-sm text-[#5A6B62]">
                No proposals submitted yet. Be the first Kwara youth innovator to pitch a local solution.
              </div>
            ) : (
              data.ideas.map((idea) => (
                <div key={idea.id} className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-2">
                  <p className="text-xs text-[#5A6B62]">
                    {idea.category} · {idea.lgaTarget || 'Kwara State'} · Status:{' '}
                    <span className="font-semibold text-[#0B6E4F] uppercase">{idea.status.replace('_', ' ')}</span>
                  </p>
                  <h3 className="text-base font-semibold text-[#0F1F2E]">{idea.title}</h3>
                  <p className="text-xs text-[#5A6B62]">Proposed by {idea.authorName}</p>
                  <p className="text-sm text-[#3B4A42]">{idea.proposedSolution}</p>
                  {idea.feedback && (
                    <div className="mt-2 p-3 rounded-lg bg-[#F8F9F7] border border-[#E2E7E3] text-xs text-[#1F2D27]">
                      <span className="font-semibold">Committee Feedback:</span> {idea.feedback}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* D. Events & Calendar */}
      {tab === 'events' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.events.map((evt) => (
            <div
              key={evt.id}
              className="bg-white border border-[#E2E7E3] rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#0B6E4F] tabular-nums">
                  {evt.eventDate} · {evt.category}
                </p>
                <h2 className="text-lg font-semibold text-[#0F1F2E]">{evt.title}</h2>
                <p className="text-xs text-[#5A6B62] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{evt.location}</span>
                </p>
                {evt.timeRange && (
                  <p className="text-xs text-[#5A6B62] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{evt.timeRange}</span>
                  </p>
                )}
                <p className="text-sm text-[#3B4A42]">{evt.description}</p>
              </div>
              {evt.registrationEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEvent(evt);
                    setEvtMsg(null);
                    if (firebaseUser) {
                      setEvtForm((f) => ({
                        ...f,
                        fullName: firebaseUser.displayName || '',
                        email: firebaseUser.email || '',
                      }));
                    }
                  }}
                  className="w-full py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#08543C]"
                >
                  Register to Attend
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* E. Publications & Resource Centre */}
      {tab === 'resources' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {data.publications.map((pub) => (
            <div key={pub.id} className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs text-[#5A6B62]">
                    {pub.docType} · {pub.versionLabel} · {pub.publishedAt}
                  </p>
                  <h2 className="text-lg font-semibold text-[#0F1F2E]">{pub.title}</h2>
                </div>
                <FileText className="w-5 h-5 text-[#0B6E4F] shrink-0" />
              </div>
              <p className="text-sm text-[#3B4A42]">{pub.description}</p>
              <div className="pt-2 border-t border-[#E2E7E3] flex items-center justify-between text-xs">
                <span className={pub.isOfficialApproved ? 'text-[#0B6E4F] font-semibold' : 'text-[#A67410] font-medium'}>
                  {pub.isOfficialApproved
                    ? 'Officially Approved Document'
                    : 'Draft / Pending Official Ratification'}
                </span>
                {pub.fileUrl ? (
                  <a
                    href={pub.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0B6E4F] hover:underline"
                  >
                    Download Document
                  </a>
                ) : (
                  <span className="text-[#5A6B62]">Awaiting file upload in Admin</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* F. Donations & Programme Support */}
      {tab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={submitSupport}
            className="lg:col-span-6 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#0B6E4F]">
              <HeartHandshake className="w-5 h-5" />
              <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Support Approved KPYF Programmes
              </h2>
            </div>
            <p className="text-sm text-[#5A6B62]">
              Record a transparent financial or in-kind pledge towards KPYF youth development and community initiatives. An official pledge receipt reference is generated immediately; payment gateway integration is subject to Secretariat configuration.
            </p>
            <input
              required
              placeholder="Donor or Organisation Name"
              value={supportForm.donorName}
              onChange={(e) => setSupportForm({ ...supportForm, donorName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email address for receipt"
              value={supportForm.donorEmail}
              onChange={(e) => setSupportForm({ ...supportForm, donorEmail: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <select
              value={supportForm.programmeTitle}
              onChange={(e) => setSupportForm({ ...supportForm, programmeTitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
            >
              {data.programmes.map((p) => (
                <option key={p.id}>{p.title}</option>
              ))}
              <option>General KPYF Youth Development Fund</option>
            </select>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={supportForm.supportType}
                onChange={(e) =>
                  setSupportForm({
                    ...supportForm,
                    supportType: e.target.value as 'Financial Pledge' | 'In-Kind Support',
                  })
                }
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
              >
                <option>Financial Pledge</option>
                <option>In-Kind Support</option>
              </select>
              <input
                type="number"
                min={0}
                placeholder="Estimated Value (NGN)"
                value={supportForm.amountNgn}
                onChange={(e) => setSupportForm({ ...supportForm, amountNgn: e.target.value })}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm font-mono tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#08543C]"
            >
              Record Pledge & Generate Receipt
            </button>
          </form>

          <div className="lg:col-span-6">
            {receipt ? (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4 print-only-card">
                <div className="flex items-center justify-between border-b border-[#E2E7E3] pb-3">
                  <div className="flex items-center gap-2 text-[#0B6E4F]">
                    <CheckCircle2 className="w-5 h-5" />
                    <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                      Official Support Pledge Receipt
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] no-print"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Receipt</span>
                  </button>
                </div>
                <dl className="text-sm space-y-2">
                  <div className="flex justify-between">
                    <dt className="text-[#5A6B62]">Reference Code</dt>
                    <dd className="font-mono font-bold text-[#0F1F2E]">{receipt.referenceCode}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6B62]">Donor</dt>
                    <dd className="font-semibold text-[#0F1F2E]">{receipt.donorName}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6B62]">Programme</dt>
                    <dd className="text-[#0F1F2E] text-right">{receipt.programmeTitle}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6B62]">Support Type</dt>
                    <dd className="text-[#0F1F2E]">{receipt.supportType}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#5A6B62]">Amount (NGN)</dt>
                    <dd className="font-mono font-bold text-[#0B6E4F] tabular-nums">
                      ₦{Number(receipt.amountNgn).toLocaleString()}
                    </dd>
                  </div>
                </dl>
                <p className="text-xs text-[#5A6B62] pt-2 border-t border-[#E2E7E3]">
                  Our Secretariat will follow up via {data.settings.branding.email} with approved institutional banking or in-kind delivery instructions.
                </p>
                <NotificationNotice
                  status={receipt.notify}
                  email={receipt.donorEmail}
                  className="no-print"
                />
              </div>
            ) : (
              <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2">
                <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                  Transparency & Accountability
                </h3>
                <p className="text-sm text-[#5A6B62] leading-relaxed">
                  Every recorded support pledge receives a traceable reference number and is logged for administrative verification and annual reporting in the KPYF Resource Centre.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Event Registration Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={submitEventReg}
            className="bg-white rounded-xl border border-[#E2E7E3] max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-[#0B6E4F] font-semibold">Event Registration</p>
                <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                  {selectedEvent.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close registration modal"
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {evtMsg && (
              <div
                className={`p-3 rounded-lg text-xs ${
                  evtMsg.ok
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border border-rose-200'
                }`}
              >
                <p>{evtMsg.text}</p>
                {evtMsg.ok && (
                  <NotificationNotice status={evtMsg.notify} email={evtMsg.email} />
                )}
              </div>
            )}
            <input
              required
              placeholder="Full name"
              value={evtForm.fullName}
              onChange={(e) => setEvtForm({ ...evtForm, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email address"
              value={evtForm.email}
              onChange={(e) => setEvtForm({ ...evtForm, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <input
              required
              placeholder="Phone number"
              value={evtForm.phone}
              onChange={(e) => setEvtForm({ ...evtForm, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <input
              placeholder="Organisation / School (optional)"
              value={evtForm.organisation}
              onChange={(e) => setEvtForm({ ...evtForm, organisation: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
            />
            <RegistrationReminderBar
              registrationType="event"
              email={evtForm.email}
              fullName={evtForm.fullName}
              targetLabel={selectedEvent.title}
              targetEventId={selectedEvent.id}
              completionPct={Math.min(
                99,
                Math.round(
                  ([evtForm.fullName, evtForm.email, evtForm.phone].filter((v) => v.trim()).length /
                    3) *
                    100
                )
              )}
              missingFields={[
                !evtForm.fullName.trim() ? 'Full name' : '',
                !evtForm.email.trim() ? 'Email address' : '',
                !evtForm.phone.trim() ? 'Phone number' : '',
              ].filter(Boolean)}
              disabled={Boolean(evtMsg?.ok)}
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#08543C]"
            >
              Confirm Attendance
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
