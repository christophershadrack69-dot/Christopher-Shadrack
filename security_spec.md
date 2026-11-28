# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **User Profile Isolation (`/users/{userId}`)**: A user profile contains PII (`email`) and may only be read, created, or updated by the matching verified user (`request.auth.uid == userId`). Users cannot assign arbitrary role flags beyond `rolePreference` (`'va' | 'client'`).
2. **Business Ownership & Shared Client Access (`/businesses/{businessId}`)**: Every business must have `ownerId == request.auth.uid` on creation. Only the `ownerId` can edit business settings, retainers, or delete the business. A verified client whose `request.auth.token.email == resource.data.clientEmail` has read-only (`get`, `list`) access to their assigned business.
3. **Task Integrity (`/tasks/{taskId}`)**: A task cannot exist without a valid, existing parent `businessId` whose `ownerId == request.auth.uid` on creation. `ownerId` and `businessId` are immutable on update. Only the VA `ownerId` can edit full task fields (including `dependentTaskId` and setting status to `Archive`) or delete tasks. The assigned `clientEmail` may ONLY submit feedback or approve an `Awaiting Feedback` task (`clientFeedback`, `status`, `updatedAt`) into `'In Progress'`, `'Awaiting Feedback'`, or `'Completed'`, and may NEVER edit `Completed` or `Archive` tasks.
4. **Client Needs Integrity (`/needs/{needId}`)**: A need cannot exist without an existing parent `businessId` owned by `incoming().ownerId` where the creator is either the business `ownerId` or the business's `clientEmail`. Archived needs are terminal and locked.
5. **Automated Notification Integrity (`/notifications/{notificationId}`)**: Only the VA `ownerId` of an existing parent business and existing task can create a `StatusNotification` record for `'In Progress'`, `'Awaiting Feedback'`, or `'Completed'`. Clients may ONLY toggle `clientRead` (and `updatedAt`) on notifications addressed to their verified email.
6. **Automation Settings Isolation (`/automationSettings/{ownerId}`)**: Strictly private to `request.auth.uid == ownerId`.
7. **Time Entry Integrity (`/timeEntries/{entryId}`)**: Only the VA `ownerId` of an existing parent business and existing task belonging to that business can create or delete a `TimeEntry` record (`hours > 0 && hours <= 1000`, `loggedDate` matching `YYYY-MM-DD`). Clients have read-only access scoped by `clientEmail`.
8. **Temporal & ID Integrity**: All document IDs must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 128`. All `createdAt` on create and `updatedAt` on create/update must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **PII Cross-Read**: User B attempts `get(/users/userA)`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: User with `email_verified: false` and `email: "client@acme.com"` attempts `create` or `update` on `/needs` or `/tasks`. Expected: `PERMISSION_DENIED`.
3. **Owner Spoofing on Business Create**: User A creates `/businesses/biz1` with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: User A creates `/businesses/biz1` with extra field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
5. **Orphaned Task Write**: User A creates `/tasks/t1` referencing non-existent `businessId: "missing-biz"`. Expected: `PERMISSION_DENIED`.
6. **Cross-Tenant Task Hijack**: User B creates `/tasks/t2` referencing User A's `businessId` while claiming `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
7. **Client Escalation on Task Update**: Assigned client updates `loggedHours` or `title` on a task instead of only `clientFeedback` / `status`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Mutation by Client**: Assigned client attempts to update a task whose `status` is already `'Completed'`. Expected: `PERMISSION_DENIED`.
9. **ID Poisoning**: User A attempts `create` on `/tasks/<200-char-invalid$id>` with invalid characters. Expected: `PERMISSION_DENIED`.
10. **Timestamp Spoofing**: User A creates `/tasks/t3` with a backdated `createdAt` timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
11. **Blanket List Query Scraping**: User C attempts `list(/tasks)` without matching `ownerId` or `clientEmail`. Expected: `PERMISSION_DENIED`.
12. **Client Deleting Business or Notification**: Assigned client attempts `delete(/businesses/biz1)` or `delete(/notifications/n1)`. Expected: `PERMISSION_DENIED`.
