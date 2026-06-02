// Medical Document types - Firebase integration
// Mock data has been removed. Use Firebase hooks for data fetching.

export type DocumentType = "prescription" | "certificate" | "report" | "letter" | "lab-results" | "imaging" | "other"

export interface MedicalDocument {
  id: string
  title: string
  type: DocumentType
  patientId: string
  patientName: string
  doctorId?: string
  doctorName?: string
  date: string
  fileUrl?: string
  content?: string
  signed: boolean
  createdAt: string
  updatedAt: string
}
