import { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, ApiError, errorMessage, type User } from './api';
import { AuthForm } from './AuthForm';
import { Directory } from './Directory';
import './styles.css';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');
  const onSessionEnd = useCallback(() => setUser(null), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api<{ user: User }>('/auth/me', { signal: controller.signal })
      .then(({ user }) => setUser(user))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.status === 401) setUser(null);
        else setError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh]);

  async function logout() {
    setLoggingOut(true);
    setError('');
    try {
      await api('/auth/logout', { method: 'POST', body: '{}' });
      onSessionEnd();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar-content">
          <div className="brand"><span className="brand-mark" aria-hidden="true">▤</span> Справочник</div>
          {user && <div className="account">
            <span className="account-email">{user.email}</span>
            <button type="button" className="button secondary" disabled={loggingOut} onClick={logout}>Выйти</button>
          </div>}
        </div>
      </header>
      {user && error && <p className="directory-shell error" role="alert">{error}</p>}
      {loading ? <main className="auth-shell" role="status">Загружаем…</main> : user ? (
        <Directory onSessionEnd={onSessionEnd} />
      ) : error ? (
        <main className="auth-shell"><section className="auth-panel">
          <p className="error" role="alert">{error}</p>
          <button type="button" className="button secondary" onClick={() => setRefresh((value) => value + 1)}>Повторить</button>
        </section></main>
      ) : <AuthForm onLogin={setUser} />}
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
