// Waiting Room types - Firebase integration
// Mock data has been removed. Use Firebase hooks for data fetching.

export type WaitingStatus = "waiting" | "arrived" | "ready" | "in-consultation"
export type WaitingType = "in-person" | "teleconsultation"
export type Priority = "normal" | "urgent"

export interface WaitingPatient {
  id: string
  appointmentId: string
  patientId: string
  patientName: string
  patientPhone: string
  doctorId: string
  doctorName: string
  appointmentTime: string
  arrivedAt?: string
  waitingMinutes: number
  type: WaitingType
  status: WaitingStatus
  priority: Priority
  reason: string
  position: number
}
