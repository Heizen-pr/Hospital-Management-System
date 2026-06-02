// Firebase Module Index
// =====================
// Central export for all Firebase functionality

// Configuration
export { getFirebaseApp, getFirebaseAuth, getFirebaseDb, getFirebaseStorage } from "./config"

// Types
export type {
  Patient,
  FamilyMember,
  Doctor,
  WorkingHours,
  DaySchedule,
  Appointment,
  AppointmentType,
  AppointmentStatus,
  MedicalDocument,
  DocumentType,
  WaitingPatient,
  WaitingStatus,
  WaitingType,
  Priority,
  User,
  UserRole,
  Assistant,
  AuthUser,
  UserProfile,
  AuthState,
  FirestoreDoc,
  PaginationCursor,
  UploadResult,
} from "./types"

// Authentication
export { AuthProvider, useAuth } from "./auth-context"
export { ProtectedRoute, withProtectedRoute } from "./protected-route"

// Firestore Operations
export {
  COLLECTIONS,
  clearCache,
  // Generic CRUD
  getDocument,
  getDocuments,
  createDocument,
  updateDocument,
  deleteDocument,
  batchWrite,
  // Patients
  getPatientById,
  getPatientByUserId,
  searchPatients,
  getAllPatients,
  createPatient,
  updatePatient,
  // Doctors
  getDoctorById,
  getDoctorByUserId,
  getDoctorsBySpecialty,
  getAllDoctors,
  searchDoctors,
  // Appointments
  getAppointmentById,
  getAppointmentsByPatient,
  getAppointmentsByDoctor,
  getAppointmentsByDate,
  getUpcomingAppointments,
  createAppointment,
  updateAppointmentStatus,
  cancelAppointment,
  rescheduleAppointment,
  // Documents
  getMedicalDocumentById,
  getDocumentsByPatient,
  getDocumentsByDoctor,
  getUnsignedDocuments,
  createMedicalDocument,
  signDocument,
  // Waiting Room
  getWaitingRoom,
  getAllWaitingRoom,
  addToWaitingRoom,
  updateWaitingStatus,
  removeFromWaitingRoom,
  // Users
  getUserProfile,
  updateUserProfile,
  // Assistants
  getAssistantById,
  getAssistantByUserId,
} from "./firestore"

// Storage Operations
export {
  STORAGE_PATHS,
  validateFileSize,
  validateFileType,
  validateImageFile,
  validateDocumentFile,
  uploadFile,
  uploadAvatar,
  uploadMedicalDocument,
  deleteFile,
  deleteAvatar,
  getFileUrl,
  getFileMetadata,
  listUserFiles,
  fileExists,
  calculateFileHash,
} from "./storage"

// Hooks
export {
  // Patients
  usePatient,
  useCurrentPatient,
  usePatients,
  // Doctors
  useDoctor,
  useCurrentDoctor,
  useDoctors,
  useDoctorSearch,
  // Appointments
  useAppointment,
  usePatientAppointments,
  useDoctorAppointments,
  useUpcomingAppointments,
  useAppointmentsByDate,
  // Documents
  useMedicalDocument,
  usePatientDocuments,
  useDoctorDocuments,
  useUnsignedDocuments,
  // Waiting Room
  useWaitingRoom,
  useAllWaitingRoom,
  // Mutations
  useCreateAppointment,
  useCancelAppointment,
  useRescheduleAppointment,
  useCreateDocument,
  useSignDocument,
} from "./hooks"
