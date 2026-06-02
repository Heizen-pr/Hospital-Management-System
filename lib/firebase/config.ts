// Firebase Configuration
// =====================
// This file initializes Firebase with environment variables.
// Make sure to set these in your .env.local file.

import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app"
import { getAuth, type Auth } from "firebase/auth"
import { getFirestore, type Firestore } from "firebase/firestore"
import { getStorage, type FirebaseStorage } from "firebase/storage"

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}

// Initialize Firebase (singleton pattern to avoid multiple initializations)
let app: FirebaseApp | undefined
let auth: Auth | undefined
let db: Firestore | undefined
let storage: FirebaseStorage | undefined

function initializeFirebase() {
  // Check if Firebase config is available
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    console.warn("Firebase config is missing. Please set environment variables.")
    return null
  }

  if (!getApps().length) {
    app = initializeApp(firebaseConfig)
  } else {
    app = getApp()
  }

  auth = getAuth(app)
  db = getFirestore(app)
  storage = getStorage(app)

  return { app, auth, db, storage }
}

// Initialize Firebase immediately (works on both client and server)
initializeFirebase()

// Check if Firebase is configured
export function isFirebaseConfigured(): boolean {
  return !!(firebaseConfig.apiKey && firebaseConfig.projectId)
}

// Export getters for lazy initialization
export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null
  if (!app) initializeFirebase()
  return app || null
}

export function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured()) return null
  if (!auth) initializeFirebase()
  return auth || null
}

export function getFirebaseDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null
  if (!db) initializeFirebase()
  return db || null
}

export function getFirebaseStorage(): FirebaseStorage | null {
  if (!isFirebaseConfigured()) return null
  if (!storage) initializeFirebase()
  return storage || null
}

// Direct exports for convenience (with lazy initialization)
export { app, auth, db, storage }
