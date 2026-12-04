import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Mail,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { InstallDesklinePrompt } from './InstallDesklinePrompt';
import { ThemeToggleButton } from './ThemeToggleButton';
import { DEFAULT_SERVICE_PACKAGES, type DefaultServiceTemplate } from '../lib/seedData';
import {
  CONTACT_EMAIL,
  CONTACT_WHATSAPP,
  getContactWhatsappHref,
} from '../lib/contact';
import {
  formatCurrencyAmount,
  type CurrencyCode,
  type ServicePackage,
  type ThemeMode,
} from '../types';
import type { LegalPageType } from './PublicLegalView';

interface PublicLandingViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSignIn: () => void;
  onOpenLegal: (page: LegalPageType) => void;
  services?: ServicePackage[];
}

const LANDING_SERVICES: { title: string; summary: string }[] = [
  {
    title: 'Admin',
    summary: 'Inbox sorting, draft replies, calendar upkeep, reminders, and organised Drive files.',
  },
  {
    title: 'Social Media',
    summary: 'Post scheduling coordination, comment replies, direct messages, and Metricool brand links and status.',
  },
  {
    title: 'Personal Brand',
    summary: 'Content coordination, outreach follow-ups, and day-to-day creator operations support.',
  },
  {
    title: 'Customer Support',
    summary: 'Timely responses to customer questions, order inquiries, and client follow-up queues.',
  },
  {
    title: 'Ecommerce',
    summary: 'Product listing updates and order monitoring for WooCommerce and Shopify stores.',
  },
  {
    title: 'Bookkeeping',
    summary: 'Invoices, payment reconciliation, and clean financial records ready for review.',
  },
  {
    title: 'Real Estate',
    summary: 'Property listing upkeep, buyer and tenant lead follow-ups, and viewing coordination.',
  },
  {
    title: 'Research',
    summary: 'Structured market research, competitor summaries, and clear operational reports.',
  },
];

const HOW_IT_WORKS_STEPS: { step: string; title: string; description: string }[] = [
  {
    step: '01',
    title: 'Sign up',
    description:
      'Create your Deskline account with Google Sign-In or a verified email address and password.',
  },
  {
    step: '02',
    title: 'Tell us what you need',
    description:
      'Pick a monthly package, add your business details, and submit your first tasks or recurring priorities.',
  },
  {
    step: '03',
    title: 'We handle the work',
    description:
      'Your assistant handles requests across your chosen departments and schedules check-in calls as needed.',
  },
  {
    step: '04',
    title: 'Track progress and payments in the portal',
    description:
      'Review task status, approve completed work, send messages, and record and confirm M-Pesa, card, and bank payments.',
  },
];

const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: 'How does Deskline work once I sign up?',
    answer:
      'After signing in, you choose a package and enter your business details to open your private client portal. From there, you can submit tasks, flag urgent needs, book strategy or check-in calls, review deliverables, and message your assistant in one place.',
  },
  {
    question: 'Which payment methods do you support?',
    answer:
      'You can record and confirm M-Pesa (KES), card, and bank transfer (USD) payments. Submit your payment reference directly in the portal’s Plan & Pay tab so it can be reviewed and confirmed.',
  },
  {
    question: 'What happens if I need more hours than my monthly plan includes?',
    answer:
      'Every monthly plan includes a clear hour allowance (10 hours on Basic, 25 hours on Standard, and 50 hours on Premium). If your workload grows mid-month, extra hours are charged at KES 2,000 / USD 15 per additional hour.',
  },
  {
    question: 'How is my business data and privacy protected?',
    answer:
      'Your tasks, messages, files, and payment records are stored in Google Cloud Firestore with strict role-isolated rules, meaning only verified accounts linked to your business can view your portal. Basic Google Sign-In only asks for your profile name and email address.',
  },
  {
    question: 'Do I have to connect Gmail, Calendar, Docs, or Shopify to get started?',
    answer:
      'No. You can run everything right away inside the Deskline client portal. Tool connections such as Gmail, Google Docs, Google Calendar, WooCommerce, or Shopify are optional and can be linked whenever your workflow needs them.',
  },
];

