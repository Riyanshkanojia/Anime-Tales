import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import './Login.css';

export default function Login() {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  const { user, signIn, signUp, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/my-list';

  useDocumentTitle(mode === 'login' ? 'Sign In' : 'Create Account');

  if (user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn({ email, password });
        navigate(redirectTo, { replace: true });
      } else {
        const res = await signUp({ email, password, username });
        if (res?.session) {
          navigate(redirectTo, { replace: true });
        } else {
          setInfo('Account created! Please check your email to confirm your address before signing in.');
          setMode('login');
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell container auth-page">
      <div className="auth-card">
        <div>
          <p className="section-eyebrow">Anime-tales Account</p>
          <h1 className="auth-title">
            {mode === 'login' ? 'Welcome back' : 'Join Anime-tales'}
          </h1>
          <p className="auth-subtitle">
            {mode === 'login'
              ? 'Sign in to cast verdicts, write reviews, and manage your anime lists.'
              : 'Create an account to give every story your verdict.'}
          </p>
        </div>

        {!isConfigured && (
          <div className="setup-notice" role="status">
            <Info size={18} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 2 }} />
            <div>
              Supabase environment variables are not configured yet. Add{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code>.env</code> to enable authentication.
            </div>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="auth-field">
              <label htmlFor="auth-username" className="auth-label">
                Display Name
              </label>
              <input
                id="auth-username"
                type="text"
                className="input"
                placeholder="e.g. Akira"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                minLength={2}
                maxLength={32}
                disabled={!isConfigured}
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email" className="auth-label">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={!isConfigured}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              disabled={!isConfigured}
            />
          </div>

          {error && (
            <div role="alert" className="form-feedback form-feedback--error">
              {error}
            </div>
          )}
          {info && (
            <div role="status" className="form-feedback form-feedback--success">
              {info}
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy || !isConfigured}
            style={{ width: '100%', marginTop: '0.25rem' }}
          >
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? 'New to Anime-tales?' : 'Already have an account?'}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError(null);
              setInfo(null);
            }}
          >
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
