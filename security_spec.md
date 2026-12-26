# Volt & Hammer — Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}/...` belongs solely to the authenticated, email-verified user whose `request.auth.uid == userId` and `resource.data.ownerId == request.auth.uid`.
2. **PII Isolation**: Customer phone numbers and notes are stored strictly under the owner's private subcollection `/users/{userId}/customers/{customerId}`. No cross-user read or list access is allowed.
3. **Referential Integrity**: When creating a rental with a non-empty `customerId`, the referenced customer document must exist (or be created in the same atomic batch via `existsAfter`).
4. **Immutable Audit Fields**: `ownerId` and `createdAt` can never be mutated on update.
5. **Server Timestamp Enforcement**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
6. **Terminal State Lock**: Once a rental reaches `status == 'returned'`, no client updates are allowed to modify it.
7. **Strict Key & Size Bounds**: Every create enforces `hasAll` and `hasOnly`; every update enforces `affectedKeys().hasOnly(...)`; every string has an explicit size bound and IDs match `^[a-zA-Z0-9_\-]+$`.
8. **Secure List Queries**: `allow list` verifies `isOwner(userId) && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read** of `/users/u1/customers/c1` -> `PERMISSION_DENIED`.
2. **Cross-user read** by `u2` on `/users/u1/customers/c1` -> `PERMISSION_DENIED`.
3. **Unverified email write** by `u1` (`email_verified: false`) on `/users/u1/customers/c1` -> `PERMISSION_DENIED`.
4. **Owner spoofing** on create (`ownerId: 'u2'` in `/users/u1/rentals/r1`) -> `PERMISSION_DENIED`.
5. **Shadow field injection** (`isAdmin: true` added to customer create) -> `PERMISSION_DENIED`.
6. **Oversized document ID** (130-char ID poisoning attempt) -> `PERMISSION_DENIED`.
7. **Invalid date/time format** (`date: '26/12/2026'` or `entryTime: '9am'`) -> `PERMISSION_DENIED`.
8. **Negative or zero rate/hours** (`ratePerHour: -5`, `hours: 0`) -> `PERMISSION_DENIED`.
9. **Spoofed timestamp** (`createdAt: clientTimestamp` != `request.time`) -> `PERMISSION_DENIED`.
10. **Orphaned rental reference** (`customerId: 'nonexistent-id'`) -> `PERMISSION_DENIED`.
11. **Mutating a returned rental** (reopening `status: 'active'` after `status: 'returned'`) -> `PERMISSION_DENIED`.
12. **Type poisoning on update** (updating `hours` to `"two"` or `totalAmount` to `true`) -> `PERMISSION_DENIED`.
