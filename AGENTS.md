# Project Rules — Learn-Table

## GitHub Sync & Security Policy (Mandatory)

1. **Private Repository:** `https://github.com/flukety980-svg/Learn-Table` (`private: true`). Never change visibility to public unless explicitly instructed by the user.
2. **Always Push Every Edit:** After every code, configuration, or documentation change in this project, **always** verify (`tsc`, `vitest`, `vite build` if code changed) and push the latest committed state to GitHub (`flukety980-svg/Learn-Table`) before finishing the task. Never forget to push.
3. **Zero Secrets in Repository:** **NEVER** commit, upload, or hardcode any API keys, tokens, credentials, `.env`, `.env.local`, `GitHub.md`, `Friebase.md`, or Service Account JSON files into git or tracked source files. Keep all Firebase keys exclusively in `.env.local` (gitignored) and document variable names in `.env.example`.
4. **Pre-Push Secret Check:** Before pushing any commit or uploading files, scan staged/tracked files to ensure zero occurrences of `ghp_`, `github_pat_`, `AIzaSy`, or private keys exist.
