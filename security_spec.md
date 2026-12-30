# Security Specification — บัลลังก์เก้าอาณาจักร (Cloud Save)

## 1. Data Invariants
1. A cloud save document exists exclusively at `/users/{userId}/saves/current`. No arbitrary `saveId` values or list queries are permitted.
2. Only the owning authenticated user (`request.auth.uid == userId`) can read (`get`), create, update, or delete their own save document. All write operations additionally require `request.auth.token.email_verified == true`.
3. `ownerId` must equal both the path `{userId}` and `request.auth.uid` on `create`, and is immutable on `update`.
4. `createdAt` must equal `request.time` on `create` and is immutable on `update`. `updatedAt` must equal `request.time` on both `create` and `update`.
5. Strict key allowlists (`hasAll` + `hasOnly` on `create`, `affectedKeys().hasOnly(...)` on `update`) prevent shadow/ghost fields.
6. All arrays in `meta` and `gameState` are strictly bounded in size (Total Array Guarding) to prevent resource exhaustion.
7. `gameState` uses native Firestore maps and a flat `boardCells` array of length 35 (no nested arrays, no JSON strings).

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` reading `/users/alice/saves/current`.
2. **Cross-user read**: Authenticated as `bob`, reading `/users/alice/saves/current`.
3. **Cross-user write / UID spoof**: Authenticated as `bob`, writing `ownerId: "alice"` to `/users/bob/saves/current`.
4. **Unverified email write**: Authenticated with `email_verified: false` creating/updating save doc.
5. **Arbitrary saveId poisoning**: Writing to `/users/alice/saves/spam_999` instead of `current`.
6. **Oversized/malformed userId path**: Path variable failing `^[a-zA-Z0-9_\-]+$` or `> 128` chars.
7. **Shadow/Ghost field injection**: Adding `isAdmin: true` or `premium: true` on `create` or `update`.
8. **Immutable field tampering**: Changing `ownerId` or `createdAt` during `update`.
9. **Forged client timestamp**: Passing a fake `updatedAt` timestamp not equal to `request.time`.
10. **Collection list scraping**: Executing a `list` query on `/users/alice/saves`.
11. **Value type poisoning**: Setting `settings.battleSpeed: "instant"` or `meta.bestRound: "999"` or `gameState.boardCells` with size `!= 35`.
12. **Array flooding DoS**: Sending `meta.discoveredCardIds` with `> 200` elements or `gameState.ownedCardIds` with `> 200` elements.

## 3. Red Team Audit Summary
- **Identity Spoofing**: Blocked (`ownerId == userId && ownerId == request.auth.uid`, immutable on update).
- **Email Spoofing**: Blocked (all writes enforce `request.auth.token.email_verified == true`).
- **PII Blanket Access**: Zero public reads, zero blanket `isSignedIn()` reads, zero emails/phones stored in save documents.
- **Query Trust / Scraping**: Blocked (`allow list: if false;`).
- **Shadow Update / Value Poisoning**: Blocked (`isValidUserSave` runs on both `create` and `update`, paired with `hasOnly` and `affectedKeys().hasOnly(...)`).
- **Resource Exhaustion**: Blocked (every string and array enforces explicit `.size()` bounds; `boardCells.size() == 35`).
