export function isValidHttpUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}
