import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
] as const;

export const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

export type GoogleAuthErrorCode =
  | 'UNAUTHORIZED_DOMAIN'
  | 'POPUP_BLOCKED'
  | 'POPUP_CLOSED'
  | 'OPERATION_NOT_ALLOWED'
  | 'AUTH_ERROR';

export class GoogleAuthError extends Error {
  code: GoogleAuthErrorCode;
  hostname?: string;
  settingsUrl?: string;

  constructor(
    message: string,
    code: GoogleAuthErrorCode,
    options?: { hostname?: string; settingsUrl?: string }
  ) {
    super(message);
    this.name = 'GoogleAuthError';
    this.code = code;
    this.hostname = options?.hostname;
    this.settingsUrl = options?.settingsUrl;
  }
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
// Access token is intentionally kept strictly in memory (never in localStorage/sessionStorage).
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

function mapFirebaseAuthError(error: unknown): GoogleAuthError {
  const firebaseCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  if (firebaseCode === 'auth/unauthorized-domain') {
    const hostname =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'bu alan adı';
    return new GoogleAuthError(
      `"${hostname}" alan adı Firebase Yetkili Alan Adları listesinde kayıtlı değil. Firebase Console → Authentication → Settings → Authorized domains bölümüne "${hostname}" adresini ekleyin.`,
      'UNAUTHORIZED_DOMAIN',
      {
        hostname,
        settingsUrl: FIREBASE_AUTH_SETTINGS_URL,
      }
    );
  }

  if (firebaseCode === 'auth/popup-blocked') {
    return new GoogleAuthError(
      'Tarayıcı Google giriş penceresini engelledi. Lütfen bu site için açılır pencerelere izin verip tekrar deneyin.',
      'POPUP_BLOCKED'
    );
  }

  if (
    firebaseCode === 'auth/popup-closed-by-user' ||
    firebaseCode === 'auth/cancelled-popup-request'
  ) {
    return new GoogleAuthError(
      'Google giriş penceresi tamamlanmadan kapatıldı. Lütfen tekrar deneyin.',
      'POPUP_CLOSED'
    );
  }

  if (firebaseCode === 'auth/operation-not-allowed') {
    return new GoogleAuthError(
      'Google ile giriş yöntemi Firebase projesinde etkinleştirilmemiş.',
      'OPERATION_NOT_ALLOWED',
      { settingsUrl: FIREBASE_AUTH_SETTINGS_URL }
    );
  }

  return new GoogleAuthError(
    error instanceof Error
      ? error.message
      : 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.',
    'AUTH_ERROR'
  );
}

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new GoogleAuthError(
        'Google erişim anahtarı alınamadı. Lütfen tekrar deneyin.',
        'AUTH_ERROR'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    if (error instanceof GoogleAuthError) {
      throw error;
    }
    throw mapFirebaseAuthError(error);
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const clearAccessToken = (): void => {
  cachedAccessToken = null;
};

export const logoutGoogle = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};
