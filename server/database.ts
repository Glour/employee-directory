import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const sampleEmployees = [
  ['Смирнова Анна Павловна', 'Руководитель проекта', 'Разработка'],
  ['Волков Дмитрий Олегович', 'Системный аналитик', 'Разработка'],
  ['Соколова Елена Андреевна', 'Менеджер по персоналу', 'Персонал'],
  ['Кузнецов Илья Сергеевич', 'Инженер по эксплуатации', 'Эксплуатация'],
  ['Орлова Софья Алексеевна', 'Финансовый аналитик', 'Финансы'],
];

export function fold(value: string) {
  return value.normalize('NFC').toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

export function openDatabase(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });

  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.function('fold', { deterministic: true }, (value) => fold(String(value)));

  db.exec('BEGIN IMMEDIATE');
  try {
    const version = db.prepare('PRAGMA user_version').get()?.user_version;
    if (version === 0) {
      db.exec(`
        CREATE TABLE users (
          id INTEGER PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL
        ) STRICT;
        CREATE TABLE sessions (
          token_hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at INTEGER NOT NULL
        ) STRICT;
        CREATE TABLE employees (
          id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          position TEXT NOT NULL,
          department TEXT NOT NULL
        ) STRICT;
      `);
      const insert = db.prepare('INSERT INTO employees (full_name, position, department) VALUES (?, ?, ?)');
      for (const employee of sampleEmployees) insert.run(...employee);
      db.exec('PRAGMA user_version = 1');
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    db.close();
    throw error;
  }
  return db;
}
