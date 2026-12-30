import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount() {
    setMode('login');
    setEmail('demo@issueflow.dev');
    setPassword('password123');
    setError('');
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2>{mode === 'login' ? 'Sign in to IssueFlow' : 'Create Developer Account'}</h2>
        <p className="muted">
          Track bugs, triage priorities, and collaborate across modules in one lightweight workspace.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="stack">
          {mode === 'register' && (
            <label>
              Full Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Sandip Sharma"
                required
                minLength={2}
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              required
              minLength={6}
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          {mode === 'login' ? (
            <>
              <button type="button" className="link-btn" onClick={fillDemoAccount}>
                Fill Demo Credentials (demo@issueflow.dev)
              </button>
              <button type="button" className="link-btn" onClick={() => setMode('register')}>
                Need an account? Register
              </button>
            </>
          ) : (
            <button type="button" className="link-btn" onClick={() => setMode('login')}>
              Already have an account? Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
