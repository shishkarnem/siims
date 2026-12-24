import type { NextFunction, Request, Response } from 'express';
import { dbRepository } from '../db/postgresClient.ts';
import { resolveUserRole, SUPER_ADMIN_UID, type DbUser } from '../db/postgresSchema.ts';
import { verifyAdminSessionToken, verifySessionToken } from '../utils/crypto.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: DbUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Требуется авторизация.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
    return;
  }
  const user = await dbRepository.findUserById(payload.userId);
  if (!user) {
    res.status(401).json({ error: 'Аккаунт не найден.' });
    return;
  }
  req.authUser = user;
  next();
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    const payload = verifySessionToken(token);
    if (payload) {
      const user = await dbRepository.findUserById(payload.userId);
      if (user) {
        req.authUser = user;
      }
    }
  }
  next();
}

export async function checkIsSuperAdminOrToken(req: Request): Promise<boolean> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return false;
  const token = header.slice('Bearer '.length).trim();

  if (verifyAdminSessionToken(token)) {
    return true;
  }

  const userPayload = verifySessionToken(token);
  if (!userPayload) return false;
  const user = await dbRepository.findUserById(userPayload.userId);
  if (!user) return false;
  return user.uid === SUPER_ADMIN_UID || resolveUserRole(user.uid, user.role) === 'super_admin';
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const allowed = await checkIsSuperAdminOrToken(req);
  if (!allowed) {
    res.status(403).json({ error: 'Доступ разрешен только Супер-админу.' });
    return;
  }
  next();
}
