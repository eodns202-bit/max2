# Security Specification — Max's First App

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`settlements`, `cardioLogs`, `weightEntries`, `customExercises`, `wishlist`) is readable and writable exclusively by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Master Gate**: Every subcollection document requires an existing parent `/users/{userId}` document (`exists(/databases/$(database)/documents/users/$(userId))`) and `ownerId == request.auth.uid`.
3. **No Shadow Fields**: Every `create` validates exact required and allowed key sets (`hasAll` + `hasOnly`), and every `update` uses action-based `affectedKeys().hasOnly(...)` combined with full `isValid[Entity](incoming())`.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, `dateKey`, `exerciseId`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
5. **Path Hardening & Size Bounds**: Every document ID path variable is validated by `isValidId()` (or `isValidDateKey()` for settlements) on `get`, `create`, `update`, and `delete`. Every string has an explicit `.size()` bound; every numeric metric has explicit min/max bounds.
6. **Zero PII Exposure**: No email, phone, or address fields are stored in Firestore; user documents have no `list` permission.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Cross-User Read**: User B reads `/users/{userA}/settlements/2026-12-08` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creates `/users/{uid}` -> `PERMISSION_DENIED`.
3. **Owner Spoofing**: User A creates `/users/{userA}/cardioLogs/cd-1` with `ownerId: userB` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A creates settlement with extra ghost field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Orphaned Subcollection Write**: User A creates `/users/{userA}/wishlist/wl-1` before parent `/users/{userA}` exists -> `PERMISSION_DENIED`.
6. **Document ID Poisoning**: User A writes `/users/{userA}/cardioLogs/<1500-char-junk>` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: User A writes `createdAt` with a client-supplied past timestamp instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: User A updates settlement changing `createdAt` or `ownerId` -> `PERMISSION_DENIED`.
9. **Grade-Amount Mismatch**: User A creates settlement with `grade: 'best'` and `amount: 9999999` -> `PERMISSION_DENIED`.
10. **Oversized String DoW Attack**: User A creates `companionMemo` with 500 characters (`maxLength: 100`) -> `PERMISSION_DENIED`.
11. **Value Poisoning on Update**: User A updates wishlist `price` to a string `"free"` or negative `-100` -> `PERMISSION_DENIED`.
12. **Blanket User Directory Scraping**: User A runs `list` on `/users` -> `PERMISSION_DENIED`.
