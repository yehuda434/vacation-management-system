import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ResultSetHeader } from 'mysql2';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { AuthResponse, JwtUserPayload, PublicUser, UserRow } from '../types/models.js';
import { AppError } from '../utils/AppError.js';
import { isValidEmail } from '../utils/validation.js';

function signUserToken(user: PublicUser): string {
  const payload: JwtUserPayload = {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
  };
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(payload, env.jwtSecret, options);
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const firstName = String(req.body?.firstName ?? '').trim();
    const lastName = String(req.body?.lastName ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!firstName || !lastName || !email || !password) {
      throw new AppError(400, 'All fields (first name, last name, email, password) are required.');
    }

    if (firstName.length > 50 || lastName.length > 50) {
      throw new AppError(400, 'First name and last name must not exceed 50 characters.');
    }

    if (!isValidEmail(email) || email.length > 100) {
      throw new AppError(400, 'Please enter a valid email address.');
    }

    if (password.length < 4) {
      throw new AppError(400, 'Password must be at least 4 characters long.');
    }

    const [existingUsers] = await pool.query<UserRow[]>(
      'SELECT id FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (existingUsers.length > 0) {
      throw new AppError(409, 'This email address is already registered. Please log in or use another email.');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO users (first_name, last_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [firstName, lastName, email, passwordHash, 'user']
    );

    const user: PublicUser = {
      id: result.insertId,
      firstName,
      lastName,
      email,
      role: 'user',
    };

    const token = signUserToken(user);
    const response: AuthResponse = { token, user };
    res.status(201).json(response);
  } catch (err) {
    next(err);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      throw new AppError(400, 'Email and password are required.');
    }

    if (!isValidEmail(email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }

    if (password.length < 4) {
      throw new AppError(400, 'Password must be at least 4 characters long.');
    }

    const [users] = await pool.query<UserRow[]>(
      'SELECT id, first_name, last_name, email, password_hash, role FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (users.length === 0) {
      throw new AppError(401, 'Incorrect email or password.');
    }

    const dbUser = users[0];
    const isPasswordValid = await bcrypt.compare(password, dbUser.password_hash);
    if (!isPasswordValid) {
      throw new AppError(401, 'Incorrect email or password.');
    }

    const user: PublicUser = {
      id: dbUser.id,
      firstName: dbUser.first_name,
      lastName: dbUser.last_name,
      email: dbUser.email,
      role: dbUser.role,
    };

    const token = signUserToken(user);
    const response: AuthResponse = { token, user };
    res.status(200).json(response);
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required.');
    }

    const [users] = await pool.query<UserRow[]>(
      'SELECT id, first_name, last_name, email, role FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (users.length === 0) {
      throw new AppError(401, 'User account no longer exists.');
    }

    const dbUser = users[0];
    const user: PublicUser = {
      id: dbUser.id,
      firstName: dbUser.first_name,
      lastName: dbUser.last_name,
      email: dbUser.email,
      role: dbUser.role,
    };

    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}
