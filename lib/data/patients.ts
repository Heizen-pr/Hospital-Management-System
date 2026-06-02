// Patient types - Firebase integration
// Mock data has been removed. Use Firebase hooks for data fetching.

export interface Patient {
  id: string
  /** Firebase Auth uid when the patient has an account; empty for registre secrétariat-only */
  userId?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  gender: "male" | "female" | "other"
  address: string
  city: string
  postalCode: string
  bloodType?: string
  allergies: string[]
  chronicConditions: string[]
  emergencyContact: {
    name: string
    phone: string
    relationship: string
  }
  familyMembers?: FamilyMember[]
  /** Doctor profile IDs who have completed a consultation with this patient (historique). */
  visitedDoctors?: string[]
  /** Doctor IDs who hid this patient from their personal list (registre central intact). */
  hiddenFromDoctorIds?: string[]
  createdAt: string
  updatedAt: string
}

export interface FamilyMember {
  id: string
  firstName: string
  lastName: string
  relationship: "son" | "daughter" | "spouse" | "parent" | "sibling" | "other"
  dateOfBirth: string
  gender: "male" | "female" | "other"
}
