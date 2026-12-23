// server.ts
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { count, desc, eq, asc, and, or } from 'drizzle-orm';
import { z } from 'zod';
import { db, pool, checkDbConnection, withDbRetry } from './src/db/index.ts';
import {
  athletes,
  auditLogs,
  donations,
  emailNotifications,
  enquiries,
  eventRegistrations,
  events,
  galleryItems,
  innovationIdeas,
  marathonRoutePoints,
  marathonSchedule,
  members,
  mentors,
  mentorshipRequests,
  newsPosts,
  newsletterSubscribers,
  opportunities,
  programmes,
  publications,
  raceResults,
  registrationDrafts,
  siteSettings,
  sponsors,
  users,
  volunteers,
} from './src/db/schema.ts';
import { ensureInitialSeedData } from './src/db/seed.ts';
import {
  ADMIN_ROLES,
  type AuthRequest,
  optionalAuth,
  requireAuth,
  requireRole,
} from './src/middleware/auth.ts';
import { recordAuditLog } from './src/lib/audit.ts';
import {
  getMailProviderStatus,
  type RegistrationNotificationType,
  retrySavedEmailNotification,
  sendAndRecordEmail,
} from './src/lib/mailer.ts';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

let seedPromise: Promise<void> | null = null;
async function ensureSeedOnce() {
  if (!seedPromise) {
    seedPromise = withDbRetry(() => ensureInitialSeedData(), 3).catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

const BOOTSTRAP_CACHE_TTL_MS = 15_000;
let cachedBootstrap: Record<string, unknown> | null = null;
let cachedBootstrapAt = 0;

function invalidateBootstrapCache() {
  cachedBootstrapAt = 0;
}

// Keep public bootstrap fresh automatically after any successful mutation
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    res.on('finish', () => {
      if (res.statusCode < 400) {
        invalidateBootstrapCache();
      }
    });
  }
  next();
});

