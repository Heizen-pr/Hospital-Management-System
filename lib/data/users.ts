// User types - Firebase integration
// Mock data has been removed. Use Firebase hooks for data fetching.

export type UserRole = "patient" | "doctor" | "assistant"

export interface User {
  id: string
  email: string
  role: UserRole
  profileId: string // References patient, doctor, or assistant profile
  firstName: string
  lastName: string
  isActive: boolean
  lastLogin?: string
  createdAt: string
  updatedAt: string
}

export interface Assistant {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  assignedDoctors: string[] // Doctor IDs
  createdAt: string
  updatedAt: string
}