type DisplayPackage = {
  id: string;
  name: string;
  tier: string;
  description: string;
  features: string;
  priceKes: number;
  priceUsd: number;
  includedHoursMonthly: number;
  isPopular: boolean;
};

export function PublicLandingView({
  theme,
  onToggleTheme,
  onOpenSignIn,
  onOpenLegal,
  services,
}: PublicLandingViewProps) {
  const [currency, setCurrency] = useState<CurrencyCode>('KES');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const whatsappHref = getContactWhatsappHref(
    "Hi Deskline, I'd like to learn more about your virtual assistant services."
  );

  const sourcePackages: DisplayPackage[] = (() => {
    const activeProvided = (services ?? []).filter(
      (pkg) =>
        pkg.isActive &&
        (pkg.tier === 'Basic' || pkg.tier === 'Standard' || pkg.tier === 'Premium')
    );

    if (activeProvided.length > 0) {
      const tiers: Array<'Basic' | 'Standard' | 'Premium'> = [
        'Basic',
        'Standard',
        'Premium',
      ];
      const canonicalByTier = new Map(
        DEFAULT_SERVICE_PACKAGES.map((tpl) => [tpl.tier, tpl])
      );
      const fixedIdForTier = new Map(
        DEFAULT_SERVICE_PACKAGES.map((tpl) => [tpl.tier, tpl.id])
      );
      const getMillis = (ts?: { toMillis?: () => number }): number => {
        if (!ts || typeof ts.toMillis !== 'function') return 0;
        try {
          return ts.toMillis();
        } catch {
          return 0;
        }
      };

      const deduped: DisplayPackage[] = [];
      for (const tier of tiers) {
        const matches = activeProvided.filter((pkg) => pkg.tier === tier);
        if (matches.length === 0) continue;

        const fixedId = fixedIdForTier.get(tier);
        const canonical = canonicalByTier.get(tier);
        const sorted = [...matches].sort((a, b) => {
          const bFixed = b.id === fixedId ? 1 : 0;
          const aFixed = a.id === fixedId ? 1 : 0;
          if (bFixed !== aFixed) return bFixed - aFixed;
          const bTime = Math.max(getMillis(b.updatedAt), getMillis(b.createdAt));
          const aTime = Math.max(getMillis(a.updatedAt), getMillis(a.createdAt));
          if (bTime !== aTime) return bTime - aTime;
          const bCanon =
            canonical &&
            b.priceKes === canonical.priceKes &&
            b.priceUsd === canonical.priceUsd
              ? 1
              : 0;
          const aCanon =
            canonical &&
            a.priceKes === canonical.priceKes &&
            a.priceUsd === canonical.priceUsd
              ? 1
              : 0;
          return bCanon - aCanon;
        });

        const pkg = sorted[0];
        deduped.push({
          id: pkg.id,
          name: pkg.name,
          tier: pkg.tier,
          description: pkg.description,
          features: pkg.features,
          priceKes: pkg.priceKes,
          priceUsd: pkg.priceUsd,
          includedHoursMonthly: pkg.includedHoursMonthly,
          isPopular: Boolean(pkg.isPopular ?? pkg.tier === 'Standard'),
        });
      }

      return deduped;
    }

    return DEFAULT_SERVICE_PACKAGES.map((tpl: DefaultServiceTemplate) => ({
      id: `default_${tpl.tier.toLowerCase()}`,
      name: tpl.name,
      tier: tpl.tier,
      description: tpl.description,
      features: tpl.features,
      priceKes: tpl.priceKes,
      priceUsd: tpl.priceUsd,
      includedHoursMonthly: tpl.includedHoursMonthly,
      isPopular: tpl.isPopular,
    }));
  })();

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col overflow-x-hidden">
      <InstallDesklinePrompt variant="banner" />
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-[#0F213B] border-b border-[#1A3152] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display"
          >
            Deskline
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <a
              href="#services"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How it works
            </a>
            <a
              href="#pricing"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
            <a
              href="#faq"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggleButton
              theme={theme}
              onToggle={onToggleTheme}
              tone="navy"
              compact
            />
            <button
              type="button"
              onClick={onOpenSignIn}
              className="hidden sm:inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white rounded-md hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center justify-center px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Get started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 text-slate-200 hover:text-white rounded-md hover:bg-white/10 transition-colors"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#1A3152] bg-[#0B192C] px-4 py-3 space-y-1">
            <a
              href="#services"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm text-slate-200 hover:text-white hover:bg-white/5 rounded-md"
            >
              Services
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm text-slate-200 hover:text-white hover:bg-white/5 rounded-md"
            >
              How it works
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm text-slate-200 hover:text-white hover:bg-white/5 rounded-md"
            >
              Pricing
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 text-sm text-slate-200 hover:text-white hover:bg-white/5 rounded-md"
            >
              FAQ
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenSignIn();
              }}
              className="w-full text-left px-3 py-2 text-sm font-medium text-blue-300 hover:text-white hover:bg-white/5 rounded-md"
            >
              Sign in
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* 2. Hero */}
        <section className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <h1 className="text-3xl sm:text-4xl lg:text-[3rem] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-[1.12] text-balance">
                Manage your virtual assistant services, clients, tasks, and payments in one place.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                Deskline brings service packages, client portals, recurring work requests, appointments, and payment records for M-Pesa, card, and bank transfers together in one clear workspace.
              </p>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Get started</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Contact via WhatsApp</span>
                  </a>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span>Private client portal included</span>
                <span aria-hidden="true">·</span>
                <span>KES &amp; USD payment tracking</span>
                <span aria-hidden="true">·</span>
                <span>Record &amp; confirm M-Pesa, card &amp; bank payments</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[220px] lg:min-h-[340px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#0F213B]">
                {!heroImageFailed ? (
                  <img
                    src="/src/assets/images/deskline_hero_workspace_1796359971417.jpg"
                    alt="Deskline executive operations desk with laptop and structured notebook"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImageFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full p-8 flex flex-col justify-between bg-gradient-to-br from-[#0F213B] to-[#0B192C] text-white">
                    <span className="text-xs font-medium text-blue-300">
                      Deskline Workspace
                    </span>
                    <div className="space-y-2">
                      <p className="text-lg font-semibold leading-snug">
                        Structured virtual assistant delivery for founders and growing teams.
                      </p>
                      <p className="text-xs text-slate-300">
                        Tasks, deliverables, meetings, and payments in a single portal.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 3. The 8 Services */}
        <section id="services" className="scroll-mt-16 py-14 sm:py-18">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Eight dedicated support departments
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Start with core admin help and expand into specialized departments as your business grows.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LANDING_SERVICES.map((service, idx) => (
                <article
                  key={service.title}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-5 space-y-2.5"
                >
                  <div className="text-xs font-mono tabular-nums text-blue-700 dark:text-blue-400">
                    {String(idx + 1).padStart(2, '0')}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {service.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {service.summary}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. How It Works */}
        <section
          id="how-it-works"
          className="scroll-mt-16 py-14 sm:py-18 bg-white dark:bg-slate-900 border-t border-b border-slate-200 dark:border-slate-800"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                How it works
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                A simple four-step workflow from onboarding to monthly delivery and payment tracking.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-[#F4F6F9] dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 rounded-lg p-5 space-y-3"
                >
                  <div className="text-xs font-mono font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                    Step {item.step}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Pricing */}
        <section id="pricing" className="scroll-mt-16 py-14 sm:py-18">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Simple monthly packages
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Choose your preferred currency. Record and confirm M-Pesa payments for KES plans, or card and bank payments for USD plans.
                </p>
              </div>

              {sourcePackages.length > 0 && (
                <div
                  role="group"
                  aria-label="Select pricing currency"
                  className="inline-flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg self-start sm:self-auto shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setCurrency('KES')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      currency === 'KES'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    KES (M-Pesa)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency('USD')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      currency === 'USD'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    USD (Card / Bank)
                  </button>
                </div>
              )}
            </div>

            {sourcePackages.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center space-y-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Contact us for pricing
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Sign in to view active package rates or reach out to our team for details tailored to your business.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Contact via WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                  >
                    Get started
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {sourcePackages.map((pkg) => {
                    const featureList = pkg.features
                      .split('\n')
                      .map((line) => line.trim())
                      .filter(Boolean);
                    const displayAmount =
                      currency === 'KES' ? pkg.priceKes : pkg.priceUsd;

                    return (
                      <article
                        key={pkg.id}
                        className={`bg-white dark:bg-slate-900 border rounded-lg p-6 flex flex-col justify-between gap-6 ${
                          pkg.isPopular
                            ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span>{pkg.tier} Plan</span>
                                {pkg.isPopular && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-blue-700 dark:text-blue-400">
                                      Most popular
                                    </span>
                                  </>
                                )}
                              </div>
                              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                                {pkg.name}
                              </h3>
                            </div>
                          </div>

                          <div className="py-4 border-t border-b border-slate-100 dark:border-slate-800 space-y-1">
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                                {formatCurrencyAmount(displayAmount, currency)}
                              </span>
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                / month
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                              Included hours: {pkg.includedHoursMonthly}h / month
                            </div>
                          </div>

                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {pkg.description}
                          </p>

                          <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                            {featureList.map((feat, fIdx) => (
                              <li key={fIdx} className="flex items-start gap-2.5">
                                <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                                <span className="text-xs sm:text-sm leading-relaxed">
                                  {feat}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={onOpenSignIn}
                          className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md transition-colors ${
                            pkg.isPopular
                              ? 'bg-blue-600 hover:bg-blue-700 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white'
                          }`}
                        >
                          <span>Get started with {pkg.name}</span>
                        </button>
                      </article>
                    );
                  })}
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  Additional hours beyond monthly plan allowance: KES 2,000 / USD 15 per extra hour.
                </p>
              </>
            )}
          </div>
        </section>

        {/* 6. FAQ */}
        <section
          id="faq"
          className="scroll-mt-16 py-14 sm:py-18 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Frequently asked questions
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Answers about onboarding, payment tracking, hours, and data privacy.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.question} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left py-1 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed pr-6">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* 7. Footer */}
      <footer className="bg-[#0B192C] text-slate-300 border-t border-[#162944]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2.5 sm:col-span-2 lg:col-span-1">
            <div className="text-base font-bold text-white font-display">Deskline</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Virtual assistant operations workspace and private client portal for tasks, appointments, and payment tracking.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-white">Navigation</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>
                <a href="#services" className="hover:text-white transition-colors">
                  Services
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors">
                  How it works
                </a>
              </li>
              <li>
                <a href="#pricing" className="hover:text-white transition-colors">
                  Pricing
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-white transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-white">Contact</div>
            {CONTACT_EMAIL || (whatsappHref && CONTACT_WHATSAPP) ? (
              <ul className="space-y-2 text-slate-400">
                {CONTACT_EMAIL && (
                  <li>
                    <a
                      href={`mailto:${CONTACT_EMAIL}`}
                      className="inline-flex items-center gap-2 hover:text-white transition-colors break-all"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0 text-blue-400" />
                      <span>{CONTACT_EMAIL}</span>
                    </a>
                  </li>
                )}
                {whatsappHref && CONTACT_WHATSAPP && (
                  <li>
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 hover:text-white transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                      <span>{`WhatsApp (${CONTACT_WHATSAPP})`}</span>
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-slate-400 leading-relaxed">
                Sign in to message your assistant inside the Client Portal.
              </p>
            )}
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-white">Legal &amp; Access</div>
            <ul className="space-y-1.5 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-white transition-colors text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-white transition-colors text-left"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSignIn}
                  className="hover:text-white transition-colors text-left"
                >
                  Sign in / Client Portal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#162944]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} Deskline. All rights reserved.</span>
            <span>Record &amp; confirm KES (M-Pesa) · USD (Card &amp; Bank)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
