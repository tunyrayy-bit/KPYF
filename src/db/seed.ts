// src/db/seed.ts
import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  events,
  galleryItems,
  marathonRoutePoints,
  marathonSchedule,
  newsPosts,
  opportunities,
  programmes,
  publications,
  siteSettings,
} from './schema.ts';

export const DEFAULT_BRANDING = {
  orgName: 'Kwara Progressive Youth Forum',
  shortName: 'KPYF',
  motto: 'Unity · Youth · Progress',
  establishedDate: '4 June 2015',
  headOffice: 'No. 4 Hajj Camp Area, Adewole, Ilorin, Kwara State, Nigeria',
  email: 'kwaraprogressiveyouthforum@gmail.com',
  registrationNo: 'KW/MSYD/GRO/61/VOL.II/026/001',
  whatsappNumber: '2348000000000',
  logoUrl: '/assets/aistudio/NEW_UPDATED_LOGO_7b984e82.jpeg',
  marathonLogoUrl: '/assets/aistudio/NEW_UPDATED_LOGO_7b984e82.jpeg',
  heroImageUrl: '/src/assets/images/hero_kpyf_youth_1795702464068.jpg',
  marathonHeroImageUrl: '/src/assets/images/hero_harmony_marathon_1795702464111.jpg',
};

export const DEFAULT_ORG_PROFILE = {
  history:
    'Established on 4 June 2015 in Ilorin, Kwara State, the Kwara Progressive Youth Forum (KPYF) is a non-partisan youth development, civic engagement, community service, and social impact organisation dedicated to advancing purposeful youth participation across all 16 Local Government Areas of Kwara State and Nigeria.',
  vision:
    'To build an empowered, responsible and progressive generation of young people who contribute meaningfully to the development, unity and prosperity of Kwara State and Nigeria.',
  mission:
    'To promote youth empowerment, leadership development, education, civic responsibility, social development, innovation, peaceful coexistence and constructive participation in community and national development.',
  constitutionApproved: false,
  constitutionNote:
    'Proposed focus areas and governance structures published below are subject to alignment with the Forum’s officially approved constitution.',
  coreValues: [
    'Integrity & Accountability',
    'Unity & Peaceful Coexistence',
    'Civic Responsibility',
    'Innovation & Lifelong Learning',
    'Inclusive Community Service',
  ],
  leadership: [
    {
      role: 'Executive President / Chairperson',
      holder: 'To be published upon constitutional ratification',
      committee: 'Executive Council',
    },
    {
      role: 'General Secretary',
      holder: 'To be published upon constitutional ratification',
      committee: 'Secretariat & Governance',
    },
    {
      role: 'Director of Programmes & Youth Empowerment',
      holder: 'To be published upon constitutional ratification',
      committee: 'Programmes & Training Committee',
    },
    {
      role: 'Harmony Marathon 2027 Event Director',
      holder: 'Appointed Organising Committee',
      committee: 'Harmony Marathon Local Organising Committee',
    },
  ],
  committees: [
    'Leadership, Civic Engagement & Peacebuilding Committee',
    'Education, Digital Skills & Entrepreneurship Committee',
    'Health, Sports & Anti-Drug Awareness Committee',
    'Harmony Marathon 2027 Organising Committee',
    'Partnerships, Media & Institutional Relations Committee',
  ],
  futurePriorities:
    'Expanding structured digital literacy across Kwara North, Kwara Central, and Kwara South; formalising institutional mentorship pipelines; and delivering Harmony Marathon 2027 in honour of Kwara State at 60.',
};

