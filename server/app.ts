import { randomBytes } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import express, { type CookieOptions, type ErrorRequestHandler, type Request, type RequestHandler, type Response } from 'express';
import { hashPassword, hashToken, readSessionToken, sessionCookie, sessionLifetime, verifyPassword } from './auth.js';
import { fold } from './database.js';

type Credentials = { email: string; password: string };
type User = { id: number; email: string };
const maxFieldLength = 120;

function credentials(body: Partial<Credentials> | undefined): Credentials | null {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (email.length > 254 || email.includes('\0') || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  if (password.length < 8 || password.length > 128) return null;
  return { email, password };
}

function field(value: unknown) {
  return typeof value === 'string' ? value.trim().normalize('NFC') : '';
}

function invalidField(value: string) {
  return value.length > maxFieldLength || value.includes('\0');
}

function cookieOptions(req: Request): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/' };
}

const jsonOnly: RequestHandler = (req, res, next) => {
  if (!req.is('application/json')) {
    res.status(415).json({ error: 'Данные нужно передать в формате JSON.' });
    return;
  }
  next();
};

export function createApp(db: DatabaseSync, clientDirectory?: string) {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', express.json({ limit: '8kb' }));

  const findSession = db.prepare(`
    SELECT users.id, users.email FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token_hash = ? AND sessions.expires_at > ?
  `);
  const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
  const deleteExpiredSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
  const insertSession = db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)');
  const findUser = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?');
  const insertUser = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?) ON CONFLICT(email) DO NOTHING');

  const requireUser: RequestHandler = (req, res, next) => {
    const token = readSessionToken(req.headers.cookie);
    const user = token ? findSession.get(hashToken(token), Date.now()) : undefined;
    if (!user) {
      res.status(401).json({ error: 'Войдите в аккаунт.' });
      return;
    }
    res.locals.user = user;
    next();
  };

  function startSession(req: Request, res: Response, user: User, status: number) {
    const previous = readSessionToken(req.headers.cookie);
    const token = randomBytes(32).toString('base64url');
    const now = Date.now();
    deleteExpiredSessions.run(now);
    insertSession.run(hashToken(token), user.id, now + sessionLifetime);
    if (previous) deleteSession.run(hashToken(previous));
    res.cookie(sessionCookie, token, { ...cookieOptions(req), maxAge: sessionLifetime });
    res.status(status).json({ user });
  }

  app.post('/api/auth/register', jsonOnly, async (req, res) => {
    const input = credentials(req.body);
    if (!input) {
      res.status(400).json({ error: 'Укажите действительный email и пароль от 8 до 128 символов.' });
      return;
    }
    const result = insertUser.run(input.email, await hashPassword(input.password));
    if (!result.changes) {
      res.status(409).json({ error: 'Аккаунт с таким email уже существует.' });
      return;
    }
    startSession(req, res, { id: Number(result.lastInsertRowid), email: input.email }, 201);
  });

  app.post('/api/auth/login', jsonOnly, async (req, res) => {
    const input = credentials(req.body);
    const user = input && findUser.get(input.email);
    const stored = user ? String(user.password_hash) : undefined;
    if (!input || !(await verifyPassword(input.password, stored)) || !user) {
      res.status(401).json({ error: 'Неверный email или пароль.' });
      return;
    }
    startSession(req, res, { id: Number(user.id), email: String(user.email) }, 200);
  });

  app.get('/api/auth/me', requireUser, (_req, res) => {
    res.json({ user: res.locals.user });
  });

  app.post('/api/auth/logout', jsonOnly, (req, res) => {
    const token = readSessionToken(req.headers.cookie);
    if (token) deleteSession.run(hashToken(token));
    res.clearCookie(sessionCookie, cookieOptions(req));
    res.sendStatus(204);
  });

  const listEmployees = db.prepare(`
    SELECT id, full_name AS fullName, position, department FROM employees
    WHERE instr(fold(full_name), ?) > 0 AND (? = '' OR department = ?)
    ORDER BY fold(full_name), id
  `);
  const listDepartments = db.prepare(`
    SELECT department, COUNT(*) AS count FROM employees
    GROUP BY department ORDER BY fold(department), department
  `);
  const insertEmployee = db.prepare('INSERT INTO employees (full_name, position, department) VALUES (?, ?, ?)');

  app.get('/api/employees', requireUser, (req, res) => {
    const query = field(req.query.q);
    const department = field(req.query.department);
    if (invalidField(query) || invalidField(department)) {
      res.status(400).json({ error: 'Некорректный запрос поиска. Допустимо до 120 символов.' });
      return;
    }
    const departmentStats = listDepartments.all();
    res.json({
      employees: listEmployees.all(fold(query), department, department),
      departments: departmentStats.map((row) => row.department),
      departmentStats,
    });
  });

  app.post('/api/employees', requireUser, jsonOnly, (req, res) => {
    const fullName = field(req.body?.fullName);
    const position = field(req.body?.position);
    const department = field(req.body?.department);
    if ([fullName, position, department].some((value) => !value || invalidField(value))) {
      res.status(400).json({
        error: 'Заполните ФИО, должность и отдел обычным текстом. Максимум 120 символов в каждом поле.',
      });
      return;
    }
    const result = insertEmployee.run(fullName, position, department);
    res.status(201).json({ employee: { id: Number(result.lastInsertRowid), fullName, position, department } });
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Запрос не найден.' }));
  if (clientDirectory) app.use(express.static(clientDirectory));

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 415) {
      return res.status(415).json({ error: 'Используйте JSON в кодировке UTF-8.' });
    }
    if (error.status === 400 || error.status === 413) {
      return res.status(error.status).json({ error: error.status === 413 ? 'Запрос слишком большой.' : 'Некорректный запрос.' });
    }
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера. Попробуйте ещё раз.' });
  };
  app.use(handleError);
  return app;
}
