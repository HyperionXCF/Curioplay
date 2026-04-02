import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

const secretKey = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';
const encodedKey = new TextEncoder().encode(secretKey);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createToken(email: string, type: 'access' | 'refresh'): Promise<string> {
  const exp = type === 'access' 
    ? Math.floor(Date.now() / 1000) + 60 * 60 // 1 hour
    : Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7; // 7 days

  return new SignJWT({ email, type })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(exp)
    .setSubject(email)
    .sign(encodedKey);
}

export async function verifyToken(token: string): Promise<{ email: string; type: string } | null> {
  try {
    const { payload } = await jwtVerify(token, encodedKey);
    return payload as { email: string; type: string };
  } catch {
    return null;
  }
}

export async function decodeAccessToken(token: string): Promise<string | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'access') return null;
  return payload.email;
}

export async function decodeRefreshToken(token: string): Promise<string | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'refresh') return null;
  return payload.email;
}
