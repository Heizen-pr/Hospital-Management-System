// Central export for all data types
// Types are exported for use across the application
// All data fetching should be done through Firebase hooks in @/lib/firebase/hooks

export type { Patient, FamilyMember } from "./patients"
export type { Doctor, WorkingHours, DaySchedule } from "./doctors"
export type { Appointment, AppointmentType, AppointmentStatus } from "./appointments"
export type { MedicalDocument, DocumentType } from "./documents"
export type { WaitingPatient, WaitingStatus, WaitingType, Priority } from "./waiting-room"
export type { User, UserRole, Assistant } from "./users"
