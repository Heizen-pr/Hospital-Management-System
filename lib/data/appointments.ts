// Appointment types - Firebase integration
// Mock data has been removed. Use Firebase hooks for data fetching.

export type AppointmentType = "in-person" | "teleconsultation"
export type AppointmentStatus = "scheduled" | "confirmed" | "arrived" | "in-progress" | "completed" | "cancelled" | "no-show"

export interface Appointment {
  id: string
  patientId: string
  patientName: string
  patientPhone: string
  doctorId: string
  doctorName: string
  date: string
  time: string
  duration: number // in minutes
  type: AppointmentType
  status: AppointmentStatus
  reason: string
  notes?: string
  bookedForFamilyMember?: {
    id: string
    name: string
    relationship: string
  }
  createdAt: string
  updatedAt: string
}
