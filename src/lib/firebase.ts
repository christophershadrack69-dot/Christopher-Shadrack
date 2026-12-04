import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  linkWithPopup,
  linkWithRedirect,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export type GoogleWorkspaceService = 'gmail' | 'calendar' | 'docs' | 'sheets';

export const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.modify',
] as const;

export const CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/meetings.space.created',
  'https://www.googleapis.com/auth/meetings.space.readonly',
  'https://www.googleapis.com/auth/meetings.space.settings',
] as const;

export const DOCS_SCOPES = [
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/drive.readonly',
] as const;

export const SHEETS_SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive',
] as const;

const SERVICE_SCOPE_MAP: Record<GoogleWorkspaceService, readonly string[]> = {
  gmail: GMAIL_SCOPES,
  calendar: CALENDAR_SCOPES,
  docs: DOCS_SCOPES,
  sheets: SHEETS_SCOPES,
};

const customAuthDomain =
  typeof import.meta !== 'undefined' &&
  import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN?.trim();

const resolvedFirebaseConfig = customAuthDomain
  ? { ...firebaseConfig, authDomain: customAuthDomain }
  : firebaseConfig;

const app = initializeApp(resolvedFirebaseConfig);
const firestoreDatabaseId = (
  firebaseConfig as { firestoreDatabaseId?: string }
).firestoreDatabaseId;

function createFirestoreInstance() {
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      firestoreDatabaseId || undefined
    );
  } catch {
    return firestoreDatabaseId
      ? getFirestore(app, firestoreDatabaseId)
      : getFirestore(app);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

// In-memory OAuth access token & granted Workspace services cache (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
const grantedWorkspaceServices = new Set<GoogleWorkspaceService>();
let isSigningIn = false;

export function getCachedAccessToken(): string | null {
  return cachedAccessToken;
}

export function getGrantedWorkspaceServices(): GoogleWorkspaceService[] {
  return Array.from(grantedWorkspaceServices);
}

export function clearCachedAccessToken(
  service?: GoogleWorkspaceService | 'all'
): void {
  if (service && service !== 'all') {
    grantedWorkspaceServices.delete(service);
    if (grantedWorkspaceServices.size === 0) {
      cachedAccessToken = null;
    }
    return;
  }
  cachedAccessToken = null;
  grantedWorkspaceServices.clear();
}

const REDIRECT_SERVICES_KEY = 'deskline_auth_redirect_services';

function shouldFallbackToRedirect(err: unknown): boolean {
  const code = (err as { code?: string })?.code || '';
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment' ||
    code === 'auth/web-storage-unsupported'
  );
}

export async function resolveGoogleRedirectResult(): Promise<{
  user: User | null;
  accessToken: string | null;
  grantedServices: GoogleWorkspaceService[];
  error: unknown | null;
}> {
  try {
    const result = await getRedirectResult(auth);
    let pendingServices: GoogleWorkspaceService[] = [];
    try {
      const raw = window.sessionStorage.getItem(REDIRECT_SERVICES_KEY);
      if (raw) {
        pendingServices = JSON.parse(raw) as GoogleWorkspaceService[];
        window.sessionStorage.removeItem(REDIRECT_SERVICES_KEY);
      }
    } catch {
      // Ignore storage errors
    }

    if (!result) {
      return {
        user: null,
        accessToken: null,
        grantedServices: Array.from(grantedWorkspaceServices),
        error: null,
      };
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken && pendingServices.length > 0) {
      cachedAccessToken = credential.accessToken;
      for (const svc of pendingServices) {
        grantedWorkspaceServices.add(svc);
      }
    } else if (pendingServices.length === 0) {
      cachedAccessToken = null;
      grantedWorkspaceServices.clear();
    }

    return {
      user: result.user,
      accessToken: cachedAccessToken,
      grantedServices: Array.from(grantedWorkspaceServices),
      error: null,
    };
  } catch (err) {
    try {
      window.sessionStorage.removeItem(REDIRECT_SERVICES_KEY);
    } catch {
      // Ignore storage errors
    }
    return {
      user: null,
      accessToken: null,
      grantedServices: Array.from(grantedWorkspaceServices),
      error: err,
    };
  }
}

export async function signInWithGoogleBasic(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  isSigningIn = true;
  try {
    const basicProvider = new GoogleAuthProvider();
    basicProvider.setCustomParameters({ prompt: 'select_account' });
    try {
      const result = await signInWithPopup(auth, basicProvider);
      // Do not grant Gmail/Calendar/Docs scopes on initial sign-in
      cachedAccessToken = null;
      grantedWorkspaceServices.clear();
      return { user: result.user, accessToken: null };
    } catch (err) {
      if (shouldFallbackToRedirect(err)) {
        try {
          window.sessionStorage.removeItem(REDIRECT_SERVICES_KEY);
        } catch {
          // Ignore storage errors
        }
        await signInWithRedirect(auth, basicProvider);
        return new Promise(() => {
          // Browser navigates away to Google/Firebase Auth handler and returns to the PWA
        });
      }
      throw err;
    }
  } finally {
    isSigningIn = false;
  }
}