function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function generateCode(prefix: string): string {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${randomPart}`;
}

const DRAFT_REMINDER_COOLDOWN_MS = 10 * 60 * 1000;

const REG_TYPE_LABELS: Record<string, string> = {
  membership: 'KPYF Membership Registration',
  athlete: 'Harmony Marathon 2027 Athlete Registration',
  event: 'KPYF Event Registration',
  volunteer: 'Volunteer & Technical Official Application',
  sponsor: 'Partnership / Sponsorship Enquiry',
  mentor: 'Mentor Application',
  mentorship_request: 'Mentorship Request',
  idea: 'Innovation Idea Submission',
};

async function markDraftsCompleted(
  registrationType: RegistrationNotificationType,
  email: string
) {
  try {
    await db
      .update(registrationDrafts)
      .set({ status: 'completed', completionPct: 100, updatedAt: new Date() })
      .where(
        and(
          eq(registrationDrafts.registrationType, registrationType),
          eq(registrationDrafts.email, email.trim().toLowerCase()),
          or(
            eq(registrationDrafts.status, 'in_progress'),
            eq(registrationDrafts.status, 'reminded')
          )
        )
      );
  } catch (err) {
    console.error('Failed marking draft completed:', err);
  }
}

// Health check (verifies live Cloud SQL connection)
app.get('/api/health', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    await checkDbConnection();
    res.json({ ok: true, service: 'kpyf-platform', db: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error);
    res.status(503).json({
      ok: false,
      service: 'kpyf-platform',
      db: 'unavailable',
      error: error instanceof Error ? error.message : 'Database connection error',
    });
  }
});

// Authenticated user session + linked member/athlete profiles
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeedOnce();
    const dbUser = req.dbUser!;
    const emailLower = dbUser.email.toLowerCase();

    const memberRows = await db
      .select()
      .from(members)
      .where(or(eq(members.userUid, dbUser.uid), eq(members.email, emailLower)))
      .orderBy(desc(members.createdAt))
      .limit(1);

    const athleteRows = await db
      .select()
      .from(athletes)
      .where(or(eq(athletes.userUid, dbUser.uid), eq(athletes.email, emailLower)))
      .orderBy(desc(athletes.createdAt))
      .limit(1);

    const eventRegs = await db
      .select({
        id: eventRegistrations.id,
        eventId: eventRegistrations.eventId,
        createdAt: eventRegistrations.createdAt,
        eventTitle: events.title,
        eventDate: events.eventDate,
        location: events.location,
      })
      .from(eventRegistrations)
      .innerJoin(events, eq(eventRegistrations.eventId, events.id))
      .where(
        or(
          eq(eventRegistrations.userUid, dbUser.uid),
          eq(eventRegistrations.email, emailLower)
        )
      )
      .orderBy(desc(eventRegistrations.createdAt));

    const volunteerRows = await db
      .select()
      .from(volunteers)
      .where(or(eq(volunteers.userUid, dbUser.uid), eq(volunteers.email, emailLower)))
      .orderBy(desc(volunteers.createdAt));

    let athleteResult = null;
    if (athleteRows[0]) {
      const resultRows = await db
        .select()
        .from(raceResults)
        .where(
          and(
            eq(raceResults.athleteId, athleteRows[0].id),
            eq(raceResults.status, 'verified')
          )
        )
        .limit(1);
      athleteResult = resultRows[0] || null;
    }

    const myNotifications = await db
      .select({
        id: emailNotifications.id,
        registrationType: emailNotifications.registrationType,
        triggerEvent: emailNotifications.triggerEvent,
        referenceCode: emailNotifications.referenceCode,
        subject: emailNotifications.subject,
        bodyText: emailNotifications.bodyText,
        deliveryStatus: emailNotifications.deliveryStatus,
        deliveryMode: emailNotifications.deliveryMode,
        createdAt: emailNotifications.createdAt,
        sentAt: emailNotifications.sentAt,
      })
      .from(emailNotifications)
      .where(eq(emailNotifications.recipientEmail, emailLower))
      .orderBy(desc(emailNotifications.createdAt))
      .limit(25);

    res.json({
      user: dbUser,
      isAdmin: ADMIN_ROLES.includes(dbUser.role as (typeof ADMIN_ROLES)[number]),
      memberProfile: memberRows[0] || null,
      athleteProfile: athleteRows[0] || null,
      athleteResult,
      eventRegistrations: eventRegs,
      volunteerApplications: volunteerRows,
      notifications: myNotifications,
    });
  } catch (error) {
    console.error('Failed to load user profile:', error);
    res.status(500).json({ error: 'Unable to load account profile.' });
  }
});

async function buildPublicBootstrapPayload() {
  return withDbRetry(async () => {
    await ensureSeedOnce();

    // Batch 1: Core settings & public content (keeps pool pressure low during cold starts)
    const [
      settingsRows,
      publishedProgrammes,
      publicEvents,
      openOpportunities,
      approvedMentors,
      publishedNews,
      publicPublications,
      publicGallery,
    ] = await Promise.all([
      db.select().from(siteSettings),
      db
        .select()
        .from(programmes)
        .where(eq(programmes.status, 'published'))
        .orderBy(desc(programmes.featured), desc(programmes.createdAt)),
      db.select().from(events).orderBy(asc(events.eventDate)),
      db.select().from(opportunities).orderBy(desc(opportunities.createdAt)),
      db.select().from(mentors).where(eq(mentors.status, 'approved')).orderBy(desc(mentors.createdAt)),
      db
        .select()
        .from(newsPosts)
        .where(eq(newsPosts.status, 'published'))
        .orderBy(desc(newsPosts.publishedAt)),
      db.select().from(publications).orderBy(desc(publications.publishedAt)),
      db.select().from(galleryItems).orderBy(desc(galleryItems.createdAt)),
    ]);

    // Batch 2: Marathon, community ideas, confirmed sponsors & live counts
    const [
      confirmedSponsors,
      scheduleRows,
      routeRows,
      verifiedResults,
      publicIdeas,
      memberApprovedCount,
      memberTotalCount,
      athleteTotalCount,
      athleteVerifiedCount,
      volunteerTotalCount,
      ideaTotalCount,
    ] = await Promise.all([
      db
        .select({
          id: sponsors.id,
          organisationName: sponsors.organisationName,
          sector: sponsors.sector,
          packageTier: sponsors.packageTier,
          websiteUrl: sponsors.websiteUrl,
          logoUrl: sponsors.logoUrl,
        })
        .from(sponsors)
        .where(eq(sponsors.status, 'confirmed')),
      db.select().from(marathonSchedule).orderBy(asc(marathonSchedule.sortOrder)),
      db.select().from(marathonRoutePoints).orderBy(asc(marathonRoutePoints.sortOrder)),
      db
        .select()
        .from(raceResults)
        .where(eq(raceResults.status, 'verified'))
        .orderBy(asc(raceResults.overallRank), asc(raceResults.finishTimeMs)),
      db
        .select({
          id: innovationIdeas.id,
          authorName: innovationIdeas.authorName,
          title: innovationIdeas.title,
          category: innovationIdeas.category,
          problemStatement: innovationIdeas.problemStatement,
          proposedSolution: innovationIdeas.proposedSolution,
          lgaTarget: innovationIdeas.lgaTarget,
          status: innovationIdeas.status,
          feedback: innovationIdeas.feedback,
          createdAt: innovationIdeas.createdAt,
        })
        .from(innovationIdeas)
        .orderBy(desc(innovationIdeas.createdAt))
        .limit(24),
      db.select({ value: count() }).from(members).where(eq(members.status, 'approved')),
      db.select({ value: count() }).from(members),
      db.select({ value: count() }).from(athletes),
      db.select({ value: count() }).from(athletes).where(eq(athletes.status, 'verified')),
      db.select({ value: count() }).from(volunteers),
      db.select({ value: count() }).from(innovationIdeas),
    ]);

    const settings: Record<string, unknown> = {};
    for (const row of settingsRows) {
      settings[row.key] = row.value;
    }

    const marathonCfg = (settings.marathonConfig as Record<string, unknown>) || {};
    const routeApproved = Boolean(marathonCfg.routeApproved);
    const visibleRoutePoints = routeApproved
      ? routeRows.filter((p) => p.approved)
      : routeRows.filter((p) => p.pointType === 'start' || p.pointType === 'finish');

    return {
      settings,
      programmes: publishedProgrammes,
      events: publicEvents,
      opportunities: openOpportunities,
      mentors: approvedMentors,
      news: publishedNews,
      publications: publicPublications,
      gallery: publicGallery,
      confirmedSponsors,
      marathonSchedule: scheduleRows,
      marathonRoutePoints: visibleRoutePoints,
      raceResults: verifiedResults,
      ideas: publicIdeas,
      liveCounts: {
        approvedMembers: Number(memberApprovedCount[0]?.value ?? 0),
        totalMemberApplications: Number(memberTotalCount[0]?.value ?? 0),
        activeProgrammes: publishedProgrammes.length,
        upcomingEvents: publicEvents.filter((e) => e.status === 'upcoming').length,
        marathonRegistrations: Number(athleteTotalCount[0]?.value ?? 0),
        verifiedAthletes: Number(athleteVerifiedCount[0]?.value ?? 0),
        volunteerApplications: Number(volunteerTotalCount[0]?.value ?? 0),
        communityIdeas: Number(ideaTotalCount[0]?.value ?? 0),
      },
    };
  }, 3);
}

// Public bootstrap data (never leaks PII, unverified results, or unconfirmed sponsors)
app.get('/api/public/bootstrap', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const now = Date.now();
  if (cachedBootstrap && now - cachedBootstrapAt < BOOTSTRAP_CACHE_TTL_MS) {
    res.setHeader('X-Data-Cache', 'hit');
    return res.json(cachedBootstrap);
  }
  try {
    const payload = await buildPublicBootstrapPayload();
    cachedBootstrap = payload;
    cachedBootstrapAt = Date.now();
    res.setHeader('X-Data-Cache', 'miss');
    res.json(payload);
  } catch (error) {
    console.error('Bootstrap fetch failed:', error);
    if (cachedBootstrap) {
      res.setHeader('X-Data-Cache', 'stale-fallback');
      return res.json(cachedBootstrap);
    }
    const detail = error instanceof Error ? error.message : 'Database connection error';
    res.status(503).json({
      error: 'Unable to load live platform data right now.',
      detail,
    });
  }
});

// Membership Registration
const memberApplySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(30),
  dateOfBirth: z.string().trim().max(20).optional().default(''),
  gender: z.string().trim().max(30).optional().default(''),
  stateOfOrigin: z.string().trim().min(2).max(60),
  lga: z.string().trim().min(2).max(80),
  address: z.string().trim().max(240).optional().default(''),
  educationLevel: z.string().trim().max(100).optional().default(''),
  occupation: z.string().trim().max(100).optional().default(''),
  skills: z.string().trim().max(300).optional().default(''),
  interests: z.string().trim().max(300).optional().default(''),
  category: z.string().trim().min(2).max(100),
  photoDataUrl: z.string().max(1500000).optional().default(''),
  privacyConsent: z.literal(true),
  websiteHoneypot: z.string().max(0).optional().default(''),
});

app.post('/api/members/apply', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = memberApplySchema.safeParse(req.body);
    if (!parsed.success) {
      const labels: Record<string, string> = {
        fullName: 'Full Name (at least 2 characters)',
        email: 'valid Email Address',
        phone: 'Phone Number (at least 7 digits)',
        stateOfOrigin: 'State of Origin',
        lga: 'Local Government Area (LGA)',
        category: 'Membership Category',
        privacyConsent: 'Privacy Consent checkbox',
        photoDataUrl: 'Profile Photo (under 1 MB)',
      };
      const issues = parsed.error.issues
        .map((i) => labels[String(i.path[0] || '')] || String(i.path[0] || 'required field'))
        .filter((v, idx, arr) => arr.indexOf(v) === idx);
      return res.status(400).json({
        error: `Please complete or correct: ${issues.join(', ')}.`,
      });
    }
    const data = parsed.data;
    const emailLower = data.email.toLowerCase();

    if (
      data.photoDataUrl &&
      !/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data.photoDataUrl)
    ) {
      return res.status(400).json({ error: 'Invalid profile photo format. Use JPG, PNG, or WebP.' });
    }

    const existing = await db
      .select({ id: members.id })
      .from(members)
      .where(eq(members.email, emailLower))
      .limit(1);
    if (existing.length > 0) {
      return res.status(409).json({
        error: 'A membership record with this email address already exists. Sign in with Google to view your status.',
      });
    }

    const memberCode = generateCode('KPYF-2027');
    const inserted = await db
      .insert(members)
      .values({
        userUid: req.dbUser?.uid || '',
        memberCode,
        fullName: data.fullName,
        email: emailLower,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        stateOfOrigin: data.stateOfOrigin,
        lga: data.lga,
        address: data.address,
        educationLevel: data.educationLevel,
        occupation: data.occupation,
        skills: data.skills,
        interests: data.interests,
        category: data.category,
        photoDataUrl: data.photoDataUrl,
        privacyConsent: true,
        status: 'pending',
        renewalDueDate: '2027-12-31',
      })
      .returning();

    await markDraftsCompleted('membership', emailLower);
    const notify = await sendAndRecordEmail({
      recipientEmail: emailLower,
      recipientName: data.fullName,
      registrationType: 'membership',
      triggerEvent: 'completed',
      referenceCode: memberCode,
      subject: `KPYF Membership Registration Completed (${memberCode})`,
      headline: 'Your KPYF Membership Application Has Been Received',
      introText:
        'Thank you for completing your Kwara Progressive Youth Forum membership registration. Our Membership Officer will review your details and notify you once verified.',
      details: [
        { label: 'Member Reference Code', value: memberCode },
        { label: 'Membership Category', value: data.category },
        { label: 'LGA / State', value: `${data.lga}, ${data.stateOfOrigin}` },
        { label: 'Current Status', value: 'Pending Review' },
      ],
      ctaLabel: 'Open Member Dashboard & Digital ID',
      ctaPath: '/?page=membership&tab=portal',
      brandVariant: 'kpyf',
    });

    res.status(201).json({
      member: inserted[0],
      notificationStatus: notify,
    });
  } catch (error) {
    console.error('Membership application error:', error);
    res.status(500).json({ error: 'Unable to submit membership application.' });
  }
});

// Self-service Member Profile & Digital ID Update (authenticated member only)
const memberUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  dateOfBirth: z.string().trim().max(20).optional().default(''),
  gender: z.string().trim().max(30).optional().default(''),
  stateOfOrigin: z.string().trim().min(2).max(60),
  lga: z.string().trim().min(2).max(80),
  address: z.string().trim().max(240).optional().default(''),
  educationLevel: z.string().trim().max(100).optional().default(''),
  occupation: z.string().trim().max(100).optional().default(''),
  skills: z.string().trim().max(300).optional().default(''),
  interests: z.string().trim().max(300).optional().default(''),
  category: z.string().trim().min(2).max(100),
  photoDataUrl: z.string().max(1500000).optional(),
});

app.put('/api/members/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = memberUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please check your required membership fields (name, phone, state, LGA, and category).',
      });
    }

    const dbUser = req.dbUser!;
    const emailLower = dbUser.email.toLowerCase();
    const existingRows = await db
      .select()
      .from(members)
      .where(or(eq(members.userUid, dbUser.uid), eq(members.email, emailLower)))
      .orderBy(desc(members.createdAt))
      .limit(1);

    if (existingRows.length === 0) {
      return res.status(404).json({
        error: 'No membership record found for your account. Please submit the Online Application first.',
      });
    }

    const existing = existingRows[0];
    const data = parsed.data;

    let nextPhoto = existing.photoDataUrl;
    if (typeof data.photoDataUrl === 'string') {
      if (data.photoDataUrl === '') {
        nextPhoto = '';
      } else if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data.photoDataUrl)) {
        nextPhoto = data.photoDataUrl;
      } else {
        return res.status(400).json({ error: 'Invalid profile photo format. Use JPG, PNG, or WebP.' });
      }
    }

    const updated = await db
      .update(members)
      .set({
        userUid: existing.userUid || dbUser.uid,
        fullName: data.fullName,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        stateOfOrigin: data.stateOfOrigin,
        lga: data.lga,
        address: data.address,
        educationLevel: data.educationLevel,
        occupation: data.occupation,
        skills: data.skills,
        interests: data.interests,
        category: data.category,
        photoDataUrl: nextPhoto,
        updatedAt: new Date(),
      })
      .where(eq(members.id, existing.id))
      .returning();

    const notify = await sendAndRecordEmail({
      recipientEmail: existing.email,
      recipientName: data.fullName,
      registrationType: 'membership',
      triggerEvent: 'status_update',
      referenceCode: existing.memberCode,
      subject: `KPYF Membership Profile Updated (${existing.memberCode})`,
      headline: 'Your Membership Profile & Digital ID Have Been Updated',
      introText:
        'Your updated details are now saved and reflected on your KPYF Digital Membership ID card. You can download or print your updated card anytime from the Member Dashboard.',
      details: [
        { label: 'Member Code', value: existing.memberCode },
        { label: 'Full Name', value: data.fullName },
        { label: 'Membership Category', value: data.category },
        { label: 'LGA / State', value: `${data.lga}, ${data.stateOfOrigin}` },
        { label: 'Status', value: existing.status.toUpperCase() },
      ],
      ctaLabel: 'View & Print Digital ID Card',
      ctaPath: '/?page=membership&tab=portal',
      brandVariant: 'kpyf',
    });

    await recordAuditLog({
      actorUid: dbUser.uid,
      actorEmail: dbUser.email,
      actorRole: dbUser.role,
      action: 'UPDATE_OWN_MEMBER_PROFILE',
      targetType: 'members',
      targetId: String(existing.id),
      details: `memberCode=${existing.memberCode}`,
    });

    res.json({
      member: updated[0],
      notificationStatus: notify,
    });
  } catch (error) {
    console.error('Self-service member update error:', error);
    res.status(500).json({ error: 'Unable to update your membership profile right now.' });
  }
});

// Public non-PII Member ID verification lookup (for printed/digital ID cards)
app.get('/api/members/verify/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!code || code.length > 40 || !/^[A-Z0-9-]+$/.test(code)) {
      return res.status(400).json({ error: 'Invalid member code format.' });
    }
    const rows = await db
      .select({
        memberCode: members.memberCode,
        fullName: members.fullName,
        category: members.category,
        lga: members.lga,
        stateOfOrigin: members.stateOfOrigin,
        status: members.status,
        renewalDueDate: members.renewalDueDate,
      })
      .from(members)
      .where(eq(members.memberCode, code))
      .limit(1);

    if (rows.length === 0) {
      return res.status(404).json({ valid: false, error: 'Member ID not found in registry.' });
    }
    const row = rows[0];
    res.json({
      valid: row.status === 'approved',
      member: row,
    });
  } catch (error) {
    console.error('Member ID verify error:', error);
    res.status(500).json({ error: 'Unable to verify member ID.' });
  }
});

// Harmony Marathon 2027 Athlete Registration
const athleteRegisterSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  dateOfBirth: z.string().trim().min(4).max(20),
  gender: z.enum(['Male', 'Female']),
  nationality: z.string().trim().min(2).max(80),
  stateOfOrigin: z.string().trim().min(2).max(80),
  countryOfResidence: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(30),
  email: z.string().trim().email().max(160),
  emergencyContactName: z.string().trim().min(2).max(120),
  emergencyContactPhone: z.string().trim().min(7).max(30),
  clubOrOrganisation: z.string().trim().max(120).optional().default(''),
  previousRaceExperience: z.string().trim().max(300).optional().default(''),
  medicalInfo: z.string().trim().max(400).optional().default(''),
  consentAgreed: z.literal(true),
  websiteHoneypot: z.string().max(0).optional().default(''),
});

app.post('/api/athletes/register', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeedOnce();
    const cfgRows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'marathonConfig'))
      .limit(1);
    const cfg = (cfgRows[0]?.value as Record<string, unknown>) || {};

    if (cfg.registrationOpen === false) {
      return res.status(403).json({
        error: 'Athlete registration is currently closed by the Harmony Marathon Organising Committee.',
      });
    }

    const totalAthletesResult = await db.select({ value: count() }).from(athletes);
    const totalCount = Number(totalAthletesResult[0]?.value ?? 0);
    const maxCapacity = Number(cfg.maxCapacity ?? 2000);
    if (totalCount >= maxCapacity) {
      return res.status(409).json({
        error: `Registration capacity (${maxCapacity} athletes) has been reached.`,
      });
    }

    const parsed = athleteRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please complete all required athlete registration fields and accept the participation terms.',
      });
    }
    const data = parsed.data;
    const emailLower = data.email.toLowerCase();

    const duplicate = await db
      .select({ id: athletes.id, registrationCode: athletes.registrationCode })
      .from(athletes)
      .where(
        or(
          eq(athletes.email, emailLower),
          and(eq(athletes.fullName, data.fullName), eq(athletes.dateOfBirth, data.dateOfBirth))
        )
      )
      .limit(1);

    if (duplicate.length > 0) {
      return res.status(409).json({
        error: `Duplicate registration prevented: An entry already exists (${duplicate[0].registrationCode}). Sign in with Google to view your Athlete Dashboard.`,
      });
    }

    const registrationCode = generateCode('HM27');
    const inserted = await db
      .insert(athletes)
      .values({
        userUid: req.dbUser?.uid || '',
        registrationCode,
        fullName: data.fullName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        nationality: data.nationality,
        stateOfOrigin: data.stateOfOrigin,
        countryOfResidence: data.countryOfResidence,
        phone: data.phone,
        email: emailLower,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        clubOrOrganisation: data.clubOrOrganisation,
        previousRaceExperience: data.previousRaceExperience,
        medicalInfo: data.medicalInfo,
        consentAgreed: true,
        status: 'pending',
      })
      .returning();

    await markDraftsCompleted('athlete', emailLower);
    const notify = await sendAndRecordEmail({
      recipientEmail: emailLower,
      recipientName: data.fullName,
      registrationType: 'athlete',
      triggerEvent: 'completed',
      referenceCode: registrationCode,
      subject: `Harmony Marathon 2027 Registration Completed (${registrationCode})`,
      headline: 'Your Athlete Entry Is Confirmed Pending Verification',
      introText:
        'Thank you for registering for Harmony Marathon 2027 (21 KM Half-Marathon celebrating Kwara State at 60). Keep your registration code safe for verification and bib allocation notices.',
      details: [
        { label: 'Registration Code', value: registrationCode },
        { label: 'Category', value: `${data.gender} · 21 KM Half-Marathon` },
        { label: 'State / Country', value: `${data.stateOfOrigin}, ${data.countryOfResidence}` },
        { label: 'Verification Status', value: 'Pending Verification' },
      ],
      ctaLabel: 'Open Athlete Dashboard',
      ctaPath: '/',
      brandVariant: 'marathon',
    });

    res.status(201).json({
      athlete: inserted[0],
      notificationStatus: notify,
    });
  } catch (error) {
    console.error('Athlete registration error:', error);
    res.status(500).json({ error: 'Unable to submit athlete registration.' });
  }
});

// Event registration
const eventRegisterSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(30),
  organisation: z.string().trim().max(120).optional().default(''),
});

app.post('/api/events/:id/register', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({ error: 'Invalid event identifier.' });
    }
    const parsed = eventRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide valid name, email, and phone details.' });
    }
    const eventRow = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    if (eventRow.length === 0 || !eventRow[0].registrationEnabled) {
      return res.status(404).json({ error: 'Event not found or registration is closed.' });
    }

    const emailLower = parsed.data.email.toLowerCase();
    const existing = await db
      .select({ id: eventRegistrations.id })
      .from(eventRegistrations)
      .where(
        and(eq(eventRegistrations.eventId, eventId), eq(eventRegistrations.email, emailLower))
      )
      .limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'You are already registered for this event.' });
    }

    const inserted = await db
      .insert(eventRegistrations)
      .values({
        eventId,
        userUid: req.dbUser?.uid || '',
        fullName: parsed.data.fullName,
        email: emailLower,
        phone: parsed.data.phone,
        organisation: parsed.data.organisation,
      })
      .returning();

    await markDraftsCompleted('event', emailLower);
    const notify = await sendAndRecordEmail({
      recipientEmail: emailLower,
      recipientName: parsed.data.fullName,
      registrationType: 'event',
      triggerEvent: 'completed',
      referenceCode: `EVT-${eventId}-${inserted[0].id}`,
      subject: `Event Registration Confirmed: ${eventRow[0].title}`,
      headline: `You Are Registered for ${eventRow[0].title}`,
      introText:
        'We have recorded your attendance registration. We will send updates and reminders ahead of the event date.',
      details: [
        { label: 'Event', value: eventRow[0].title },
        { label: 'Date', value: eventRow[0].eventDate },
        { label: 'Time', value: eventRow[0].timeRange || 'See event notice' },
        { label: 'Location', value: eventRow[0].location },
      ],
      brandVariant: 'kpyf',
    });

    res.status(201).json({ registration: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Event registration failed:', error);
    res.status(500).json({ error: 'Unable to complete event registration.' });
  }
});

// Volunteer / Officials Application
const volunteerApplySchema = z.object({
  roleType: z.enum([
    'Volunteer',
    'Medical Personnel',
    'Technical Official',
    'Route Marshal',
    'Media Personnel',
    'Event Support Team',
    'Community Support Group',
  ]),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(30),
  lga: z.string().trim().max(80).optional().default(''),
  skills: z.string().trim().min(2).max(400),
  availability: z.string().trim().min(2).max(200),
  preferredRole: z.string().trim().max(160).optional().default(''),
});

app.post('/api/volunteers/apply', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = volunteerApplySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required volunteer fields.' });
    }
    const data = parsed.data;
    const inserted = await db
      .insert(volunteers)
      .values({
        userUid: req.dbUser?.uid || '',
        roleType: data.roleType,
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        lga: data.lga,
        skills: data.skills,
        availability: data.availability,
        preferredRole: data.preferredRole,
        status: 'pending',
      })
      .returning();

    const volEmail = data.email.toLowerCase();
    await markDraftsCompleted('volunteer', volEmail);
    const notify = await sendAndRecordEmail({
      recipientEmail: volEmail,
      recipientName: data.fullName,
      registrationType: 'volunteer',
      triggerEvent: 'completed',
      referenceCode: `VOL-${inserted[0].id}`,
      subject: `Volunteer Application Received — ${data.roleType}`,
      headline: 'Thank You for Applying as a Volunteer / Official',
      introText:
        'Your Harmony Marathon 2027 volunteer or technical official application has been logged. Our coordinator will notify you once team assignments are confirmed.',
      details: [
        { label: 'Role Category', value: data.roleType },
        { label: 'Availability', value: data.availability },
        { label: 'Preferred Team', value: data.preferredRole || 'To be assigned' },
        { label: 'Status', value: 'Pending Review' },
      ],
      brandVariant: 'marathon',
    });

    res.status(201).json({ volunteer: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Volunteer application failed:', error);
    res.status(500).json({ error: 'Unable to submit volunteer application.' });
  }
});

// Sponsorship & Partnership Enquiry
const sponsorEnquirySchema = z.object({
  organisationName: z.string().trim().min(2).max(150),
  contactPerson: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(30),
  sector: z.string().trim().max(100).optional().default(''),
  packageTier: z.enum([
    'Diamond Jubilee Title',
    'Emerald Gold',
    'Unity Silver',
    'Community Supporter',
    'In-Kind / CSR',
  ]),
  contributionDetails: z.string().trim().min(5).max(800),
  websiteUrl: z.string().trim().max(240).optional().default(''),
});

app.post('/api/sponsors/enquire', async (req, res) => {
  try {
    const parsed = sponsorEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please fill out all required sponsorship enquiry fields.' });
    }
    const data = parsed.data;
    if (data.websiteUrl && !/^https?:\/\//i.test(data.websiteUrl)) {
      return res.status(400).json({ error: 'Website URL must start with http:// or https://.' });
    }

    const inserted = await db
      .insert(sponsors)
      .values({
        organisationName: data.organisationName,
        contactPerson: data.contactPerson,
        email: data.email.toLowerCase(),
        phone: data.phone,
        sector: data.sector,
        packageTier: data.packageTier,
        contributionDetails: data.contributionDetails,
        websiteUrl: data.websiteUrl,
        status: 'enquiry',
      })
      .returning();

    const spEmail = data.email.toLowerCase();
    await markDraftsCompleted('sponsor', spEmail);
    const notify = await sendAndRecordEmail({
      recipientEmail: spEmail,
      recipientName: data.contactPerson,
      registrationType: 'sponsor',
      triggerEvent: 'completed',
      referenceCode: `SPN-${inserted[0].id}`,
      subject: `Partnership Enquiry Received — ${data.organisationName}`,
      headline: 'Thank You for Reaching Out to Partner With KPYF',
      introText:
        'Our Sponsorship & Institutional Relations Desk has received your enquiry and will follow up directly with partnership documentation.',
      details: [
        { label: 'Organisation', value: data.organisationName },
        { label: 'Package Interest', value: data.packageTier },
        { label: 'Status', value: 'Logged for Review' },
      ],
      brandVariant: 'kpyf',
    });

    res.status(201).json({ enquiry: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Sponsorship enquiry failed:', error);
    res.status(500).json({ error: 'Unable to submit sponsorship enquiry.' });
  }
});

// Mentors & Mentorship Requests
const mentorApplySchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  roleTitle: z.string().trim().min(2).max(120),
  organisation: z.string().trim().min(2).max(140),
  expertise: z.string().trim().min(2).max(200),
  bio: z.string().trim().min(10).max(600),
  availability: z.string().trim().max(120).optional().default('Monthly Sessions'),
});

app.post('/api/mentors/apply', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = mentorApplySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required mentor profile fields.' });
    }
    const inserted = await db
      .insert(mentors)
      .values({
        userUid: req.dbUser?.uid || '',
        ...parsed.data,
        status: 'pending',
      })
      .returning();
    res.status(201).json({ mentor: inserted[0] });
  } catch (error) {
    console.error('Mentor application error:', error);
    res.status(500).json({ error: 'Unable to submit mentor profile.' });
  }
});

const mentorshipRequestSchema = z.object({
  menteeName: z.string().trim().min(2).max(120),
  menteeEmail: z.string().trim().email().max(160),
  areaOfInterest: z.string().trim().min(2).max(160),
  goals: z.string().trim().min(10).max(600),
  mentorId: z.number().int().positive().nullable().optional(),
});

app.post('/api/mentorship/request', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = mentorshipRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please fill in your mentorship interest details.' });
    }
    const inserted = await db
      .insert(mentorshipRequests)
      .values({
        userUid: req.dbUser?.uid || '',
        menteeName: parsed.data.menteeName,
        menteeEmail: parsed.data.menteeEmail.toLowerCase(),
        areaOfInterest: parsed.data.areaOfInterest,
        goals: parsed.data.goals,
        mentorId: parsed.data.mentorId ?? null,
        status: 'pending',
      })
      .returning();
    const menteeEmail = parsed.data.menteeEmail.toLowerCase();
    await markDraftsCompleted('mentorship_request', menteeEmail);
    const notify = await sendAndRecordEmail({
      recipientEmail: menteeEmail,
      recipientName: parsed.data.menteeName,
      registrationType: 'mentorship_request',
      triggerEvent: 'completed',
      referenceCode: `MNT-${inserted[0].id}`,
      subject: 'KPYF Mentorship Request Received',
      headline: 'Your Mentorship Interest Has Been Logged',
      introText:
        'A KPYF Programme Coordinator will review your goals and match you with an approved mentor.',
      details: [
        { label: 'Area of Interest', value: parsed.data.areaOfInterest },
        { label: 'Status', value: 'Pending Match' },
      ],
      brandVariant: 'kpyf',
    });
    res.status(201).json({ request: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Mentorship request error:', error);
    res.status(500).json({ error: 'Unable to submit mentorship request.' });
  }
});

// Youth Innovation & Ideas Hub
const ideaSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  authorEmail: z.string().trim().email().max(160),
  title: z.string().trim().min(4).max(160),
  category: z.string().trim().min(2).max(80),
  problemStatement: z.string().trim().min(10).max(800),
  proposedSolution: z.string().trim().min(10).max(1200),
  lgaTarget: z.string().trim().max(80).optional().default(''),
});

app.post('/api/ideas', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = ideaSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all fields in your innovation proposal.' });
    }
    const inserted = await db
      .insert(innovationIdeas)
      .values({
        userUid: req.dbUser?.uid || '',
        authorName: parsed.data.authorName,
        authorEmail: parsed.data.authorEmail.toLowerCase(),
        title: parsed.data.title,
        category: parsed.data.category,
        problemStatement: parsed.data.problemStatement,
        proposedSolution: parsed.data.proposedSolution,
        lgaTarget: parsed.data.lgaTarget,
        status: 'submitted',
      })
      .returning();
    const ideaEmail = parsed.data.authorEmail.toLowerCase();
    await markDraftsCompleted('idea', ideaEmail);
    const notify = await sendAndRecordEmail({
      recipientEmail: ideaEmail,
      recipientName: parsed.data.authorName,
      registrationType: 'idea',
      triggerEvent: 'completed',
      referenceCode: `IDEA-${inserted[0].id}`,
      subject: `Innovation Idea Published: ${parsed.data.title}`,
      headline: 'Your Proposal Is Live in the Ideas Hub',
      introText:
        'Thank you for contributing a community solution. Our committee will review your submission and post feedback.',
      details: [
        { label: 'Title', value: parsed.data.title },
        { label: 'Category', value: parsed.data.category },
        { label: 'Target LGA', value: parsed.data.lgaTarget || 'Kwara State' },
      ],
      brandVariant: 'kpyf',
    });
    res.status(201).json({ idea: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Idea submission failed:', error);
    res.status(500).json({ error: 'Unable to submit innovation idea.' });
  }
});

// Contact, Feedback & Grievance Channel
const enquirySchema = z.object({
  channel: z.enum(['Contact', 'Feedback', 'Grievance', 'Suggestion']),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional().default(''),
  subject: z.string().trim().min(3).max(180),
  message: z.string().trim().min(10).max(1500),
});

app.post('/api/enquiries', async (req, res) => {
  try {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please provide valid contact details and message.' });
    }
    const inserted = await db
      .insert(enquiries)
      .values({
        ...parsed.data,
        email: parsed.data.email.toLowerCase(),
        status: 'open',
      })
      .returning();
    const notify = await sendAndRecordEmail({
      recipientEmail: parsed.data.email.toLowerCase(),
      recipientName: parsed.data.fullName,
      registrationType: 'enquiry',
      triggerEvent: 'completed',
      referenceCode: `ENQ-${inserted[0].id}`,
      subject: `KPYF Secretariat Received Your ${parsed.data.channel}: ${parsed.data.subject}`,
      headline: 'We Have Logged Your Submission',
      introText:
        'Thank you for contacting the KPYF Secretariat. Our team will review your message and follow up once resolved.',
      details: [
        { label: 'Channel', value: parsed.data.channel },
        { label: 'Subject', value: parsed.data.subject },
        { label: 'Reference', value: `ENQ-${inserted[0].id}` },
      ],
      brandVariant: 'kpyf',
    });
    res.status(201).json({ enquiry: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Enquiry creation error:', error);
    res.status(500).json({ error: 'Unable to submit message.' });
  }
});

// Donations & Programme Support Pledges
const donationSchema = z.object({
  donorName: z.string().trim().min(2).max(120),
  donorEmail: z.string().trim().email().max(160),
  programmeTitle: z.string().trim().min(2).max(180),
  amountNgn: z.number().int().min(0).max(500000000),
  supportType: z.enum(['Financial Pledge', 'In-Kind Support']),
});

app.post('/api/donations', async (req, res) => {
  try {
    const parsed = donationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter valid donor and programme support details.' });
    }
    const referenceCode = generateCode('KPYF-SUP');
    const inserted = await db
      .insert(donations)
      .values({
        ...parsed.data,
        donorEmail: parsed.data.donorEmail.toLowerCase(),
        referenceCode,
        status: 'pledged',
      })
      .returning();
    const notify = await sendAndRecordEmail({
      recipientEmail: parsed.data.donorEmail.toLowerCase(),
      recipientName: parsed.data.donorName,
      registrationType: 'donation',
      triggerEvent: 'completed',
      referenceCode,
      subject: `KPYF Programme Support Pledge Receipt (${referenceCode})`,
      headline: 'Thank You for Supporting Kwara Youth Development',
      introText:
        'Your support pledge has been logged for verification. Our Secretariat will follow up with approved institutional instructions.',
      details: [
        { label: 'Reference Code', value: referenceCode },
        { label: 'Programme', value: parsed.data.programmeTitle },
        { label: 'Support Type', value: parsed.data.supportType },
        { label: 'Estimated Value', value: `NGN ${Number(parsed.data.amountNgn).toLocaleString()}` },
      ],
      brandVariant: 'kpyf',
    });
    res.status(201).json({ donation: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Donation pledge failed:', error);
    res.status(500).json({ error: 'Unable to record support pledge.' });
  }
});

// Newsletter Subscription
const newsletterSchema = z.object({
  email: z.string().trim().email().max(160),
  fullName: z.string().trim().max(120).optional().default(''),
});

app.post('/api/newsletter/subscribe', async (req, res) => {
  try {
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const emailLower = parsed.data.email.toLowerCase();
    const inserted = await db
      .insert(newsletterSubscribers)
      .values({
        email: emailLower,
        fullName: parsed.data.fullName,
      })
      .onConflictDoUpdate({
        target: newsletterSubscribers.email,
        set: { fullName: parsed.data.fullName },
      })
      .returning();
    const notify = await sendAndRecordEmail({
      recipientEmail: emailLower,
      recipientName: parsed.data.fullName || 'Subscriber',
      registrationType: 'newsletter',
      triggerEvent: 'completed',
      referenceCode: `SUB-${inserted[0].id}`,
      subject: 'Welcome to KPYF & Harmony Marathon 2027 Updates',
      headline: 'Subscription Confirmed',
      introText:
        'You will receive verified KPYF youth empowerment calls, community news, and Harmony Marathon 2027 updates from our Ilorin Secretariat.',
      brandVariant: 'kpyf',
    });
    res.status(201).json({ subscriber: inserted[0], notificationStatus: notify });
  } catch (error) {
    console.error('Newsletter subscription failed:', error);
    res.status(500).json({ error: 'Unable to subscribe to newsletter.' });
  }
});

// ==================== INCOMPLETE / ABOUT-TO-COMPLETE REGISTRATION DRAFTS & REMINDERS ====================
const draftSaveSchema = z.object({
  registrationType: z.enum([
    'membership',
    'athlete',
    'event',
    'volunteer',
    'sponsor',
    'mentor',
    'mentorship_request',
    'idea',
  ]),
  email: z.string().trim().email().max(160),
  fullName: z.string().trim().max(120).optional().default(''),
  targetLabel: z.string().trim().max(180).optional().default(''),
  targetEventId: z.number().int().positive().nullable().optional(),
  completionPct: z.number().int().min(0).max(99),
  missingFields: z.array(z.string().trim().max(60)).max(20).optional().default([]),
});

app.post('/api/registrations/draft', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = draftSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid draft progress payload.' });
    }
    const d = parsed.data;
    const emailLower = d.email.toLowerCase();

    const existing = await db
      .select()
      .from(registrationDrafts)
      .where(
        and(
          eq(registrationDrafts.registrationType, d.registrationType),
          eq(registrationDrafts.email, emailLower),
          or(
            eq(registrationDrafts.status, 'in_progress'),
            eq(registrationDrafts.status, 'reminded')
          )
        )
      )
      .orderBy(desc(registrationDrafts.updatedAt))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(registrationDrafts)
        .set({
          fullName: d.fullName || existing[0].fullName,
          targetLabel: d.targetLabel || existing[0].targetLabel,
          targetEventId: d.targetEventId ?? existing[0].targetEventId,
          completionPct: d.completionPct,
          missingFields: d.missingFields,
          lastActivityAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(registrationDrafts.id, existing[0].id))
        .returning();
      return res.json({ draft: updated[0] });
    }

    const inserted = await db
      .insert(registrationDrafts)
      .values({
        registrationType: d.registrationType,
        email: emailLower,
        fullName: d.fullName,
        targetLabel: d.targetLabel || REG_TYPE_LABELS[d.registrationType] || d.registrationType,
        targetEventId: d.targetEventId ?? null,
        completionPct: d.completionPct,
        missingFields: d.missingFields,
        status: 'in_progress',
      })
      .returning();

    res.status(201).json({ draft: inserted[0] });
  } catch (error) {
    console.error('Draft save failed:', error);
    res.status(500).json({ error: 'Unable to save registration progress.' });
  }
});

// Send "about to complete" reminder email to individual on demand
app.post('/api/registrations/draft/remind', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const parsed = draftSaveSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid email address before requesting a reminder.' });
    }
    const d = parsed.data;
    const emailLower = d.email.toLowerCase();

    const existing = await db
      .select()
      .from(registrationDrafts)
      .where(
        and(
          eq(registrationDrafts.registrationType, d.registrationType),
          eq(registrationDrafts.email, emailLower),
          or(
            eq(registrationDrafts.status, 'in_progress'),
            eq(registrationDrafts.status, 'reminded')
          )
        )
      )
      .orderBy(desc(registrationDrafts.updatedAt))
      .limit(1);

    if (
      existing.length > 0 &&
      existing[0].reminderSentAt &&
      Date.now() - new Date(existing[0].reminderSentAt).getTime() < DRAFT_REMINDER_COOLDOWN_MS
    ) {
      return res.status(429).json({
        error: 'A reminder email was already sent to this address within the last 10 minutes.',
      });
    }

    const label = d.targetLabel || REG_TYPE_LABELS[d.registrationType] || 'Registration';
    const missingText =
      d.missingFields.length > 0 ? d.missingFields.join(', ') : 'Review details and submit';

    const notify = await sendAndRecordEmail({
      recipientEmail: emailLower,
      recipientName: d.fullName,
      registrationType: d.registrationType,
      triggerEvent: 'incomplete_reminder',
      subject: `Reminder: Finish Your ${label} (${d.completionPct}% Complete)`,
      headline: `You Are Almost Done With Your ${label}`,
      introText: `We noticed you started your ${label} and are currently ${d.completionPct}% complete. Please return to complete the remaining required fields so your registration can be confirmed.`,
      details: [
        { label: 'Registration Type', value: label },
        { label: 'Progress Completed', value: `${d.completionPct}%` },
        { label: 'Remaining Steps', value: missingText },
      ],
      ctaLabel: 'Return & Complete Registration',
      ctaPath: '/',
      brandVariant:
        d.registrationType === 'athlete' || d.registrationType === 'volunteer'
          ? 'marathon'
          : 'kpyf',
    });

    if (existing.length > 0) {
      await db
        .update(registrationDrafts)
        .set({
          fullName: d.fullName || existing[0].fullName,
          completionPct: d.completionPct,
          missingFields: d.missingFields,
          status: 'reminded',
          reminderCount: existing[0].reminderCount + 1,
          reminderSentAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(registrationDrafts.id, existing[0].id));
    } else {
      await db.insert(registrationDrafts).values({
        registrationType: d.registrationType,
        email: emailLower,
        fullName: d.fullName,
        targetLabel: label,
        targetEventId: d.targetEventId ?? null,
        completionPct: d.completionPct,
        missingFields: d.missingFields,
        status: 'reminded',
        reminderCount: 1,
        reminderSentAt: new Date(),
      });
    }

    res.json({ notificationStatus: notify });
  } catch (error) {
    console.error('Draft reminder failed:', error);
    res.status(500).json({ error: 'Unable to send reminder email.' });
  }
});

// ==================== ADMIN ROUTES ====================

// Secure local file upload (logos, constitution documents, programme images)
const uploadSchema = z.object({
  filename: z.string().trim().min(1).max(120),
  dataUrl: z.string().min(20).max(7000000),
});

app.post(
  '/api/admin/upload',
  requireAuth,
  requireRole(['org_admin', 'media_officer', 'programme_coordinator', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = uploadSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid upload payload or file exceeds 5 MB limit.' });
      }
      const match = /^data:(image\/(jpeg|jpg|png|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/.exec(
        parsed.data.dataUrl
      );
      if (!match) {
        return res.status(400).json({ error: 'Only JPG, PNG, WebP images and PDF documents are permitted.' });
      }
      const mimeType = match[1];
      const base64Body = match[3];
      const ext =
        mimeType === 'application/pdf'
          ? 'pdf'
          : mimeType === 'image/png'
            ? 'png'
            : mimeType === 'image/webp'
              ? 'webp'
              : 'jpg';

      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      const safeStem = parsed.data.filename
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      const finalName = `${safeStem || 'asset'}_${Date.now()}.${ext}`;
      const resolvedPath = path.resolve(UPLOADS_DIR, finalName);
      if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
        return res.status(400).json({ error: 'Invalid file destination.' });
      }

      fs.writeFileSync(resolvedPath, Buffer.from(base64Body, 'base64'));
      const publicUrl = `/uploads/${finalName}`;

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'FILE_UPLOADED',
        targetType: 'upload',
        targetId: finalName,
        details: publicUrl,
      });

      res.status(201).json({ url: publicUrl });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Failed to store uploaded file.' });
    }
  }
);

// Admin overview dashboard (all live DB datasets filtered by role permissions)
app.get(
  '/api/admin/overview',
  requireAuth,
  requireRole(ADMIN_ROLES),
  async (req: AuthRequest, res) => {
    try {
      await ensureSeedOnce();
      const role = req.dbUser!.role;
      const canSeeMembers = ['super_admin', 'org_admin', 'membership_officer', 'viewer'].includes(role);
      const canSeeAthletes = ['super_admin', 'org_admin', 'marathon_director', 'athlete_officer', 'results_officer', 'viewer'].includes(role);
      const canSeeSponsors = ['super_admin', 'org_admin', 'marathon_director', 'sponsorship_officer', 'viewer'].includes(role);
      const canSeeVolunteers = ['super_admin', 'org_admin', 'marathon_director', 'programme_coordinator', 'viewer'].includes(role);
      const canSeeUsers = role === 'super_admin';

      const [
        allMembers,
        allAthletes,
        allProgrammes,
        allEvents,
        allEventRegs,
        allResults,
        allVolunteers,
        allSponsors,
        allNews,
        allPublications,
        allGallery,
        allOpportunities,
        allMentors,
        allMentorshipReqs,
        allIdeas,
        allEnquiries,
        allDonations,
        allSubscribers,
        allUsers,
        recentAudits,
        allRoutePoints,
        allSchedule,
      ] = await Promise.all([
        canSeeMembers ? db.select().from(members).orderBy(desc(members.createdAt)) : Promise.resolve([]),
        canSeeAthletes ? db.select().from(athletes).orderBy(desc(athletes.createdAt)) : Promise.resolve([]),
        db.select().from(programmes).orderBy(desc(programmes.createdAt)),
        db.select().from(events).orderBy(asc(events.eventDate)),
        db.select().from(eventRegistrations).orderBy(desc(eventRegistrations.createdAt)),
        canSeeAthletes ? db.select().from(raceResults).orderBy(asc(raceResults.overallRank), desc(raceResults.updatedAt)) : Promise.resolve([]),
        canSeeVolunteers ? db.select().from(volunteers).orderBy(desc(volunteers.createdAt)) : Promise.resolve([]),
        canSeeSponsors ? db.select().from(sponsors).orderBy(desc(sponsors.createdAt)) : Promise.resolve([]),
        db.select().from(newsPosts).orderBy(desc(newsPosts.createdAt)),
        db.select().from(publications).orderBy(desc(publications.createdAt)),
        db.select().from(galleryItems).orderBy(desc(galleryItems.createdAt)),
        db.select().from(opportunities).orderBy(desc(opportunities.createdAt)),
        db.select().from(mentors).orderBy(desc(mentors.createdAt)),
        db.select().from(mentorshipRequests).orderBy(desc(mentorshipRequests.createdAt)),
        db.select().from(innovationIdeas).orderBy(desc(innovationIdeas.createdAt)),
        db.select().from(enquiries).orderBy(desc(enquiries.createdAt)),
        db.select().from(donations).orderBy(desc(donations.createdAt)),
        db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.subscribedAt)),
        canSeeUsers ? db.select().from(users).orderBy(desc(users.createdAt)) : Promise.resolve([]),
        db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(60),
        db.select().from(marathonRoutePoints).orderBy(asc(marathonRoutePoints.sortOrder)),
        db.select().from(marathonSchedule).orderBy(asc(marathonSchedule.sortOrder)),
      ]);

      // Compute clean aggregate counts directly from DB regardless of detail visibility
      const [
        mTotal,
        mPending,
        mApproved,
        aTotal,
        aVerified,
        vTotal,
        sTotal,
      ] = await Promise.all([
        db.select({ value: count() }).from(members),
        db.select({ value: count() }).from(members).where(eq(members.status, 'pending')),
        db.select({ value: count() }).from(members).where(eq(members.status, 'approved')),
        db.select({ value: count() }).from(athletes),
        db.select({ value: count() }).from(athletes).where(eq(athletes.status, 'verified')),
        db.select({ value: count() }).from(volunteers),
        db.select({ value: count() }).from(sponsors),
      ]);

      res.json({
        metrics: {
          totalMembers: Number(mTotal[0]?.value ?? 0),
          pendingMembers: Number(mPending[0]?.value ?? 0),
          approvedMembers: Number(mApproved[0]?.value ?? 0),
          activeProgrammes: allProgrammes.filter((p) => p.status === 'published').length,
          upcomingEvents: allEvents.filter((e) => e.status === 'upcoming').length,
          marathonRegistrations: Number(aTotal[0]?.value ?? 0),
          verifiedAthletes: Number(aVerified[0]?.value ?? 0),
          volunteerApplications: Number(vTotal[0]?.value ?? 0),
          sponsorEnquiries: Number(sTotal[0]?.value ?? 0),
          newsletterSubscribers: allSubscribers.length,
          openEnquiries: allEnquiries.filter((e) => e.status !== 'resolved').length,
        },
        members: allMembers,
        athletes: allAthletes,
        programmes: allProgrammes,
        events: allEvents,
        eventRegistrations: allEventRegs,
        raceResults: allResults,
        volunteers: allVolunteers,
        sponsors: allSponsors,
        news: allNews,
        publications: allPublications,
        gallery: allGallery,
        opportunities: allOpportunities,
        mentors: allMentors,
        mentorshipRequests: allMentorshipReqs,
        ideas: allIdeas,
        enquiries: allEnquiries,
        donations: allDonations,
        subscribers: allSubscribers,
        users: allUsers,
        auditLogs: recentAudits,
        routePoints: allRoutePoints,
        schedule: allSchedule,
      });
    } catch (error) {
      console.error('Admin overview failed:', error);
      res.status(500).json({ error: 'Unable to load administrative dashboard.' });
    }
  }
);

// Update site settings (branding, org profile, objectives, marathonConfig, membershipCategories, verifiedStats)
app.put(
  '/api/admin/settings/:key',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      const key = req.params.key;
      const allowedKeys = [
        'branding',
        'organizationProfile',
        'objectives',
        'marathonConfig',
        'membershipCategories',
        'verifiedStats',
      ];
      if (!allowedKeys.includes(key)) {
        return res.status(400).json({ error: 'Unknown settings key.' });
      }
      if (key === 'branding' || key === 'organizationProfile' || key === 'objectives') {
        if (!['super_admin', 'org_admin'].includes(req.dbUser!.role)) {
          return res.status(403).json({ error: 'Only Organisation Administrators can update governance settings.' });
        }
      }

      const updated = await db
        .insert(siteSettings)
        .values({
          key,
          value: req.body.value,
          updatedBy: req.dbUser!.email,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: {
            value: req.body.value,
            updatedBy: req.dbUser!.email,
            updatedAt: new Date(),
          },
        })
        .returning();

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'UPDATE_SETTING',
        targetType: 'site_settings',
        targetId: key,
      });

      res.json({ setting: updated[0] });
    } catch (error) {
      console.error('Failed to update setting:', error);
      res.status(500).json({ error: 'Failed to save configuration.' });
    }
  }
);

// Membership status management
app.put(
  '/api/admin/members/:id/status',
  requireAuth,
  requireRole(['org_admin', 'membership_officer']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum(['pending', 'approved', 'rejected', 'suspended']),
        reviewNote: z.string().trim().max(400).optional().default(''),
        renewalDueDate: z.string().trim().max(30).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success || !Number.isInteger(id)) {
        return res.status(400).json({ error: 'Invalid membership update request.' });
      }

      const existing = await db.select().from(members).where(eq(members.id, id)).limit(1);
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Member record not found.' });
      }

      const updated = await db
        .update(members)
        .set({
          status: parsed.data.status,
          reviewNote: parsed.data.reviewNote,
          renewalDueDate: parsed.data.renewalDueDate ?? existing[0].renewalDueDate,
          updatedAt: new Date(),
        })
        .where(eq(members.id, id))
        .returning();

      await sendAndRecordEmail({
        recipientEmail: existing[0].email,
        recipientName: existing[0].fullName,
        registrationType: 'membership',
        triggerEvent: 'status_update',
        referenceCode: existing[0].memberCode,
        subject: `KPYF Membership Status Update (${existing[0].memberCode})`,
        headline: `Your Membership Status Is Now ${parsed.data.status.toUpperCase()}`,
        introText:
          parsed.data.reviewNote ||
          `Your KPYF membership application (${existing[0].memberCode}) has been reviewed and updated.`,
        details: [
          { label: 'Member Code', value: existing[0].memberCode },
          { label: 'Updated Status', value: parsed.data.status.toUpperCase() },
        ],
        ctaLabel: 'Open Member Dashboard & Digital ID',
        ctaPath: '/?page=membership&tab=portal',
        brandVariant: 'kpyf',
      });

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'UPDATE_MEMBER_STATUS',
        targetType: 'members',
        targetId: String(id),
        details: `status=${parsed.data.status}`,
      });

      res.json({ member: updated[0] });
    } catch (error) {
      console.error('Failed to update member:', error);
      res.status(500).json({ error: 'Unable to update membership record.' });
    }
  }
);

// Athlete verification & Bib allocation
app.put(
  '/api/admin/athletes/:id/verify',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'athlete_officer']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum(['pending', 'verified', 'rejected']),
        bibNumber: z.string().trim().max(30).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success || !Number.isInteger(id)) {
        return res.status(400).json({ error: 'Invalid athlete verification request.' });
      }

      const existing = await db.select().from(athletes).where(eq(athletes.id, id)).limit(1);
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Athlete record not found.' });
      }

      if (parsed.data.bibNumber) {
        const bibUsed = await db
          .select({ id: athletes.id })
          .from(athletes)
          .where(eq(athletes.bibNumber, parsed.data.bibNumber))
          .limit(1);
        if (bibUsed.length > 0 && bibUsed[0].id !== id) {
          return res.status(409).json({ error: 'Bib number is already assigned to another athlete.' });
        }
      }

      const updated = await db
        .update(athletes)
        .set({
          status: parsed.data.status,
          bibNumber: parsed.data.bibNumber,
          verifiedBy: req.dbUser!.email,
          updatedAt: new Date(),
        })
        .where(eq(athletes.id, id))
        .returning();

      await sendAndRecordEmail({
        recipientEmail: existing[0].email,
        recipientName: existing[0].fullName,
        registrationType: 'athlete',
        triggerEvent: 'status_update',
        referenceCode: existing[0].registrationCode,
        subject: `Harmony Marathon 2027 Verification Update (${existing[0].registrationCode})`,
        headline: `Athlete Entry Status: ${parsed.data.status.toUpperCase()}`,
        introText: parsed.data.bibNumber
          ? `Your Harmony Marathon 2027 registration has been updated with official Bib #${parsed.data.bibNumber}.`
          : 'Your Harmony Marathon 2027 registration status has been updated by our race verification desk.',
        details: [
          { label: 'Registration Code', value: existing[0].registrationCode },
          { label: 'Verification Status', value: parsed.data.status.toUpperCase() },
          { label: 'Bib Number', value: parsed.data.bibNumber || 'Pending Allocation' },
        ],
        ctaLabel: 'Open Athlete Dashboard',
        ctaPath: '/',
        brandVariant: 'marathon',
      });

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'VERIFY_ATHLETE',
        targetType: 'athletes',
        targetId: String(id),
        details: `status=${parsed.data.status}, bib=${parsed.data.bibNumber}`,
      });

      res.json({ athlete: updated[0] });
    } catch (error) {
      console.error('Athlete verification error:', error);
      res.status(500).json({ error: 'Unable to update athlete status.' });
    }
  }
);

