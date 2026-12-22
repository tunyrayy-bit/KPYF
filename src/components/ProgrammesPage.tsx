// src/components/ProgrammesPage.tsx
import React, { useMemo, useState } from 'react';
import { Calendar, Compass, MapPin, Search, Users, X } from 'lucide-react';
import { PROGRAMME_CATEGORIES } from '../data/kwaraData';
import { PageKey, Programme } from '../types';

interface ProgrammesPageProps {
  programmes: Programme[];
  onNavigate: (page: PageKey) => void;
}

export const ProgrammesPage: React.FC<ProgrammesPageProps> = ({ programmes, onNavigate }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProgramme, setActiveProgramme] = useState<Programme | null>(null);

  const filtered = useMemo(() => {
    return programmes.filter((p) => {
      const catMatch = selectedCategory === 'All' || p.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const textMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [programmes, selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs uppercase tracking-widest text-[#0B6E4F] font-semibold">
            Programmes & Community Impact
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#0F1F2E]">
            KPYF Programmes & Projects
          </h1>
          <p className="text-sm text-[#5A6B62]">
            Explore our youth leadership, digital literacy, entrepreneurship, civic education, health, and sports initiatives across Kwara State.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#5A6B62] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search programmes or locations..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#E2E7E3] text-sm focus:outline-none focus:border-[#0B6E4F]"
          />
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-[#E2E7E3] rounded-xl">
        <button
          type="button"
          onClick={() => setSelectedCategory('All')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            selectedCategory === 'All'
              ? 'bg-[#0B6E4F] text-white'
              : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
          }`}
        >
          All Categories
        </button>
        {PROGRAMME_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              selectedCategory === cat
                ? 'bg-[#0B6E4F] text-white'
                : 'text-[#3B4A42] hover:bg-[#F3F6F4]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Programme Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E2E7E3] rounded-xl p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[#0F1F2E]">
            No programmes match this filter yet
          </p>
          <p className="text-sm text-[#5A6B62]">
            Administrators can create and publish new programmes under any category from the Admin Dashboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((prog) => (
            <article
              key={prog.id}
              className="bg-white border border-[#E2E7E3] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#0B6E4F]/50 transition-colors"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-100">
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
                <div className="p-5 space-y-2.5">
                  <p className="text-xs text-[#5A6B62]">
                    {prog.category} · {prog.eventDate || 'Editable Schedule'}
                  </p>
                  <h2 className="text-lg font-semibold text-[#0F1F2E]">{prog.title}</h2>
                  <p className="text-sm text-[#3B4A42] line-clamp-3">{prog.description}</p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#E2E7E3] flex items-center justify-between gap-3">
                <span className="text-xs text-[#5A6B62] truncate">{prog.location}</span>
                <button
                  type="button"
                  onClick={() => setActiveProgramme(prog)}
                  className="text-xs font-semibold text-[#0B6E4F] hover:underline whitespace-nowrap shrink-0"
                >
                  View Details
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Programme Detail Modal */}
      {activeProgramme && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#E2E7E3] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            {activeProgramme.imageUrl && (
              <div className="aspect-[16/9] bg-slate-100">
                <img
                  src={activeProgramme.imageUrl}
                  alt={activeProgramme.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#0B6E4F]">{activeProgramme.category}</p>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F1F2E]">
                    {activeProgramme.title}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close programme details"
                  onClick={() => setActiveProgramme(null)}
                  className="p-2 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-[#5A6B62] border-y border-[#E2E7E3] py-3">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#0B6E4F]" />
                  {activeProgramme.eventDate || 'Schedule updated by Admin'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0B6E4F]" />
                  {activeProgramme.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#0B6E4F]" />
                  {activeProgramme.targetAudience}
                </span>
              </div>

              <div className="space-y-4 text-sm text-[#3B4A42] leading-relaxed">
                <div>
                  <h3 className="font-semibold text-[#0F1F2E]">Overview</h3>
                  <p>{activeProgramme.description}</p>
                </div>
                {activeProgramme.objectives && (
                  <div>
                    <h3 className="font-semibold text-[#0F1F2E]">Objectives</h3>
                    <p>{activeProgramme.objectives}</p>
                  </div>
                )}
                {activeProgramme.activities && (
                  <div>
                    <h3 className="font-semibold text-[#0F1F2E]">Activities & Implementation</h3>
                    <p>{activeProgramme.activities}</p>
                  </div>
                )}
                {activeProgramme.outcomes && (
                  <div>
                    <h3 className="font-semibold text-[#0F1F2E]">Outcomes & Reporting</h3>
                    <p>{activeProgramme.outcomes}</p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {activeProgramme.registrationLink ? (
                  <a
                    href={activeProgramme.registrationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold"
                  >
                    Participate / Register
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProgramme(null);
                      onNavigate('membership');
                    }}
                    className="px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold"
                  >
                    Join KPYF to Participate
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveProgramme(null)}
                  className="px-5 py-2.5 rounded-lg border border-[#E2E7E3] text-sm font-medium text-[#0F1F2E]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
