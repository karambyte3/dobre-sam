import { SignJWT, jwtVerify } from 'jose';

// Алгоритъмът идва от .env, за да може да се смени без промяна в кода.
function config() {
  return {
    alg: process.env.JWT_ALG || 'HS256',
    secret: new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-me'),
  };
}

export async function createToken(user) {
  const { alg, secret } = config();
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret);
}

// Потребителят се взима САМО от токена, никога от тялото на заявката.
export async function requireAuth(req, res, next) {
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Нужен е вход' });

  try {
    const { alg, secret } = config();
    const { payload } = await jwtVerify(token, secret, { algorithms: [alg] });
    req.user = { id: Number(payload.sub), role: payload.role };
    next();
  } catch {
    res.status(401).json({ error: 'Невалиден или изтекъл вход' });
  }
}

export function requireRole(role) {
  return (req, res, next) =>
    req.user?.role === role ? next() : res.status(403).json({ error: 'Нямате достъп' });
}
