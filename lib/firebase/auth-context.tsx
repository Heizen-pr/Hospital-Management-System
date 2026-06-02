"use client"

// Firebase Authentication Context
// ================================
// Provides auth state management with minimal auth state calls.
// Uses onAuthStateChanged listener once at app mount.

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react"
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth"
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, query, where, getDocs, addDoc } from "firebase/firestore"
import { getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "./config"
import type { UserProfile, UserRole, Patient, Doctor, Assistant } from "./types"

// Professional data types
interface DoctorSignupData {
  specialty: string
  rpps: string
  wilaya: string
  address: string
  consultationPrice: number
  phone: string
}

interface AssistantSignupData {
  assignedDoctorEmail?: string
  phone: string
}

// Auth context interface
interface AuthContextType {
  user: FirebaseUser | null
  profile: UserProfile | null
  patientData: Patient | null
  doctorData: Doctor | null
  assistantData: Assistant | null
  loading: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ success: boolean; role?: UserRole; error?: string }>
  signUp: (email: string, password: string, role: UserRole, firstName: string, lastName: string, profileId?: string) => Promise<{ success: boolean; error?: string }>
  signUpProfessional: (email: string, password: string, role: "doctor" | "assistant", firstName: string, lastName: string, professionalData: DoctorSignupData | AssistantSignupData) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// Cache for user profile to minimize reads
const profileCache = new Map<string, { profile: UserProfile; timestamp: number }>()
const CACHE_DURATION = 5 * 60 * 1000 // 5 minutes

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [patientData, setPatientData] = useState<Patient | null>(null)
  const [doctorData, setDoctorData] = useState<Doctor | null>(null)
  const [assistantData, setAssistantData] = useState<Assistant | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch user profile with caching to minimize Firestore reads
  const fetchUserProfile = useCallback(async (uid: string): Promise<UserProfile | null> => {
    // Check cache first
    const cached = profileCache.get(uid)
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.profile
    }

    try {
      const db = getFirebaseDb()
      if (!db) return null
      const userDoc = await getDoc(doc(db, "users", uid))
      
      if (userDoc.exists()) {
        const profileData = userDoc.data() as UserProfile
        // Update cache
        profileCache.set(uid, { profile: profileData, timestamp: Date.now() })
        return profileData
      }
      return null
    } catch (err) {
      console.error("Error fetching user profile:", err)
      return null
    }
  }, [])

  // Fetch role-specific data (patient, doctor, assistant)
  const fetchRoleData = useCallback(async (userProfile: UserProfile) => {
    const db = getFirebaseDb()
    if (!db) return
    
    try {
      if (userProfile.role === "patient") {
        // Look for patient document by userId
        const patientsRef = collection(db, "patients")
        const q = query(patientsRef, where("userId", "==", userProfile.uid))
        const snapshot = await getDocs(q)
        
        if (!snapshot.empty) {
          const patientDoc = snapshot.docs[0]
          setPatientData({ id: patientDoc.id, ...patientDoc.data() } as Patient)
        } else {
          // Create patient document if it doesn't exist
          const newPatient = {
            userId: userProfile.uid,
            firstName: userProfile.firstName || "",
            lastName: userProfile.lastName || "",
            email: userProfile.email,
            phone: "",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
          const docRef = await addDoc(collection(db, "patients"), newPatient)
          setPatientData({ id: docRef.id, ...newPatient } as Patient)
        }
        setDoctorData(null)
        setAssistantData(null)
      } else if (userProfile.role === "doctor") {
        const doctorsRef = collection(db, "doctors")
        const q = query(doctorsRef, where("userId", "==", userProfile.uid))
        const snapshot = await getDocs(q)
        
        if (!snapshot.empty) {
          const doctorDoc = snapshot.docs[0]
          setDoctorData({ id: doctorDoc.id, ...doctorDoc.data() } as Doctor)
        }
        setPatientData(null)
        setAssistantData(null)
      } else if (userProfile.role === "assistant") {
        const assistantsRef = collection(db, "assistants")
        const q = query(assistantsRef, where("userId", "==", userProfile.uid))
        const snapshot = await getDocs(q)
        
        if (!snapshot.empty) {
          const assistantDoc = snapshot.docs[0]
          setAssistantData({ id: assistantDoc.id, ...assistantDoc.data() } as Assistant)
        }
        setPatientData(null)
        setDoctorData(null)
      }
    } catch (err) {
      console.error("Error fetching role data:", err)
    }
  }, [])

  // Single auth state listener (mounted once)
  useEffect(() => {
    // Check if Firebase is configured
    if (!isFirebaseConfigured()) {
      console.warn("Firebase is not configured. Please set environment variables.")
      setLoading(false)
      return
    }

    const auth = getFirebaseAuth()
    
    // If auth is null, Firebase is not configured
    if (!auth) {
      setLoading(false)
      return
    }
    
    // This listener is called ONCE on mount and whenever auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)
      
      if (firebaseUser) {
        const userProfile = await fetchUserProfile(firebaseUser.uid)
        setProfile(userProfile)
        
        // Fetch role-specific data
        if (userProfile) {
          await fetchRoleData(userProfile)
        }
      } else {
        setProfile(null)
        setPatientData(null)
        setDoctorData(null)
        setAssistantData(null)
      }
      
      setLoading(false)
    })

    return () => unsubscribe()
  }, [fetchUserProfile, fetchRoleData])

  // Sign in with email and password
  const signIn = useCallback(async (email: string, password: string): Promise<{ success: boolean; role?: UserRole; error?: string }> => {
    setError(null)
    setLoading(true)

    try {
      const auth = getFirebaseAuth()
      const db = getFirebaseDb()
      
      if (!auth || !db) {
        return { success: false, error: "Firebase n'est pas configure" }
      }
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const uid = userCredential.user.uid

      // Fetch profile to get role
      const userProfile = await fetchUserProfile(uid)
      
      if (!userProfile) {
        await firebaseSignOut(auth)
        return { success: false, error: "Profil utilisateur non trouve" }
      }

      // Update last login (single write, not real-time)
      await updateDoc(doc(db, "users", uid), {
        lastLogin: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })

      // Update cache with new lastLogin
      profileCache.set(uid, { 
        profile: { ...userProfile, lastLogin: new Date().toISOString() },
        timestamp: Date.now() 
      })

      setProfile(userProfile)
      
      // Fetch role-specific data
      await fetchRoleData(userProfile)
      
      setLoading(false)
      
      return { success: true, role: userProfile.role }
    } catch (err: unknown) {
      setLoading(false)
      const errorMessage = getAuthErrorMessage(err)
      setError(errorMessage)
      return { success: false, error: errorMessage }
    }
  }, [fetchUserProfile, fetchRoleData])

  // Sign up new user
  const signUp = useCallback(async (
    email: string, 
    password: string, 
    role: UserRole, 
    firstName: string, 
    lastName: string,
    profileId?: string
  ): Promise<{ success: boolean; error?: string }> => {
    setError(null)
    setLoading(true)

    try {
      const auth = getFirebaseAuth()
      const db = getFirebaseDb()

      if (!auth || !db) {
        return { success: false, error: "Firebase n'est pas configure" }
      }

      // Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const uid = userCredential.user.uid

      // Update display name
      await updateProfile(userCredential.user, {
        displayName: `${firstName} ${lastName}`,
      })

      // Generate profile ID if not provided
      const finalProfileId = profileId || `${role}-${uid.substring(0, 8)}`

      // Create user profile document (single write)
      const userProfile: UserProfile = {
        uid,
        email,
        role,
        profileId: finalProfileId,
        firstName,
        lastName,
        isActive: true,
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      await setDoc(doc(db, "users", uid), userProfile)

      // Create role-specific document (for patients)
      if (role === "patient") {
        const patientDoc = {
          userId: uid,
          firstName,
          lastName,
          email,
          phone: "",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        const patientRef = await addDoc(collection(db, "patients"), patientDoc)
        setPatientData({ id: patientRef.id, ...patientDoc } as Patient)
      }

      // Cache the new profile
      profileCache.set(uid, { profile: userProfile, timestamp: Date.now() })
      setProfile(userProfile)
      setLoading(false)

      return { success: true }
    } catch (err: unknown) {
      setLoading(false)
      const errorMessage = getAuthErrorMessage(err)
      setError(errorMessage)
      return { success: false, error: errorMessage }
    }
  }, [])

  // Sign up professional (doctor or assistant)
  const signUpProfessional = useCallback(async (
    email: string,
    password: string,
    role: "doctor" | "assistant",
    firstName: string,
    lastName: string,
    professionalData: DoctorSignupData | AssistantSignupData
  ): Promise<{ success: boolean; error?: string }> => {
    setError(null)
    setLoading(true)

    try {
      const auth = getFirebaseAuth()
      const db = getFirebaseDb()

      if (!auth || !db) {
        return { success: false, error: "Firebase n'est pas configure" }
      }

      // Create Firebase Auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const uid = userCredential.user.uid

      // Update display name
      await updateProfile(userCredential.user, {
        displayName: `${firstName} ${lastName}`,
      })

      // Generate profile ID
      const finalProfileId = `${role}-${uid.substring(0, 8)}`

      // Create user profile document
      const userProfile: UserProfile = {
        uid,
        email,
        role,
        profileId: finalProfileId,
        firstName,
        lastName,
        isActive: true,
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }

      await setDoc(doc(db, "users", uid), userProfile)

      // Create role-specific document
      if (role === "doctor") {
        const doctorData = professionalData as DoctorSignupData
        const doctorDoc = {
          userId: uid,
          firstName,
          lastName,
          email,
          phone: doctorData.phone,
          specialty: doctorData.specialty,
          rpps: doctorData.rpps,
          wilaya: doctorData.wilaya,
          address: doctorData.address,
          consultationPrice: doctorData.consultationPrice,
          rating: 0,
          reviewCount: 0,
          acceptsNewPatients: true,
          teleconsultationEnabled: true,
          workingHours: {
            monday: { enabled: true, start: "08:00", end: "17:00" },
            tuesday: { enabled: true, start: "08:00", end: "17:00" },
            wednesday: { enabled: true, start: "08:00", end: "17:00" },
            thursday: { enabled: true, start: "08:00", end: "17:00" },
            friday: { enabled: true, start: "08:00", end: "17:00" },
            saturday: { enabled: false, start: "08:00", end: "12:00" },
            sunday: { enabled: false, start: "08:00", end: "12:00" },
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        const doctorRef = await addDoc(collection(db, "doctors"), doctorDoc)
        setDoctorData({ id: doctorRef.id, ...doctorDoc } as Doctor)
      } else if (role === "assistant") {
        const assistantDataInput = professionalData as AssistantSignupData
        const assistantDoc = {
          userId: uid,
          firstName,
          lastName,
          email,
          phone: assistantDataInput.phone,
          assignedDoctorEmail: assistantDataInput.assignedDoctorEmail || null,
          assignedDoctors: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        const assistantRef = await addDoc(collection(db, "assistants"), assistantDoc)
        setAssistantData({ id: assistantRef.id, ...assistantDoc } as Assistant)
      }

      // Cache the new profile
      profileCache.set(uid, { profile: userProfile, timestamp: Date.now() })
      setProfile(userProfile)
      setLoading(false)

      return { success: true }
    } catch (err: unknown) {
      setLoading(false)
      const errorMessage = getAuthErrorMessage(err)
      setError(errorMessage)
      return { success: false, error: errorMessage }
    }
  }, [])

  // Sign out
  const signOut = useCallback(async () => {
    try {
      const auth = getFirebaseAuth()
      if (!auth) return
      
      // Clear ALL cache on sign out (not just current user)
      profileCache.clear()
      
      // Clear all state first
      setProfile(null)
      setPatientData(null)
      setDoctorData(null)
      setAssistantData(null)
      setUser(null)
      
      // Then sign out from Firebase
      await firebaseSignOut(auth)
    } catch (err) {
      console.error("Sign out error:", err)
    }
  }, [])

  // Clear error
  const clearError = useCallback(() => {
    setError(null)
  }, [])

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      patientData, 
      doctorData, 
      assistantData, 
      loading, 
      error, 
      signIn, 
      signUp,
      signUpProfessional,
      signOut, 
      clearError 
    }}>
      {children}
    </AuthContext.Provider>
  )
}

// Custom hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}

// Helper to get user-friendly error messages
function getAuthErrorMessage(error: unknown): string {
  const code = (error as { code?: string })?.code || ""
  
  const errorMessages: Record<string, string> = {
    "auth/invalid-email": "Adresse email invalide",
    "auth/user-disabled": "Ce compte a ete desactive",
    "auth/user-not-found": "Aucun compte trouve avec cet email",
    "auth/wrong-password": "Mot de passe incorrect",
    "auth/invalid-credential": "Email ou mot de passe incorrect",
    "auth/email-already-in-use": "Un compte existe deja avec cet email",
    "auth/weak-password": "Le mot de passe doit contenir au moins 6 caracteres",
    "auth/too-many-requests": "Trop de tentatives. Reessayez plus tard",
    "auth/network-request-failed": "Erreur de connexion. Verifiez votre internet",
  }

  return errorMessages[code] || "Une erreur est survenue. Reessayez"
}
