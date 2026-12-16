# Security & Trust Boundaries

Never trade security controls for minimalism. Defend every trust boundary explicitly:

## 1. Input Validation & Injection Defense
- **Parse at every boundary:** Validate HTTP bodies, query params, headers, env vars, webhooks, files, LLM outputs, and third-party API payloads using the stack's schema validator before use.
- **SQL / NoSQL / Command injection:** Use parameterized queries or ORM bindings only. Never build shell commands via string concatenation with untrusted input — pass argument arrays (`execFile`/`spawn` with `shell: false`).
- **XSS & HTML safety:** Escape untrusted strings before HTML interpolation; escape `<` (`\u003c`) when embedding JSON inside `<script>` tags; prefer `textContent` / `createElement` over `innerHTML`.

## 2. Auth, AuthZ, CSRF & Rate Limiting
- **Auth & ownership on every handler:** Authenticate the caller and verify resource ownership/role permissions server-side on every sensitive route or mutation — never rely on hidden UI controls.
- **CSRF protection:** For cookie-authenticated state-changing endpoints, enforce `SameSite=Lax|Strict` cookies plus CSRF tokens or strict `Origin`/`Referer` verification.
- **Rate limiting & abuse ceilings:** Apply per-IP / per-user rate limits and payload size caps on auth, password reset, upload, webhook, and expensive AI/search endpoints.

## 3. File Uploads, SSRF & Open Redirects
- **Server-side file upload validation:** Never trust client MIME types or file extensions. Verify **magic bytes** server-side, enforce strict size ceilings, store outside the web root with generated random filenames, and **re-encode images/media** to strip embedded payloads and EXIF metadata.
- **SSRF defense:** When fetching user-supplied URLs server-side, enforce an explicit `https://` allowlist or block private/loopback/link-local/metadata IP ranges (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`, `::1`) **after** DNS resolution, and disable untrusted redirect chains.
- **Open redirects:** Allow relative paths only or validate redirect targets against an exact origin allowlist.

## 4. Secrets & Fail-Closed Error Handling
- **Never commit or log secrets:** Keep `.env*`, private keys, and tokens out of git, logs, error responses, and client bundles.
- **Secret rotation rule:** If a secret is ever committed or leaked, **rotate/revoke it immediately** — rewriting git history does **not** revoke an exposed secret.
- **Fail closed:** Return safe, generic external error messages while logging structured internal context (with tokens/PII redacted).
