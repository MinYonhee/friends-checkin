import crypto from 'crypto';
import { cookies } from 'next/headers';
import { getMockDb, isMockMode, supabaseAdmin } from './supabaseAdmin';

const COOKIE_NAME = 'tf_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 30;

export function normalizeHandle(raw: string): string {
  const clean = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!clean) return '';
  return clean.startsWith('@') ? clean : `@${clean}`;
}

export function getAdminHandles(): string[] {
  const raw = process.env.ADMIN_HANDLES?.trim() || process.env.ADMIN_HANDLE?.trim() || '';
  return raw
    .split(',')
    .map((h) => normalizeHandle(h))
    .filter(Boolean);
}

export function getAdminHandle(): string {
  return getAdminHandles()[0] ?? '';
}

export function isAdminHandle(handle: string): boolean {
  const admins = getAdminHandles();
  if (admins.length === 0) return false;
  return admins.includes(normalizeHandle(handle));
}

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(pin, salt, 32);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload: { id: string; exp: number }): string {
  const secret = process.env.SESSION_SECRET || 'dev-secret-change-me';
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { id: string; exp: number } | null {
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const secret = process.env.SESSION_SECRET || 'dev-secret-change-me';
  const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now() / 1000) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setSessionCookie(memberId: string) {
  const token = signToken({
    id: memberId,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  });
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_SEC,
    path: '/',
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionMember() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  if (isMockMode) {
    const found = getMockDb().members.find((m) => m.id === payload.id);
    if (!found) return null;
    return {
      id: found.id,
      handle_x: found.handle_x,
      nickname: found.nickname,
      role: (isAdminHandle(found.handle_x) ? 'admin' : 'member') as 'admin' | 'member',
      has_stationhead: found.has_stationhead,
      accounts_count: found.accounts_count,
    };
  }

  const { data } = await supabaseAdmin
    .from('members')
    .select('id, handle_x, nickname, role, has_stationhead, accounts_count')
    .eq('id', payload.id)
    .single();

  if (!data) return null;
  return {
    ...data,
    role: (isAdminHandle(data.handle_x) ? 'admin' : 'member') as 'admin' | 'member',
  };
}