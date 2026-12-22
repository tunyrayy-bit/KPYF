// src/components/AboutAndAimsPages.tsx
import React from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  FileText,
  Globe,
  HeartPulse,
  Laptop,
  Lightbulb,
  Scale,
  Shield,
  Users,
} from 'lucide-react';
import { PageKey, PublicBootstrapData } from '../types';

interface AboutPageProps {
  data: PublicBootstrapData;
  onNavigate: (page: PageKey) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ data, onNavigate }) => {
  const { branding, organizationProfile } = data.settings;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-4">
          <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
            Organisational Profile · Established {branding.establishedDate}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
            About {branding.orgName} ({branding.shortName})
          </h1>
          <p className="text-base text-[#3B4A42] leading-relaxed max-w-3xl">
            {organizationProfile.history}
          </p>
        </div>
        <div className="lg:col-span-4 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={
                !branding.logoUrl || branding.logoUrl.includes('NEW_UPDATED_LOGO_7b984e82.jpeg')
                  ? '/assets/aistudio/kpyf_logo_transparent.png'
                  : branding.logoUrl
              }
              alt="KPYF Logo"
              referrerPolicy="no-referrer"
              className="w-20 h-20 object-contain shrink-0"
            />
            <div>
              <p className="font-semibold text-[#0F1F2E]">{branding.shortName}</p>
              <p className="text-xs text-[#5A6B62]">{branding.motto}</p>
            </div>
          </div>
          <dl className="text-xs space-y-2 pt-3 border-t border-[#E2E7E3]">
            <div>
              <dt className="text-[#5A6B62]">Registration Reference</dt>
              <dd className="font-mono text-[#0F1F2E]">{branding.registrationNo}</dd>
            </div>
            <div>
              <dt className="text-[#5A6B62]">Head Office</dt>
              <dd className="text-[#0F1F2E]">{branding.headOffice}</dd>
            </div>
            <div>
              <dt className="text-[#5A6B62]">Contact Email</dt>
              <dd className="text-[#0F1F2E] break-all">{branding.email}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Constitutional Governance Notice */}
      <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A67410]">
            Constitutional & Document Governance
          </p>
          <p className="text-sm text-[#1F2D27] leading-relaxed">
            {organizationProfile.constitutionApproved
              ? 'The official KPYF Constitution has been uploaded and ratified. Published leadership details and objectives reflect the approved governance text.'
              : organizationProfile.constitutionNote}
          </p>
        </div>
        {organizationProfile.constitutionDocUrl ? (
          <a
            href={organizationProfile.constitutionDocUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold shrink-0"
          >
            <FileText className="w-4 h-4" />
            <span>View Uploaded Constitution</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('empowerment')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E7E3] text-xs font-semibold text-[#0F1F2E] hover:bg-[#F3F6F4] shrink-0"
          >
            <FileText className="w-4 h-4" />
            <span>Resource Centre</span>
          </button>
        )}
      </div>

      {/* Vision, Mission, Core Values */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">Vision</p>
          <p className="text-sm text-[#1F2D27] leading-relaxed">{organizationProfile.vision}</p>
        </div>
        <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">Mission</p>
          <p className="text-sm text-[#1F2D27] leading-relaxed">{organizationProfile.mission}</p>
        </div>
        <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0B6E4F]">Core Values</p>
          <ul className="space-y-1.5 text-sm text-[#1F2D27]">
            {organizationProfile.coreValues.map((val, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0B6E4F] shrink-0" />
                <span>{val}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Leadership Structure & Organisational Committees */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E7E3] pb-3">
            <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Leadership Structure
            </h2>
            <span className="text-xs text-[#5A6B62]">
              {organizationProfile.constitutionApproved ? 'Ratified' : 'Subject to Constitution'}
            </span>
          </div>
          <div className="divide-y divide-[#E2E7E3]">
            {organizationProfile.leadership.map((item, idx) => (
              <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#0F1F2E]">{item.role}</p>
                  <p className="text-xs text-[#5A6B62]">{item.committee}</p>
                </div>
                <p className="text-xs font-medium text-[#0B6E4F]">{item.holder}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 space-y-3">
            <h2 className="font-serif text-2xl font-bold text-[#0F1F2E]">
              Organisational Committees
            </h2>
            <ul className="space-y-2 text-sm text-[#3B4A42]">
              {organizationProfile.committees.map((c, idx) => (
                <li key={idx} className="py-1.5 border-b last:border-b-0 border-[#E2E7E3]">
                  {c}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0F1F2E] text-white rounded-xl p-6 space-y-2">
            <p className="text-xs uppercase tracking-wider text-[#E5A928] font-semibold">
              Future Priorities
            </p>
            <p className="text-sm text-slate-200 leading-relaxed">
              {organizationProfile.futurePriorities}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const OBJECTIVE_ICONS = [
  Users,
  Shield,
  BookOpen,
  Lightbulb,
  Scale,
  Globe,
  Building2,
  HeartPulse,
  Laptop,
  Compass,
];

export const ObjectivesPage: React.FC<{ data: PublicBootstrapData; onNavigate: (p: PageKey) => void }> = ({
  data,
  onNavigate,
}) => {
  const { organizationProfile, objectives } = data.settings;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-3xl space-y-3">
        <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
          Purpose & Strategic Direction
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
          Vision, Mission & Strategic Objectives
        </h1>
        <p className="text-sm text-[#5A6B62] leading-relaxed">
          {organizationProfile.constitutionApproved
            ? 'Adopted in alignment with the officially approved KPYF Constitution.'
            : organizationProfile.constitutionNote}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0B6E4F] text-white rounded-xl p-7 space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#E5A928] font-semibold">
            Our Vision
          </p>
          <p className="font-serif text-2xl font-semibold leading-snug">
            {organizationProfile.vision}
          </p>
        </div>
        <div className="bg-[#0F1F2E] text-white rounded-xl p-7 space-y-2">
          <p className="text-xs uppercase tracking-widest text-[#E5A928] font-semibold">
            Our Mission
          </p>
          <p className="font-serif text-2xl font-semibold leading-snug">
            {organizationProfile.mission}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {objectives.map((obj, idx) => {
          const IconComponent = OBJECTIVE_ICONS[idx % OBJECTIVE_ICONS.length];
          return (
            <div
              key={obj.number}
              className="bg-white border border-[#E2E7E3] rounded-xl p-6 flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-lg bg-[#0B6E4F]/10 text-[#0B6E4F] flex items-center justify-center shrink-0">
                <IconComponent className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-xs text-[#5A6B62] tabular-nums">
                  {obj.number} · {obj.approved ? 'Constitutional Provision' : 'Proposed Focus Area'}
                </p>
                <h2 className="text-lg font-semibold text-[#0F1F2E]">{obj.title}</h2>
                <p className="text-sm text-[#3B4A42] leading-relaxed">{obj.description}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-[#E2E7E3] rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#0F1F2E]">
            Put These Objectives Into Action
          </h3>
          <p className="text-sm text-[#5A6B62]">
            Explore KPYF programmes across Kwara State or join a working committee as a member.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => onNavigate('programmes')}
            className="px-4 py-2 rounded-lg border border-[#E2E7E3] text-sm font-semibold text-[#0F1F2E] hover:bg-[#F3F6F4]"
          >
            View Programmes
          </button>
          <button
            type="button"
            onClick={() => onNavigate('membership')}
            className="px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#08543C]"
          >
            Join KPYF
          </button>
        </div>
      </div>
    </div>
  );
};