export async function connectGoogleWorkspace(
  service: GoogleWorkspaceService | 'all'
): Promise<{
  user: User;
  accessToken: string | null;
  grantedServices: GoogleWorkspaceService[];
}> {
  isSigningIn = true;
  try {
    const provider = new GoogleAuthProvider();
    const targetServices: GoogleWorkspaceService[] =
      service === 'all' ? ['gmail', 'calendar', 'docs', 'sheets'] : [service];

    for (const svc of targetServices) {
      for (const scope of SERVICE_SCOPE_MAP[svc]) {
        provider.addScope(scope);
      }
    }

    const params: Record<string, string> = {
      include_granted_scopes: 'true',
    };
    if (auth.currentUser?.email) {
      params.login_hint = auth.currentUser.email;
    }
    provider.setCustomParameters(params);

    const currentUser = auth.currentUser;
    const hasGoogleProvider = Boolean(
      currentUser?.providerData?.some((p) => p.providerId === 'google.com')
    );

    try {
      const result =
        currentUser && !hasGoogleProvider
          ? await linkWithPopup(currentUser, provider).catch(async (linkErr) => {
              if (shouldFallbackToRedirect(linkErr)) throw linkErr;
              return signInWithPopup(auth, provider);
            })
          : await signInWithPopup(auth, provider);

      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        cachedAccessToken = credential.accessToken;
        for (const svc of targetServices) {
          grantedWorkspaceServices.add(svc);
        }
      }

      return {
        user: result.user,
        accessToken: cachedAccessToken,
        grantedServices: Array.from(grantedWorkspaceServices),
      };
    } catch (err) {
      if (shouldFallbackToRedirect(err)) {
        try {
          window.sessionStorage.setItem(
            REDIRECT_SERVICES_KEY,
            JSON.stringify(targetServices)
          );
        } catch {
          // Ignore storage errors
        }
        if (currentUser && !hasGoogleProvider) {
          await linkWithRedirect(currentUser, provider);
        } else {
          await signInWithRedirect(auth, provider);
        }
        return new Promise(() => {
          // Browser redirects cleanly back into the standalone app
        });
      }
      throw err;
    }
  } finally {
    isSigningIn = false;
  }
}

export async function signUpClientWithEmailPassword(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  isSigningIn = true;
  try {
    cachedAccessToken = null;
    grantedWorkspaceServices.clear();
    const cred = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    if (displayName && displayName.trim()) {
      await updateProfile(cred.user, { displayName: displayName.trim() });
    }
    await sendEmailVerification(cred.user);
    return cred.user;
  } finally {
    isSigningIn = false;
  }
}

export async function signInClientWithEmailPassword(
  email: string,
  password: string
): Promise<User> {
  isSigningIn = true;
  try {
    cachedAccessToken = null;
    grantedWorkspaceServices.clear();
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred.user;
  } finally {
    isSigningIn = false;
  }
}

export async function sendClientPasswordResetEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendClientVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in first to resend your verification email.');
  }
  await sendEmailVerification(user);
}

export async function reloadCurrentUser(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await reload(user);
  return auth.currentUser;
}

export function getFriendlyAuthErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/email-already-in-use' || raw.includes('email-already-in-use')) {
    return 'An account with this email already exists. Try signing in or resetting your password.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    raw.includes('invalid-credential')
  ) {
    return 'Incorrect email or password. Double-check your details or reset your password.';
  }
  if (code === 'auth/weak-password' || raw.includes('weak-password')) {
    return 'Please choose a stronger password with at least 6 characters.';
  }
  if (code === 'auth/invalid-email' || raw.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests' || raw.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (code === 'auth/popup-closed-by-user' || raw.includes('popup-closed-by-user')) {
    return 'Google sign-in popup was closed before finishing.';
  }
  if (code === 'auth/operation-not-allowed' || raw.includes('operation-not-allowed')) {
    return 'Email/Password sign-in must be enabled in the Firebase Authentication console for this project.';
  }
  if (code === 'auth/popup-blocked' || raw.includes('popup-blocked')) {
    return 'Sign-in popup was blocked. Please allow popups or try again.';
  }
  if (
    code === 'auth/operation-not-supported-in-this-environment' ||
    raw.includes('operation-not-supported-in-this-environment')
  ) {
    return 'Google sign-in popup is unavailable in this browser window. Redirecting via browser authentication.';
  }
  if (code === 'auth/unauthorized-domain' || raw.includes('unauthorized-domain')) {
    const currentHost =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'this domain';
    return `Domain "${currentHost}" is not authorized for Firebase sign-in yet. Add "${currentHost}" under Firebase Console -> Authentication -> Settings -> Authorized domains.`;
  }
  if (code === 'auth/network-request-failed' || raw.includes('network-request-failed')) {
    return 'Network error while contacting authentication servers. Please check your connection.';
  }
  return raw;
}

export function subscribeAuthState(
  callback: (user: User | null, accessToken: string | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      grantedWorkspaceServices.clear();
      callback(null, null);
      return;
    }
    if (!isSigningIn && !cachedAccessToken) {
      callback(user, null);
      return;
    }
    callback(user, cachedAccessToken);
  });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

void testConnection();