// Export athlete database CSV (Excel-compatible UTF-8 BOM)
app.get(
  '/api/admin/athletes/export.csv',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'athlete_officer', 'results_officer']),
  async (req: AuthRequest, res) => {
    try {
      const rows = await db.select().from(athletes).orderBy(asc(athletes.id));
      const headers = [
        'Registration Code',
        'Bib Number',
        'Full Name',
        'Gender',
        'Date of Birth',
        'Nationality',
        'State of Origin',
        'Country of Residence',
        'Email',
        'Phone',
        'Emergency Contact Name',
        'Emergency Contact Phone',
        'Club or Organisation',
        'Status',
        'Created At',
      ];
      const csvLines = [
        headers.map(sanitizeCsvCell).join(','),
        ...rows.map((r) =>
          [
            r.registrationCode,
            r.bibNumber,
            r.fullName,
            r.gender,
            r.dateOfBirth,
            r.nationality,
            r.stateOfOrigin,
            r.countryOfResidence,
            r.email,
            r.phone,
            r.emergencyContactName,
            r.emergencyContactPhone,
            r.clubOrOrganisation,
            r.status,
            r.createdAt?.toISOString() ?? '',
          ]
            .map(sanitizeCsvCell)
            .join(',')
        ),
      ];

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'EXPORT_ATHLETES_CSV',
        targetType: 'athletes',
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="harmony-marathon-2027-athletes.csv"');
      res.send('\uFEFF' + csvLines.join('\r\n'));
    } catch (error) {
      console.error('Export CSV failed:', error);
      res.status(500).json({ error: 'Failed to export athlete database.' });
    }
  }
);

