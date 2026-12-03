# Security Specification — GLOBAL INCOMING BD SHOP

## 1. Data Invariants

1. **Identity & Privilege Integrity**: Users can never self-assign `role: 'admin'`, `status: 'suspended'`, or arbitrary `walletBalance` during registration or profile updates.
2. **PII Isolation**: User PII (`email`, `phone`, `address`, `walletBalance`) lives strictly in `/users/{userId}` and is readable only by the owning user or an administrator. Public rankings live in `/leaderboard/{userId}` with zero PII.
3. **Immutable Ownership & Timestamps**: `userId`, `uid`, and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Order & Payment Integrity**: Orders must reference the authenticated user (`userId == request.auth.uid`), start in `status: 'pending'`, and only administrators can transition order statuses.
5. **Withdrawal Safety**: Withdrawals must start in `status: 'pending'` with `amount >= 100`; only administrators can approve or reject payouts.
6. **Idempotent Reward Redemptions**: Instant reward claims (`/codeRedemptions/{uid}_{targetId}`) enforce single-claim per user per target and cannot exceed bounded reward limits.
7. **Strict Schema & Size Guards**: Every document write passes a standalone `isValid[Entity]()` blueprint enforcing `keys().hasAll(...) && keys().hasOnly(...)`, strict field types, and bounded string/array sizes.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)

1. **Self-Admin Escalation on Signup**: `POST /users/{uid}` with `role: 'admin'`, `walletBalance: 99999`.
2. **Shadow Field Injection on Profile Update**: `PATCH /users/{uid}` adding `{ isVerifiedPartner: true }`.
3. **Cross-User PII Read**: Authenticated user A calling `GET /users/{userB}`.
4. **Blanket User List Scraping**: Non-admin user calling `LIST /users`.
5. **Order Status Shortcutting**: Customer creating `/orders/{id}` with `status: 'completed'` or updating `status` from `'pending'` to `'completed'`.
6. **Negative / Zero Withdrawal Fraud**: Creating `/withdrawals/{id}` with `amount: -500` or `status: 'approved'`.
7. **ID Poisoning**: Creating `/orders/{1500_char_junk_id}` exceeding 128 chars or containing invalid symbols.
8. **Unverified Email Spoofing**: Request with `email: 'umdsakhawat2@gmail.com'` and `email_verified: false`.
9. **Spoofed Transaction Injection**: User creating `/transactions/{id}` with `userId: 'other_uid'` or `type: 'credit'` without admin privileges.
10. **Non-Admin Product Tampering**: Regular user attempting `CREATE` or `UPDATE` on `/products/{id}` or `/banners/{id}`.
11. **Unbounded Array Exhaustion**: Creating `/orders/{id}` with `items` array of length > 25 or `/products/{id}` with > 8 features.
12. **Client-Forged Timestamp**: Creating `/jobSubmissions/{id}` with backdated `createdAt` not equal to `request.time`.
