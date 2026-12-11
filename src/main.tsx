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
  const [lastEmail, setLastEmail] = useState('');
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
      setLastEmail(user?.email ?? '');
      onSessionEnd();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setLoggingOut(false);
    }
  }

  if (loading) return <main className="auth-shell auth-loading" role="status">Загружаем…</main>;
  if (user) {
    return <Directory email={user.email} loggingOut={loggingOut} accountError={error}
      onLogout={logout} onSessionEnd={onSessionEnd} />;
  }
  if (error) {
    return <main className="auth-shell auth-loading"><section className="auth-panel">
      <p className="error" role="alert">{error}</p>
      <button type="button" className="button secondary" onClick={() => setRefresh((value) => value + 1)}>Повторить</button>
    </section></main>;
  }
  return <AuthForm initialEmail={lastEmail} onLogin={setUser} />;
}

createRoot(document.getElementById('root')!).render(<App />);
