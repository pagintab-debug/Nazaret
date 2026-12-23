# Security Specification — GBKP Sektor Nazaret

## 1. Data Invariants
1. Every document ID passes `isValidId(id)` (`^[a-zA-Z0-9_\\-]+$`, length `<= 128`).
2. Self-registration in `/members/{uid}` MUST set `status: 'pending'`, `roleLabel: 'Jemaat'`, `postsCount: 0`, and `uid == request.auth.uid`. Non-admins can never self-approve or escalate roles.
3. Private PII (`email`, `phone`, `fullAddress`) lives strictly in `/members/{uid}/private/contact` readable and writable only by `uid` or `isAdmin()`.
4. Online offering records (`/offerings/{id}`) are private to `donorId == request.auth.uid` or `isAdmin()`, and non-admins can only create with `status: 'pending'` and `amount > 0`.
5. Only approved members (`members/{uid}.status == 'approved'`) or admins can create posts, comments, likes, gallery uploads, and RSVPs.
6. Only admins (bootstrapped verified `pagintab@gmail.com` or UID in `/admins`) can approve/reject members, verify offerings, manage worship schedules, manage running text ticker, update bank accounts/settings, or broadcast notifications to `ALL`.
7. Activity logs (`/activities/{id}`) are immutable records scoped strictly to `userId == request.auth.uid` or `isAdmin()`.
8. Uploaded media blobs (`/media/{id}`) are write-once, size-capped (`<= 280000` chars), and strictly owned by `ownerId == request.auth.uid`.
9. Timestamps (`createdAt`, `updatedAt`) strictly match `request.time`.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. Self-approval on signup: `{ uid: "u1", status: "approved", ... }` from non-admin.
2. Ghost shadow field on member create: `{ uid: "u1", isAdmin: true, ... }`.
3. Cross-user private PII read: `GET /members/u2/private/contact` as `u1`.
4. Unverified admin email spoof: `email: "pagintab@gmail.com", email_verified: false`.
5. Non-admin updating `postsCount` or `status` on `/members/u1`.
6. Pending member creating a post in `/posts/{id}`.
7. Spoofed post `authorId: "other_user"` in `/posts/{id}`.
8. Negative or zero offering amount `{ amount: -50000, status: "verified" }`.
9. Non-admin reading another member's offering confirmation `/offerings/off_other`.
10. Poisoned oversized document ID (`1500` chars) on `/posts/{longId}`.
11. Client-forged `createdAt` timestamp (e.g. year 2020) on `/posts/{id}`.
12. Non-admin modifying `/settings/church` bank account details or `/tickerItems/{id}`.
