# Security Summary

**Reviewed Files**: 19
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Plaintext affiliate links allowed | `src/lib/catalog.ts`, `firestore.rules` | 219, 91 | `safeHref` and Firestore `products` rules accepted `http://` links even though the form asks for `https://`. | Medium | Fixed | Restricted both client URL validation and database rules to `https://` only, blocking unencrypted links and embedded credentials. |
| Under-reported image storage size | `firestore.rules` | 135 | `product_images` validated `sizeBytes` and `dataBase64.size()` independently, allowing mismatched metadata to under-report the 1 GB quota. | Medium | Fixed | Added bidirectional ratio bounds in `isValidProductImage` tying `sizeBytes` directly to the encoded base64 payload length. |
| Arbitrary analytics date poisoning | `firestore.rules` | 309 | `analytics_daily` allowed creating or updating documents for any date from 2025 through 2099. | Medium | Fixed | Added `isRecentDateKey()` restricting analytics writes to within ±1 day of the server's UTC date (`request.time.date()`). |
| Missing response isolation & error cache guards | `src/server.ts`, `src/lib/firestore-images.server.ts` | 71, 97 | Server responses lacked `object-src 'none'; base-uri 'self'; form-action 'self'`, and image proxy error responses lacked `cache-control: no-store`, upstream size guard, and image sandbox CSP. | Low | Fixed | Added conservative non-breaking CSP directives on app responses, `cache-control: no-store` on image errors, an upstream `content-length` cap, and `default-src 'none'; sandbox` on served image bytes. |
| Permissive contact email check & CR/LF guard | `firestore.rules`, `src/routes/_authenticated/admin.tsx` | 109, 646 | Contact email regex allowed punctuation such as quotes/angle brackets/commas/semicolons, and `mailto:` built from stored email did not explicitly strip CR/LF. | Low | Fixed | Tightened the Firestore email pattern to reject quotes, angle brackets, commas, semicolons, and short TLDs, and stripped `\r`/`\n` before building `mailto:` links. |
| Missing email verification check before upload & auth-first rule order | `src/lib/firestore-images.ts`, `firestore.rules` | 241, 183 | Image upload checked only `auth.currentUser` before calling Firestore, and `products`/`admins` update rules ran validation before checking `isSignedIn()`. | Low | Fixed | Required `auth.currentUser.emailVerified` in client upload checks and moved `isSignedIn()` + `isValidId()` ahead of document schema checks on update rules. |
| Dependency Audit (`bun audit`) | `package.json` | — | Two dev-only transitive advisories reported (`parse5` via `jsdom`, `esbuild` via `vite`/`drizzle-kit`/`tsx`); neither is shipped in browser production bundles. | Low | Needs Follow-Up | Track major upgrades of dev/test tooling (`vite`, `jsdom`, `drizzle-kit`) when upgrading dependencies. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & API Keys | `src/lib/firebase.ts`, `src/server.ts` | No private secrets or service account credentials exist in client or server source code. |
| Access Control (Admin) | `firestore.rules`, `src/routes/_authenticated/admin.tsx` | Database rules enforce `request.auth.token.email_verified == true` and allow only the verified bootstrapped admin email (`sajan21072008@gmail.com`) or an existing `admins/{uid}` record to write catalog/categories/settings/images or read contact messages and analytics. |
| Global Default Deny | `firestore.rules` | Catch-all `match /{document=**} { allow read, write: if false; }` blocks all undeclared collections (and removed the dead `test/connection` read). |
| Image Upload Integrity | `src/lib/firestore-images.ts`, `src/lib/firestore-images.server.ts` | Validates raster magic bytes on both client compression and server delivery, restricts MIME types to WebP/JPEG/PNG, enforces strict base64 decoding, size caps, and `X-Content-Type-Options: nosniff`. |
| Safe Link & Image Rendering | `src/components/buy-button.tsx`, `src/components/product-card.tsx`, `src/components/deal-marquee.tsx` | All external links pass through HTTPS-only `safeHref()` with `rel="sponsored nofollow noopener noreferrer"`, and all image sources pass through `safeImageUrl()`. |
| Output Rendering | `src/routes/*`, `src/components/*` | Uses React JSX text escaping across all user-supplied product, category, and message content; no raw HTML sinks consume untrusted input. |
| Security Headers | `src/server.ts` | Sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP: same-origin-allow-popups`, `HSTS`, `X-Permitted-Cross-Domain-Policies`, `X-DNS-Prefetch-Control`, and conservative `Content-Security-Policy` directives. |

## PoC Verification

### Plaintext `http://` Affiliate Link Submission
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unencrypted External Link Allowed |
| Impact | Medium |
| Affected File | `src/lib/catalog.ts:212`, `firestore.rules:91` |
| Test Scenario | `http://www.amazon.in/dp/B0EXAMPLE` |

