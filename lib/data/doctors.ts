// Doctor types - Firebase integration
// Mock data has been removed. Use Firebase hooks for data fetching.

export interface Doctor {
  wilaya: any
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  specialty: string
  licenseNumber: string
  address: string
  city: string
  postalCode: string
  bio: string
  languages: string[]
  consultationPrice: number
  teleconsultationPrice: number
  rating: number
  reviewCount: number
  acceptsNewPatients: boolean
  consultationTypes: ("in-person" | "teleconsultation")[]
  workingHours: WorkingHours
  avatar?: string
  createdAt: string
  updatedAt: string
}

export interface WorkingHours {
  monday: DaySchedule | null
  tuesday: DaySchedule | null
  wednesday: DaySchedule | null
  thursday: DaySchedule | null
  friday: DaySchedule | null
  saturday: DaySchedule | null
  sunday: DaySchedule | null
}

export interface DaySchedule {
  morning: { start: string; end: string } | null
  afternoon: { start: string; end: string } | null
}
