import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from './prisma';

const SESSION_COOKIE = 'hr_hub_session';
const SECRET_KEY = new TextEncoder().encode(
  process.env.AUTH_SECRET || 'dev-secret-change-in-production-hr-hub-2026'
);

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: 'SUPER_ADMIN_HR' | 'HR_SPECIALIST';
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(SECRET_KEY);
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, SECRET_KEY);
    if (!payload.userId || !payload.email || !payload.role) return null;

    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name),
      role: payload.role as SessionPayload['role'],
    };
  } catch {
    return null;
  }
}

export async function getAuthorizedCompanyIds(user: SessionPayload): Promise<string[] | 'ALL'> {
  if (user.role === 'SUPER_ADMIN_HR') {
    return 'ALL';
  }
  const perms = await prisma.hrUserCompanyPermission.findMany({
    where: { userId: user.userId },
    select: { companyId: true },
  });
  return perms.map((p) => p.companyId);
}
