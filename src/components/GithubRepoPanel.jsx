// src/components/GithubRepoPanel.jsx
import { useState, useEffect } from 'react';
import { fetchUserRepos, fetchRepoContents, fetchFileContent, isCodeFile } from '../utils/github';
import styles from './GithubRepoPanel.module.css';

export default function GithubRepoPanel({ token, onFileSelect, onClose }) {
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [path, setPath] = useState('');
  const [contents, setContents] = useState([]);
  const [pathHistory, setPathHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    fetchUserRepos(token)
      .then(setRepos)
      .catch(() => setError('Could not load repos. Re-authenticate with GitHub.'))
      .finally(() => setLoading(false));
  }, [token]);

  const openRepo = async (repo) => {
    setSelectedRepo(repo);
    setPath('');
    setPathHistory([]);
    await loadPath(repo, '');
  };

  const loadPath = async (repo, p) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRepoContents(token, repo.owner.login, repo.name, p);
      const sorted = [...data].sort((a, b) => {
        if (a.type === b.type) return a.name.localeCompare(b.name);
        return a.type === 'dir' ? -1 : 1;
      });
      setContents(sorted);
      setPath(p);
    } catch {
      setError('Failed to load directory.');
    } finally {
      setLoading(false);
    }
  };

  const navigateTo = (item) => {
    if (item.type === 'dir') {
      setPathHistory((h) => [...h, path]);
      loadPath(selectedRepo, item.path);
    } else if (isCodeFile(item.name)) {
      handleSelectFile(item);
    }
  };

  const navigateBack = () => {
    const prev = pathHistory[pathHistory.length - 1] ?? '';
    setPathHistory((h) => h.slice(0, -1));
    loadPath(selectedRepo, prev);
  };

  const handleSelectFile = async (item) => {
    setLoading(true);
    try {
      const { content } = await fetchFileContent(
        token,
        selectedRepo.owner.login,
        selectedRepo.name,
        item.path
      );
      onFileSelect({
        name: item.name,
        path: item.path,
        content,
        repo: selectedRepo.full_name,
      });
      onClose();
    } catch {
      setError('Failed to load file content.');
    } finally {
      setLoading(false);
    }
  };

  const filteredRepos = repos.filter((r) =>
    r.full_name.toLowerCase().includes(search.toLowerCase())
  );

  if (!token) {
    return (
      <div className={styles.panel}>
        <div className={styles.noToken}>
          <span>// GitHub not connected</span>
          <p>Sign in with GitHub to access your repositories.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <GithubIcon />
          {selectedRepo ? (
            <>
              <button className={styles.backBtn} onClick={() => setSelectedRepo(null)}>
                repos
              </button>
              <span className={styles.sep}>/</span>
              <span className={styles.repoName}>{selectedRepo.name}</span>
              {path && (
                <>
                  <span className={styles.sep}>/</span>
                  <span className={styles.pathLabel}>{path}</span>
                </>
              )}
            </>
          ) : (
            <span className={styles.title}>your repositories</span>
          )}
        </div>
        <button className={styles.closeBtn} onClick={onClose}>✕</button>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {!selectedRepo ? (
        <div className={styles.body}>
          <input
            className={styles.searchInput}
            type="text"
            placeholder="search repos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {loading ? (
            <div className={styles.loading}><span className={styles.spinner} /> loading repos...</div>
          ) : (
            <div className={styles.list}>
              {filteredRepos.map((repo) => (
                <button key={repo.id} className={styles.repoItem} onClick={() => openRepo(repo)}>
                  <span className={styles.repoIcon}>
                    {repo.private ? <LockIcon /> : <RepoIcon />}
                  </span>
                  <div className={styles.repoInfo}>
                    <span className={styles.repoTitle}>{repo.full_name}</span>
                    {repo.description && (
                      <span className={styles.repoDesc}>{repo.description}</span>
                    )}
                  </div>
                  <span className={styles.repoLang}>{repo.language}</span>
                </button>
              ))}
              {filteredRepos.length === 0 && (
                <p className={styles.empty}>no repos found</p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className={styles.body}>
          {pathHistory.length > 0 && (
            <button className={styles.dirBack} onClick={navigateBack}>
              ← ..
            </button>
          )}
          {loading ? (
            <div className={styles.loading}><span className={styles.spinner} /> loading...</div>
          ) : (
            <div className={styles.list}>
              {contents.map((item) => (
                <button
                  key={item.sha}
                  className={`${styles.fileItem} ${
                    item.type === 'dir' ? styles.dirItem : ''
                  } ${item.type === 'file' && !isCodeFile(item.name) ? styles.nonCode : ''}`}
                  onClick={() => navigateTo(item)}
                  disabled={item.type === 'file' && !isCodeFile(item.name)}
                >
                  <span className={styles.fileIcon}>
                    {item.type === 'dir' ? <FolderIcon /> : <FileIcon />}
                  </span>
                  <span className={styles.fileName}>{item.name}</span>
                  {item.type === 'file' && <span className={styles.fileSize}>{formatSize(item.size)}</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes}b`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}kb`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}mb`;
}

function GithubIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>;
}
function RepoIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/></svg>;
}
function LockIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
}
function FolderIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>;
}
function FileIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>;
}