#### How It Was Fixed
Restricted `safeHref()` and the Firestore `isValidProduct()` rule to accept only `https://` URLs with no embedded credentials or markup characters.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `http://www.amazon.in/dp/B0EXAMPLE` enters `safeHref()` or a Firestore `products` write | Input reaches URL check |
| 2 | `parsed.protocol !== "https:"` at `src/lib/catalog.ts:218` and `^https://` regex at `firestore.rules:91` evaluate to false | Link rejected |
| 3 | Form shows validation error, Buy button stays disabled, and Firestore denies write | **Handled Safely** |

#### Conclusion
**Fix Verified** - Plaintext `http://` links can no longer be saved to `products` or rendered as clickable affiliate buttons.

### Forged `sizeBytes` Quota Bypass on Image Upload
#### Summary
| Field | Value |
|---|---|
| Issue Type | Storage Quota Metadata Forgery |
| Impact | Medium |
| Affected File | `firestore.rules:135` |
| Test Scenario | Creating a `product_images` document with a 700,000-character `dataBase64` string and `sizeBytes: 1` |

#### How It Was Fixed
Added bidirectional math bounds in `isValidProductImage()` tying `sizeBytes` to the base64 length (`sizeBytes * 4 <= dataBase64.size() * 3 + 4` and `dataBase64.size() * 3 <= sizeBytes * 4 + 12`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct Firestore client submits 700 KB `dataBase64` with `sizeBytes: 1` | Enters `match /product_images/{imageId}` create rule |
| 2 | `data.dataBase64.size() * 3 <= data.sizeBytes * 4 + 12` (`2100000 <= 16`) fails | Schema check returns false |
| 3 | Firestore rejects the write before storage | **Handled Safely** |

#### Conclusion
**Fix Verified** - Stored image metadata cannot materially under-report image payload size.

### Future/Past Date Poisoning in Daily Analytics
#### Summary
| Field | Value |
|---|---|
| Issue Type | Out-of-Window Analytics Write |
| Impact | Medium |
| Affected File | `firestore.rules:304` |
| Test Scenario | Unauthenticated write to `analytics_daily/2099-12-31` with `{ date: "2099-12-31", visits: 1, clicks: 0 }` |

#### How It Was Fixed
Added `isRecentDateKey()` requiring the document date key to fall within ±1 day of `request.time.date()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request writes to `analytics_daily/2099-12-31` | Enters `match /analytics_daily/{dateKey}` create rule |
| 2 | `isRecentDateKey("2099-12-31")` compares parsed date against `request.time.date() + duration.value(1, 'd')` | Returns false |
| 3 | Firestore denies the write | **Handled Safely** |

#### Conclusion
**Fix Verified** - Anonymous traffic counters can only be recorded for the current UTC day (±1 day clock window).

### Oversized or Non-Image Upstream Payload on Image Proxy
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unbounded Proxy Response & Cached Error |
| Impact | Low |
| Affected File | `src/lib/firestore-images.server.ts:97` |
| Test Scenario | `GET /api/public/fb-image/short` or upstream response with `content-length: 5000000` |

#### How It Was Fixed
Added `content-length` upper-bound check before JSON parsing, `cache-control: no-store` on all error responses, and `content-security-policy: default-src 'none'; sandbox` on served image bytes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Invalid ID arrives at `/api/public/fb-image/short` | Fails `SAFE_IMAGE_ID_REGEX` check -> `404` |
| 2 | Upstream returns `content-length > 2_000_000` | Rejected before parsing -> `502` with `cache-control: no-store` |
| 3 | Valid image bytes return with `nosniff`, `same-origin`, and sandbox CSP | **Handled Safely** |

#### Conclusion
**Fix Verified** - Invalid IDs, oversized upstream responses, and error states are rejected safely without caching bad responses.
