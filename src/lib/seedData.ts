import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { addDaysToDate, formatLocalIsoDate, getWeekWindow } from './productivity';

export async function seedSampleWorkspace(ownerId: string): Promise<void> {
  const bizBatch = writeBatch(db);

  const b1Id = `biz_atelier_${crypto.randomUUID().slice(0, 8)}`;
  const b2Id = `biz_kestrel_${crypto.randomUUID().slice(0, 8)}`;
  const b3Id = `biz_northstar_${crypto.randomUUID().slice(0, 8)}`;

  const businesses = [
    {
      id: b1Id,
      ownerId,
      name: 'Atelier Botanicals',
      industry: 'E-Commerce & Skincare',
      clientName: 'Maya Lin',
      clientEmail: 'maya@atelierbotanicals.example.com',
      avatarUrl: '/src/assets/images/avatar_client_founder_1_1795875778783.jpg',
      retainerHoursMonthly: 40,
      hoursLoggedMonthly: 24.5,
      status: 'Active',
      summaryNotes:
        'Weekly inbox triage, wholesale vendor PO follow-ups, Q4 holiday campaign coordination, and Shopify inventory reporting.',
      autoNotifyOnProgress: true,
      autoNotifyOnFeedback: true,
      autoNotifyOnCompleted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: b2Id,
      ownerId,
      name: 'Kestrel Architecture Studio',
      industry: 'Architecture & Design',
      clientName: 'Daniel Park',
      clientEmail: 'daniel@kestrelstudio.example.com',
      avatarUrl: '/src/assets/images/avatar_client_founder_2_1795875778960.jpg',
      retainerHoursMonthly: 30,
      hoursLoggedMonthly: 18,
      status: 'Active',
      summaryNotes:
        'Client proposal assembly, permitting calendar tracking, subcontractor invoice reconciliation, and weekly partner board briefing.',
      autoNotifyOnProgress: true,
      autoNotifyOnFeedback: true,
      autoNotifyOnCompleted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: b3Id,
      ownerId,
      name: 'Northstar Ledger',
      industry: 'B2B FinTech',
      clientName: 'Liam Mercer',
      clientEmail: 'liam@northstarledger.example.com',
      avatarUrl: '/src/assets/images/avatar_client_founder_3_1795875779279.jpg',
      retainerHoursMonthly: 25,
      hoursLoggedMonthly: 11,
      status: 'Onboarding',
      summaryNotes:
        'Executive calendar & travel logistics, board deck formatting, and investor update distribution.',
      autoNotifyOnProgress: true,
      autoNotifyOnFeedback: true,
      autoNotifyOnCompleted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  for (const biz of businesses) {
    bizBatch.set(doc(db, 'businesses', biz.id), biz);
  }

  try {
    await bizBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed_businesses');
  }

  const batch = writeBatch(db);

  const m1Id = `ms_q4launch_${crypto.randomUUID().slice(0, 8)}`;
  const m2Id = `ms_sops_${crypto.randomUUID().slice(0, 8)}`;
  const m3Id = `ms_permit_${crypto.randomUUID().slice(0, 8)}`;
  const m4Id = `ms_board_${crypto.randomUUID().slice(0, 8)}`;

  const milestones = [
    {
      id: m1Id,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Holiday Gift Set Launch Operations',
      description: 'Coordinate supplier packaging deliveries, Shopify SKU setup, and VIP influencer seeding list.',
      startDate: '2026-11-10',
      targetDate: '2026-12-08',
      status: 'In Progress',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: m2Id,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Wholesale Onboarding Playbook',
      description: 'Standardize boutique stockist intake forms, price sheets, and Net-30 invoice templates.',
      startDate: '2026-11-01',
      targetDate: '2026-11-30',
      status: 'In Progress',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: m3Id,
      businessId: b2Id,
      businessName: 'Kestrel Architecture Studio',
      ownerId,
      clientEmail: 'daniel@kestrelstudio.example.com',
      title: 'Civic Pavilion Phase II Permitting',
      description: 'Assemble municipal submission packet, structural consultant sign-offs, and fee receipts.',
      startDate: '2026-11-05',
      targetDate: '2026-12-12',
      status: 'In Progress',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: m4Id,
      businessId: b3Id,
      businessName: 'Northstar Ledger',
      ownerId,
      clientEmail: 'liam@northstarledger.example.com',
      title: 'Q4 Board Briefing & Investor Data Room',
      description: 'Update metrics appendix, coordinate partner scheduling, and refresh dataroom index.',
      startDate: '2026-11-15',
      targetDate: '2026-12-15',
      status: 'Planned',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  for (const ms of milestones) {
    batch.set(doc(db, 'milestones', ms.id), ms);
  }

  const tasks = [
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Finalize packaging vendor purchase orders',
      description: 'Confirm unit counts, embossing proofs, and freight tracking for 2,500 holiday gift boxes.',
      status: 'Completed',
      priority: 'High',
      category: 'Operations',
      dueDate: '2026-11-22',
      estimatedHours: 3,
      loggedHours: 2.5,
      milestoneId: m1Id,
      milestoneTitle: 'Holiday Gift Set Launch Operations',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Prepare 25 VIP creator seeding shipments & address verification',
      description: 'Verify shipping addresses via email and export batch labels for fulfillment.',
      status: 'Awaiting Feedback',
      priority: 'Urgent',
      category: 'Marketing Ops',
      dueDate: '2026-11-30',
      estimatedHours: 4,
      loggedHours: 3.5,
      deliverableUrl: 'https://docs.example.com/atelier-vip-seeding-list',
      milestoneId: m1Id,
      milestoneTitle: 'Holiday Gift Set Launch Operations',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Publish Shopify holiday bundle SKUs and inventory buffers',
      description: 'Configure bundle SKU rules and test checkout discount stacking.',
      status: 'In Progress',
      priority: 'High',
      category: 'E-Commerce',
      dueDate: '2026-12-03',
      estimatedHours: 3,
      loggedHours: 1.5,
      milestoneId: m1Id,
      milestoneTitle: 'Holiday Gift Set Launch Operations',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Draft boutique stockist welcome kit & Net-30 terms sheet',
      description: 'Compile brand guidelines, minimum order rules, and wholesale onboarding checklist.',
      status: 'Completed',
      priority: 'Medium',
      category: 'Documentation',
      dueDate: '2026-11-26',
      estimatedHours: 4,
      loggedHours: 4,
      milestoneId: m2Id,
      milestoneTitle: 'Wholesale Onboarding Playbook',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b2Id,
      businessName: 'Kestrel Architecture Studio',
      ownerId,
      clientEmail: 'daniel@kestrelstudio.example.com',
      title: 'Compile structural engineering sign-off PDFs for municipal portal',
      description: 'Collect stamped drawings from three MEP consultants and verify sheet numbering.',
      status: 'In Progress',
      priority: 'High',
      category: 'Compliance',
      dueDate: '2026-12-02',
      estimatedHours: 5,
      loggedHours: 2.5,
      milestoneId: m3Id,
      milestoneTitle: 'Civic Pavilion Phase II Permitting',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b2Id,
      businessName: 'Kestrel Architecture Studio',
      ownerId,
      clientEmail: 'daniel@kestrelstudio.example.com',
      title: 'Reconcile October subcontractor retainers & send partner summary',
      description: 'Match incoming PDF invoices against studio project codes before monthly payout.',
      status: 'Awaiting Feedback',
      priority: 'Medium',
      category: 'Finance Admin',
      dueDate: '2026-11-29',
      estimatedHours: 3,
      loggedHours: 3,
      deliverableUrl: 'https://docs.example.com/kestrel-oct-reconciliation',
      milestoneId: m3Id,
      milestoneTitle: 'Civic Pavilion Phase II Permitting',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `task_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b3Id,
      businessName: 'Northstar Ledger',
      ownerId,
      clientEmail: 'liam@northstarledger.example.com',
      title: 'Coordinate December board meeting travel & agenda calendar invites',
      description: 'Book flights for 2 board observers and circulate pre-read calendar holds.',
      status: 'In Progress',
      priority: 'Medium',
      category: 'Executive Support',
      dueDate: '2026-12-05',
      estimatedHours: 3,
      loggedHours: 2,
      milestoneId: m4Id,
      milestoneTitle: 'Q4 Board Briefing & Investor Data Room',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  for (const task of tasks) {
    batch.set(doc(db, 'tasks', task.id), task);
  }

  const needs = [
    {
      id: `need_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b1Id,
      businessName: 'Atelier Botanicals',
      ownerId,
      clientEmail: 'maya@atelierbotanicals.example.com',
      title: 'Need weekly Monday morning Shopify low-stock alert digest',
      details: 'Flag any SKU below 35 units before weekly replenishment order goes out at 10 AM.',
      needType: 'Recurring Need',
      urgency: 'Priority',
      status: 'Open',
      submittedBy: 'client',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `need_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b2Id,
      businessName: 'Kestrel Architecture Studio',
      ownerId,
      clientEmail: 'daniel@kestrelstudio.example.com',
      title: 'Updated municipal zoning portal credentials & 2FA backup contact',
      details: 'Required to upload revised site elevations without delaying review window.',
      needType: 'Access & Assets',
      urgency: 'Critical',
      status: 'Open',
      submittedBy: 'va',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    {
      id: `need_${crypto.randomUUID().slice(0, 10)}`,
      businessId: b3Id,
      businessName: 'Northstar Ledger',
      ownerId,
      clientEmail: 'liam@northstarledger.example.com',
      title: 'Q4 investor update email list clean-up before Dec 10 send',
      details: 'Remove bounced angel contacts and add 4 new Q3 syndicate LPs.',
      needType: 'Request',
      urgency: 'Normal',
      status: 'Open',
      submittedBy: 'client',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
  ];

  for (const need of needs) {
    batch.set(doc(db, 'needs', need.id), need);
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed_workspace');
  }

  // Batch 2: Seed dated time entries referencing committed businesses and tasks
  const weekWindow = getWeekWindow();
  const [twY, twM, twD] = weekWindow.thisWeekStart.split('-').map(Number);
  const thisMon = new Date(twY, twM - 1, twD);
  const [pwY, pwM, pwD] = weekWindow.prevWeekStart.split('-').map(Number);
  const prevMon = new Date(pwY, pwM - 1, pwD);

  const timeEntrySpecs = [
    // Atelier Botanicals: 4.5h prev week, 7.0h this week (+2.5h)
    { task: tasks[0], hours: 2.5, loggedDate: formatLocalIsoDate(addDaysToDate(prevMon, 2)) },
    { task: tasks[3], hours: 2.0, loggedDate: formatLocalIsoDate(addDaysToDate(prevMon, 4)) },
    { task: tasks[3], hours: 2.0, loggedDate: formatLocalIsoDate(addDaysToDate(thisMon, 0)) },
    { task: tasks[1], hours: 3.5, loggedDate: formatLocalIsoDate(addDaysToDate(thisMon, 2)) },
    { task: tasks[2], hours: 1.5, loggedDate: formatLocalIsoDate(addDaysToDate(thisMon, 4)) },
    // Kestrel Architecture Studio: 3.5h prev week, 2.0h this week (-1.5h)
    { task: tasks[5], hours: 3.0, loggedDate: formatLocalIsoDate(addDaysToDate(prevMon, 1)) },
    { task: tasks[4], hours: 0.5, loggedDate: formatLocalIsoDate(addDaysToDate(prevMon, 3)) },
    { task: tasks[4], hours: 2.0, loggedDate: formatLocalIsoDate(addDaysToDate(thisMon, 1)) },
    // Northstar Ledger: 0.5h prev week, 1.5h this week (+1.0h)
    { task: tasks[6], hours: 0.5, loggedDate: formatLocalIsoDate(addDaysToDate(prevMon, 4)) },
    { task: tasks[6], hours: 1.5, loggedDate: formatLocalIsoDate(addDaysToDate(thisMon, 3)) },
  ];

  const timeBatch = writeBatch(db);
  for (const spec of timeEntrySpecs) {
    const entryId = `te_${crypto.randomUUID().slice(0, 10)}`;
    timeBatch.set(doc(db, 'timeEntries', entryId), {
      id: entryId,
      businessId: spec.task.businessId,
      businessName: spec.task.businessName,
      taskId: spec.task.id,
      taskTitle: spec.task.title,
      ownerId,
      clientEmail: spec.task.clientEmail,
      hours: spec.hours,
      loggedDate: spec.loggedDate,
      source: 'seed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await timeBatch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed_time_entries');
  }
}
