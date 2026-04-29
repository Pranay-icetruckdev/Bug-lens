// src/pages/AppPage.jsx
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GithubRepoPanel from '../components/GithubRepoPanel';
import styles from './AppPage.module.css';

const GEMINI_MODEL = 'gemini-2.5-flash';

export default function AppPage() {
  const { user, logout, githubToken } = useAuth();
  const navigate = useNavigate();

  // Input state
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [screenshots, setScreenshots] = useState([]); // [{name, base64, type}]
  const [uploadedFile, setUploadedFile] = useState(null);
  const [activeSource, setActiveSource] = useState('paste'); // 'paste' | 'file' | 'github'
  const [showGithub, setShowGithub] = useState(false);
  const [githubFile, setGithubFile] = useState(null);

  // Analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [streamText, setStreamText] = useState('');

  const fileInputRef = useRef(null);
  const screenshotInputRef = useRef(null);
  const codeRef = useRef(null);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // File upload handler
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadedFile({ name: file.name, content: ev.target.result });
      setCode(ev.target.result);
      setActiveSource('file');
    };
    reader.readAsText(file);
  };

  // Screenshot upload handler
  const handleScreenshotUpload = (e) => {
    const files = Array.from(e.target.files);
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const base64 = ev.target.result.split(',')[1];
        setScreenshots((prev) => [
          ...prev,
          { name: file.name, base64, type: file.type, preview: ev.target.result },
        ]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeScreenshot = (idx) => {
    setScreenshots((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleGithubFileSelect = (fileData) => {
    setGithubFile(fileData);
    setCode(fileData.content);
    setActiveSource('github');
  };

  // Build analysis prompt
  const buildPrompt = () => {
    const codeContent = activeSource === 'github'
      ? `File: ${githubFile?.repo}/${githubFile?.path}\n\`\`\`\n${code}\n\`\`\``
      : activeSource === 'file'
      ? `File: ${uploadedFile?.name}\n\`\`\`\n${code}\n\`\`\``
      : `\`\`\`\n${code}\n\`\`\``;

    const instrSection = description.trim()
      ? `\n\nSpecific instructions from user:\n${description}`
      : '';

    const screenshotNote = screenshots.length > 0
      ? `\n\nNote: ${screenshots.length} screenshot(s) attached — analyze them for visible error messages, stack traces, or UI issues.`
      : '';

    return `You are BugLens, an expert AI code debugger. Analyze the following code for bugs, errors, security issues, and performance problems.

${codeContent}${instrSection}${screenshotNote}

Provide a detailed analysis in this EXACT JSON format:
{
  "summary": "1–2 sentence overall assessment",
  "severity": "critical|high|medium|low|clean",
  "bugs": [
    {
      "id": "BUG-001",
      "type": "bug|security|performance|warning|style",
      "severity": "critical|high|medium|low",
      "line": "line number or range or null",
      "title": "short title",
      "description": "detailed explanation",
      "fix": "exact code fix or detailed suggestion",
      "impact": "what happens if not fixed"
    }
  ],
  "positives": ["thing done well", "..."],
  "fixedCode": "the complete corrected code (only if bugs were found, otherwise empty string)"
}

Return ONLY valid JSON. No markdown, no explanation outside JSON.`;
  };

  // Main analyze function
  const analyze = async () => {
    const sourceCode = code.trim();
    if (!sourceCode && screenshots.length === 0) {
      setError('Please paste code, upload a file, or add screenshots to analyze.');
      return;
    }

    setAnalyzing(true);
    setResult(null);
    setError('');
    setStreamText('');

    try {
      const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

      if (!GEMINI_API_KEY) {
        throw new Error('Gemini API key not configured. Please set VITE_GEMINI_API_KEY in your environment.');
      }

      // Build Gemini API request format
      const parts = [];

      // Add text prompt first
      parts.push({ text: buildPrompt() });

      // Add screenshots as images if present
      screenshots.forEach((sc) => {
        parts.push({
          inlineData: {
            mimeType: sc.type,
            data: sc.base64,
          },
        });
      });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts,
              },
            ],
            generationConfig: {
              maxOutputTokens: 4096,
              temperature: 0.2,
            },
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Gemini API request failed');
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

      if (!text) {
        throw new Error('No response from Gemini API');
      }

      // Parse JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('Could not parse analysis results.');
      const parsed = JSON.parse(jsonMatch[0]);
      setResult(parsed);
    } catch (err) {
      setError(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const clearAll = () => {
    setCode('');
    setDescription('');
    setScreenshots([]);
    setUploadedFile(null);
    setGithubFile(null);
    setActiveSource('paste');
    setResult(null);
    setError('');
    setStreamText('');
  };

  const severityColor = (s) => {
    const map = { critical: 'var(--red)', high: 'var(--amber)', medium: 'var(--blue)', low: 'var(--text-2)', clean: 'var(--accent)' };
    return map[s] || 'var(--text-2)';
  };

  const typeIcon = (t) => {
    const map = { bug: '⚠', security: '🔒', performance: '⚡', warning: '⚡', style: '✦' };
    return map[t] || '•';
  };

  return (
    <div className={styles.root}>
      {/* Top nav */}
      <nav className={styles.nav}>
        <div className={styles.navLeft}>
          <span className={styles.navLogo}>
            <BugIcon />
            <span>BugLens</span>
          </span>
          <span className={styles.navDivider} />
          <span className={styles.navStatus}>
            <span className={styles.statusDot} />
            ready
          </span>
        </div>
        <div className={styles.navRight}>
          <span className={styles.userEmail}>{user?.email || user?.displayName}</span>
          <button className={styles.logoutBtn} onClick={handleLogout}>
            sign_out()
          </button>
        </div>
      </nav>

      <div className={styles.layout}>
        {/* Left: Input Panel */}
        <div className={styles.inputPanel}>
          {/* Source selector */}
          <div className={styles.sourceTabs}>
            <button
              className={`${styles.sourceTab} ${activeSource === 'paste' ? styles.sourceTabActive : ''}`}
              onClick={() => setActiveSource('paste')}
            >
              <PasteIcon /> paste code
            </button>
            <button
              className={`${styles.sourceTab} ${activeSource === 'file' ? styles.sourceTabActive : ''}`}
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon /> upload file
              {uploadedFile && <span className={styles.badge}>{uploadedFile.name}</span>}
            </button>
            <button
              className={`${styles.sourceTab} ${activeSource === 'github' ? styles.sourceTabActive : ''}`}
              onClick={() => setShowGithub(!showGithub)}
            >
              <GithubIcon /> github
              {githubFile && <span className={styles.badge}>{githubFile.name}</span>}
              {!githubToken && <span className={styles.lockTag}>!</span>}
            </button>
            <input ref={fileInputRef} type="file" accept=".js,.jsx,.ts,.tsx,.py,.java,.c,.cpp,.cs,.go,.rb,.php,.rs,.swift,.kt,.vue,.html,.css,.json,.yaml,.yml,.sh,.sql" style={{ display: 'none' }} onChange={handleFileUpload} />
            <input ref={screenshotInputRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleScreenshotUpload} />
          </div>

          {/* GitHub panel */}
          {showGithub && (
            <div className={styles.githubWrapper}>
              <GithubRepoPanel
                token={githubToken}
                onFileSelect={handleGithubFileSelect}
                onClose={() => setShowGithub(false)}
              />
            </div>
          )}

          {/* Code editor */}
          <div className={styles.editorContainer}>
            <div className={styles.editorHeader}>
              <span className={styles.editorLabel}>
                {activeSource === 'github' && githubFile
                  ? `// ${githubFile.repo}/${githubFile.path}`
                  : activeSource === 'file' && uploadedFile
                  ? `// ${uploadedFile.name}`
                  : '// paste your code here'}
              </span>
              {code && (
                <button className={styles.clearCodeBtn} onClick={() => { setCode(''); setUploadedFile(null); setGithubFile(null); setActiveSource('paste'); }}>
                  clear
                </button>
              )}
            </div>
            <textarea
              ref={codeRef}
              className={styles.codeArea}
              value={code}
              onChange={(e) => { setCode(e.target.value); setActiveSource('paste'); }}
              placeholder={`// Paste your code here...\n// or upload a file above\n// or connect your GitHub repo\n\nfunction example() {\n  // Your code will be analyzed for:\n  // • Bugs & logic errors\n  // • Security vulnerabilities  \n  // • Performance issues\n  // • Best practice violations\n}`}
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
            />
          </div>

          {/* Description / instructions */}
          <div className={styles.descContainer}>
            <label className={styles.descLabel}>// specific instructions (optional)</label>
            <textarea
              className={styles.descArea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Focus on the authentication logic, check for SQL injection, review the async error handling..."
              rows={3}
            />
          </div>

          {/* Screenshots */}
          <div className={styles.screenshotSection}>
            <div className={styles.screenshotHeader}>
              <span className={styles.descLabel}>// screenshots / error images</span>
              <button className={styles.addScreenshotBtn} onClick={() => screenshotInputRef.current?.click()}>
                <UploadIcon /> attach image
              </button>
            </div>
            {screenshots.length > 0 && (
              <div className={styles.screenshotList}>
                {screenshots.map((sc, i) => (
                  <div key={i} className={styles.screenshotItem}>
                    <img src={sc.preview} alt={sc.name} className={styles.screenshotThumb} />
                    <span className={styles.screenshotName}>{sc.name}</span>
                    <button className={styles.removeBtn} onClick={() => removeScreenshot(i)}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Analyze button */}
          <div className={styles.analyzeRow}>
            <button
              className={styles.analyzeBtn}
              onClick={analyze}
              disabled={analyzing || (!code.trim() && screenshots.length === 0)}
            >
              {analyzing ? (
                <>
                  <span className={styles.btnSpinner} />
                  analyzing...
                </>
              ) : (
                <>
                  <BugIcon />
                  run_analysis()
                </>
              )}
            </button>
            {(result || error) && (
              <button className={styles.resetBtn} onClick={clearAll}>
                clear_all()
              </button>
            )}
          </div>

          {error && <div className={styles.errorMsg}>// error: {error}</div>}
        </div>

        {/* Right: Results Panel */}
        <div className={styles.resultsPanel}>
          {!result && !analyzing && (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}><BugIcon /></div>
              <p className={styles.emptyTitle}>no analysis yet</p>
              <p className={styles.emptyDesc}>
                Paste code or upload a file on the left,<br />
                then click <code>run_analysis()</code>
              </p>
              <div className={styles.emptyHints}>
                {['Detects logic bugs', 'Security vulnerabilities', 'Performance issues', 'Provides fix suggestions'].map((h) => (
                  <span key={h} className={styles.emptyHint}>{h}</span>
                ))}
              </div>
            </div>
          )}

          {analyzing && (
            <div className={styles.analyzingState}>
              <div className={styles.analyzingPulse}>
                <BugIcon />
              </div>
              <p className={styles.analyzingText}>scanning for bugs...</p>
              <div className={styles.scanLines}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className={styles.scanLine} style={{ animationDelay: `${i * 0.12}s`, width: `${40 + Math.random() * 50}%` }} />
                ))}
              </div>
            </div>
          )}

          {result && (
            <div className={styles.results}>
              {/* Summary header */}
              <div className={styles.resultHeader}>
                <div className={styles.resultSeverity} style={{ color: severityColor(result.severity) }}>
                  <span className={styles.severityDot} style={{ background: severityColor(result.severity) }} />
                  {result.severity?.toUpperCase()}
                </div>
                <p className={styles.resultSummary}>{result.summary}</p>
                <div className={styles.bugCount}>
                  <span style={{ color: 'var(--red)' }}>{result.bugs?.filter(b => b.severity === 'critical' || b.severity === 'high').length ?? 0} high</span>
                  <span style={{ color: 'var(--amber)' }}>{result.bugs?.filter(b => b.severity === 'medium').length ?? 0} medium</span>
                  <span style={{ color: 'var(--text-2)' }}>{result.bugs?.filter(b => b.severity === 'low').length ?? 0} low</span>
                </div>
              </div>

              {/* Bugs list */}
              {result.bugs?.length > 0 ? (
                <div className={styles.bugList}>
                  {result.bugs.map((bug) => (
                    <BugCard key={bug.id} bug={bug} severityColor={severityColor} typeIcon={typeIcon} />
                  ))}
                </div>
              ) : (
                <div className={styles.cleanCode}>
                  <span className={styles.cleanIcon}>✓</span>
                  <p>No bugs detected. Code looks clean!</p>
                </div>
              )}

              {/* Positives */}
              {result.positives?.length > 0 && (
                <div className={styles.positives}>
                  <h3 className={styles.sectionTitle}>// what's done well</h3>
                  {result.positives.map((p, i) => (
                    <div key={i} className={styles.positive}>
                      <span className={styles.checkIcon}>✓</span>
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Fixed code */}
              {result.fixedCode && (
                <div className={styles.fixedCode}>
                  <div className={styles.fixedHeader}>
                    <h3 className={styles.sectionTitle}>// suggested fix</h3>
                    <button
                      className={styles.copyBtn}
                      onClick={() => navigator.clipboard.writeText(result.fixedCode)}
                    >
                      copy
                    </button>
                  </div>
                  <pre className={styles.fixedPre}><code>{result.fixedCode}</code></pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BugCard({ bug, severityColor, typeIcon }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`${styles.bugCard} ${open ? styles.bugCardOpen : ''}`}
      style={{ '--sev-color': severityColor(bug.severity) }}>
      <button className={styles.bugCardToggle} onClick={() => setOpen(!open)}>
        <span className={styles.bugId}>{bug.id}</span>
        <span className={styles.bugType} style={{ color: severityColor(bug.severity) }}>
          {typeIcon(bug.type)} {bug.type}
        </span>
        <span className={styles.bugTitle}>{bug.title}</span>
        <span className={styles.bugSeverity} style={{ color: severityColor(bug.severity) }}>
          {bug.severity}
        </span>
        {bug.line && <span className={styles.bugLine}>L{bug.line}</span>}
        <span className={styles.bugChevron}>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className={styles.bugBody}>
          <div className={styles.bugSection}>
            <span className={styles.bugSectionLabel}>description</span>
            <p>{bug.description}</p>
          </div>
          {bug.impact && (
            <div className={styles.bugSection}>
              <span className={styles.bugSectionLabel}>impact</span>
              <p>{bug.impact}</p>
            </div>
          )}
          {bug.fix && (
            <div className={styles.bugSection}>
              <span className={styles.bugSectionLabel}>fix</span>
              <pre className={styles.bugFix}><code>{bug.fix}</code></pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BugIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3.003 3.003 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/></svg>;
}
function PasteIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
}
function UploadIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>;
}
function GithubIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>;
}
