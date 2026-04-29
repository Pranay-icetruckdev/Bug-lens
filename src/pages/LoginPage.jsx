// src/pages/LoginPage.jsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BugIcon, GoogleIcon, GithubIcon } from '../components/Icons';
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
