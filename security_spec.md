# TurnFlow Cloud Security Specification

## 1. Data Invariants
1. **Identity & Verification**: Only authenticated users with verified emails (`request.auth.token.email_verified == true`) can read or write any user or store document.
2. **PII Isolation**: User email and display name live strictly in `/users/{userId}/private/profile` and are readable/writable only by that user (`userId == request.auth.uid`) or bootstrapped/registered admin.
3. **Master Gate & Store Ownership**: Every store subcollection (`members`, `sellers`, `queue`, `attending`, `paused`, `history`, `pauseHistory`, `availableHistory`) requires parent store existence and membership (`isStoreMember(storeId)` -> store `ownerId == request.auth.uid` or `exists(/stores/{storeId}/members/{request.auth.uid})` or `isAdmin()`).
4. **Immutable Ownership & Timestamps**: `ownerId`, `storeId`, `uid`, and `createdAt` cannot be modified after creation. `createdAt` (on create) and `updatedAt` (on create and update) must equal `request.time`.
5. **Bounded Data & IDs**: All document IDs (`storeId`, `userId`, `memberUid`, `sellerId`, `recordId`) must match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars. All strings and arrays have strict `.size()` limits (`pauseTypes <= 30`, `lossReasons <= 30`).
6. **Terminal History Locking**: Completed `history`, `pauseHistory`, and `availableHistory` records are outcome-locked after creation (`endTime`, `durationSec`, `sold`, `value`, `items`, `lossReason`, `reason`, `exitReason` cannot be altered; only `sellerName` and `updatedAt` may be synced when renaming a seller, or full override by `isAdmin()`).
7. **Secure List Queries**: Every `allow list` validates `resource.data` ownership/store binding; no blanket `isSignedIn()` list or read rules exist.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Store**: `{ ownerId: uid, name: "Loja", pauseTypes: [], lossReasons: [], adminUser: "a", adminPass: "b", initialized: true, createdAt: now, updatedAt: now, isSuperAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects ghost key `isSuperAdmin`).
2. **Identity Spoofing on Store Create**: Creating `/stores/store_victim` with `{ ownerId: "victim_uid", ... }` by `"attacker_uid"` -> `PERMISSION_DENIED` (`ownerId == request.auth.uid` fails).
3. **Email Spoofing Admin Bypass**: Token with `{ email: "fernandobatistasena@gmail.com", email_verified: false }` attempting to read `/stores/other_store` -> `PERMISSION_DENIED` (`email_verified == true` check blocks unverified email).
4. **PII Cross-User Read**: Authenticated User B attempting `get(/users/userA/private/profile)` -> `PERMISSION_DENIED`.
5. **Client-Forged Timestamp**: Creating `/stores/store_a` with `createdAt: Timestamp.fromMillis(1000)` instead of `serverTimestamp()` -> `PERMISSION_DENIED` (`createdAt == request.time` fails).
6. **Owner Escalation Update**: Store member (not owner) attempting to update `/stores/store_a` `ownerId` or `members` -> `PERMISSION_DENIED`.
7. **1MB ID Poisoning**: Creating `/stores/store_a/sellers/${"x".repeat(500)}` -> `PERMISSION_DENIED` (`isValidId` max 128 chars).
8. **Unbounded Array Exhaustion**: Updating `pauseTypes` with 50 strings -> `PERMISSION_DENIED` (`pauseTypes.size() <= 30`).
9. **Wrong Element Type in Array**: Updating `pauseTypes: [12345]` -> `PERMISSION_DENIED` (`pauseTypes[0] is string`).
10. **Outcome Tampering on Completed Sale**: Non-admin user attempting to update `value: 999999` or `sold: false` on `/stores/store_a/history/att_1` -> `PERMISSION_DENIED` (only `sellerName` & `updatedAt` may change).
11. **Orphan Subcollection Write**: Creating `/stores/nonexistent_store/queue/v1` -> `PERMISSION_DENIED` (`isStoreMember` / `get()` fails when parent does not exist).
12. **Blanket Query Scraping**: Querying `collection(db, "stores")` without `where("ownerId", "==", uid)` -> `PERMISSION_DENIED` (`allow list` inspects `resource.data.ownerId`).
