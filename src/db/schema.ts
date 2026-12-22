// src/db/schema.ts
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').default('').notNull(),
  role: text('role').default('member').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').notNull(),
  updatedBy: text('updated_by').default('system').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const programmes = pgTable('programmes', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  objectives: text('objectives').default('').notNull(),
  targetAudience: text('target_audience').default('Kwara Youth').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  activities: text('activities').default('').notNull(),
  eventDate: text('event_date').default('').notNull(),
  location: text('location').default('Ilorin, Kwara State').notNull(),
  registrationLink: text('registration_link').default('').notNull(),
  outcomes: text('outcomes').default('').notNull(),
  status: text('status').default('published').notNull(),
  featured: boolean('featured').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  eventDate: text('event_date').notNull(),
  timeRange: text('time_range').default('').notNull(),
  location: text('location').notNull(),
  registrationEnabled: boolean('registration_enabled').default(true).notNull(),
  capacity: integer('capacity').default(200).notNull(),
  status: text('status').default('upcoming').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const eventRegistrations = pgTable('event_registrations', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id')
    .references(() => events.id, { onDelete: 'cascade' })
    .notNull(),
  userUid: text('user_uid').default('').notNull(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  organisation: text('organisation').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const members = pgTable('members', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  memberCode: text('member_code').notNull().unique(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  dateOfBirth: text('date_of_birth').default('').notNull(),
  gender: text('gender').default('').notNull(),
  stateOfOrigin: text('state_of_origin').default('Kwara').notNull(),
  lga: text('lga').notNull(),
  address: text('address').default('').notNull(),
  educationLevel: text('education_level').default('').notNull(),
  occupation: text('occupation').default('').notNull(),
  skills: text('skills').default('').notNull(),
  interests: text('interests').default('').notNull(),
  category: text('category').notNull(),
  photoDataUrl: text('photo_data_url').default('').notNull(),
  privacyConsent: boolean('privacy_consent').default(false).notNull(),
  status: text('status').default('pending').notNull(),
  reviewNote: text('review_note').default('').notNull(),
  renewalDueDate: text('renewal_due_date').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const athletes = pgTable('athletes', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  registrationCode: text('registration_code').notNull().unique(),
  bibNumber: text('bib_number').default('').notNull(),
  fullName: text('full_name').notNull(),
  dateOfBirth: text('date_of_birth').notNull(),
  gender: text('gender').notNull(),
  nationality: text('nationality').default('Nigerian').notNull(),
  stateOfOrigin: text('state_of_origin').default('Kwara').notNull(),
  countryOfResidence: text('country_of_residence').default('Nigeria').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  emergencyContactName: text('emergency_contact_name').notNull(),
  emergencyContactPhone: text('emergency_contact_phone').notNull(),
  clubOrOrganisation: text('club_or_organisation').default('').notNull(),
  previousRaceExperience: text('previous_race_experience').default('').notNull(),
  medicalInfo: text('medical_info').default('').notNull(),
  consentAgreed: boolean('consent_agreed').default(false).notNull(),
  status: text('status').default('pending').notNull(),
  verifiedBy: text('verified_by').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const raceResults = pgTable('race_results', {
  id: serial('id').primaryKey(),
  athleteId: integer('athlete_id').references(() => athletes.id, { onDelete: 'set null' }),
  bibNumber: text('bib_number').notNull(),
  athleteName: text('athlete_name').notNull(),
  gender: text('gender').notNull(),
  ageCategory: text('age_category').default('Open').notNull(),
  finishTimeMs: integer('finish_time_ms').default(0).notNull(),
  finishTimeFormatted: text('finish_time_formatted').default('--:--:--').notNull(),
  overallRank: integer('overall_rank').default(0).notNull(),
  categoryRank: integer('category_rank').default(0).notNull(),
  status: text('status').default('provisional').notNull(),
  notes: text('notes').default('').notNull(),
  verifiedBy: text('verified_by').default('').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const marathonSchedule = pgTable('marathon_schedule', {
  id: serial('id').primaryKey(),
  sortOrder: integer('sort_order').default(1).notNull(),
  phase: text('phase').notNull(),
  title: text('title').notNull(),
  dateTimeLabel: text('date_time_label').notNull(),
  location: text('location').default('').notNull(),
  description: text('description').default('').notNull(),
  status: text('status').default('Scheduled').notNull(),
});

export const marathonRoutePoints = pgTable('marathon_route_points', {
  id: serial('id').primaryKey(),
  sortOrder: integer('sort_order').default(1).notNull(),
  pointType: text('point_type').notNull(),
  label: text('label').notNull(),
  kmMark: text('km_mark').default('').notNull(),
  description: text('description').default('').notNull(),
  xPercent: integer('x_percent').default(50).notNull(),
  yPercent: integer('y_percent').default(50).notNull(),
  approved: boolean('approved').default(false).notNull(),
});

export const volunteers = pgTable('volunteers', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  roleType: text('role_type').notNull(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  lga: text('lga').default('').notNull(),
  skills: text('skills').default('').notNull(),
  availability: text('availability').default('').notNull(),
  preferredRole: text('preferred_role').default('').notNull(),
  assignedTeam: text('assigned_team').default('').notNull(),
  status: text('status').default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sponsors = pgTable('sponsors', {
  id: serial('id').primaryKey(),
  organisationName: text('organisation_name').notNull(),
  contactPerson: text('contact_person').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  sector: text('sector').default('').notNull(),
  packageTier: text('package_tier').notNull(),
  contributionDetails: text('contribution_details').default('').notNull(),
  websiteUrl: text('website_url').default('').notNull(),
  logoUrl: text('logo_url').default('').notNull(),
  status: text('status').default('enquiry').notNull(),
  notes: text('notes').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  type: text('type').notNull(),
  provider: text('provider').notNull(),
  deadline: text('deadline').default('').notNull(),
  location: text('location').default('Kwara State / Remote').notNull(),
  description: text('description').notNull(),
  eligibility: text('eligibility').default('').notNull(),
  applyUrl: text('apply_url').default('').notNull(),
  status: text('status').default('open').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mentors = pgTable('mentors', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  fullName: text('full_name').notNull(),
  roleTitle: text('role_title').notNull(),
  organisation: text('organisation').notNull(),
  expertise: text('expertise').notNull(),
  bio: text('bio').default('').notNull(),
  availability: text('availability').default('Monthly Sessions').notNull(),
  status: text('status').default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mentorshipRequests = pgTable('mentorship_requests', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  menteeName: text('mentee_name').notNull(),
  menteeEmail: text('mentee_email').notNull(),
  areaOfInterest: text('area_of_interest').notNull(),
  goals: text('goals').notNull(),
  mentorId: integer('mentor_id').references(() => mentors.id, { onDelete: 'set null' }),
  status: text('status').default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const innovationIdeas = pgTable('innovation_ideas', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').default('').notNull(),
  authorName: text('author_name').notNull(),
  authorEmail: text('author_email').notNull(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  problemStatement: text('problem_statement').notNull(),
  proposedSolution: text('proposed_solution').notNull(),
  lgaTarget: text('lga_target').default('').notNull(),
  status: text('status').default('submitted').notNull(),
  feedback: text('feedback').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const newsPosts = pgTable('news_posts', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  slug: text('slug').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  imageUrl: text('image_url').default('').notNull(),
  authorName: text('author_name').default('KPYF Media Desk').notNull(),
  publishedAt: text('published_at').notNull(),
  status: text('status').default('published').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const publications = pgTable('publications', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  docType: text('doc_type').notNull(),
  description: text('description').notNull(),
  fileUrl: text('file_url').default('').notNull(),
  versionLabel: text('version_label').default('Draft').notNull(),
  isOfficialApproved: boolean('is_official_approved').default(false).notNull(),
  publishedAt: text('published_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const galleryItems = pgTable('gallery_items', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  album: text('album').notNull(),
  caption: text('caption').default('').notNull(),
  imageUrl: text('image_url').notNull(),
  mediaType: text('media_type').default('photo').notNull(),
  videoUrl: text('video_url').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  channel: text('channel').notNull(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').default('').notNull(),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').default('open').notNull(),
  adminResponse: text('admin_response').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const donations = pgTable('donations', {
  id: serial('id').primaryKey(),
  donorName: text('donor_name').notNull(),
  donorEmail: text('donor_email').notNull(),
  programmeTitle: text('programme_title').notNull(),
  amountNgn: integer('amount_ngn').default(0).notNull(),
  supportType: text('support_type').notNull(),
  referenceCode: text('reference_code').notNull().unique(),
  status: text('status').default('pledged').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').default('').notNull(),
  subscribedAt: timestamp('subscribed_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id').default('').notNull(),
  details: text('details').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailNotifications = pgTable('email_notifications', {
  id: serial('id').primaryKey(),
  recipientEmail: text('recipient_email').notNull(),
  recipientName: text('recipient_name').default('').notNull(),
  registrationType: text('registration_type').notNull(),
  triggerEvent: text('trigger_event').notNull(), // completed | incomplete_reminder | status_update | event_reminder | test
  referenceCode: text('reference_code').default('').notNull(),
  subject: text('subject').notNull(),
  bodyText: text('body_text').notNull(),
  bodyHtml: text('body_html').default('').notNull(),
  deliveryStatus: text('delivery_status').default('queued').notNull(), // sent | queued | failed
  deliveryMode: text('delivery_mode').default('not_configured').notNull(), // smtp | webhook | not_configured
  errorMessage: text('error_message').default('').notNull(),
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const registrationDrafts = pgTable('registration_drafts', {
  id: serial('id').primaryKey(),
  registrationType: text('registration_type').notNull(),
  email: text('email').notNull(),
  fullName: text('full_name').default('').notNull(),
  targetLabel: text('target_label').default('').notNull(),
  targetEventId: integer('target_event_id'),
  completionPct: integer('completion_pct').default(0).notNull(),
  missingFields: jsonb('missing_fields').default([]).notNull(),
  status: text('status').default('in_progress').notNull(), // in_progress | reminded | completed
  reminderCount: integer('reminder_count').default(0).notNull(),
  reminderSentAt: timestamp('reminder_sent_at'),
  lastActivityAt: timestamp('last_activity_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});