// Programmes CRUD
app.post(
  '/api/admin/programmes',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(2).max(200),
        category: z.string().trim().min(2).max(120),
        description: z.string().trim().min(5).max(2000),
        objectives: z.string().trim().max(1000).optional().default(''),
        targetAudience: z.string().trim().max(300).optional().default('Kwara Youth'),
        imageUrl: z.string().trim().max(500).optional().default(''),
        activities: z.string().trim().max(1000).optional().default(''),
        eventDate: z.string().trim().max(120).optional().default(''),
        location: z.string().trim().max(200).optional().default('Ilorin, Kwara State'),
        registrationLink: z.string().trim().max(300).optional().default(''),
        outcomes: z.string().trim().max(1000).optional().default(''),
        status: z.enum(['published', 'draft', 'archived']).optional().default('published'),
        featured: z.boolean().optional().default(false),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Please complete all required programme fields.' });
      }
      const inserted = await db.insert(programmes).values(parsed.data).returning();
      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'CREATE_PROGRAMME',
        targetType: 'programmes',
        targetId: String(inserted[0].id),
      });
      res.status(201).json({ programme: inserted[0] });
    } catch (error) {
      console.error('Create programme error:', error);
      res.status(500).json({ error: 'Unable to create programme.' });
    }
  }
);

