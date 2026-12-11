import { useState, type FormEvent } from 'react';
import { api, ApiError, errorMessage, type User } from './api';
import { Brand } from './Identity';
import { Icon } from './Icon';

export function AuthForm({ initialEmail, onLogin }: { initialEmail: string; onLogin: (user: User) => void }) {
  const [registering, setRegistering] = useState(false);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<{ message: string; badCredentials: boolean } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError(null);
    setPending(true);
    try {
      const { user } = await api<{ user: User }>(registering ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: fields.get('email'), password: fields.get('password') }),
      });
      onLogin(user);
    } catch (error) {
      setError({ message: errorMessage(error), badCredentials: !registering && error instanceof ApiError && error.status === 401 });
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth-shell">
      <Brand />
      <section className="auth-panel" aria-labelledby="auth-title">
        <h1 id="auth-title">{registering ? 'Регистрация' : 'Вход в справочник'}</h1>
        <form className="form-stack" onSubmit={submit}>
          <div className="auth-field">
            <label htmlFor="auth-email">Email</label>
            <div className="auth-input">
              <Icon name="email" size={17} />
              <input id="auth-email" name="email" type="email" defaultValue={initialEmail} placeholder="name@example.com"
                autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required />
            </div>
          </div>
          <div className="auth-field">
            <label htmlFor="auth-password">Пароль</label>
            <div className="auth-input password-input">
              <Icon name="lock" size={17} />
              <input key={String(registering)} id="auth-password" name="password" type={showPassword ? 'text' : 'password'}
                spellCheck={false} autoCapitalize="none" required minLength={registering ? 8 : undefined} maxLength={128}
                autoComplete={registering ? 'new-password' : 'current-password'}
                aria-describedby={registering ? 'password-hint' : error?.badCredentials ? 'credential-hint' : undefined} />
              <button type="button" className="icon-button password-toggle" aria-controls="auth-password"
                aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'} onClick={() => setShowPassword(!showPassword)}>
                <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
              </button>
            </div>
            {registering && <span id="password-hint" className="hint">От 8 до 128 символов</span>}
          </div>
          {error && <p className="error auth-error" role="alert">{error.message}
            {error.badCredentials && <span id="credential-hint" className="hint">Проверьте пароль, который задали в справочнике. Его можно показать кнопкой с глазом.</span>}
          </p>}
          <button type="submit" className="button primary" disabled={pending}>
            <Icon name={registering ? 'personAdd' : 'login'} size={17} />
            {pending ? 'Подождите…' : registering ? 'Зарегистрироваться' : 'Войти'}
          </button>
        </form>
        <p className="auth-switch">
          {registering ? 'Уже есть аккаунт?' : 'Ещё нет аккаунта?'}{' '}
          <button className="text-button" type="button" disabled={pending} onClick={() => {
            setError(null);
            setShowPassword(false);
            setRegistering(!registering);
          }}>{registering ? 'Войти' : 'Создать аккаунт'}</button>
        </p>
      </section>
    </main>
  );
}
