import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../dist/server/app.js';
import { openDatabase } from '../dist/server/database.js';

const account = { email: 'alex@example.test', password: 'a good test password' };
const employee = { fullName: 'Алёна Лебедева', position: 'Координатор', department: 'Поддержка' };

async function start(path, run) {
  const db = openDatabase(path);
  const server = createApp(db).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}/api`;

  function request(path, { method = 'GET', body, cookie, contentType = 'application/json' } = {}) {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers['Content-Type'] = contentType;
    return fetch(url + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }

  try {
    await run({ db, request });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
}

async function register(request, options = account) {
  const response = await request('/auth/register', { method: 'POST', body: options });
  assert.equal(response.status, 201);
  const header = response.headers.get('set-cookie');
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=Lax/i);
  assert.equal((await response.json()).user.email, account.email);
  return header.split(';')[0];
}

test('requires a valid session, hashes passwords and revokes sessions on logout', async () => {
  await start(':memory:', async ({ db, request }) => {
    assert.equal((await request('/employees')).status, 401);
    assert.equal((await request('/employees', { method: 'POST', body: employee })).status, 401);
    assert.equal((await request('/auth/register', { method: 'POST', body: { ...account, password: 'short' } })).status, 400);
    assert.equal((await request('/auth/register', { method: 'POST', body: { ...account, email: 'alex\0@example.test' } })).status, 400);
    assert.equal((await request('/auth/register', { method: 'POST' })).status, 415);
    assert.equal((await request('/auth/register', {
      method: 'POST', body: account, contentType: 'application/json; charset=iso-8859-1',
    })).status, 415);

    const cookie = await register(request, { ...account, email: 'Alex@Example.Test' });
    assert.match(db.prepare('SELECT password_hash FROM users').get().password_hash, /^[a-f0-9]{32}:[a-f0-9]{128}$/);
    assert.notEqual(db.prepare('SELECT token_hash FROM sessions').get().token_hash, cookie.split('=')[1]);
    assert.equal((await request('/auth/register', { method: 'POST', body: account })).status, 409);
    assert.equal((await request('/auth/login', { method: 'POST', body: { ...account, password: 'incorrect' } })).status, 401);
    assert.equal((await request('/auth/me', { cookie })).status, 200);

    const logout = await request('/auth/logout', { method: 'POST', body: {}, cookie });
    assert.equal(logout.status, 204);
    assert.equal((await request('/employees', { cookie })).status, 401);
    const login = await request('/auth/login', { method: 'POST', body: account });
    assert.equal(login.status, 200);
    const newCookie = login.headers.get('set-cookie').split(';')[0];
    assert.notEqual(newCookie, cookie);
    assert.equal((await request('/employees', { cookie: newCookie })).status, 200);
  });
});

test('adds validated employees and combines Cyrillic search with a department filter', async () => {
  await start(':memory:', async ({ request }) => {
    const cookie = await register(request);
    assert.equal((await (await request('/employees', { cookie })).json()).employees.length, 5);
    const invalidEmployees = [
      { ...employee, fullName: '  ' },
      { ...employee, position: 5 },
      { ...employee, department: 'я'.repeat(121) },
      { ...employee, fullName: 'Алёна\0Лебедева' },
    ];
    for (const invalid of invalidEmployees) {
      assert.equal((await request('/employees', { method: 'POST', body: invalid, cookie })).status, 400);
    }
    const add = await request('/employees', { method: 'POST', body: { ...employee, position: ` ${employee.position} ` }, cookie });
    assert.equal(add.status, 201);
    assert.equal((await add.json()).employee.position, employee.position);

    const filters = new URLSearchParams({ q: 'АЛЕНА', department: 'Поддержка' });
    const { employees, departments, departmentStats } = await (await request(`/employees?${filters}`, { cookie })).json();
    assert.deepEqual(employees.map((item) => item.fullName), [employee.fullName]);
    assert.ok(departments.includes('Разработка'));
    assert.deepEqual(departmentStats.find((item) => item.department === 'Поддержка'), { department: 'Поддержка', count: 1 });
    assert.equal(departmentStats.reduce((total, item) => total + item.count, 0), 6);
    filters.set('department', 'Разработка');
    assert.deepEqual((await (await request(`/employees?${filters}`, { cookie })).json()).employees, []);
    assert.deepEqual((await (await request('/employees?q=%25', { cookie })).json()).employees, []);
    assert.equal((await request('/employees?q=%00', { cookie })).status, 400);
  });
});

test('preserves the account and added employee across database restarts without duplicating seed data', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'employee-directory-test-'));
  try {
    const path = join(directory, 'directory.sqlite');
    await start(path, async ({ request }) => {
      const cookie = await register(request);
      assert.equal((await request('/employees', { method: 'POST', body: employee, cookie })).status, 201);
    });
    await start(path, async ({ request }) => {
      const login = await request('/auth/login', { method: 'POST', body: account });
      assert.equal(login.status, 200);
      const cookie = login.headers.get('set-cookie').split(';')[0];
      const { employees } = await (await request('/employees', { cookie })).json();
      assert.equal(employees.length, 6);
      assert.ok(employees.some((item) => item.fullName === employee.fullName));
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