app.put(
  '/api/admin/programmes/:id',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid ID' });
      const updated = await db
        .update(programmes)
        .set({
          title: req.body.title,
          category: req.body.category,
          description: req.body.description,
          objectives: req.body.objectives ?? '',
          targetAudience: req.body.targetAudience ?? '',
          imageUrl: req.body.imageUrl ?? '',
          activities: req.body.activities ?? '',
          eventDate: req.body.eventDate ?? '',
          location: req.body.location ?? '',
          registrationLink: req.body.registrationLink ?? '',
          outcomes: req.body.outcomes ?? '',
          status: req.body.status ?? 'published',
          featured: Boolean(req.body.featured),
        })
        .where(eq(programmes.id, id))
        .returning();
      res.json({ programme: updated[0] });
    } catch (error) {
      console.error('Update programme error:', error);
      res.status(500).json({ error: 'Unable to update programme.' });
    }
  }
);

app.delete(
  '/api/admin/programmes/:id',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      await db.delete(programmes).where(eq(programmes.id, id));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete programme error:', error);
      res.status(500).json({ error: 'Unable to delete programme.' });
    }
  }
);

// Events CRUD
app.post(
  '/api/admin/events',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(2).max(200),
        category: z.string().trim().min(2).max(80),
        description: z.string().trim().min(5).max(1500),
        eventDate: z.string().trim().min(4).max(40),
        timeRange: z.string().trim().max(80).optional().default(''),
        location: z.string().trim().min(2).max(200),
        registrationEnabled: z.boolean().optional().default(true),
        capacity: z.number().int().min(1).max(10000).optional().default(200),
        status: z.enum(['upcoming', 'completed', 'cancelled']).optional().default('upcoming'),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid event payload.' });
      const inserted = await db.insert(events).values(parsed.data).returning();
      res.status(201).json({ event: inserted[0] });
    } catch (error) {
      console.error('Create event error:', error);
      res.status(500).json({ error: 'Unable to create event.' });
    }
  }
);

