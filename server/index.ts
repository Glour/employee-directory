import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './database.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const db = openDatabase(resolve(process.env.DATABASE_PATH ?? 'data/employees.sqlite'));
const clientDirectory = fileURLToPath(new URL('../client/', import.meta.url));
const server = createApp(db, clientDirectory).listen(port, host, () => {
  console.log(`Список сотрудников: http://${host}:${port}`);
});

function shutdown() {
  server.close(() => db.close());
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
