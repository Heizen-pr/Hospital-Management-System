// Firebase Types & Interfaces
// ===========================
// Re-exports existing data types and adds Firebase-specific types

import type { User as FirebaseUser } from "firebase/auth"

// Re-export existing types from data layer
export type { Patient, FamilyMember } from "@/lib/data/patients"
export type { Doctor, WorkingHours, DaySchedule } from "@/lib/data/doctors"
export type { Appointment, AppointmentType, AppointmentStatus } from "@/lib/data/appointments"
export type { MedicalDocument, DocumentType } from "@/lib/data/documents"
export type { WaitingPatient, WaitingStatus, WaitingType, Priority } from "@/lib/data/waiting-room"
export type { User, UserRole, Assistant } from "@/lib/data/users"

// Firebase-specific user type (extends Firebase Auth User with our custom fields)
export interface AuthUser {
  uid: string
  email: string | null
  displayName: string | null
  photoURL: string | null
  emailVerified: boolean
}

// User profile stored in Firestore (linked to Firebase Auth)
export interface UserProfile {
  uid: string
  email: string
  role: "patient" | "doctor" | "assistant"
  profileId: string
  firstName: string
  lastName: string
  isActive: boolean
  lastLogin: string
  createdAt: string
  updatedAt: string
}

// Auth context state
export interface AuthState {
  user: FirebaseUser | null
  profile: UserProfile | null
  loading: boolean
  error: string | null
}

// Firestore document with ID helper
export interface FirestoreDoc<T> {
  id: string
  data: T
}

// Pagination cursor for optimized reads
export interface PaginationCursor {
  lastDoc: unknown
  hasMore: boolean
}

// Storage upload result
export interface UploadResult {
  url: string
  path: string
  name: string
  size: number
  type: string
}

// Notification types
export type NotificationType = "appointment" | "message" | "document" | "system"

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  read: boolean
  createdAt: string
  updatedAt: string
}

// Consultation history
export interface ConsultationHistory {
  id: string
  doctorId: string
  patientId: string
  patientName: string
  appointmentId: string
  date: string
  time: string
  duration: number // in minutes
  type: "in-person" | "teleconsultation"
  notes?: string
  createdAt: string
  updatedAt: string
}