app.delete(
  '/api/admin/events/:id',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(events).where(eq(events.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete event error:', error);
      res.status(500).json({ error: 'Unable to delete event.' });
    }
  }
);

// Marathon Schedule & Route Management
app.post(
  '/api/admin/marathon/schedule',
  requireAuth,
  requireRole(['org_admin', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        sortOrder: z.number().int().min(1).max(100).default(1),
        phase: z.string().trim().min(2).max(80),
        title: z.string().trim().min(2).max(180),
        dateTimeLabel: z.string().trim().min(2).max(120),
        location: z.string().trim().max(180).optional().default(''),
        description: z.string().trim().max(600).optional().default(''),
        status: z.enum(['Scheduled', 'Active', 'Completed']).optional().default('Scheduled'),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid schedule item.' });
      const inserted = await db.insert(marathonSchedule).values(parsed.data).returning();
      res.status(201).json({ item: inserted[0] });
    } catch (error) {
      console.error('Schedule create error:', error);
      res.status(500).json({ error: 'Unable to create schedule item.' });
    }
  }
);

app.put(
  '/api/admin/marathon/schedule/:id',
  requireAuth,
  requireRole(['org_admin', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const updated = await db
        .update(marathonSchedule)
        .set({
          phase: req.body.phase,
          title: req.body.title,
          dateTimeLabel: req.body.dateTimeLabel,
          location: req.body.location ?? '',
          description: req.body.description ?? '',
          status: req.body.status ?? 'Scheduled',
          sortOrder: Number(req.body.sortOrder ?? 1),
        })
        .where(eq(marathonSchedule.id, id))
        .returning();
      res.json({ item: updated[0] });
    } catch (error) {
      console.error('Schedule update error:', error);
      res.status(500).json({ error: 'Unable to update schedule item.' });
    }
  }
);

