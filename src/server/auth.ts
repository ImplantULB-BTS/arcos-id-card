import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { readHrCredentials, saveHrCredentials } from './store.ts';

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface SessionPayload {
  email: string;
  iat: number;
  exp: number;
}

function getEnvCredentials(): { email: string; password: string } | null {
  const email = (process.env.HR_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = (process.env.HR_ADMIN_PASSWORD || '').trim();
  if (email && password) {
    return { email, password };
  }
  return null;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signSessionToken(email: string): string {
  const now = Date.now();
  const payload: SessionPayload = {
    email,
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  if (!safeEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.email !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getHrConfigurationState(): Promise<{
  configured: boolean;
  envConfigured: boolean;
}> {
  const envCreds = getEnvCredentials();
  if (envCreds) {
    return { configured: true, envConfigured: true };
  }
  const stored = await readHrCredentials();
  return { configured: Boolean(stored), envConfigured: false };
}

export async function setupFirstRunHrAdmin(
  emailRaw: string,
  password: string
): Promise<{ ok: true; token: string; email: string } | { ok: false; status: number; error: string }> {
  const state = await getHrConfigurationState();
  if (state.configured) {
    return {
      ok: false,
      status: 409,
      error: 'HR Admin credentials are already configured.',
    };
  }

  const email = emailRaw.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, status: 400, error: 'Enter a valid HR Admin email address.' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, status: 400, error: 'Password must be between 8 and 128 characters.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  await saveHrCredentials({
    email,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  });

  return {
    ok: true,
    token: signSessionToken(email),
    email,
  };
}

export async function authenticateHrAdmin(
  emailRaw: string,
  password: string
): Promise<{ ok: true; token: string; email: string } | { ok: false; error: string }> {
  const email = emailRaw.trim().toLowerCase();
  const envCreds = getEnvCredentials();

  if (envCreds) {
    const emailMatch = safeEqual(email, envCreds.email);
    const passMatch = safeEqual(password, envCreds.password);
    if (emailMatch && passMatch) {
      return { ok: true, token: signSessionToken(envCreds.email), email: envCreds.email };
    }
    return { ok: false, error: 'Invalid HR Admin email or password.' };
  }

  const stored = await readHrCredentials();
  if (!stored) {
    return { ok: false, error: 'HR Admin account has not been initialized yet.' };
  }

  const emailMatch = safeEqual(email, stored.email.toLowerCase());
  const computedHash = hashPassword(password, stored.salt);
  const hashMatch = safeEqual(computedHash, stored.passwordHash);

  if (emailMatch && hashMatch) {
    return { ok: true, token: signSessionToken(stored.email), email: stored.email };
  }
  return { ok: false, error: 'Invalid HR Admin email or password.' };
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export function requireHrAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'HR Admin authentication required.' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'HR Admin session expired or invalid.' });
    return;
  }
  res.locals.hrAdminEmail = session.email;
  next();
}