export const DEFAULT_OBJECTIVES = [
  {
    number: '01',
    title: 'Youth Empowerment',
    description:
      'Promote opportunities that improve the social, economic and professional capacity of young people across Kwara State.',
    approved: false,
  },
  {
    number: '02',
    title: 'Leadership Development',
    description:
      'Encourage responsible leadership, integrity, accountability and effective participation in community and public decision-making.',
    approved: false,
  },
  {
    number: '03',
    title: 'Education and Skills Development',
    description:
      'Support learning, mentorship, vocational training, digital literacy and structured career development pathways.',
    approved: false,
  },
  {
    number: '04',
    title: 'Entrepreneurship and Innovation',
    description:
      'Encourage enterprise development, creativity, innovation and sustainable economic opportunities for young founders and artisans.',
    approved: false,
  },
  {
    number: '05',
    title: 'Civic and Democratic Engagement',
    description:
      'Promote informed, peaceful, responsible and non-partisan participation in civic duties and democratic processes.',
    approved: false,
  },
  {
    number: '06',
    title: 'Unity and Peacebuilding',
    description:
      'Strengthen cooperation, tolerance, mutual respect and peaceful coexistence among young people and communities.',
    approved: false,
  },
  {
    number: '07',
    title: 'Community Development',
    description:
      'Encourage volunteering, public service, environmental stewardship and initiatives that improve community wellbeing.',
    approved: false,
  },
  {
    number: '08',
    title: 'Health and Sports Development',
    description:
      'Promote physical fitness, healthy lifestyles, grassroots sporting events and drug-abuse prevention awareness.',
    approved: false,
  },
  {
    number: '09',
    title: 'Digital Transformation',
    description:
      'Encourage the adoption of technology, digital skills and civic innovation to solve real-world local challenges.',
    approved: false,
  },
  {
    number: '10',
    title: 'Partnership and Collaboration',
    description:
      'Build productive relationships with government institutions, private organisations, development partners, civil society and community stakeholders.',
    approved: false,
  },
];

export const DEFAULT_MARATHON_CONFIG = {
  eventName: 'HARMONY MARATHON 2027',
  organiser: 'Kwara Progressive Youth Forum (KPYF)',
  eventDate: '2027-05-27',
  eventDateDisplay: '27 May 2027',
  location: 'Ilorin, Kwara State, Nigeria',
  distance: '21 KM Half-Marathon Road Race (Proposed)',
  celebration: 'Kwara State at 60 – Diamond Jubilee',
  theme: '60 Years of Harmony, Unity, Progress and Healthy Living.',
  startPoint: 'First Gate, Kwara State Stadium Complex, Ilorin (Proposed)',
  finishPoint: 'Second Gate, Kwara State Stadium Complex, Ilorin (Proposed)',
  targetAthletes: 2000,
  registrationOpen: true,
  registrationOpenDate: '2026-12-01',
  registrationCloseDate: '2027-05-10',
  maxCapacity: 2000,
  eligibilityNote:
    'Proposed minimum age 18 years on race day. Athletes must complete medical declaration and agree to race rules. Final technical eligibility rules are subject to confirmation by relevant athletics authorities.',
  feeNote:
    'Participation terms and any applicable administrative or kit fees will be confirmed by the Organising Committee and published before bib allocation.',
  routeApproved: false,
  authorityDisclaimer:
    'Route details, event arrangements, technical measurements and institutional approvals are subject to confirmation by the relevant athletics and government authorities. The course is not presented as certified or officially approved until formal confirmation is published.',
  trafficAdvisory:
    'Official road closure and traffic advisory schedule will be published here once approved by Kwara State traffic, security, and athletics authorities.',
  raceInstructions:
    'Athletes should arrive at the assembly area at least 90 minutes before commencement, wear their assigned official bib visibly on the front torso, and follow all route marshal and medical directives.',
  kitCollectionInfo:
    'Kit collection dates, venue details in Ilorin, and identification verification requirements will be announced to verified athletes ahead of race week.',
  emergencyInstructions:
    'Medical stations and mobile response units will be stationed along the approved course. Athletes experiencing dizziness, chest pain, or injury should alert the nearest route marshal immediately.',
};

export const DEFAULT_MEMBERSHIP_CATEGORIES = [
  {
    id: 'general-youth',
    name: 'General Youth Member (Proposed)',
    description: 'Young residents or indigenes of Kwara State participating in KPYF programmes and civic initiatives.',
    annualFeeNote: 'Configured per approved constitution',
    active: true,
  },
  {
    id: 'student-campus',
    name: 'Student & Campus Chapter Member (Proposed)',
    description: 'Students in tertiary institutions across Kwara State and beyond.',
    annualFeeNote: 'Configured per approved constitution',
    active: true,
  },
  {
    id: 'volunteer-corps',
    name: 'Community Volunteer Corps (Proposed)',
    description: 'Active volunteers supporting civic outreach, health campaigns, and Harmony Marathon operations.',
    annualFeeNote: 'No membership fee required',
    active: true,
  },
  {
    id: 'associate-mentor',
    name: 'Associate & Professional Mentor (Proposed)',
    description: 'Experienced professionals, educators, and community leaders supporting youth mentorship.',
    annualFeeNote: 'Configured per approved constitution',
    active: true,
  },
];

