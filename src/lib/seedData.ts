import { doc, getDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import type { ServicePackage } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface DefaultServiceTemplate {
  id: 'svc_basic' | 'svc_standard' | 'svc_premium';
  name: string;
  tier: 'Basic' | 'Standard' | 'Premium';
  description: string;
  features: string;
  priceUsd: number;
  priceKes: number;
  billingCycle: 'monthly' | 'per_task' | 'per_hour';
  includedHoursMonthly: number;
  isPopular: boolean;
}

export const FIXED_SERVICE_PACKAGE_IDS: Record<
  'Basic' | 'Standard' | 'Premium',
  'svc_basic' | 'svc_standard' | 'svc_premium'
> = {
  Basic: 'svc_basic',
  Standard: 'svc_standard',
  Premium: 'svc_premium',
};

export const DEFAULT_SERVICE_PACKAGES: DefaultServiceTemplate[] = [
  {
    id: 'svc_basic',
    name: 'Basic',
    tier: 'Basic',
    description:
      'For getting started. Light admin support for solo founders and small businesses.',
    features: [
      'Email management (inbox sorting, draft replies, flag urgent items)',
      'Scheduling and calendar upkeep',
      'Reminders for deadlines and follow-ups',
      'Basic file organisation (Drive and Docs)',
      'Private client portal (request tasks, track status, approve work, message, book meetings)',
      'Replies within 1 working day',
    ].join('\n'),
    priceUsd: 140,
    priceKes: 18000,
    billingCycle: 'monthly',
    includedHoursMonthly: 10,
    isPopular: false,
  },
  {
    id: 'svc_standard',
    name: 'Standard',
    tier: 'Standard',
    description:
      'For growing businesses. Regular support plus one specialised department.',
    features: [
      'Everything in Basic',
      "One VA department of the client's choice (social media, customer support, e-commerce, bookkeeping, real estate, research, or personal brand)",
      'Weekly progress report',
      '1 strategy or check-in call per month',
      'Replies within 1 working day',
    ].join('\n'),
    priceUsd: 310,
    priceKes: 40000,
    billingCycle: 'monthly',
    includedHoursMonthly: 25,
    isPopular: true,
  },
  {
    id: 'svc_premium',
    name: 'Premium',
    tier: 'Premium',
    description: 'For busy owners who want a dedicated assistant.',
    features: [
      'Everything in Standard',
      'Up to 3 VA departments',
      'Priority replies within a few working hours',
      '2 calls per month',
      'First access to urgent work slots',
    ].join('\n'),
    priceUsd: 575,
    priceKes: 75000,
    billingCycle: 'monthly',
    includedHoursMonthly: 50,
    isPopular: false,
  },
];

export async function seedDefaultServicePackages(ownerId: string): Promise<string[]> {
  const batch = writeBatch(db);
  const seededIds: string[] = [];

  for (const tpl of DEFAULT_SERVICE_PACKAGES) {
    const id = FIXED_SERVICE_PACKAGE_IDS[tpl.tier];
    const ref = doc(db, 'services', id);
    seededIds.push(id);

    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      batch.update(ref, {
        name: tpl.name,
        tier: tpl.tier,
        description: tpl.description,
        features: tpl.features,
        priceUsd: tpl.priceUsd,
        priceKes: tpl.priceKes,
        billingCycle: tpl.billingCycle,
        includedHoursMonthly: tpl.includedHoursMonthly,
        isActive: true,
        isPopular: tpl.isPopular,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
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
        isPopular: tpl.isPopular,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed_services');
  }

  return seededIds;
}

export async function syncDefaultServicePackages(
  ownerId: string,
  existingServices: ServicePackage[]
): Promise<{ updated: number; created: number }> {
  const batch = writeBatch(db);
  let updated = 0;
  let created = 0;

  for (const tpl of DEFAULT_SERVICE_PACKAGES) {
    const fixedId = FIXED_SERVICE_PACKAGE_IDS[tpl.tier];
    const ref = doc(db, 'services', fixedId);
    const knownExisting = existingServices.find((s) => s.id === fixedId);
    const existsInDb = knownExisting ? true : (await getDoc(ref)).exists();

    if (existsInDb) {
      batch.update(ref, {
        name: tpl.name,
        tier: tpl.tier,
        description: tpl.description,
        features: tpl.features,
        priceUsd: tpl.priceUsd,
        priceKes: tpl.priceKes,
        billingCycle: 'monthly',
        includedHoursMonthly: tpl.includedHoursMonthly,
        isActive: true,
        isPopular: tpl.isPopular,
        updatedAt: serverTimestamp(),
      });
      updated += 1;
    } else {
      batch.set(ref, {
        id: fixedId,
        ownerId,
        name: tpl.name,
        tier: tpl.tier,
        description: tpl.description,
        features: tpl.features,
        priceUsd: tpl.priceUsd,
        priceKes: tpl.priceKes,
        billingCycle: 'monthly',
        includedHoursMonthly: tpl.includedHoursMonthly,
        isActive: true,
        isPopular: tpl.isPopular,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  if (updated === 0 && created === 0) {
    return { updated: 0, created: 0 };
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_sync_services');
  }

  return { updated, created };
}
