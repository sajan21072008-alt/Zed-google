import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

import firebaseConfig from "../../firebase-applet-config.json";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Always pass the configured named database ID rather than relying on (default).
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const BOOTSTRAPPED_ADMIN_EMAIL = "sajan21072008@gmail.com";

export function isBootstrappedAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean,
): boolean {
  return (
    emailVerified &&
    typeof email === "string" &&
    email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );
}