app.delete(
  '/api/admin/marathon/schedule/:id',
  requireAuth,
  requireRole(['org_admin', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(marathonSchedule).where(eq(marathonSchedule.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete schedule item.' });
    }
  }
);

app.post(
  '/api/admin/marathon/route',
  requireAuth,
  requireRole(['org_admin', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        sortOrder: z.number().int().min(1).max(200).default(1),
        pointType: z.enum([
          'start',
          'finish',
          'km_marker',
          'hydration',
          'medical',
          'security',
          'spectator',
          'emergency',
        ]),
        label: z.string().trim().min(2).max(180),
        kmMark: z.string().trim().max(30).optional().default(''),
        description: z.string().trim().max(400).optional().default(''),
        xPercent: z.number().int().min(5).max(95).default(50),
        yPercent: z.number().int().min(5).max(95).default(50),
        approved: z.boolean().default(false),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid route checkpoint data.' });
      const inserted = await db.insert(marathonRoutePoints).values(parsed.data).returning();
      res.status(201).json({ point: inserted[0] });
    } catch (error) {
      console.error('Route point error:', error);
      res.status(500).json({ error: 'Unable to add route point.' });
    }
  }
);

app.delete(
  '/api/admin/marathon/route/:id',
  requireAuth,
  requireRole(['org_admin', 'marathon_director']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(marathonRoutePoints).where(eq(marathonRoutePoints.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete route point.' });
    }
  }
);

// Race Results & Timing Management
app.post(
  '/api/admin/results',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'results_officer']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        bibNumber: z.string().trim().min(1).max(30),
        athleteName: z.string().trim().min(2).max(120),
        gender: z.enum(['Male', 'Female']),
        ageCategory: z.string().trim().max(60).optional().default('Open'),
        finishTimeMs: z.number().int().min(0),
        finishTimeFormatted: z.string().trim().min(4).max(20),
        overallRank: z.number().int().min(0).optional().default(0),
        categoryRank: z.number().int().min(0).optional().default(0),
        status: z.enum(['provisional', 'verified', 'disqualified', 'corrected']).default('provisional'),
        notes: z.string().trim().max(300).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid race result fields.' });

      const linkedAthlete = await db
        .select({ id: athletes.id })
        .from(athletes)
        .where(eq(athletes.bibNumber, parsed.data.bibNumber))
        .limit(1);

      const inserted = await db
        .insert(raceResults)
        .values({
          ...parsed.data,
          athleteId: linkedAthlete[0]?.id ?? null,
          verifiedBy: parsed.data.status === 'verified' ? req.dbUser!.email : '',
        })
        .returning();

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'RECORD_RACE_RESULT',
        targetType: 'race_results',
        targetId: String(inserted[0].id),
        details: `bib=${parsed.data.bibNumber}, status=${parsed.data.status}`,
      });

      res.status(201).json({ result: inserted[0] });
    } catch (error) {
      console.error('Race result error:', error);
      res.status(500).json({ error: 'Unable to record race result.' });
    }
  }
);

app.put(
  '/api/admin/results/:id',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'results_officer']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const updated = await db
        .update(raceResults)
        .set({
          status: req.body.status,
          finishTimeFormatted: req.body.finishTimeFormatted,
          finishTimeMs: Number(req.body.finishTimeMs ?? 0),
          overallRank: Number(req.body.overallRank ?? 0),
          categoryRank: Number(req.body.categoryRank ?? 0),
          notes: req.body.notes ?? '',
          verifiedBy: req.body.status === 'verified' ? req.dbUser!.email : '',
          updatedAt: new Date(),
        })
        .where(eq(raceResults.id, id))
        .returning();
      res.json({ result: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update race result.' });
    }
  }
);

// Volunteer status & team assignment
app.put(
  '/api/admin/volunteers/:id',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum(['pending', 'approved', 'assigned', 'declined']),
        assignedTeam: z.string().trim().max(150).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid volunteer update.' });
      const updated = await db
        .update(volunteers)
        .set(parsed.data)
        .where(eq(volunteers.id, id))
        .returning();
      if (updated[0]) {
        await sendAndRecordEmail({
          recipientEmail: updated[0].email,
          recipientName: updated[0].fullName,
          registrationType: 'volunteer',
          triggerEvent: 'status_update',
          referenceCode: `VOL-${updated[0].id}`,
          subject: 'KPYF / Harmony Marathon Volunteer Application Update',
          headline: `Volunteer Status: ${parsed.data.status.toUpperCase()}`,
          introText: parsed.data.assignedTeam
            ? `Your volunteer application has been updated and assigned to team: ${parsed.data.assignedTeam}.`
            : 'Your volunteer application status has been updated by our coordinator.',
          details: [
            { label: 'Role Type', value: updated[0].roleType },
            { label: 'Status', value: parsed.data.status.toUpperCase() },
            { label: 'Assigned Team', value: parsed.data.assignedTeam || 'Pending Assignment' },
          ],
          brandVariant: 'marathon',
        });
      }
      res.json({ volunteer: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update volunteer record.' });
    }
  }
);

// Sponsorship management
app.put(
  '/api/admin/sponsors/:id',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'sponsorship_officer']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const schema = z.object({
        status: z.enum(['enquiry', 'in_review', 'confirmed', 'declined']),
        notes: z.string().trim().max(500).optional().default(''),
        logoUrl: z.string().trim().max(400).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid sponsor update.' });
      const updated = await db
        .update(sponsors)
        .set(parsed.data)
        .where(eq(sponsors.id, id))
        .returning();
      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'UPDATE_SPONSOR',
        targetType: 'sponsors',
        targetId: String(id),
        details: `status=${parsed.data.status}`,
      });
      res.json({ sponsor: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update sponsor record.' });
    }
  }
);

// News, Publications, Gallery, Opportunities, Mentors, Ideas, Enquiries, Donations
app.post(
  '/api/admin/news',
  requireAuth,
  requireRole(['org_admin', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(3).max(200),
        category: z.string().trim().min(2).max(80),
        summary: z.string().trim().min(5).max(500),
        content: z.string().trim().min(10).max(5000),
        imageUrl: z.string().trim().max(400).optional().default(''),
        publishedAt: z.string().trim().min(4).max(30),
        status: z.enum(['published', 'draft']).default('published'),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid news post.' });
      const slug = parsed.data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const inserted = await db
        .insert(newsPosts)
        .values({ ...parsed.data, slug, authorName: req.dbUser!.displayName || req.dbUser!.email })
        .returning();
      res.status(201).json({ post: inserted[0] });
    } catch {
      res.status(500).json({ error: 'Unable to publish news post.' });
    }
  }
);

