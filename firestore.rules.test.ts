/**
 * Security Rule Verification Harness ("Dirty Dozen" Adversarial Payloads)
 * Verifies the Firestore security invariants defined in security_spec.md against DRAFT_firestore.rules / firestore.rules.
 * Run with @firebase/rules-unit-testing when a Firestore Emulator is active.
 */

export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. PII Cross-Read on /users/{userId}',
    operation: 'get',
    path: '/users/userA',
    actor: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified Email Spoof on /needs',
    operation: 'create',
    path: '/needs/need_spoof',
    actor: { uid: 'attacker', email: 'client@acme.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Owner Spoofing on /businesses create',
    operation: 'create',
    path: '/businesses/biz_spoof',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { id: 'biz_spoof', ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow / Ghost Field Injection (isAdmin: true)',
    operation: 'create',
    path: '/businesses/biz_shadow',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { id: 'biz_shadow', ownerId: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Orphaned Task Write (non-existent businessId)',
    operation: 'create',
    path: '/tasks/task_orphan',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { id: 'task_orphan', businessId: 'missing_biz', ownerId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Cross-Tenant Task Hijack',
    operation: 'create',
    path: '/tasks/task_hijack',
    actor: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: { id: 'task_hijack', businessId: 'biz_owned_by_A', ownerId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Client Privilege Escalation on Task Update (changing loggedHours)',
    operation: 'update',
    path: '/tasks/task_awaiting_feedback',
    actor: { uid: 'clientUid', email: 'client@acme.com', email_verified: true },
    payload: { loggedHours: 999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Terminal State Mutation by Client on Completed Task',
    operation: 'update',
    path: '/tasks/task_completed',
    actor: { uid: 'clientUid', email: 'client@acme.com', email_verified: true },
    payload: { clientFeedback: 'Reopening', status: 'In Progress' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. ID Poisoning on /tasks/{taskId}',
    operation: 'create',
    path: '/tasks/invalid$id_with_special_chars',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Timestamp Spoofing (backdated createdAt)',
    operation: 'create',
    path: '/tasks/task_time_spoof',
    actor: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Blanket List Query Scraping on /tasks',
    operation: 'list',
    path: '/tasks',
    actor: { uid: 'userC', email: 'c@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Client Deleting Business or Notification',
    operation: 'delete',
    path: '/businesses/biz_owned_by_A',
    actor: { uid: 'clientUid', email: 'client@acme.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '13. Client Forging TimeEntry Write',
    operation: 'create',
    path: '/timeEntries/te_forged',
    actor: { uid: 'clientUid', email: 'client@acme.com', email_verified: true },
    payload: { id: 'te_forged', businessId: 'biz_owned_by_A', taskId: 'task_1', ownerId: 'clientUid', hours: 5 },
    expected: 'PERMISSION_DENIED',
  },
];
