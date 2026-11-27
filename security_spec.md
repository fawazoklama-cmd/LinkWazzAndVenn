# LinkWazzAndVenn Security Specification

## 1. Data Invariants
1. Public visitors can only read `settings/{settingId}` (`profile`, `theme`, `general`), active `links` (`isActive == true`), and visible `media` (`isVisible == true`).
2. Public visitors can never list inactive links, hidden media, admin records, or analytics events.
3. Only verified admins (`fawazoklama@gmail.com` with `email_verified == true` or a document in `/admins/{uid}`) can write to `settings`, `links`, `media`, or `admins`, or read `analytics`.
4. Public visitors can only `create` immutable `analytics` events with bounded strings, valid `eventType`, valid `dateKey`, and `timestamp == request.time`.
5. All URLs (`url`, `thumbnail`, `mediaUrl`, `profileImage`) must be validated against `http:`/`https:` or allowed `/src/assets/` paths; `javascript:` and `data:` schemes are blocked.
6. All `createdAt` fields are immutable after creation; `updatedAt` and `timestamp` must equal `request.time`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `settings/profile` -> `PERMISSION_DENIED`.
2. Unverified email spoofing `fawazoklama@gmail.com` (`email_verified: false`) writing to `links` -> `PERMISSION_DENIED`.
3. Shadow field injection (`isAdmin: true`, `ghostField: 1`) on `links` creation -> `PERMISSION_DENIED`.
4. Oversized 2KB ID poisoning on `/links/{linkId}` -> `PERMISSION_DENIED`.
5. Non-admin reading `/analytics` list -> `PERMISSION_DENIED`.
6. Non-admin listing `/links` without `isActive == true` filter -> `PERMISSION_DENIED`.
7. Non-admin listing `/media` without `isVisible == true` filter -> `PERMISSION_DENIED`.
8. Self-privilege escalation by writing `/admins/{uid}` as a non-admin user -> `PERMISSION_DENIED`.
9. Client timestamp tampering (`createdAt` or `timestamp != request.time`) -> `PERMISSION_DENIED`.
10. Updating `createdAt` to a different value on `links` update -> `PERMISSION_DENIED`.
11. Injecting oversized string (`> 1024` chars) into `url` or `bio` -> `PERMISSION_DENIED`.
12. Deleting `settings/profile` even as admin -> `PERMISSION_DENIED`.
