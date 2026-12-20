# Before you ship

## 20 security checks for web apps

Start with a staging build and two test accounts you control. For each applicable item, record the test result or the provider setting you verified. Skip features your app doesn't use. Revisit them when the architecture changes.

### Sign-in and identity

- [ ] **01 · Username length** — Enforce the same length limits in the form and on the server. Reject oversized names before account lookup.
- [ ] **02 · Lookalike usernames** — Define allowed characters and case rules. Apply the same rules to signup, sign-in and uniqueness checks. Keep display names separate from account IDs.
- [ ] **03 · Password checks** — Limit repeated checks by account as well as by traffic source. Confirm the limit expires and a second user can still sign in. [OWASP login throttling](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html#login-throttling)
- [ ] **04 · One-time codes** — Check expiration, retry limits, replacement and single use. If two confirmations arrive together, only one should succeed. [OWASP verification codes](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html#one-time-password-otp-handling-and-storage)
- [ ] **05 · Microsoft sign-in** — Validate issuer, audience and tenant. Link accounts to stable verified identifiers instead of relying on an email address. [Microsoft claims validation](https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation)
- [ ] **06 · SAML** — Use a maintained library to verify signatures, audience, recipient, request correlation and expiry. [OWASP SAML guidance](https://cheatsheetseries.owasp.org/cheatsheets/SAML_Security_Cheat_Sheet.html)
- [ ] **07 · GraphQL** — Count each sensitive operation toward the relevant limit, including operations inside a batch. [OWASP GraphQL guidance](https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html)

### Sessions and data access

- [ ] **08 · Token generation** — Generate session IDs, reset links and verification codes with a cryptographically secure random generator.
- [ ] **09 · Secret comparisons** — Use established verification functions for passwords and constant-time comparisons for fixed-length secret digests.
- [ ] **10 · Session cookies** — Use a maintained session implementation with opaque IDs, expiry and revocation. Confirm that signing out ends access. [OWASP sessions](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [ ] **11 · JWTs** — Configure permitted algorithms, keys, issuer and audience on the server. Verify signatures and expiry using a maintained library. [OWASP REST security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)
- [ ] **12 · Data ownership** — Confirm each test account can read and change only its own private records. Check permissions on views as well as tables if using row-level security. [OWASP authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [PostgreSQL views](https://www.postgresql.org/docs/current/sql-createview.html)

### Requests and rendering

- [ ] **13 · Input size** — Limit request bytes and field lengths before expensive validation. Choose simple, bounded patterns. [OWASP input validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [ ] **14 · Object properties** — Accept only documented fields and types. Avoid recursively merging untrusted data into application objects. [OWASP prototype pollution prevention](https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html)
- [ ] **15 · Templates** — Keep template source under application control. Render user text as data and escape it for its destination.
- [ ] **16 · XML** — Disable external entity and DTD processing when parsing untrusted XML. Reject unused input formats. [OWASP XML guidance](https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html)
- [ ] **17 · WebSockets** — Validate the origin, check permissions for each operation and end access when a session expires. [OWASP WebSocket guidance](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)

### Hosting and traffic

- [ ] **18 · HTTP/2** — Confirm the hosting provider or server has applied the Rapid Reset mitigations and has traffic limits in place. [NIST advisory](https://nvd.nist.gov/vuln/detail/CVE-2023-44487)
- [ ] **19 · Proxies** — Keep proxies and servers updated. Require consistent message framing along the entire request path and reject ambiguous requests. [HTTP message framing](https://www.rfc-editor.org/rfc/rfc9112.html#section-6)
- [ ] **20 · Caching** — Check that account responses use private, no-store caching. Confirm the CDN respects those settings and uses trusted inputs for public cache keys. [OWASP session caching](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#web-content-caching)
