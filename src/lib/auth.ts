import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
const cookieName = 'printkuy_session';
function secret() { const value = process.env.JWT_SECRET; if (!value || value.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters'); return value; }
export function signSession(user: { id: number; namaLengkap: string; email: string; role: string }) { return jwt.sign(user, secret(), { expiresIn: '7d', issuer: 'printkuy' }); }
export async function getSession() { const store = await cookies(); const token = store.get(cookieName)?.value; if (!token) return null; try { return jwt.verify(token, secret(), { issuer: 'printkuy' }) as { id: number; namaLengkap: string; email: string; role: string }; } catch { return null; } }
export { cookieName };
