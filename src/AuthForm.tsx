import { useState, type FormEvent } from 'react';
import { api, errorMessage, type User } from './api';
import { Brand } from './Identity';

export function AuthForm({ onLogin }: { onLogin: (user: User) => void }) {
  const [registering, setRegistering] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError('');
    setPending(true);
    try {
      const { user } = await api<{ user: User }>(registering ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: fields.get('email'), password: fields.get('password') }),
      });
      onLogin(user);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-cover">
        <Brand />
        <div className="auth-cover-title">Список<br />сотрудников</div>
        <div className="auth-mosaic" aria-hidden="true">{Array.from({ length: 16 }, (_, index) => <span key={index} />)}</div>
      </div>
      <section className="auth-panel" aria-labelledby="auth-title">
        <h1 id="auth-title">{registering ? 'Регистрация' : 'Вход в справочник'}</h1>
        <form className="form-stack" onSubmit={submit}>
          <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
          <label>
            Пароль
            <input key={String(registering)} name="password" type="password" required minLength={8} maxLength={128}
              autoComplete={registering ? 'new-password' : 'current-password'}
              aria-describedby={registering ? 'password-hint' : undefined} />
            {registering && <span id="password-hint" className="hint">От 8 до 128 символов</span>}
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="button primary" disabled={pending}>
            {pending ? 'Подождите…' : registering ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>
        <p className="auth-switch">
          {registering ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'}{' '}
          <button className="text-button" type="button" disabled={pending} onClick={() => {
            setError('');
            setRegistering(!registering);
          }}>{registering ? 'Войти' : 'Создать аккаунт'}</button>
        </p>
      </section>
    </main>
  );
}
