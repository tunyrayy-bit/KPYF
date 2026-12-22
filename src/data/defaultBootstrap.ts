// src/data/defaultBootstrap.ts
// Verified non-PII public institutional defaults used only as a temporary shell
// if the live database API is momentarily unreachable on first visit.
// Never contains mock members, athletes, results, sponsors, or fabricated counts.
import type { PublicBootstrapData } from '../types';

export const DEFAULT_PUBLIC_BOOTSTRAP: PublicBootstrapData = {
  settings: {
    branding: {
      orgName: 'Kwara Progressive Youth Forum',
      shortName: 'KPYF',
      motto: 'Unity · Youth · Progress',
      establishedDate: '4 June 2015',
      headOffice: 'No. 4 Hajj Camp Area, Adewole, Ilorin, Kwara State, Nigeria',
      email: 'kwaraprogressiveyouthforum@gmail.com',
      registrationNo: 'KW/MSYD/GRO/61/VOL.II/026/001',
      whatsappNumber: '2348000000000',
      logoUrl: '/assets/aistudio/kpyf_logo_transparent.png',
      marathonLogoUrl: '/assets/aistudio/kpyf_logo_transparent.png',
      heroImageUrl: '/src/assets/images/hero_kpyf_youth_1795702464068.jpg',
      marathonHeroImageUrl: '/src/assets/images/hero_harmony_marathon_1795702464111.jpg',
    },
    organizationProfile: {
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
    },
    objectives: [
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
    ],
    marathonConfig: {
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
    },
    membershipCategories: [
      {
        id: 'general-youth',
        name: 'General Youth Member (Proposed)',
        description:
          'Young residents or indigenes of Kwara State participating in KPYF programmes and civic initiatives.',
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
        description:
          'Active volunteers supporting civic outreach, health campaigns, and Harmony Marathon operations.',
        annualFeeNote: 'No membership fee required',
        active: true,
      },
      {
        id: 'associate-mentor',
        name: 'Associate & Professional Mentor (Proposed)',
        description:
          'Experienced professionals, educators, and community leaders supporting youth mentorship.',
        annualFeeNote: 'Configured per approved constitution',
        active: true,
      },
    ],
    verifiedStats: {
      demonstrationNotice:
        'Live counts below reflect real records stored in the KPYF database. Verified historical baselines can be updated by an authorised administrator.',
      foundedYear: '2015',
      lgasTarget: '16 LGAs',
      customMilestones: [],
    },
  },
  programmes: [],
  events: [],
  opportunities: [],
  mentors: [],
  news: [],
  publications: [],
  gallery: [],
  confirmedSponsors: [],
  marathonSchedule: [],
  marathonRoutePoints: [],
  raceResults: [],
  ideas: [],
  liveCounts: {
    approvedMembers: 0,
    totalMemberApplications: 0,
    activeProgrammes: 0,
    upcomingEvents: 0,
    marathonRegistrations: 0,
    verifiedAthletes: 0,
    volunteerApplications: 0,
    communityIdeas: 0,
  },
};
