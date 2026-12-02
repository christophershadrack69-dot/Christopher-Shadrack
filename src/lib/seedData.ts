import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface DefaultServiceTemplate {
  name: string;
  tier: 'Basic' | 'Standard' | 'Premium';
  description: string;
  features: string;
  priceUsd: number;
  priceKes: number;
  billingCycle: 'monthly' | 'per_task' | 'per_hour';
  includedHoursMonthly: number;
}

export const DEFAULT_SERVICE_PACKAGES: DefaultServiceTemplate[] = [
  {
    name: 'Basic',
    tier: 'Basic',
    description: 'Email management, scheduling, and reminders for solo founders and lean teams.',
    features:
      'Daily inbox triage & cleanup\nCalendar scheduling & meeting coordination\nAutomated deadline & follow-up reminders',
    priceUsd: 290,
    priceKes: 37500,
    billingCycle: 'monthly',
    includedHoursMonthly: 15,
  },
  {
    name: 'Standard',
    tier: 'Standard',
    description: 'Customer service, administrative tasks, and weekly reports for growing businesses.',
    features:
      'Client & customer support replies\nBack-office administration & vendor follow-ups\nWeekly operations & KPI summary reports',
    priceUsd: 590,
    priceKes: 76000,
    billingCycle: 'monthly',
    includedHoursMonthly: 30,
  },
  {
    name: 'Premium',
    tier: 'Premium',
    description: 'Dedicated assistance, priority support, and full business management across workflows.',
    features:
      'Dedicated virtual assistant operations lead\nPriority same-day turnaround & live Slack/Gmail sync\nEnd-to-end project milestone & SOP management',
    priceUsd: 1150,
    priceKes: 148000,
    billingCycle: 'monthly',
    includedHoursMonthly: 60,
  },
];

export async function seedDefaultServicePackages(ownerId: string): Promise<string[]> {
  const batch = writeBatch(db);
  const createdIds: string[] = [];

  for (const tpl of DEFAULT_SERVICE_PACKAGES) {
    const id = `svc_${tpl.tier.toLowerCase()}_${crypto.randomUUID().slice(0, 8)}`;
    createdIds.push(id);
    batch.set(doc(db, 'services', id), {
      id,
      ownerId,
      name: tpl.name,
      tier: tpl.tier,
      description: tpl.description,
      features: tpl.features,
      priceUsd: tpl.priceUsd,
      priceKes: tpl.priceKes,
      billingCycle: tpl.billingCycle,
      includedHoursMonthly: tpl.includedHoursMonthly,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed_services');
  }

  return createdIds;
}
