// src/middleware/auth.ts
import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { count, eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

export type AdminRole =
  | 'super_admin'
  | 'org_admin'
  | 'membership_officer'
  | 'programme_coordinator'
  | 'marathon_director'
  | 'athlete_officer'
  | 'sponsorship_officer'
  | 'media_officer'
  | 'results_officer'
  | 'viewer'
  | 'member';

export const ADMIN_ROLES: AdminRole[] = [
  'super_admin',
  'org_admin',
  'membership_officer',
  'programme_coordinator',
  'marathon_director',
  'athlete_officer',
  'sponsorship_officer',
  'media_officer',
  'results_officer',
  'viewer',
];

export interface DbUser {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  role: string;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUser;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName = ''
): Promise<DbUser> {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email,
          displayName: displayName || existing[0].displayName,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const totalAdminsResult = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'super_admin'));

    const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || 'tunyrayy@gmail.com').toLowerCase();
    const isInitialSuperAdmin =
      email.toLowerCase() === adminEmail || Number(totalAdminsResult[0]?.value ?? 0) === 0;

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName,
        role: isInitialSuperAdmin ? 'super_admin' : 'member',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName,
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Authentication synchronization failed.', { cause: error });
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Sign in required.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const email = decodedToken.email || '';
    const name = typeof decodedToken.name === 'string' ? decodedToken.name : '';
    req.dbUser = await getOrCreateUser(decodedToken.uid, email, name);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    try {
      const decodedToken = await adminAuth.verifyIdToken(token);
      req.user = decodedToken;
      const email = decodedToken.email || '';
      const name = typeof decodedToken.name === 'string' ? decodedToken.name : '';
      req.dbUser = await getOrCreateUser(decodedToken.uid, email, name);
    } catch {
      // Proceed unauthenticated when optional token is invalid
    }
  }
  next();
};

export const requireRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'Unauthorized: Sign in required.' });
    }
    const role = req.dbUser.role;
    if (role === 'super_admin' || allowedRoles.includes(role)) {
      return next();
    }
    return res.status(403).json({
      error: 'Forbidden: Your account role does not have permission for this action.',
    });
  };
};
