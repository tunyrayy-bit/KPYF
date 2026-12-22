// src/types.ts
export type PageKey =
  | 'home'
  | 'about'
  | 'objectives'
  | 'programmes'
  | 'empowerment'
  | 'membership'
  | 'news'
  | 'gallery'
  | 'partnerships'
  | 'marathon'
  | 'contact'
  | 'admin';

export type MarathonTab =
  | 'overview'
  | 'register'
  | 'dashboard'
  | 'route'
  | 'schedule'
  | 'results'
  | 'volunteers'
  | 'sponsorship';

export interface BrandingSettings {
  orgName: string;
  shortName: string;
  motto: string;
  establishedDate: string;
  headOffice: string;
  email: string;
  registrationNo: string;
  whatsappNumber: string;
  logoUrl: string;
  marathonLogoUrl: string;
  heroImageUrl: string;
  marathonHeroImageUrl: string;
}

export interface LeadershipRole {
  role: string;
  holder: string;
  committee: string;
}

export interface OrganizationProfile {
  history: string;
  vision: string;
  mission: string;
  constitutionApproved: boolean;
  constitutionNote: string;
  constitutionDocUrl?: string;
  coreValues: string[];
  leadership: LeadershipRole[];
  committees: string[];
  futurePriorities: string;
}

export interface StrategicObjective {
  number: string;
  title: string;
  description: string;
  approved: boolean;
}

export interface MarathonConfig {
  eventName: string;
  organiser: string;
  eventDate: string;
  eventDateDisplay: string;
  location: string;
  distance: string;
  celebration: string;
  theme: string;
  startPoint: string;
  finishPoint: string;
  targetAthletes: number;
  registrationOpen: boolean;
  registrationOpenDate: string;
  registrationCloseDate: string;
  maxCapacity: number;
  eligibilityNote: string;
  feeNote: string;
  routeApproved: boolean;
  authorityDisclaimer: string;
  trafficAdvisory: string;
  raceInstructions: string;
  kitCollectionInfo: string;
  emergencyInstructions: string;
}

export interface MembershipCategory {
  id: string;
  name: string;
  description: string;
  annualFeeNote: string;
  active: boolean;
}

export interface VerifiedStatsSettings {
  demonstrationNotice: string;
  foundedYear: string;
  lgasTarget: string;
  customMilestones: Array<{ label: string; value: string; sourceNote: string }>;
}

export interface SiteSettingsBundle {
  branding: BrandingSettings;
  organizationProfile: OrganizationProfile;
  objectives: StrategicObjective[];
  marathonConfig: MarathonConfig;
  membershipCategories: MembershipCategory[];
  verifiedStats: VerifiedStatsSettings;
}

export interface Programme {
  id: number;
  title: string;
  category: string;
  description: string;
  objectives: string;
  targetAudience: string;
  imageUrl: string;
  activities: string;
  eventDate: string;
  location: string;
  registrationLink: string;
  outcomes: string;
  status: string;
  featured: boolean;
}

export interface KpyfEvent {
  id: number;
  title: string;
  category: string;
  description: string;
  eventDate: string;
  timeRange: string;
  location: string;
  registrationEnabled: boolean;
  capacity: number;
  status: string;
}

export interface Opportunity {
  id: number;
  title: string;
  type: string;
  provider: string;
  deadline: string;
  location: string;
  description: string;
  eligibility: string;
  applyUrl: string;
  status: string;
}

export interface Mentor {
  id: number;
  fullName: string;
  roleTitle: string;
  organisation: string;
  expertise: string;
  bio: string;
  availability: string;
  status: string;
}

export interface InnovationIdea {
  id: number;
  authorName: string;
  authorEmail?: string;
  title: string;
  category: string;
  problemStatement: string;
  proposedSolution: string;
  lgaTarget: string;
  status: string;
  feedback: string;
  createdAt: string;
}

export interface NewsPost {
  id: number;
  title: string;
  slug: string;
  category: string;
  summary: string;
  content: string;
  imageUrl: string;
  authorName: string;
  publishedAt: string;
  status: string;
}

export interface Publication {
  id: number;
  title: string;
  docType: string;
  description: string;
  fileUrl: string;
  versionLabel: string;
  isOfficialApproved: boolean;
  publishedAt: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  album: string;
  caption: string;
  imageUrl: string;
  mediaType: string;
  videoUrl: string;
}

export interface ConfirmedSponsor {
  id: number;
  organisationName: string;
  sector: string;
  packageTier: string;
  websiteUrl: string;
  logoUrl: string;
}

export interface MarathonScheduleItem {
  id: number;
  sortOrder: number;
  phase: string;
  title: string;
  dateTimeLabel: string;
  location: string;
  description: string;
  status: string;
}

export interface MarathonRoutePoint {
  id: number;
  sortOrder: number;
  pointType: string;
  label: string;
  kmMark: string;
  description: string;
  xPercent: number;
  yPercent: number;
  approved: boolean;
}

export interface RaceResult {
  id: number;
  athleteId: number | null;
  bibNumber: string;
  athleteName: string;
  gender: string;
  ageCategory: string;
  finishTimeMs: number;
  finishTimeFormatted: string;
  overallRank: number;
  categoryRank: number;
  status: string;
  notes: string;
  verifiedBy: string;
}

export interface MemberRecord {
  id: number;
  memberCode: string;
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  stateOfOrigin: string;
  lga: string;
  address: string;
  educationLevel: string;
  occupation: string;
  skills: string;
  interests: string;
  category: string;
  photoDataUrl: string;
  status: string;
  reviewNote: string;
  renewalDueDate: string;
  createdAt: string;
}

export interface AthleteRecord {
  id: number;
  registrationCode: string;
  bibNumber: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  nationality: string;
  stateOfOrigin: string;
  countryOfResidence: string;
  phone: string;
  email: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  clubOrOrganisation: string;
  previousRaceExperience: string;
  medicalInfo: string;
  status: string;
  verifiedBy: string;
  createdAt: string;
}

export interface PublicBootstrapData {
  settings: SiteSettingsBundle;
  programmes: Programme[];
  events: KpyfEvent[];
  opportunities: Opportunity[];
  mentors: Mentor[];
  news: NewsPost[];
  publications: Publication[];
  gallery: GalleryItem[];
  confirmedSponsors: ConfirmedSponsor[];
  marathonSchedule: MarathonScheduleItem[];
  marathonRoutePoints: MarathonRoutePoint[];
  raceResults: RaceResult[];
  ideas: InnovationIdea[];
  liveCounts: {
    approvedMembers: number;
    totalMemberApplications: number;
    activeProgrammes: number;
    upcomingEvents: number;
    marathonRegistrations: number;
    verifiedAthletes: number;
    volunteerApplications: number;
    communityIdeas: number;
  };
}
