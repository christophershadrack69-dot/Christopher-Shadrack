import { ArrowLeft, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { ThemeToggleButton } from './ThemeToggleButton';
import {
  CONTACT_EMAIL,
  CONTACT_WHATSAPP,
  getContactWhatsappHref,
} from '../lib/contact';
import type { ThemeMode } from '../types';

export type LegalPageType = 'privacy' | 'terms';

interface PublicLegalViewProps {
  page: LegalPageType;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackHome: () => void;
  onSwitchPage: (page: LegalPageType) => void;
  onOpenSignIn: () => void;
}

export function PublicLegalView({
  page,
  theme,
  onToggleTheme,
  onBackHome,
  onSwitchPage,
  onOpenSignIn,
}: PublicLegalViewProps) {
  const whatsappHref = getContactWhatsappHref(
    'Hi Deskline, I have a question regarding your policies.'
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-[#0F213B] border-b border-[#1A3152] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="text-lg font-bold tracking-tight text-white hover:text-blue-200 transition-colors whitespace-nowrap shrink-0 font-display"
            >
              Deskline
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <ThemeToggleButton
              theme={theme}
              onToggle={onToggleTheme}
              tone="navy"
              compact
            />
            <button
              type="button"
              onClick={onBackHome}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to home
            </button>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14 flex-1">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Deskline Home
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => onSwitchPage('privacy')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                page === 'privacy'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSwitchPage('terms')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                page === 'terms'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Terms of Service
            </button>
          </div>
        </div>

        <article className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg p-6 sm:p-10 space-y-8">
          {page === 'privacy' ? (
            <>
              <header className="pb-6 border-b border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Deskline Legal</span>
                  <span aria-hidden="true">·</span>
                  <span>Last updated December 2026</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Privacy Policy
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  This policy explains what information Deskline collects, how it is used to operate your virtual assistant workspace and client portal, and how you can manage your data.
                </p>
              </header>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  1. Information We Collect
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  When you register or work with an assistant on Deskline, we collect only the information needed to provide services and keep your workspace organized:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Account Identity:</strong> Your full name and verified email address.
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Business Details:</strong> Business name, website URL, WhatsApp contact number, selected service package, preferred billing currency (KES or USD), and monthly retainer hour records.
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Tasks &amp; Messages:</strong> Task requests, project milestones, recurring needs, deliverables, meeting notes, and messages exchanged inside your private client portal.
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-slate-100">Payment Records:</strong> Billing amounts, currency, billing periods, payment method (M-Pesa, card, or bank transfer), and transaction reference codes submitted in the portal. Deskline does not store raw payment card numbers or M-Pesa PINs.
                  </li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  2. Use of Google Sign-In and Optional Workspace Tools
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Deskline uses Firebase Authentication with Google Sign-In (as well as verified email and password sign-in) to authenticate users securely. Basic Google Sign-In only requests your Google profile name and verified email address.
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Optional integrations with Gmail, Google Calendar / Google Meet, Google Docs, and Google Sheets are only requested separately on demand when a workspace operator explicitly connects those tools, and their temporary OAuth tokens are kept in memory for the active session rather than written to permanent browser storage.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  3. How Data Is Stored and Protected
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Workspace data is stored in Google Cloud Firestore and protected by role-isolated security rules. Verified clients can only view records linked to their own business email address, while workspace operators can only access businesses they manage.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  4. Data Updates, Retention &amp; Contact
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {CONTACT_EMAIL ? (
                    <>
                      You may request corrections, export summaries, or deletion of your business workspace data at any time by contacting us directly at{' '}
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="font-medium text-blue-700 dark:text-blue-400 hover:underline break-all"
                      >
                        {CONTACT_EMAIL}
                      </a>
                      .
                    </>
                  ) : (
                    'You may request corrections, export summaries, or deletion of your business workspace data at any time through your Deskline client portal.'
                  )}
                </p>
              </section>
            </>
          ) : (
            <>
              <header className="pb-6 border-b border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Deskline Legal</span>
                  <span aria-hidden="true">·</span>
                  <span>Last updated December 2026</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  Terms of Service
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  By accessing or using Deskline, you agree to the terms below governing your account, service packages, portal usage, and billing.
                </p>
              </header>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  1. Accounts &amp; Google Sign-In
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  To access a private client portal or operations dashboard, you must sign in with Google Sign-In or a verified email and password. You are responsible for keeping your account credentials secure and ensuring the business information you provide is accurate.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  2. Virtual Assistant Service Packages
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Monthly packages (Basic, Standard, and Premium) include a defined allocation of monthly hours and access to selected service departments as described on Deskline. Tasks, deliverables, and consultation calls are tracked transparently inside your client portal. Additional hours beyond your monthly plan are charged at KES 2,000 / USD 15 per extra hour unless agreed otherwise.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  3. Payments &amp; Billing
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Clients can record and confirm M-Pesa (KES), card, and bank transfer (USD) payments by submitting payment reference codes through the portal for review and confirmation by the workspace operator.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  4. Confidentiality &amp; Acceptable Use
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Deskline may only be used for lawful business operations. Both parties agree to keep business credentials, client records, messages, and shared documents confidential. Collection and handling of personal data is further described in our Privacy Policy.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  5. Questions &amp; Contact
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {CONTACT_EMAIL ? (
                    <>
                      If you have questions about these terms or your service plan, email{' '}
                      <a
                        href={`mailto:${CONTACT_EMAIL}`}
                        className="font-medium text-blue-700 dark:text-blue-400 hover:underline break-all"
                      >
                        {CONTACT_EMAIL}
                      </a>
                      .
                    </>
                  ) : (
                    'If you have questions about these terms or your service plan, please message your workspace administrator inside the Deskline client portal.'
                  )}
                </p>
              </section>
            </>
          )}
        </article>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-slate-800 dark:text-slate-200">Deskline</span>
            {CONTACT_EMAIL && (
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{CONTACT_EMAIL}</span>
              </a>
            )}
            {whatsappHref && CONTACT_WHATSAPP && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{`WhatsApp (${CONTACT_WHATSAPP})`}</span>
              </a>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => onSwitchPage('privacy')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 ${
                page === 'privacy' ? 'font-semibold text-slate-900 dark:text-slate-100' : ''
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSwitchPage('terms')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 ${
                page === 'terms' ? 'font-semibold text-slate-900 dark:text-slate-100' : ''
              }`}
            >
              Terms
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
