// src/utils/github.js

export async function fetchUserRepos(token) {
  const res = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!res.ok) throw new Error('Failed to fetch repos');
  return res.json();
}

export async function fetchRepoContents(token, owner, repo, path = '') {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
    }
  );
  if (!res.ok) throw new Error('Failed to fetch repo contents');
  return res.json();
}

export async function fetchFileContent(token, owner, repo, path) {
  const res = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${path}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
      },
    }
  );
  if (!res.ok) throw new Error('Failed to fetch file');
  const data = await res.json();
  // GitHub returns base64 encoded content
  const content = atob(data.content.replace(/\n/g, ''));
  return { content, sha: data.sha, path: data.path };
}

export const CODE_EXTENSIONS = new Set([
  'js', 'jsx', 'ts', 'tsx', 'py', 'java', 'c', 'cpp', 'cs', 'go',
  'rb', 'php', 'rs', 'swift', 'kt', 'vue', 'svelte', 'html', 'css',
  'scss', 'json', 'yaml', 'yml', 'sh', 'bash', 'sql', 'r', 'dart',
]);

export function isCodeFile(filename) {
  const ext = filename.split('.').pop()?.toLowerCase();
  return CODE_EXTENSIONS.has(ext);
}
