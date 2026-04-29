// src/pages/LoginPage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { loginEmail, registerEmail, loginGoogle, loginGithub, resetPassword } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      if (mode === 'reset') {
        await resetPassword(email);
        setMessage('Reset link sent. Check your inbox.');
      } else if (mode === 'register') {
        await registerEmail(email, password);
        navigate('/app');
      } else {
        await loginEmail(email, password);
        navigate('/app');
      }
    } catch (err) {
      setError(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await loginGoogle();
      navigate('/app');
    } catch (err) {
      setError(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGithub = async () => {
    setError('');
    setLoading(true);
    try {
      await loginGithub();
      navigate('/app');
    } catch (err) {
      setError(friendlyError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.root}>
      {/* Animated background grid */}
      <div className={styles.grid} aria-hidden />
      <div className={styles.scanline} aria-hidden />

      <div className={styles.leftPanel}>
        <div className={styles.brand}>
          <span className={styles.logo}>
            <BugIcon />
          </span>
          <span className={styles.brandName}>BugLens</span>
        </div>
        <div className={styles.heroText}>
          <h1 className={styles.headline}>
            Find bugs<br />
            <span className={styles.accent}>before they<br />find you.</span>
          </h1>
          <p className={styles.sub}>
            AI-powered code analysis. Paste code, upload files,<br />
            or connect your GitHub repo directly.
          </p>
          <p className={styles.sub}>
            Made by Pranay and Nikunj
          </p>
        </div>
        <div className={styles.features}>
          {[['01', 'Multi-language support'],
            ['02', 'Screenshot OCR analysis'],
            ['03', 'Live GitHub integration'],
            ['04', 'Detailed fix suggestions'],
          ].map(([num, label]) => (
            <div className={styles.feat} key={num}>
              <span className={styles.featNum}>{num}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.rightPanel}>
        <div className={styles.card}>
          <div className={styles.cardTop}>
            <div className={styles.terminal}>
              <span className={styles.dot} style={{ background: '#ff5f57' }} />
              <span className={styles.dot} style={{ background: '#febc2e' }} />
              <span className={styles.dot} style={{ background: '#28c840' }} />
              <span className={styles.termTitle}>auth.init()</span>
            </div>
          </div>

          <div className={styles.tabs}>
            {['login', 'register'].map((t) => (
              <button
                key={t}
                className={`${styles.tab} ${mode === t ? styles.tabActive : ''}`}
                onClick={() => { setMode(t); setError(''); setMessage(''); }}
              >
                {t === 'login' ? '> sign_in' : '> register'}
              </button>
            ))}
          </div>

          <form className={styles.form} onSubmit={handleSubmit}>
            {mode === 'reset' && (
              <div className={styles.resetBanner}>
                <span>// enter your email to reset password</span>
              </div>
            )}

            <div className={styles.field}>
              <label className={styles.label}>email</label>
              <input
                className={styles.input}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                required
                autoComplete="email"
              />
            </div>

            {mode !== 'reset' && (
              <div className={styles.field}>
                <label className={styles.label}>password</label>
                <input
                  className={styles.input}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  required
                  minLength={6}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                />
              </div>
            )}

            {error && <p className={styles.error}>// error: {error}</p>}
            {message && <p className={styles.success}>// {message}</p>}

            <button className={styles.submitBtn} type="submit" disabled={loading}>
              {loading ? (
                <span className={styles.spinner} />
              ) : mode === 'reset' ? (
                'send_reset_link()'
              ) : mode === 'register' ? (
                'create_account()'
              ) : (
                'authenticate()'
              )}
            </button>

            {mode === 'login' && (
              <button
                type="button"
                className={styles.forgotBtn}
                onClick={() => setMode('reset')}
              >
                forgot password?
              </button>
            )}
            {mode === 'reset' && (
              <button
                type="button"
                className={styles.forgotBtn}
                onClick={() => setMode('login')}
              >
                ← back to login
              </button>
            )}
          </form>

          <div className={styles.divider}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerText}>// or continue with</span>
            <span className={styles.dividerLine} />
          </div>

          <div className={styles.oauthBtns}>
            <button className={styles.oauthBtn} onClick={handleGoogle} disabled={loading}>
              <GoogleIcon />
              <span>Google</span>
            </button>
            <button className={styles.oauthBtn} onClick={handleGithub} disabled={loading}>
              <GithubIcon />
              <span>GitHub</span>
            </button>
          </div>

          <p className={styles.hint}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              className={styles.hintLink}
              onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            >
              {mode === 'login' ? 'Register' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function friendlyError(code) {
  const map = {
    'auth/user-not-found': 'No account found with that email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/email-already-in-use': 'Email already registered.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'Invalid email address.',
    'auth/popup-closed-by-user': 'Popup closed before completing sign-in.',
    'auth/cancelled-popup-request': 'Sign-in cancelled.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return map[code] || 'Something went wrong. Please try again.';
}

function BugIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m8 2 1.88 1.88" /><path d="M14.12 3.88 16 2" />
      <path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1" />
      <path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6" />
      <path d="M12 20v-9" /><path d="M6.53 9C4.6 8.8 3 7.1 3 5" />
      <path d="M6 13H2" /><path d="M3 21c0-2.1 1.7-3.9 3.8-4" />
      <path d="M20.97 5c0 2.1-1.6 3.8-3.5 4" />
      <path d="M22 13h-4" /><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}
