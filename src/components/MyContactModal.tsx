import { Globe, Mail, MapPin, Phone, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  BLUEPRINT_LIMITS,
  normalizeEmail,
  sanitizeText,
  type UserProfile,
} from '../types';
import { Avatar } from './Avatar';

export interface MyContactFormData {
  displayName: string;
  businessName: string;
  contactEmail: string;
  phone: string;
  location: string;
  website: string;
  bio: string;
}

interface MyContactModalProps {
  profile: UserProfile | null;
  fallbackName: string;
  fallbackEmail: string;
  fallbackPhotoUrl: string;
  onClose: () => void;
  onSave: (data: MyContactFormData) => Promise<void>;
}

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function MyContactModal({
  profile,
  fallbackName,
  fallbackEmail,
  fallbackPhotoUrl,
  onClose,
  onSave,
}: MyContactModalProps) {
  const [displayName, setDisplayName] = useState(
    profile?.displayName ?? fallbackName
  );
  const [businessName, setBusinessName] = useState(profile?.businessName ?? '');
  const [contactEmail, setContactEmail] = useState(
    profile?.contactEmail || profile?.email || fallbackEmail
  );
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [location, setLocation] = useState(profile?.location ?? '');
  const [website, setWebsite] = useState(profile?.website ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const cleanDisplayName = sanitizeText(displayName, BLUEPRINT_LIMITS.nameMax);
    const cleanContactEmail = contactEmail.trim()
      ? normalizeEmail(contactEmail)
      : '';

    if (!cleanDisplayName) {
      setErrorMessage('Your name is required.');
      return;
    }
    if (cleanContactEmail && !EMAIL_REGEX.test(cleanContactEmail)) {
      setErrorMessage('Please enter a valid contact email address.');
      return;
    }

    setErrorMessage(null);
    setSaving(true);
    try {
      await onSave({
        displayName: cleanDisplayName,
        businessName: sanitizeText(businessName, BLUEPRINT_LIMITS.nameMax),
        contactEmail: cleanContactEmail,
        phone: sanitizeText(phone, BLUEPRINT_LIMITS.phoneMax),
        location: sanitizeText(location, BLUEPRINT_LIMITS.nameMax),
        website: sanitizeText(website, BLUEPRINT_LIMITS.urlMax),
        bio: sanitizeText(bio, BLUEPRINT_LIMITS.bioMax),
      });
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save contact information.'
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-60';

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-contact-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              src={profile?.photoUrl || fallbackPhotoUrl}
              name={displayName || fallbackEmail}
              size="md"
            />
            <div className="min-w-0">
              <h2
                id="my-contact-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
              >
                My Contact Information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Account: {profile?.email || fallbackEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4">
          {errorMessage && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 rounded-md">
              {errorMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="my-contact-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Your Full Name
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="my-contact-name"
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.nameMax}
                  disabled={saving}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="my-contact-business"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Business / VA Practice Name
              </label>
              <input
                id="my-contact-business"
                type="text"
                maxLength={BLUEPRINT_LIMITS.nameMax}
                disabled={saving}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Deskline Virtual Operations"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="my-contact-email"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Contact Email
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="my-contact-email"
                  type="email"
                  maxLength={BLUEPRINT_LIMITS.emailMax}
                  disabled={saving}
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="my-contact-phone"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Phone / WhatsApp / M-Pesa
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="my-contact-phone"
                  type="tel"
                  maxLength={BLUEPRINT_LIMITS.phoneMax}
                  disabled={saving}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., +254 712 345 678"
                  className={`${inputClass} pl-8 font-mono`}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="my-contact-location"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Location / Timezone
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="my-contact-location"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.nameMax}
                  disabled={saving}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Nairobi, Kenya (EAT)"
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="my-contact-website"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Website / Booking Link
              </label>
              <div className="relative">
                <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="my-contact-website"
                  type="text"
                  maxLength={BLUEPRINT_LIMITS.urlMax}
                  disabled={saving}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className={`${inputClass} pl-8`}
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="my-contact-bio"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Availability &amp; Contact Notes
            </label>
            <textarea
              id="my-contact-bio"
              rows={3}
              maxLength={BLUEPRINT_LIMITS.bioMax}
              disabled={saving}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Working hours, preferred communication channel, or M-Pesa payment instructions..."
              className={inputClass}
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Contact Info'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
