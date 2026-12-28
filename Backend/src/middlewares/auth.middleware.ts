import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { JwtUserPayload } from '../types/models.js';
import { AppError } from '../utils/AppError.js';

export function verifyLoggedIn(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'Authentication required. Please log in.'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new AppError(401, 'Authentication token is missing.'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtUserPayload;
    req.user = {
      id: decoded.id,
      firstName: decoded.firstName,
      lastName: decoded.lastName,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired session. Please log in again.'));
  }
}

export function verifyAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required. Please log in.'));
    return;
  }

  if (req.user.role !== 'admin') {
    next(new AppError(403, 'Access denied. Administrator privileges required.'));
    return;
  }

  next();
}

export function verifyRegularUser(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError(401, 'Authentication required. Please log in.'));
    return;
  }

  if (req.user.role !== 'user') {
    next(
      new AppError(403, 'Administrators are not permitted to like or unlike vacations.')
    );
    return;
  }

  next();
}
