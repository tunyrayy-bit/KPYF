// src/components/MembershipPage.tsx
import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Link2,
  Printer,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { KWARA_LGAS, NIGERIAN_STATES } from '../data/kwaraData';
import { MemberRecord, PublicBootstrapData } from '../types';
import { useAuth } from '../context/AuthContext';
import { DigitalIdCard } from './DigitalIdCard';
import {
  AccountNotificationsList,
  NotificationNotice,
  NotificationStatusPayload,
  RegistrationReminderBar,
} from './RegistrationReminderBar';

export type MemberSubTab = 'apply' | 'portal' | 'update';

interface MembershipPageProps {
  data: PublicBootstrapData;
  onRefresh: () => Promise<void>;
  initialSubTab?: MemberSubTab;
  onSubTabChange?: (tab: MemberSubTab) => void;
}

export const MembershipPage: React.FC<MembershipPageProps> = ({
  data,
  onRefresh,
  initialSubTab,
  onSubTabChange,
}) => {
  const { firebaseUser, account, signInWithGoogle, signingIn, authError, authFetch, refreshAccount } = useAuth();
  const [subTab, setSubTab] = useState<MemberSubTab>(
    initialSubTab || (account?.memberProfile ? 'portal' : 'apply')
  );
  const categories = data.settings.membershipCategories.filter((c) => c.active);

  const switchTab = (next: MemberSubTab) => {
    setSubTab(next);
    onSubTabChange?.(next);
  };

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const [form, setForm] = useState({
    fullName: firebaseUser?.displayName || '',
    email: firebaseUser?.email || '',
    phone: '',
    dateOfBirth: '',
    gender: 'Male',
    stateOfOrigin: 'Kwara',
    lga: 'Ilorin West',
    address: '',
    educationLevel: '',
    occupation: '',
    skills: '',
    interests: '',
    category: categories[0]?.name || 'General Youth Member (Proposed)',
    photoDataUrl: '',
    privacyConsent: false,
    websiteHoneypot: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDuplicateError, setIsDuplicateError] = useState(false);
  const [createdMember, setCreatedMember] = useState<MemberRecord | null>(null);
  const [createdNotify, setCreatedNotify] = useState<NotificationStatusPayload | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);

  // Auto-prefill name & email once Google Sign-In finishes without overwriting user input
  useEffect(() => {
    if (!firebaseUser) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName.trim() ? prev.fullName : firebaseUser.displayName || '',
      email: prev.email.trim() ? prev.email : firebaseUser.email || '',
    }));
  }, [firebaseUser]);

  // Keep selected category aligned when live categories arrive
  useEffect(() => {
    if (categories.length === 0) return;
    setForm((prev) =>
      categories.some((c) => c.name === prev.category)
        ? prev
        : { ...prev, category: categories[0].name }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.settings.membershipCategories]);

  const memberChecks: Array<[string, boolean]> = [
    ['Full Name', Boolean(form.fullName.trim())],
    ['Email Address', Boolean(form.email.trim())],
    ['Phone Number', Boolean(form.phone.trim())],
    ['Membership Category', Boolean(form.category.trim())],
    ['State of Origin', Boolean(form.stateOfOrigin.trim())],
    ['LGA', Boolean(form.lga.trim())],
    ['Privacy Consent', Boolean(form.privacyConsent)],
  ];
  const memberMissingFields = memberChecks.filter(([, ok]) => !ok).map(([label]) => label);
  const memberCompletionPct = Math.min(
    99,
    Math.round(((memberChecks.length - memberMissingFields.length) / memberChecks.length) * 100)
  );

  const parseSafeJsonError = async (res: Response, fallback: string): Promise<string> => {
    if (res.status === 404) {
      return 'The KPYF registration server is not available on this domain (HTTP 404). Please submit from the official published KPYF app URL.';
    }
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        const body = (await res.json()) as { error?: unknown; message?: unknown };
        if (typeof body.error === 'string' && body.error.trim()) return body.error;
        if (body.error && typeof body.error === 'object') {
          const nested = body.error as { message?: unknown };
          if (typeof nested.message === 'string' && nested.message.trim()) return nested.message;
        }
        if (typeof body.message === 'string' && body.message.trim()) return body.message;
      } catch {
        // fallback below
      }
    }
    return fallback;
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a JPG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setErrorMsg('Profile photo must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((f) => ({ ...f, photoDataUrl: reader.result as string }));
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsDuplicateError(false);

    if (form.fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (form.phone.trim().length < 7) {
      setErrorMsg('Please enter a valid phone number (at least 7 digits).');
      return;
    }
    if (!form.lga.trim()) {
      setErrorMsg('Please select or enter your Local Government Area (LGA).');
      return;
    }
    if (!form.privacyConsent) {
      setErrorMsg('Please tick the privacy consent box before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        lga: form.lga.trim(),
        address: form.address.trim(),
        educationLevel: form.educationLevel.trim(),
        occupation: form.occupation.trim(),
        skills: form.skills.trim(),
        interests: form.interests.trim(),
      };
      const res = await authFetch('/api/members/apply', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        if (res.status === 409) {
          setIsDuplicateError(true);
        }
        const msg = await parseSafeJsonError(res, 'Could not submit membership application.');
        setErrorMsg(msg);
        return;
      }
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setErrorMsg(
          'Unexpected response from server while submitting. Please reload this page and try again.'
        );
        return;
      }
      const json = await res.json();
      setCreatedMember(json.member);
      setCreatedNotify(json.notificationStatus || null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      await Promise.allSettled([refreshAccount(), onRefresh()]);
    } catch {
      setErrorMsg('Network error submitting application. Please check your internet connection and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMemberCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCodeCopied(true);
      window.setTimeout(() => setCodeCopied(false), 2500);
    } catch {
      setCodeCopied(false);
    }
  };

  const handleResetApplication = () => {
    setCreatedMember(null);
    setCreatedNotify(null);
    setErrorMsg(null);
    setIsDuplicateError(false);
    setForm({
      fullName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      gender: 'Male',
      stateOfOrigin: 'Kwara',
      lga: 'Ilorin West',
      address: '',
      educationLevel: '',
      occupation: '',
      skills: '',
      interests: '',
      category: categories[0]?.name || 'General Youth Member (Proposed)',
      photoDataUrl: '',
      privacyConsent: false,
      websiteHoneypot: '',
    });
  };

  const activeMember = account?.memberProfile || createdMember;
  const { branding } = data.settings;

  // Update Membership Profile state
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    dateOfBirth: '',
    gender: 'Male',
    stateOfOrigin: 'Kwara',
    lga: 'Ilorin West',
    address: '',
    educationLevel: '',
    occupation: '',
    skills: '',
    interests: '',
    category: categories[0]?.name || 'General Youth Member (Proposed)',
    photoDataUrl: '',
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);
  const [editNotify, setEditNotify] = useState<NotificationStatusPayload | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  // Auto-open Member Dashboard for signed-in existing members unless they explicitly picked a tab
  useEffect(() => {
    if (!initialSubTab && account?.memberProfile && subTab === 'apply' && !createdMember) {
      switchTab('portal');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.memberProfile?.id, initialSubTab]);

  // Populate Update Profile form from live member record
  useEffect(() => {
    if (!activeMember) return;
    setEditForm({
      fullName: activeMember.fullName || '',
      phone: activeMember.phone || '',
      dateOfBirth: activeMember.dateOfBirth || '',
      gender: activeMember.gender || 'Male',
      stateOfOrigin: activeMember.stateOfOrigin || 'Kwara',
      lga: activeMember.lga || 'Ilorin West',
      address: activeMember.address || '',
      educationLevel: activeMember.educationLevel || '',
      occupation: activeMember.occupation || '',
      skills: activeMember.skills || '',
      interests: activeMember.interests || '',
      category: activeMember.category || categories[0]?.name || 'General Youth Member (Proposed)',
      photoDataUrl: activeMember.photoDataUrl || '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMember?.id, activeMember?.fullName, activeMember?.photoDataUrl, activeMember?.category, activeMember?.lga, activeMember?.stateOfOrigin, activeMember?.phone, activeMember?.educationLevel, activeMember?.occupation, activeMember?.skills, activeMember?.interests, activeMember?.address, activeMember?.dateOfBirth, activeMember?.gender]);

  const handleEditPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setEditError('Profile photo must be under 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditForm((f) => ({ ...f, photoDataUrl: reader.result as string }));
        setEditError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditSaving(true);
    setEditError(null);
    setEditSuccess(null);
    setEditNotify(null);
    try {
      const res = await authFetch('/api/members/me', {
        method: 'PUT',
        body: JSON.stringify({
          ...editForm,
          fullName: editForm.fullName.trim(),
          phone: editForm.phone.trim(),
          lga: editForm.lga.trim(),
        }),
      });
      if (!res.ok) {
        const msg = await parseSafeJsonError(res, 'Could not update your membership profile.');
        setEditError(msg);
      } else {
        const json = await res.json();
        setEditSuccess('Membership profile and Digital ID card updated successfully.');
        setEditNotify(json.notificationStatus || null);
        await Promise.allSettled([refreshAccount(), onRefresh()]);
      }
    } catch {
      setEditError('Network error while saving your updates. Please check your connection and retry.');
    } finally {
      setEditSaving(false);
    }
  };

  const updatePortalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?page=membership&tab=update`
      : '/?page=membership&tab=update';

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(updatePortalUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2500);
    } catch {
      setShareCopied(false);
    }
  };

  const previewMember: MemberRecord | null = activeMember
    ? {
        ...activeMember,
        fullName: editForm.fullName || activeMember.fullName,
        phone: editForm.phone || activeMember.phone,
        stateOfOrigin: editForm.stateOfOrigin || activeMember.stateOfOrigin,
        lga: editForm.lga || activeMember.lga,
        category: editForm.category || activeMember.category,
        photoDataUrl: editForm.photoDataUrl,
      }
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
            KPYF Youth Community Portal
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
            Membership & Digital ID Portal
          </h1>
          <p className="text-sm text-[#5A6B62]">
            Apply for KPYF membership, track verification status, view volunteer opportunities, and access your digital membership card.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-[#E2E7E3] rounded-xl w-fit no-print">
          <button
            type="button"
            onClick={() => switchTab('apply')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'apply'
                ? 'bg-[#0B6E4F] text-white'
                : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
            }`}
          >
            Online Application
          </button>
          <button
            type="button"
            onClick={() => switchTab('portal')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'portal'
                ? 'bg-[#0B6E4F] text-white'
                : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
            }`}
          >
            Member Dashboard &amp; ID
          </button>
          <button
            type="button"
            onClick={() => switchTab('update')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'update'
                ? 'bg-[#0B6E4F] text-white'
                : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
            }`}
          >
            Update Membership
          </button>
        </div>
      </div>

      {subTab === 'apply' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-8 bg-white border border-[#E2E7E3] rounded-xl p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Membership Registration Form
            </h2>

            {errorMsg && (
              <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-900 space-y-2.5">
                <p>{errorMsg}</p>
                {isDuplicateError && !firebaseUser && (
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => signInWithGoogle()}
                    className="px-4 py-2 rounded-lg bg-[#0F1F2E] text-white text-xs font-semibold disabled:opacity-60"
                  >
                    {signingIn ? 'Signing in...' : 'Sign In with Google to View Your Record'}
                  </button>
                )}
              </div>
            )}

            {createdMember ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 overflow-hidden">
                <div className="bg-[#0B6E4F] text-white p-6 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-6 h-6 text-[#E5A928] shrink-0" />
                    <div>
                      <p className="text-[11px] uppercase tracking-widest text-emerald-100 font-semibold">
                        Final Confirmation Receipt
                      </p>
                      <h3 className="font-serif text-2xl font-bold">
                        Membership Registration Submitted!
                      </h3>
                    </div>
                  </div>
                  <p className="text-sm text-emerald-50 leading-relaxed">
                    Thank you, <strong>{createdMember.fullName}</strong>. Your Kwara Progressive Youth Forum membership application has been received and saved successfully.
                  </p>
                </div>

                <div className="p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white border border-emerald-200">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#5A6B62] font-semibold">
                        Your Unique KPYF Reference Code
                      </p>
                      <p className="font-mono text-2xl font-bold text-[#0F1F2E] tabular-nums mt-0.5">
                        {createdMember.memberCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyMemberCode(createdMember.memberCode)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#CBD5CF] bg-[#F8F9F7] hover:bg-[#EDF2EE] text-xs font-semibold text-[#0F1F2E] no-print"
                    >
                      {codeCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#0B6E4F]" />
                          <span>Code Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-[#0B6E4F]" />
                          <span>Copy Reference Code</span>
                        </>
                      )}
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-white border border-[#E2E7E3] text-xs">
                    <div>
                      <dt className="text-[#5A6B62]">Full Name</dt>
                      <dd className="font-semibold text-[#0F1F2E] mt-0.5">{createdMember.fullName}</dd>
                    </div>
                    <div>
                      <dt className="text-[#5A6B62]">Registered Email</dt>
                      <dd className="font-semibold text-[#0F1F2E] mt-0.5 break-all">{createdMember.email}</dd>
                    </div>
                    <div>
                      <dt className="text-[#5A6B62]">Phone Number</dt>
                      <dd className="font-semibold text-[#0F1F2E] mt-0.5">{createdMember.phone}</dd>
                    </div>
                    <div>
                      <dt className="text-[#5A6B62]">Membership Category</dt>
                      <dd className="font-semibold text-[#0F1F2E] mt-0.5">{createdMember.category}</dd>
                    </div>
                    <div>
                      <dt className="text-[#5A6B62]">LGA / State</dt>
                      <dd className="font-semibold text-[#0F1F2E] mt-0.5">
                        {createdMember.lga}, {createdMember.stateOfOrigin}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#5A6B62]">Verification Status</dt>
                      <dd className="font-bold uppercase text-[#0B6E4F] mt-0.5">
                        {createdMember.status} Review
                      </dd>
                    </div>
                  </dl>

                  <NotificationNotice status={createdNotify} email={createdMember.email} />

                  <div className="p-4 rounded-xl bg-white border border-[#E2E7E3] space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F1F2E]">
                      What Happens Next
                    </h4>
                    <ol className="list-decimal list-inside text-xs text-[#3B4A42] space-y-1.5 leading-relaxed">
                      <li>Our Membership Officer will review and verify your submitted details.</li>
                      <li>
                        Sign in with Google using <strong>{createdMember.email}</strong> to track approval status, update your profile or photo, and save or print your official Digital ID card.
                      </li>
                      <li>Keep your reference code (<strong>{createdMember.memberCode}</strong>) for event check-ins and secretariat enquiries.</li>
                    </ol>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 no-print">
                    <button
                      type="button"
                      onClick={() => switchTab('portal')}
                      className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-xs font-semibold"
                    >
                      Open Member Dashboard &amp; Digital ID
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('update')}
                      className="px-4 py-2.5 rounded-lg border border-[#0B6E4F]/30 bg-white hover:bg-emerald-50 text-[#0B6E4F] text-xs font-semibold"
                    >
                      Update Profile / Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5CF] bg-white hover:bg-[#F3F6F4] text-[#0F1F2E] text-xs font-semibold"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetApplication}
                      className="px-4 py-2.5 rounded-lg text-xs font-semibold text-[#5A6B62] hover:text-[#0F1F2E]"
                    >
                      Register Another Member
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.websiteHoneypot}
                  onChange={(e) => setForm({ ...form, websiteHoneypot: e.target.value })}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Full Name *
                    </label>
                    <input
                      required
                      value={form.fullName}
                      onChange={(e) => setForm({ ...form, fullName: e.target.value })}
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
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Phone Number (WhatsApp / Call) *
                    </label>
                    <input
                      required
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Gender
                    </label>
                    <select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Membership Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      State of Origin / Residence *
                    </label>
                    <select
                      value={form.stateOfOrigin}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          stateOfOrigin: e.target.value,
                          lga: e.target.value === 'Kwara' ? 'Ilorin West' : '',
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      {NIGERIAN_STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Local Government Area (LGA) *
                    </label>
                    {form.stateOfOrigin === 'Kwara' ? (
                      <select
                        value={form.lga}
                        onChange={(e) => setForm({ ...form, lga: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                      >
                        {KWARA_LGAS.map((lga) => (
                          <option key={lga}>{lga}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        placeholder="Enter LGA / Municipality"
                        value={form.lga}
                        onChange={(e) => setForm({ ...form, lga: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                      />
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Educational Background
                    </label>
                    <input
                      placeholder="e.g. B.Sc. Computer Science, UNILORIN"
                      value={form.educationLevel}
                      onChange={(e) => setForm({ ...form, educationLevel: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Profession / Occupation
                    </label>
                    <input
                      placeholder="e.g. Educator, Entrepreneur, Student"
                      value={form.occupation}
                      onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Key Skills
                    </label>
                    <input
                      placeholder="e.g. Community organising, Data analysis"
                      value={form.skills}
                      onChange={(e) => setForm({ ...form, skills: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Areas of Interest
                    </label>
                    <input
                      placeholder="e.g. Leadership, Digital Skills, Sports"
                      value={form.interests}
                      onChange={(e) => setForm({ ...form, interests: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                    Residential Address
                  </label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E7E3] text-xs font-semibold text-[#0F1F2E] cursor-pointer hover:bg-[#F3F6F4] w-fit">
                    <Upload className="w-4 h-4 text-[#0B6E4F]" />
                    <span>Upload Profile Photo (Max 1 MB)</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {form.photoDataUrl && (
                    <img
                      src={form.photoDataUrl}
                      alt="Uploaded member preview"
                      className="w-12 h-12 rounded-full object-cover border border-[#E2E7E3]"
                    />
                  )}
                </div>

                <label className="flex items-start gap-3 text-xs text-[#3B4A42] leading-relaxed">
                  <input
                    type="checkbox"
                    required
                    checked={form.privacyConsent}
                    onChange={(e) => setForm({ ...form, privacyConsent: e.target.checked })}
                    className="mt-0.5 rounded border-[#E2E7E3]"
                  />
                  <span>
                    I consent to KPYF collecting and processing my membership details securely in line with Nigerian Data Protection principles for identity verification, programme coordination, and official Forum communications.
                  </span>
                </label>

                <RegistrationReminderBar
                  registrationType="membership"
                  email={form.email}
                  fullName={form.fullName}
                  targetLabel={`KPYF Membership (${form.category})`}
                  completionPct={memberCompletionPct}
                  missingFields={memberMissingFields}
                  disabled={Boolean(createdMember)}
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-8 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Membership Application'}
                </button>
              </>
            )}
          </form>

          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
              <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                Configurable Membership Categories
              </h3>
              <div className="space-y-3">
                {categories.map((c) => (
                  <div key={c.id} className="pb-3 border-b last:border-b-0 border-[#E2E7E3]">
                    <p className="text-sm font-semibold text-[#0F1F2E]">{c.name}</p>
                    <p className="text-xs text-[#5A6B62] mt-0.5">{c.description}</p>
                    <p className="text-[11px] text-[#0B6E4F] mt-1">{c.annualFeeNote}</p>
                  </div>
                ))}
              </div>
            </div>

            {!firebaseUser && (
              <div className="bg-[#0F1F2E] text-white rounded-xl p-6 space-y-3">
                <p className="text-xs uppercase tracking-wider text-[#E5A928] font-semibold">
                  Already Applied?
                </p>
                <p className="text-sm text-slate-200">
                  Sign in with your Google account matching your application email to access your Member Dashboard and Digital ID Card.
                </p>
                {authError && (
                  <div className="p-2.5 rounded-lg bg-rose-500/20 border border-rose-300/40 text-[11px] text-rose-100">
                    {authError}
                  </div>
                )}
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => signInWithGoogle()}
                  className="w-full py-2.5 rounded-lg bg-white text-[#0F1F2E] text-xs font-bold disabled:opacity-60"
                >
                  {signingIn ? 'Signing in...' : 'Sign In with Google'}
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => signInWithGoogle(true)}
                  className="w-full py-2 rounded-lg border border-white/30 text-white text-[11px] font-medium hover:bg-white/10 disabled:opacity-60"
                >
                  Use Redirect Sign-In (Mobile)
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {subTab === 'portal' && (
        <div className="space-y-8">
          {!firebaseUser && !activeMember ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-10 text-center space-y-4 max-w-xl mx-auto">
              <ShieldCheck className="w-10 h-10 text-[#0B6E4F] mx-auto" />
              <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Sign In to Access Your Member Dashboard
              </h2>
              <p className="text-sm text-[#5A6B62]">
                Use Google Sign-In with the email address from your KPYF membership application to view your status, digital ID card, and event history.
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
          ) : !activeMember ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 text-center space-y-3">
              <p className="text-base font-semibold text-[#0F1F2E]">
                No membership record found for {firebaseUser?.email}
              </p>
              <p className="text-sm text-[#5A6B62]">
                Submit the online application form using your email address to generate your KPYF Member ID.
              </p>
              <button
                type="button"
                onClick={() => switchTab('apply')}
                className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold"
              >
                Apply Now
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Digital Membership Card with Save PNG & Print PDF */}
              <div className="lg:col-span-5 space-y-5">
                <DigitalIdCard
                  member={activeMember}
                  branding={branding}
                  onEditProfile={() => switchTab('update')}
                  showShareLink
                />

                {/* Direct Shareable Portal Link Card */}
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-5 space-y-2.5 no-print">
                  <div className="flex items-center gap-2 text-[#0F1F2E]">
                    <Link2 className="w-4 h-4 text-[#0B6E4F]" />
                    <h3 className="text-sm font-bold">Direct Update &amp; Digital ID Link</h3>
                  </div>
                  <p className="text-xs text-[#5A6B62] leading-relaxed">
                    Share this link with any KPYF member so they can update their profile, upload a passport photo, and save or print their Digital ID card.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={updatePortalUrl}
                      aria-label="Member update and Digital ID portal link"
                      className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F8F9F7] border border-[#E2E7E3] font-mono text-[11px] text-[#3B4A42]"
                    />
                    <button
                      type="button"
                      onClick={handleCopyShareUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F1F2E] hover:bg-[#192F44] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      {shareCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <span>Copy Link</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Member Activity, Announcements & Event History */}
              <div className="lg:col-span-7 space-y-6 no-print">
                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                      Profile &amp; Verification Status
                    </h3>
                    <button
                      type="button"
                      onClick={() => switchTab('update')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] hover:text-[#08543C] w-fit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Update Membership Details</span>
                    </button>
                  </div>
                  <p className="text-sm text-[#3B4A42]">
                    Status: <span className="font-semibold uppercase text-[#0B6E4F]">{activeMember.status}</span>
                    {activeMember.reviewNote ? ` — Note: ${activeMember.reviewNote}` : ''}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#5A6B62] pt-3 border-t border-[#E2E7E3]">
                    <div><span className="font-semibold text-[#0F1F2E]">Phone:</span> {activeMember.phone || '—'}</div>
                    <div><span className="font-semibold text-[#0F1F2E]">Address:</span> {activeMember.address || '—'}</div>
                    <div><span className="font-semibold text-[#0F1F2E]">Education:</span> {activeMember.educationLevel || '—'}</div>
                    <div><span className="font-semibold text-[#0F1F2E]">Occupation:</span> {activeMember.occupation || '—'}</div>
                    <div><span className="font-semibold text-[#0F1F2E]">Skills:</span> {activeMember.skills || '—'}</div>
                    <div><span className="font-semibold text-[#0F1F2E]">Interests:</span> {activeMember.interests || '—'}</div>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Event Participation &amp; Volunteer History
                  </h3>
                  {account?.eventRegistrations && account.eventRegistrations.length > 0 ? (
                    <ul className="divide-y divide-[#E2E7E3] text-sm">
                      {account.eventRegistrations.map((er) => (
                        <li key={er.id} className="py-2 flex justify-between">
                          <span className="font-medium text-[#0F1F2E]">{er.eventTitle}</span>
                          <span className="font-mono text-xs text-[#5A6B62]">{er.eventDate}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-[#5A6B62]">
                      No event registrations recorded yet under this account.
                    </p>
                  )}
                </div>

                <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
                  <h3 className="font-serif text-xl font-bold text-[#0F1F2E]">
                    Latest Member Announcements
                  </h3>
                  <ul className="space-y-2 text-sm">
                    {data.news.slice(0, 3).map((n) => (
                      <li key={n.id} className="pb-2 border-b last:border-b-0 border-[#E2E7E3]">
                        <p className="font-semibold text-[#0F1F2E]">{n.title}</p>
                        <p className="text-xs text-[#5A6B62]">{n.publishedAt} · {n.summary}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                {account?.notifications && (
                  <AccountNotificationsList
                    notifications={account.notifications}
                    title="Your Email Notifications & Reminders"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'update' && (
        <div className="space-y-8">
          {!firebaseUser ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-10 text-center space-y-4 max-w-xl mx-auto">
              <ShieldCheck className="w-10 h-10 text-[#0B6E4F] mx-auto" />
              <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                Sign In to Update Your Membership &amp; Digital ID
              </h2>
              <p className="text-sm text-[#5A6B62]">
                Sign in with the Google account linked to your KPYF membership record to update your details, upload your passport photo, and save or print your Digital Membership ID card.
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
          ) : !activeMember || !previewMember ? (
            <div className="bg-white border border-[#E2E7E3] rounded-xl p-8 text-center space-y-3 max-w-xl mx-auto">
              <p className="text-base font-semibold text-[#0F1F2E]">
                No membership record found for {firebaseUser.email}
              </p>
              <p className="text-sm text-[#5A6B62]">
                Complete the Online Application first to generate your KPYF Member Code and Digital ID card.
              </p>
              <button
                type="button"
                onClick={() => switchTab('apply')}
                className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold"
              >
                Go to Online Application
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form
                onSubmit={handleUpdateSubmit}
                className="lg:col-span-7 bg-white border border-[#E2E7E3] rounded-xl p-6 sm:p-8 space-y-6 no-print"
              >
                <div className="border-b border-[#E2E7E3] pb-4 space-y-1">
                  <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
                    Update Membership Details &amp; Photo
                  </h2>
                  <p className="text-xs text-[#5A6B62]">
                    Changes save directly to your official KPYF record and update your Digital ID card preview live.
                  </p>
                </div>

                {/* Read-only official record identifiers */}
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-[#F8F9F7] border border-[#E2E7E3] text-xs">
                  <div>
                    <dt className="text-[#5A6B62]">Member Code</dt>
                    <dd className="font-mono font-bold text-[#0F1F2E] mt-0.5 tabular-nums">
                      {activeMember.memberCode}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#5A6B62]">Status</dt>
                    <dd className="font-semibold uppercase text-[#0B6E4F] mt-0.5">
                      {activeMember.status}
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[#5A6B62]">Account Email</dt>
                    <dd className="font-medium text-[#0F1F2E] mt-0.5 truncate">
                      {activeMember.email}
                    </dd>
                  </div>
                </dl>

                {editError && (
                  <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-900">
                    {editError}
                  </div>
                )}

                {editSuccess && (
                  <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-2 text-[#0B6E4F]">
                      <CheckCircle2 className="w-5 h-5" />
                      <p className="text-sm font-semibold">{editSuccess}</p>
                    </div>
                    <NotificationNotice status={editNotify} email={activeMember.email} />
                  </div>
                )}

                {/* Passport Photo Upload */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-dashed border-[#CBD5CF] bg-[#F8F9F7]">
                  {editForm.photoDataUrl ? (
                    <img
                      src={editForm.photoDataUrl}
                      alt="Member portrait preview"
                      className="w-16 h-20 rounded-lg object-cover border border-[#E2E7E3] shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-20 rounded-lg bg-white border border-[#E2E7E3] flex items-center justify-center text-[10px] text-[#5A6B62] text-center px-1 shrink-0">
                      No Photo
                    </div>
                  )}
                  <div className="space-y-2 flex-1">
                    <p className="text-xs font-semibold text-[#0F1F2E]">
                      Passport Photo for Digital ID Card
                    </p>
                    <p className="text-[11px] text-[#5A6B62]">
                      JPG, PNG, or WebP under 1 MB. A clear portrait works best when printed or saved.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#CBD5CF] bg-white hover:bg-[#F3F6F4] text-xs font-semibold text-[#0F1F2E] cursor-pointer">
                        <Upload className="w-3.5 h-3.5 text-[#0B6E4F]" />
                        <span>{editForm.photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleEditPhotoUpload}
                          className="hidden"
                        />
                      </label>
                      {editForm.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setEditForm((f) => ({ ...f, photoDataUrl: '' }))}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Full Name *
                    </label>
                    <input
                      required
                      value={editForm.fullName}
                      onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Phone Number (WhatsApp / Call) *
                    </label>
                    <input
                      required
                      value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={editForm.dateOfBirth}
                      onChange={(e) => setEditForm({ ...editForm, dateOfBirth: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Gender
                    </label>
                    <select
                      value={editForm.gender}
                      onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      <option>Male</option>
                      <option>Female</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Membership Category *
                    </label>
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                      {!categories.some((c) => c.name === editForm.category) && editForm.category && (
                        <option value={editForm.category}>{editForm.category}</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      State of Origin / Residence *
                    </label>
                    <select
                      value={editForm.stateOfOrigin}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          stateOfOrigin: e.target.value,
                          lga: e.target.value === 'Kwara' ? 'Ilorin West' : editForm.lga,
                        })
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                    >
                      {NIGERIAN_STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Local Government Area (LGA) *
                    </label>
                    {editForm.stateOfOrigin === 'Kwara' ? (
                      <select
                        value={editForm.lga}
                        onChange={(e) => setEditForm({ ...editForm, lga: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm bg-white"
                      >
                        {KWARA_LGAS.map((lga) => (
                          <option key={lga}>{lga}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        required
                        value={editForm.lga}
                        onChange={(e) => setEditForm({ ...editForm, lga: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                      />
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Educational Background
                    </label>
                    <input
                      placeholder="e.g. B.Sc. Computer Science, UNILORIN"
                      value={editForm.educationLevel}
                      onChange={(e) => setEditForm({ ...editForm, educationLevel: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Profession / Occupation
                    </label>
                    <input
                      placeholder="e.g. Educator, Entrepreneur, Student"
                      value={editForm.occupation}
                      onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Key Skills
                    </label>
                    <input
                      placeholder="e.g. Community organising, Data analysis"
                      value={editForm.skills}
                      onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Areas of Interest
                    </label>
                    <input
                      placeholder="e.g. Leadership, Digital Skills, Sports"
                      value={editForm.interests}
                      onChange={(e) => setEditForm({ ...editForm, interests: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3B4A42] mb-1">
                      Residential Address
                    </label>
                    <input
                      value={editForm.address}
                      onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="px-7 py-3 rounded-lg bg-[#0B6E4F] hover:bg-[#08543C] text-white text-sm font-semibold disabled:opacity-60"
                  >
                    {editSaving ? 'Saving Updates...' : 'Save Membership Updates'}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('portal')}
                    className="px-5 py-3 rounded-lg border border-[#E2E7E3] text-xs font-semibold text-[#3B4A42] hover:bg-[#F3F6F4]"
                  >
                    Back to Member Dashboard
                  </button>
                </div>
              </form>

              {/* Live Digital ID Card Preview */}
              <div className="lg:col-span-5 space-y-3">
                <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold no-print">
                  Live Digital ID Card Preview
                </p>
                <DigitalIdCard
                  member={previewMember}
                  branding={branding}
                  showShareLink
                />
                <p className="text-[11px] text-[#5A6B62] leading-relaxed no-print">
                  Remember to click <strong>Save Membership Updates</strong> before downloading or printing so your changes are stored in the official KPYF registry.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