export const DEFAULT_VERIFIED_STATS = {
  demonstrationNotice:
    'Live counts below reflect real records stored in the KPYF database. Verified historical baselines can be updated by an authorised administrator.',
  foundedYear: '2015',
  lgasTarget: '16 LGAs',
  customMilestones: [] as Array<{ label: string; value: string; sourceNote: string }>,
};

export async function ensureInitialSeedData() {
  try {
    const settingsCount = await db.select({ value: count() }).from(siteSettings);
    if (Number(settingsCount[0]?.value ?? 0) === 0) {
      await db.insert(siteSettings).values([
        { key: 'branding', value: DEFAULT_BRANDING, updatedBy: 'system' },
        { key: 'organizationProfile', value: DEFAULT_ORG_PROFILE, updatedBy: 'system' },
        { key: 'objectives', value: DEFAULT_OBJECTIVES, updatedBy: 'system' },
        { key: 'marathonConfig', value: DEFAULT_MARATHON_CONFIG, updatedBy: 'system' },
        { key: 'membershipCategories', value: DEFAULT_MEMBERSHIP_CATEGORIES, updatedBy: 'system' },
        { key: 'verifiedStats', value: DEFAULT_VERIFIED_STATS, updatedBy: 'system' },
      ]).onConflictDoNothing();
    }

    const progCount = await db.select({ value: count() }).from(programmes);
    if (Number(progCount[0]?.value ?? 0) === 0) {
      await db.insert(programmes).values([
        {
          title: 'Kwara Youth Digital Literacy & Tech Readiness Cohort',
          category: 'Digital skills and technology development',
          description:
            'Demonstration programme template: Hands-on training in productivity tools, software fundamentals, data literacy, and digital entrepreneurship for young people across Kwara State.',
          objectives: 'Bridge the digital skills gap and prepare youths for remote work and local tech enterprises.',
          targetAudience: 'Secondary graduates, tertiary students, and early-career youth (18–35)',
          imageUrl: '/src/assets/images/program_digital_skills_1795702463601.jpg',
          activities: 'Weekly lab workshops, mentored capstone builds, and career readiness clinics in Ilorin.',
          eventDate: 'Quarterly Cohorts (Editable by Admin)',
          location: 'Ilorin Innovation Hub / Adewole Centre',
          outcomes: 'Editable outcomes report: Publish verified graduate placement figures after cohort review.',
          status: 'published',
          featured: true,
        },
        {
          title: 'Kwara Civic Leadership & Good Governance Colloquium',
          category: 'Youth leadership and mentorship',
          description:
            'Non-partisan leadership colloquium equipping young community organisers with ethical leadership frameworks, public budget literacy, and peaceful civic advocacy skills.',
          objectives: 'Cultivate accountable youth voices across all 16 Local Government Areas of Kwara State.',
          targetAudience: 'Youth leaders, student union representatives, and community organisers',
          imageUrl: '/src/assets/images/leadership_summit_1795702464608.jpg',
          activities: 'Keynote policy panels, LGA townhall dialogues, and structured peer mentorship.',
          eventDate: 'Annual Summit',
          location: 'Ilorin, Kwara State',
          outcomes: 'Outcomes published in KPYF Resource Centre following each summit.',
          status: 'published',
          featured: true,
        },
        {
          title: 'Healthy Communities, Sanitation & Anti-Drug Awareness Drive',
          category: 'Health awareness and community wellbeing',
          description:
            'Grassroots community outreach combining public health education, drug-abuse prevention campaigns, and neighbourhood environmental clean-up exercises.',
          objectives: 'Promote healthy youth lifestyles, substance-free communities, and civic pride.',
          targetAudience: 'Community youth groups, schools, and market associations',
          imageUrl: '/src/assets/images/program_community_civic_1795702464206.jpg',
          activities: 'School sensitisation talks, community sanitation drives, and wellness checkups.',
          eventDate: 'Monthly LGA Outreach',
          location: 'Kwara Central, North & South LGAs',
          outcomes: 'Track verified outreach reports through the KPYF Administrative Dashboard.',
          status: 'published',
          featured: true,
        },
        {
          title: 'Harmony Marathon 2027 – Kwara State @ 60 Road Race',
          category: 'Sports and recreational development',
          description:
            'Flagship proposed 21 KM half-marathon road race celebrating 60 years of Kwara State, uniting youths, athletes, health advocates, and institutional partners.',
          objectives: 'Celebrate Kwara @ 60 through sports tourism, youth unity, and preventive health awareness.',
          targetAudience: 'Registered athletes, youth runners, volunteers, and community spectators',
          imageUrl: '/src/assets/images/hero_harmony_marathon_1795702464111.jpg',
          activities: '21 KM half-marathon road race, community fitness warm-up, and Diamond Jubilee civic awards.',
          eventDate: '27 May 2027',
          location: 'Kwara State Stadium Complex, Ilorin (Proposed)',
          outcomes: 'Verified race timing and participation reports published post-event.',
          status: 'published',
          featured: true,
        },
      ]);
    }

    const evtCount = await db.select({ value: count() }).from(events);
    if (Number(evtCount[0]?.value ?? 0) === 0) {
      await db.insert(events).values([
        {
          title: 'Kwara Youth Civic Engagement & Constitutional Review Townhall',
          category: 'Leadership',
          description:
            'Interactive consultation session for KPYF members and stakeholders to review organisational programmes and community priorities.',
          eventDate: '2027-01-23',
          timeRange: '10:00 AM – 1:30 PM WAT',
          location: 'Ilorin, Kwara State (Venue confirmed upon registration)',
          registrationEnabled: true,
          capacity: 250,
          status: 'upcoming',
        },
        {
          title: 'Digital Skills & Youth Enterprise Clinic',
          category: 'Workshop',
          description:
            'Practical workshop on digital employability, small-business formalisation, and innovation project pitching.',
          eventDate: '2027-02-14',
          timeRange: '9:30 AM – 3:00 PM WAT',
          location: 'Adewole Civic Centre, Ilorin',
          registrationEnabled: true,
          capacity: 150,
          status: 'upcoming',
        },
        {
          title: 'Harmony Marathon 2027 Stakeholders & Volunteers Briefing',
          category: 'Sports',
          description:
            'Pre-event planning briefing for prospective marshals, medical volunteers, and institutional partners ahead of Kwara @ 60.',
          eventDate: '2027-04-17',
          timeRange: '10:00 AM – 12:30 PM WAT',
          location: 'Kwara State Stadium Complex Precinct, Ilorin',
          registrationEnabled: true,
          capacity: 300,
          status: 'upcoming',
        },
      ]);
    }

    const schedCount = await db.select({ value: count() }).from(marathonSchedule);
    if (Number(schedCount[0]?.value ?? 0) === 0) {
      await db.insert(marathonSchedule).values([
        {
          sortOrder: 1,
          phase: 'Pre-Event',
          title: 'Official Stakeholders Consultation & Technical Approvals',
          dateTimeLabel: 'Q4 2026 – Q1 2027 (Proposed)',
          location: 'Ilorin, Kwara State',
          description: 'Alignment with athletics authorities, state agencies, medical teams, and security agencies.',
          status: 'Scheduled',
        },
        {
          sortOrder: 2,
          phase: 'Registration & Kit',
          title: 'Online Athlete Registration Window',
          dateTimeLabel: '1 Dec 2026 – 10 May 2027 (Editable)',
          location: 'Harmony Marathon 2027 Online Portal',
          description: 'Athlete verification, medical declaration, and capacity monitoring (target 2,000 athletes).',
          status: 'Active',
        },
        {
          sortOrder: 3,
          phase: 'Registration & Kit',
          title: 'Athlete Verification, Bib Allocation & Race Kit Collection',
          dateTimeLabel: '24 – 26 May 2027 (Proposed)',
          location: 'Kwara State Stadium Complex, Ilorin',
          description: 'In-person verification, official bib pickup, and mandatory technical briefing.',
          status: 'Scheduled',
        },
        {
          sortOrder: 4,
          phase: 'Race Day',
          title: 'Race-Day Assembly & Guided Warm-Up Session',
          dateTimeLabel: '27 May 2027 · 05:30 AM WAT (Proposed)',
          location: 'First Gate, Kwara State Stadium Complex, Ilorin',
          description: 'Athlete check-in, medical clearance check, and warm-up ahead of race flag-off.',
          status: 'Scheduled',
        },
        {
          sortOrder: 5,
          phase: 'Race Day',
          title: '21 KM Half-Marathon Flag-Off & Course Operations',
          dateTimeLabel: '27 May 2027 · 06:30 AM WAT (Proposed)',
          location: 'First Gate to Second Gate, Kwara State Stadium Complex',
          description: 'Hydration stations, medical response, traffic management, and official timing.',
          status: 'Scheduled',
        },
        {
          sortOrder: 6,
          phase: 'Post-Event',
          title: 'Finish-Line Hospitality, Awards & Kwara @ 60 Recognition',
          dateTimeLabel: '27 May 2027 · 10:00 AM WAT (Proposed)',
          location: 'Second Gate, Kwara State Stadium Complex, Ilorin',
          description: 'Provisional results verification, awards ceremony, and digital finisher certificate issuance.',
          status: 'Scheduled',
        },
      ]);
    }

    const routeCount = await db.select({ value: count() }).from(marathonRoutePoints);
    if (Number(routeCount[0]?.value ?? 0) === 0) {
      await db.insert(marathonRoutePoints).values([
        {
          sortOrder: 1,
          pointType: 'start',
          label: 'Proposed Start: First Gate, Kwara State Stadium Complex, Ilorin',
          kmMark: '0.0 km',
          description: 'Proposed assembly & start gate — subject to athletics and government confirmation.',
          xPercent: 25,
          yPercent: 52,
          approved: false,
        },
        {
          sortOrder: 2,
          pointType: 'finish',
          label: 'Proposed Finish: Second Gate, Kwara State Stadium Complex, Ilorin',
          kmMark: '21.0975 km',
          description: 'Proposed finish chute & recovery zone — subject to official course certification.',
          xPercent: 74,
          yPercent: 52,
          approved: false,
        },
      ]);
    }

    const oppCount = await db.select({ value: count() }).from(opportunities);
    if (Number(oppCount[0]?.value ?? 0) === 0) {
      await db.insert(opportunities).values([
        {
          title: 'Kwara Digital Skills & Software Engineering Fellowship (Template)',
          type: 'Fellowship',
          provider: 'KPYF Education & Digital Transformation Desk',
          deadline: 'Rolling Review (Editable)',
          location: 'Ilorin / Hybrid',
          description:
            'Structured fellowship track supporting Kwara youths with mentorship, portfolio projects, and industry readiness.',
          eligibility: 'Residents or indigenes of Kwara State aged 18–35 with demonstrated learning commitment.',
          status: 'open',
        },
        {
          title: 'Community Youth Entrepreneurship Micro-Enterprise Clinic',
          type: 'Entrepreneurship',
          provider: 'KPYF Enterprise Support Network',
          deadline: 'Q1 2027',
          location: 'Ilorin, Offa & Lafiagi Centres',
          description:
            'Advisory workshops covering business registration, financial record-keeping, and market linkages for young founders.',
          eligibility: 'Registered youth entrepreneurs and artisans across Kwara State.',
          status: 'open',
        },
        {
          title: 'Harmony Marathon 2027 Event Operations & Media Internship',
          type: 'Internship',
          provider: 'Harmony Marathon Organising Committee',
          deadline: '2027-03-31',
          location: 'Ilorin, Kwara State',
          description:
            'Hands-on sports management, logistics coordination, and digital communications experience for tertiary students.',
          eligibility: 'KPYF members and university/polytechnic students in Kwara State.',
          status: 'open',
        },
      ]);
    }

    const newsCount = await db.select({ value: count() }).from(newsPosts);
    if (Number(newsCount[0]?.value ?? 0) === 0) {
      await db.insert(newsPosts).values([
        {
          title: 'KPYF Announces Preparations for Harmony Marathon 2027 – Kwara State @ 60',
          slug: 'kpyf-announces-harmony-marathon-2027-kwara-at-60',
          category: 'Harmony Marathon',
          summary:
            'Kwara Progressive Youth Forum unveils the dedicated Harmony Marathon 2027 event portal celebrating 60 years of Kwara State.',
          content:
            'In commemoration of Kwara State’s Diamond Jubilee in May 2027, the Kwara Progressive Youth Forum (KPYF) has launched the Harmony Marathon 2027 portal. Proposed as a 21 KM half-marathon road race in Ilorin with a target participation of approximately 2,000 athletes, the initiative invites youths, athletics clubs, institutional partners, and volunteers to collaborate. All route measurements and technical logistics remain subject to formal confirmation by relevant athletics and government authorities.',
          imageUrl: '/src/assets/images/hero_harmony_marathon_1795702464111.jpg',
          authorName: 'KPYF Media & Communications Desk',
          publishedAt: '2026-11-20',
          status: 'published',
        },
        {
          title: 'Online Membership Portal & Youth Opportunity Centre Open for Kwara Youths',
          slug: 'online-membership-portal-and-youth-opportunity-centre',
          category: 'KPYF News',
          summary:
            'Young people across Kwara State’s 16 LGAs can now apply for KPYF membership, submit community innovation ideas, and access training opportunities.',
          content:
            'Following our commitment to inclusive youth development since 4 June 2015, KPYF has unified its membership registry, mentorship directory, and Youth Innovation Hub into a single transparent digital platform managed from our Ilorin Secretariat.',
          imageUrl: '/src/assets/images/hero_kpyf_youth_1795702464068.jpg',
          authorName: 'KPYF Secretariat, Ilorin',
          publishedAt: '2026-11-12',
          status: 'published',
        },
      ]);
    }

    const pubCount = await db.select({ value: count() }).from(publications);
    if (Number(pubCount[0]?.value ?? 0) === 0) {
      await db.insert(publications).values([
        {
          title: 'KPYF Constitution & Governance Framework (Awaiting Official Upload)',
          docType: 'Constitution',
          description:
            'Official repository slot for the ratified Kwara Progressive Youth Forum Constitution. Administrators can upload and mark the approved document here.',
          versionLabel: 'Pending Ratified Upload',
          isOfficialApproved: false,
          publishedAt: '2026-11-01',
        },
        {
          title: 'Harmony Marathon 2027 – Kwara @ 60 Sponsorship & Partnership Brief',
          docType: 'Event Proposal',
          description:
            'Overview of proposed sponsorship packages, branding opportunities, and CSR collaboration frameworks for corporate and institutional partners.',
          versionLabel: 'Draft v1.0',
          isOfficialApproved: false,
          publishedAt: '2026-11-18',
        },
      ]);
    }

    const galCount = await db.select({ value: count() }).from(galleryItems);
    if (Number(galCount[0]?.value ?? 0) === 0) {
      await db.insert(galleryItems).values([
        {
          title: 'KPYF Youth Civic Hub & Strategy Session',
          album: 'KPYF Civic',
          caption: 'Youth stakeholders collaborating on community development plans in Ilorin.',
          imageUrl: '/src/assets/images/hero_kpyf_youth_1795702464068.jpg',
          mediaType: 'photo',
        },
        {
          title: 'Digital Innovation & Technical Skills Workshop',
          album: 'Youth Empowerment',
          caption: 'Hands-on software and hardware skills session for young participants.',
          imageUrl: '/src/assets/images/program_digital_skills_1795702463601.jpg',
          mediaType: 'photo',
        },
        {
          title: 'Community Sanitation & Public Health Outreach',
          album: 'Community Impact',
          caption: 'KPYF volunteers leading environmental stewardship and health awareness.',
          imageUrl: '/src/assets/images/program_community_civic_1795702464206.jpg',
          mediaType: 'photo',
        },
        {
          title: 'Kwara Youth Leadership & Policy Colloquium',
          album: 'KPYF Civic',
          caption: 'Young leaders engaging in constructive policy and civic dialogue.',
          imageUrl: '/src/assets/images/leadership_summit_1795702464608.jpg',
          mediaType: 'photo',
        },
        {
          title: 'Harmony Marathon 2027 Visual Preview – Ilorin 21 KM',
          album: 'Harmony Marathon',
          caption: 'Celebrating 60 Years of Harmony, Unity, Progress and Healthy Living.',
          imageUrl: '/src/assets/images/hero_harmony_marathon_1795702464111.jpg',
          mediaType: 'photo',
        },
      ]);
    }
  } catch (error) {
    console.error('Error seeding initial KPYF data:', error);
  }
}