app.delete(
  '/api/admin/news/:id',
  requireAuth,
  requireRole(['org_admin', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(newsPosts).where(eq(newsPosts.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete news post.' });
    }
  }
);

app.post(
  '/api/admin/publications',
  requireAuth,
  requireRole(['org_admin', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(3).max(200),
        docType: z.string().trim().min(2).max(80),
        description: z.string().trim().min(5).max(800),
        fileUrl: z.string().trim().max(500).optional().default(''),
        versionLabel: z.string().trim().max(80).optional().default('Draft'),
        isOfficialApproved: z.boolean().default(false),
        publishedAt: z.string().trim().min(4).max(30),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid publication payload.' });
      const inserted = await db.insert(publications).values(parsed.data).returning();
      res.status(201).json({ publication: inserted[0] });
    } catch {
      res.status(500).json({ error: 'Unable to create publication.' });
    }
  }
);

app.delete(
  '/api/admin/publications/:id',
  requireAuth,
  requireRole(['org_admin', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(publications).where(eq(publications.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete publication.' });
    }
  }
);

app.post(
  '/api/admin/gallery',
  requireAuth,
  requireRole(['org_admin', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(2).max(160),
        album: z.string().trim().min(2).max(80),
        caption: z.string().trim().max(400).optional().default(''),
        imageUrl: z.string().trim().min(3).max(500),
        mediaType: z.enum(['photo', 'video_link']).default('photo'),
        videoUrl: z.string().trim().max(400).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid gallery item.' });
      const inserted = await db.insert(galleryItems).values(parsed.data).returning();
      res.status(201).json({ item: inserted[0] });
    } catch {
      res.status(500).json({ error: 'Unable to add gallery item.' });
    }
  }
);

app.delete(
  '/api/admin/gallery/:id',
  requireAuth,
  requireRole(['org_admin', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(galleryItems).where(eq(galleryItems.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete gallery item.' });
    }
  }
);

app.post(
  '/api/admin/opportunities',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().trim().min(3).max(180),
        type: z.string().trim().min(2).max(80),
        provider: z.string().trim().min(2).max(140),
        deadline: z.string().trim().max(80).optional().default(''),
        location: z.string().trim().max(120).optional().default('Kwara State'),
        description: z.string().trim().min(5).max(1200),
        eligibility: z.string().trim().max(400).optional().default(''),
        applyUrl: z.string().trim().max(300).optional().default(''),
        status: z.enum(['open', 'closed']).default('open'),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid opportunity payload.' });
      const inserted = await db.insert(opportunities).values(parsed.data).returning();
      res.status(201).json({ opportunity: inserted[0] });
    } catch {
      res.status(500).json({ error: 'Unable to create opportunity.' });
    }
  }
);

app.delete(
  '/api/admin/opportunities/:id',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      await db.delete(opportunities).where(eq(opportunities.id, Number(req.params.id)));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete opportunity.' });
    }
  }
);

app.put(
  '/api/admin/mentors/:id',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const status = req.body.status === 'approved' ? 'approved' : 'pending';
      const updated = await db
        .update(mentors)
        .set({ status })
        .where(eq(mentors.id, Number(req.params.id)))
        .returning();
      res.json({ mentor: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update mentor.' });
    }
  }
);

app.put(
  '/api/admin/ideas/:id',
  requireAuth,
  requireRole(['org_admin', 'programme_coordinator']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        status: z.enum(['submitted', 'under_review', 'shortlisted', 'implemented']),
        feedback: z.string().trim().max(600).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid idea update.' });
      const updated = await db
        .update(innovationIdeas)
        .set(parsed.data)
        .where(eq(innovationIdeas.id, Number(req.params.id)))
        .returning();
      res.json({ idea: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update idea.' });
    }
  }
);

app.put(
  '/api/admin/enquiries/:id',
  requireAuth,
  requireRole(['org_admin', 'media_officer', 'membership_officer']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        status: z.enum(['open', 'in_progress', 'resolved']),
        adminResponse: z.string().trim().max(1000).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid enquiry update.' });
      const updated = await db
        .update(enquiries)
        .set(parsed.data)
        .where(eq(enquiries.id, Number(req.params.id)))
        .returning();
      if (updated[0]) {
        await sendAndRecordEmail({
          recipientEmail: updated[0].email,
          recipientName: updated[0].fullName,
          registrationType: 'enquiry',
          triggerEvent: 'status_update',
          referenceCode: `ENQ-${updated[0].id}`,
          subject: `Update on Your KPYF ${updated[0].channel}: ${updated[0].subject}`,
          headline: `Enquiry Status: ${parsed.data.status.toUpperCase()}`,
          introText:
            parsed.data.adminResponse ||
            'Your enquiry has been reviewed by the KPYF Secretariat.',
          details: [
            { label: 'Reference', value: `ENQ-${updated[0].id}` },
            { label: 'Status', value: parsed.data.status.toUpperCase() },
          ],
          brandVariant: 'kpyf',
        });
      }
      res.json({ enquiry: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update enquiry.' });
    }
  }
);

app.put(
  '/api/admin/donations/:id',
  requireAuth,
  requireRole(['org_admin', 'sponsorship_officer']),
  async (req: AuthRequest, res) => {
    try {
      const status = req.body.status === 'verified' ? 'verified' : 'pledged';
      const updated = await db
        .update(donations)
        .set({ status })
        .where(eq(donations.id, Number(req.params.id)))
        .returning();
      res.json({ donation: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update donation status.' });
    }
  }
);

// ==================== ADMIN EMAIL NOTIFICATIONS & REMINDERS ====================
app.get(
  '/api/admin/notifications',
  requireAuth,
  requireRole(ADMIN_ROLES),
  async (_req: AuthRequest, res) => {
    try {
      const [logs, drafts] = await Promise.all([
        db
          .select()
          .from(emailNotifications)
          .orderBy(desc(emailNotifications.createdAt))
          .limit(120),
        db
          .select()
          .from(registrationDrafts)
          .orderBy(desc(registrationDrafts.updatedAt))
          .limit(100),
      ]);
      res.json({
        provider: getMailProviderStatus(),
        notifications: logs,
        drafts,
      });
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      res.status(500).json({ error: 'Unable to load notification logs.' });
    }
  }
);

app.post(
  '/api/admin/notifications/send-reminders',
  requireAuth,
  requireRole(['org_admin', 'membership_officer', 'marathon_director', 'athlete_officer']),
  async (req: AuthRequest, res) => {
    try {
      const draftId = req.body?.draftId ? Number(req.body.draftId) : null;
      const targets = draftId
        ? await db.select().from(registrationDrafts).where(eq(registrationDrafts.id, draftId))
        : await db
            .select()
            .from(registrationDrafts)
            .where(
              or(
                eq(registrationDrafts.status, 'in_progress'),
                eq(registrationDrafts.status, 'reminded')
              )
            )
            .limit(50);

      let sentCount = 0;
      let queuedCount = 0;
      let failedCount = 0;

      for (const draft of targets) {
        if (draft.status === 'completed') continue;
        const missing = Array.isArray(draft.missingFields)
          ? (draft.missingFields as string[]).join(', ')
          : '';
        const label =
          draft.targetLabel || REG_TYPE_LABELS[draft.registrationType] || 'Registration';
        const result = await sendAndRecordEmail({
          recipientEmail: draft.email,
          recipientName: draft.fullName,
          registrationType: draft.registrationType as RegistrationNotificationType,
          triggerEvent: 'incomplete_reminder',
          subject: `Reminder: Complete Your ${label} (${draft.completionPct}% Complete)`,
          headline: `Complete Your ${label}`,
          introText: `Your ${label} is currently ${draft.completionPct}% complete. Please finish and submit the remaining steps so our team can confirm your registration.`,
          details: [
            { label: 'Registration', value: label },
            { label: 'Current Progress', value: `${draft.completionPct}%` },
            { label: 'Remaining Fields', value: missing || 'Review and submit form' },
          ],
          ctaLabel: 'Return & Complete Registration',
          ctaPath: '/',
          brandVariant:
            draft.registrationType === 'athlete' || draft.registrationType === 'volunteer'
              ? 'marathon'
              : 'kpyf',
        });

        await db
          .update(registrationDrafts)
          .set({
            status: 'reminded',
            reminderCount: draft.reminderCount + 1,
            reminderSentAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(registrationDrafts.id, draft.id));

        if (result.deliveryStatus === 'sent') sentCount += 1;
        else if (result.deliveryStatus === 'queued') queuedCount += 1;
        else failedCount += 1;
      }

      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'SEND_COMPLETION_REMINDERS',
        targetType: 'registration_drafts',
        targetId: draftId ? String(draftId) : 'batch',
        details: `sent=${sentCount}, queued=${queuedCount}, failed=${failedCount}`,
      });

      res.json({ total: targets.length, sentCount, queuedCount, failedCount });
    } catch (error) {
      console.error('Failed sending reminders:', error);
      res.status(500).json({ error: 'Unable to dispatch reminder emails.' });
    }
  }
);

app.post(
  '/api/admin/notifications/send-event-reminders',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'programme_coordinator', 'media_officer']),
  async (req: AuthRequest, res) => {
    try {
      const schema = z.object({
        targetType: z.enum(['event', 'marathon_athletes']),
        eventId: z.number().int().positive().optional(),
        customNote: z.string().trim().max(500).optional().default(''),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ error: 'Invalid reminder target.' });

      let sentCount = 0;
      let queuedCount = 0;
      let failedCount = 0;

      if (parsed.data.targetType === 'marathon_athletes') {
        const list = await db.select().from(athletes).limit(200);
        for (const ath of list) {
          const r = await sendAndRecordEmail({
            recipientEmail: ath.email,
            recipientName: ath.fullName,
            registrationType: 'athlete',
            triggerEvent: 'event_reminder',
            referenceCode: ath.registrationCode,
            subject: `Harmony Marathon 2027 Reminder (${ath.registrationCode})`,
            headline: 'Upcoming Event Reminder — Harmony Marathon 2027',
            introText:
              parsed.data.customNote ||
              'Please review your Athlete Dashboard for verification status, bib allocation updates, and kit collection announcements ahead of 27 May 2027.',
            details: [
              { label: 'Registration Code', value: ath.registrationCode },
              { label: 'Status', value: ath.status.toUpperCase() },
              { label: 'Bib Number', value: ath.bibNumber || 'Pending Allocation' },
            ],
            ctaLabel: 'Open Athlete Dashboard',
            ctaPath: '/',
            brandVariant: 'marathon',
          });
          if (r.deliveryStatus === 'sent') sentCount += 1;
          else if (r.deliveryStatus === 'queued') queuedCount += 1;
          else failedCount += 1;
        }
      } else if (parsed.data.eventId) {
        const evRows = await db
          .select()
          .from(events)
          .where(eq(events.id, parsed.data.eventId))
          .limit(1);
        if (evRows.length === 0) return res.status(404).json({ error: 'Event not found.' });
        const ev = evRows[0];
        const regs = await db
          .select()
          .from(eventRegistrations)
          .where(eq(eventRegistrations.eventId, ev.id));
        for (const reg of regs) {
          const r = await sendAndRecordEmail({
            recipientEmail: reg.email,
            recipientName: reg.fullName,
            registrationType: 'event',
            triggerEvent: 'event_reminder',
            referenceCode: `EVT-${ev.id}-${reg.id}`,
            subject: `Upcoming Event Reminder: ${ev.title}`,
            headline: `Reminder: ${ev.title}`,
            introText:
              parsed.data.customNote ||
              `This is a reminder for your upcoming registered event on ${ev.eventDate}.`,
            details: [
              { label: 'Date', value: ev.eventDate },
              { label: 'Time', value: ev.timeRange || 'See event notice' },
              { label: 'Location', value: ev.location },
            ],
            brandVariant: 'kpyf',
          });
          if (r.deliveryStatus === 'sent') sentCount += 1;
          else if (r.deliveryStatus === 'queued') queuedCount += 1;
          else failedCount += 1;
        }
      }

      res.json({ sentCount, queuedCount, failedCount });
    } catch (error) {
      console.error('Event reminder error:', error);
      res.status(500).json({ error: 'Unable to dispatch event reminders.' });
    }
  }
);

app.post(
  '/api/admin/notifications/:id/retry',
  requireAuth,
  requireRole(['org_admin', 'marathon_director', 'membership_officer']),
  async (req: AuthRequest, res) => {
    try {
      const result = await retrySavedEmailNotification(Number(req.params.id));
      if (!result) return res.status(404).json({ error: 'Notification not found.' });
      res.json({ result });
    } catch {
      res.status(500).json({ error: 'Unable to retry email delivery.' });
    }
  }
);

app.post(
  '/api/admin/notifications/test',
  requireAuth,
  requireRole(ADMIN_ROLES),
  async (req: AuthRequest, res) => {
    try {
      const result = await sendAndRecordEmail({
        recipientEmail: req.dbUser!.email,
        recipientName: req.dbUser!.displayName || 'Administrator',
        registrationType: 'system',
        triggerEvent: 'test',
        referenceCode: 'TEST-MAIL',
        subject: 'KPYF Email Notification Test',
        headline: 'Your Email Notification System Is Ready',
        introText:
          'This test message confirms how KPYF and Harmony Marathon 2027 completion and reminder notifications are formatted and delivered.',
        details: [
          { label: 'Recipient', value: req.dbUser!.email },
          { label: 'Active Provider', value: getMailProviderStatus().activeMode.toUpperCase() },
        ],
        brandVariant: 'kpyf',
      });
      res.json({ result });
    } catch {
      res.status(500).json({ error: 'Unable to send test notification.' });
    }
  }
);

// Super Admin User & Role Management (10 RBAC Roles)
app.put(
  '/api/admin/users/:id/role',
  requireAuth,
  requireRole(['super_admin']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const role = String(req.body.role || '');
      const validRoles = [...ADMIN_ROLES, 'member'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role selection.' });
      }
      const updated = await db
        .update(users)
        .set({ role, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();
      await recordAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'CHANGE_USER_ROLE',
        targetType: 'users',
        targetId: String(id),
        details: `newRole=${role}`,
      });
      res.json({ user: updated[0] });
    } catch {
      res.status(500).json({ error: 'Unable to update user role.' });
    }
  }
);

// Vite / Static Asset Serving
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  app.use('/uploads', express.static(UPLOADS_DIR));

  // Return JSON 404 for any unknown API route instead of serving HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      try {
        const html = fs.readFileSync(indexHtmlPath, 'utf8');
        if (cachedBootstrap) {
          const safeJson = JSON.stringify(cachedBootstrap).replace(/</g, '\\u003c');
          const injected = html.replace(
            '</head>',
            `<script>window.__KPYF_INITIAL_BOOTSTRAP__=${safeJson};</script></head>`
          );
          return res.status(200).type('html').send(injected);
        }
        return res.status(200).type('html').send(html);
      } catch {
        return res.sendFile(indexHtmlPath);
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`KPYF & Harmony Marathon server running on http://0.0.0.0:${port}`);
    // Warm up Cloud SQL pool & bootstrap cache right after bind so visitors load instantly
    setImmediate(() => {
      buildPublicBootstrapPayload()
        .then((payload) => {
          cachedBootstrap = payload;
          cachedBootstrapAt = Date.now();
          console.log('KPYF public bootstrap cache warmed.');
        })
        .catch((err) => {
          console.warn('Initial bootstrap warm-up deferred:', err instanceof Error ? err.message : err);
        });
    });
  });

  const shutdown = () => {
    server.close(() => {
      pool
        .end()
        .catch(() => {})
        .finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();
