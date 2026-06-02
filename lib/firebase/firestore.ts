// Firestore CRUD Operations
// ==========================
// Optimized for Firebase free tier:
// - Uses queries with limits
// - Avoids unnecessary reads with caching
// - Uses batch writes where possible
// - No real-time listeners (use manual refresh)

import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  writeBatch,
  type DocumentData,
  type QueryConstraint,
  type DocumentSnapshot,
} from "firebase/firestore"
import { normalizeWorkingHours } from "@/lib/utils/doctor-schedule"
import { getFirebaseDb } from "./config"
import type {
  Patient,
  Doctor,
  Appointment,
  MedicalDocument,
  WaitingPatient,
  UserProfile,
  Assistant,
  PaginationCursor,
  Notification,
  ConsultationHistory,
} from "./types"

// ============================================
// COLLECTION NAMES
// ============================================
export const COLLECTIONS = {
  USERS: "users",
  PATIENTS: "patients",
  DOCTORS: "doctors",
  ASSISTANTS: "assistants",
  APPOINTMENTS: "appointments",
  DOCUMENTS: "documents",
  WAITING_ROOM: "waitingRoom",
  NOTIFICATIONS: "notifications",
  CONSULTATIONS: "consultations",
} as const

// ============================================
// GENERIC CRUD HELPERS
// ============================================

// Simple cache for read optimization
const documentCache = new Map<string, { data: unknown; timestamp: number }>()
const CACHE_TTL = 2 * 60 * 1000 // 2 minutes

function getCached<T>(key: string): T | null {
  const cached = documentCache.get(key)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data as T
  }
  return null
}

function setCache(key: string, data: unknown) {
  documentCache.set(key, { data, timestamp: Date.now() })
}

export function clearCache(key?: string) {
  if (key) {
    documentCache.delete(key)
  } else {
    documentCache.clear()
  }
}

// Get single document with caching
export async function getDocument<T>(
  collectionName: string,
  docId: string,
  useCache = true
): Promise<T | null> {
  const cacheKey = `${collectionName}/${docId}`
  
  if (useCache) {
    const cached = getCached<T>(cacheKey)
    if (cached) return cached
  }

  try {
    const db = getFirebaseDb()
    const docRef = doc(db, collectionName, docId)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      const data = { id: docSnap.id, ...docSnap.data() } as T
      setCache(cacheKey, data)
      return data
    }
    return null
  } catch (error) {
    console.error(`Error fetching ${collectionName}/${docId}:`, error)
    return null
  }
}

// Get documents with query, pagination, and limit
export async function getDocuments<T>(
  collectionName: string,
  constraints: QueryConstraint[] = [],
  pageSize = 20,
  lastDoc?: DocumentSnapshot
): Promise<{ data: T[]; lastDoc: DocumentSnapshot | null; hasMore: boolean }> {
  try {
    const db = getFirebaseDb()
    const collectionRef = collection(db, collectionName)

    const queryConstraints = [...constraints, limit(pageSize + 1)]
    if (lastDoc) {
      queryConstraints.push(startAfter(lastDoc))
    }

    const q = query(collectionRef, ...queryConstraints)
    const snapshot = await getDocs(q)

    const docs = snapshot.docs.slice(0, pageSize)
    const hasMore = snapshot.docs.length > pageSize
    const newLastDoc = docs[docs.length - 1] || null

    const data = docs.map((doc) => ({ id: doc.id, ...doc.data() })) as T[]

    return { data, lastDoc: newLastDoc, hasMore }
  } catch (error) {
    console.error(`Error fetching ${collectionName}:`, error)
    return { data: [], lastDoc: null, hasMore: false }
  }
}

// Helper to recursively remove undefined values (Firebase doesn't accept undefined)
function removeUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return obj
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => removeUndefined(item)) as T
  }
  
  if (typeof obj === 'object' && obj !== null) {
    const result: Record<string, unknown> = {}
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const value = (obj as Record<string, unknown>)[key]
        if (value !== undefined) {
          result[key] = typeof value === 'object' && value !== null ? removeUndefined(value) : value
        }
      }
    }
    return result as T
  }
  
  return obj
}

// Create document
export async function createDocument<T extends DocumentData>(
  collectionName: string,
  docId: string,
  data: T
): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    // Clean data by removing undefined values and adding timestamps
    const dataWithTimestamps = {
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    const cleanData = removeUndefined(dataWithTimestamps)
    await setDoc(doc(db, collectionName, docId), cleanData)
    clearCache(`${collectionName}/${docId}`)
    return true
  } catch (error) {
    console.error(`Error creating ${collectionName}/${docId}:`, error)
    return false
  }
}

// Update document (partial update)
export async function updateDocument<T extends DocumentData>(
  collectionName: string,
  docId: string,
  data: Partial<T>
): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    // Clean data by removing undefined values and adding timestamp
    const dataWithTimestamp = {
      ...data,
      updatedAt: new Date().toISOString(),
    }
    const cleanData = removeUndefined(dataWithTimestamp)
    await updateDoc(doc(db, collectionName, docId), cleanData)
    clearCache(`${collectionName}/${docId}`)
    return true
  } catch (error) {
    console.error(`Error updating ${collectionName}/${docId}:`, error)
    return false
  }
}

// Delete document
export async function deleteDocument(
  collectionName: string,
  docId: string
): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    await deleteDoc(doc(db, collectionName, docId))
    clearCache(`${collectionName}/${docId}`)
    return true
  } catch (error) {
    console.error(`Error deleting ${collectionName}/${docId}:`, error)
    return false
  }
}

// Batch write (up to 500 operations)
export async function batchWrite(
  operations: Array<{
    type: "set" | "update" | "delete"
    collection: string
    docId: string
    data?: DocumentData
  }>
): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    const batch = writeBatch(db)

    for (const op of operations) {
      const docRef = doc(db, op.collection, op.docId)
      switch (op.type) {
        case "set":
          batch.set(docRef, { ...op.data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
          break
        case "update":
          batch.update(docRef, { ...op.data, updatedAt: new Date().toISOString() })
          break
        case "delete":
          batch.delete(docRef)
          break
      }
      clearCache(`${op.collection}/${op.docId}`)
    }

    await batch.commit()
    return true
  } catch (error) {
    console.error("Batch write error:", error)
    return false
  }
}

// ============================================
// PATIENT OPERATIONS
// ============================================

export async function getPatientById(id: string): Promise<Patient | null> {
  return getDocument<Patient>(COLLECTIONS.PATIENTS, id)
}

export async function getPatientByUserId(userId: string): Promise<Patient | null> {
  const { data } = await getDocuments<Patient>(
    COLLECTIONS.PATIENTS,
    [where("userId", "==", userId), limit(1)],
    1
  )
  return data[0] || null
}

export async function searchPatients(
  searchQuery: string,
  pageSize = 20
): Promise<Patient[]> {
  // For search, we query by lastName (indexed field)
  // Note: Full-text search requires Algolia or similar - this is a prefix search
  const { data } = await getDocuments<Patient>(
    COLLECTIONS.PATIENTS,
    [
      where("lastName", ">=", searchQuery),
      where("lastName", "<=", searchQuery + "\uf8ff"),
      orderBy("lastName"),
    ],
    pageSize
  )
  return data
}

export async function getAllPatients(
  pageSize = 50,
  lastDoc?: DocumentSnapshot
) {
  return getDocuments<Patient>(
    COLLECTIONS.PATIENTS,
    [orderBy("lastName")],
    pageSize,
    lastDoc
  )
}

export async function createPatient(
  patient: Omit<Patient, "id" | "createdAt" | "updatedAt">
): Promise<string | null> {
  const id = `patient-${Date.now()}`
  const ok = await createDocument(COLLECTIONS.PATIENTS, id, { ...patient, id })
  return ok ? id : null
}

export async function updatePatient(id: string, data: Partial<Patient>) {
  return updateDocument(COLLECTIONS.PATIENTS, id, data)
}

/** Patients who have at least one completed consultation recorded with this doctor. */
export async function getPatientsVisitedByDoctor(doctorId: string, pageSize = 200): Promise<Patient[]> {
  const { data } = await getDocuments<Patient>(
    COLLECTIONS.PATIENTS,
    [where("visitedDoctors", "array-contains", doctorId)],
    pageSize
  )
  return data
}

export async function deletePatient(patientId: string): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    if (!db) return false
    await deleteDoc(doc(db, COLLECTIONS.PATIENTS, patientId))
    clearCache(`${COLLECTIONS.PATIENTS}/${patientId}`)
    return true
  } catch (e) {
    console.error("deletePatient", e)
    return false
  }
}

export async function addVisitedDoctorToPatient(patientId: string, doctorId: string): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    if (!db) return false
    await updateDoc(doc(db, COLLECTIONS.PATIENTS, patientId), {
      visitedDoctors: arrayUnion(doctorId),
      updatedAt: new Date().toISOString(),
    })
    clearCache(`${COLLECTIONS.PATIENTS}/${patientId}`)
    return true
  } catch (e) {
    console.error("addVisitedDoctorToPatient", e)
    return false
  }
}

export async function hidePatientFromDoctorList(patientId: string, doctorId: string): Promise<boolean> {
  try {
    const db = getFirebaseDb()
    if (!db) return false
    await updateDoc(doc(db, COLLECTIONS.PATIENTS, patientId), {
      hiddenFromDoctorIds: arrayUnion(doctorId),
      updatedAt: new Date().toISOString(),
    })
    clearCache(`${COLLECTIONS.PATIENTS}/${patientId}`)
    return true
  } catch (e) {
    console.error("hidePatientFromDoctorList", e)
    return false
  }
}

export async function getAppointmentsByDoctorOnDate(
  doctorId: string,
  date: string
): Promise<Appointment[]> {
  const { data } = await getDocuments<Appointment>(
    COLLECTIONS.APPOINTMENTS,
    [where("doctorId", "==", doctorId), where("date", "==", date)],
    80
  )
  return data.filter((a) => a.status !== "cancelled")
}

// ============================================
// DOCTOR OPERATIONS
// ============================================

export async function getDoctorById(id: string): Promise<Doctor | null> {
  const doctor = await getDocument<Doctor>(COLLECTIONS.DOCTORS, id)
  return doctor ? normalizeDoctorData(doctor) : null
}

export async function getDoctorByUserId(userId: string): Promise<Doctor | null> {
  const { data } = await getDocuments<Doctor>(
    COLLECTIONS.DOCTORS,
    [where("userId", "==", userId), limit(1)],
    1
  )
  return data[0] ? normalizeDoctorData(data[0]) : null
}

export async function getDoctorsBySpecialty(specialty: string): Promise<Doctor[]> {
  const { data } = await getDocuments<Doctor>(
    COLLECTIONS.DOCTORS,
    [where("specialty", "==", specialty), orderBy("rating", "desc")],
    20
  )
  return data.map(normalizeDoctorData)
}

// Normalize doctor data to ensure all required fields have defaults
function normalizeDoctorData(doctor: Doctor): Doctor {
  return {
    ...doctor,
    consultationTypes: doctor.consultationTypes?.length 
      ? doctor.consultationTypes 
      : ["in-person", "teleconsultation"],
    workingHours: normalizeWorkingHours(doctor.workingHours),
    consultationPrice: doctor.consultationPrice || 25,
    teleconsultationPrice: doctor.teleconsultationPrice || 30,
    rating: doctor.rating || 0,
    reviewCount: doctor.reviewCount || 0,
    acceptsNewPatients: doctor.acceptsNewPatients !== false,
    languages: doctor.languages?.length ? doctor.languages : ["Francais"],
  }
}

export async function getAllDoctors(pageSize = 20): Promise<Doctor[]> {
  // Get all doctors without filtering by acceptsNewPatients
  // to ensure newly created doctors appear in the list
  const { data } = await getDocuments<Doctor>(
    COLLECTIONS.DOCTORS,
    [],
    pageSize
  )
  // Normalize, sort by rating client-side and filter only those who accept patients (or have no preference set)
  return data
    .map(normalizeDoctorData)
    .filter(d => d.acceptsNewPatients !== false)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0))
}

export async function searchDoctors(searchQuery: string): Promise<Doctor[]> {
  const { data } = await getDocuments<Doctor>(
    COLLECTIONS.DOCTORS,
    [
      where("lastName", ">=", searchQuery),
      where("lastName", "<=", searchQuery + "\uf8ff"),
    ],
    20
  )
  return data.map(normalizeDoctorData)
}

// ============================================
// APPOINTMENT OPERATIONS
// ============================================

/** Trie par heure HH:mm sans orderBy Firestore (évite un index composite date + time). */
function sortAppointmentsByClockTime<T extends { time: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.time.localeCompare(b.time))
}

export async function getAppointmentById(id: string): Promise<Appointment | null> {
  return getDocument<Appointment>(COLLECTIONS.APPOINTMENTS, id)
}

export async function getAppointmentsByPatient(
  patientId: string,
  pageSize = 20
): Promise<Appointment[]> {
  const { data } = await getDocuments<Appointment>(
    COLLECTIONS.APPOINTMENTS,
    [where("patientId", "==", patientId), orderBy("date", "desc")],
    pageSize
  )
  return data
}

export async function getAppointmentsByDoctor(
  doctorId: string,
  pageSize = 20
): Promise<Appointment[]> {
  const { data } = await getDocuments<Appointment>(
    COLLECTIONS.APPOINTMENTS,
    [where("doctorId", "==", doctorId), orderBy("date", "desc")],
    pageSize
  )
  return data
}

export async function getAppointmentsByDate(
  date: string,
  doctorId?: string
): Promise<Appointment[]> {
  const constraints: QueryConstraint[] = [where("date", "==", date)]
  if (doctorId) {
    constraints.push(where("doctorId", "==", doctorId))
  }
  // Pas de orderBy("time") : exigerait un index composite; tri côté client.

  const { data } = await getDocuments<Appointment>(
    COLLECTIONS.APPOINTMENTS,
    constraints,
    50
  )
  return sortAppointmentsByClockTime(data)
}

// Get confirmed appointments for doctor (only shows after assistant confirms)
export async function getConfirmedAppointmentsByDoctor(
  doctorId: string,
  date?: string,
  pageSize = 50
): Promise<Appointment[]> {
  const constraints: QueryConstraint[] = [
    where("doctorId", "==", doctorId),
    where("status", "==", "confirmed"),
  ]
  if (date) {
    constraints.push(where("date", "==", date))
  }
  constraints.push(orderBy("date", "desc"))

  const { data } = await getDocuments<Appointment>(
    COLLECTIONS.APPOINTMENTS,
    constraints,
    pageSize
  )
  return data
}

// Get all appointments for assistant (all statuses)
export async function getAllAppointmentsForAssistant(
  date?: string,
  pageSize = 350,
  doctorId?: string
): Promise<Appointment[]> {
  const db = getFirebaseDb()
  if (!db) {
    throw new Error("Firebase n'est pas configure")
  }

  const collectionRef = collection(db, COLLECTIONS.APPOINTMENTS)
  const trimmed = typeof date === "string" ? date.trim() : ""

  // Build constraints based on available filters
  let qConstr: Parameters<typeof query>[1][]

  if (doctorId && trimmed !== "") {
    // Filter by doctorId + exact date
    qConstr = [where("doctorId", "==", doctorId), where("date", "==", trimmed), limit(pageSize)]
  } else if (doctorId) {
    // Filter by doctorId only — order by date descending
    qConstr = [where("doctorId", "==", doctorId), orderBy("date", "desc"), limit(pageSize)]
  } else if (trimmed !== "") {
    // No doctorId (admin) — filter by date
    qConstr = [where("date", "==", trimmed), limit(pageSize)]
  } else {
    // No filters (admin) — all recent
    qConstr = [orderBy("date", "desc"), limit(pageSize)]
  }

  const snapshot = await getDocs(query(collectionRef, ...qConstr))
  const data = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  })) as Appointment[]

  return trimmed !== "" ? sortAppointmentsByClockTime(data) : data
}

export async function getUpcomingAppointments(
  userId: string,
  role: "patient" | "doctor",
  pageSize = 10
): Promise<Appointment[]> {
  const today = new Date().toISOString().split("T")[0]
  const fieldName = role === "patient" ? "patientId" : "doctorId"

  const { data } = await getDocuments<Appointment>(
    COLLECTIONS.APPOINTMENTS,
    [
      where(fieldName, "==", userId),
      where("date", ">=", today),
      where("status", "in", ["scheduled", "confirmed"]),
      orderBy("date"),
      orderBy("time"),
    ],
    pageSize
  )
  return data
}

export async function createAppointment(
  appointment: Omit<Appointment, "id" | "createdAt" | "updatedAt">
): Promise<string | null> {
  const id = `apt-${Date.now()}`
  const success = await createDocument(COLLECTIONS.APPOINTMENTS, id, { ...appointment, id })
  return success ? id : null
}

export async function updateAppointmentStatus(
  id: string,
  status: Appointment["status"],
  notes?: string
): Promise<boolean> {
  const ok = await updateDocument(COLLECTIONS.APPOINTMENTS, id, { status, notes })
  if (ok && status === "completed") {
    // Always clear cache so patient/doctor/assistant sees fresh status immediately
    clearCache(`${COLLECTIONS.APPOINTMENTS}/${id}`)
    const apt = await getAppointmentById(id)
    if (apt?.patientId && apt?.doctorId) {
      // Tag patient as having visited this doctor (feeds doctor's patient list)
      await addVisitedDoctorToPatient(apt.patientId, apt.doctorId)
      // Clear patient cache so useDoctorConsultedPatients picks up the new visitedDoctors entry
      clearCache(`${COLLECTIONS.PATIENTS}/${apt.patientId}`)
    }
  }
  return ok
}

export async function cancelAppointment(id: string, reason?: string): Promise<boolean> {
  return updateDocument(COLLECTIONS.APPOINTMENTS, id, {
    status: "cancelled",
    notes: reason || "Annule",
  })
}

export async function rescheduleAppointment(id: string, newDate: string, newTime: string): Promise<boolean> {
  return updateDocument(COLLECTIONS.APPOINTMENTS, id, {
    date: newDate,
    time: newTime,
    status: "scheduled", // Reset to scheduled so it needs to be confirmed again
  })
}

// ============================================
// DOCUMENT OPERATIONS
// ============================================

export async function getMedicalDocumentById(id: string): Promise<MedicalDocument | null> {
  return getDocument<MedicalDocument>(COLLECTIONS.DOCUMENTS, id)
}

export async function getDocumentsByPatient(
  patientId: string,
  pageSize = 20
): Promise<MedicalDocument[]> {
  const { data } = await getDocuments<MedicalDocument>(
    COLLECTIONS.DOCUMENTS,
    [where("patientId", "==", patientId), orderBy("date", "desc")],
    pageSize
  )
  return data
}

export async function getDocumentsByDoctor(
  doctorId: string,
  pageSize = 20
): Promise<MedicalDocument[]> {
  const { data } = await getDocuments<MedicalDocument>(
    COLLECTIONS.DOCUMENTS,
    [where("doctorId", "==", doctorId), orderBy("date", "desc")],
    pageSize
  )
  return data
}

export async function getUnsignedDocuments(doctorId: string): Promise<MedicalDocument[]> {
  const { data } = await getDocuments<MedicalDocument>(
    COLLECTIONS.DOCUMENTS,
    [
      where("doctorId", "==", doctorId),
      where("signed", "==", false),
      orderBy("date", "desc"),
    ],
    50
  )
  return data
}

export async function createMedicalDocument(
  document: Omit<MedicalDocument, "id" | "createdAt" | "updatedAt">
): Promise<string | null> {
  const id = `doc-${Date.now()}`
  const success = await createDocument(COLLECTIONS.DOCUMENTS, id, { ...document, id })
  return success ? id : null
}

export async function signDocument(id: string): Promise<boolean> {
  return updateDocument(COLLECTIONS.DOCUMENTS, id, { signed: true })
}

// ============================================
// WAITING ROOM OPERATIONS
// ============================================

export async function getWaitingRoom(
  doctorId: string,
  type?: "in-person" | "teleconsultation"
): Promise<WaitingPatient[]> {
  const constraints: QueryConstraint[] = [where("doctorId", "==", doctorId)]
  if (type) {
    constraints.push(where("type", "==", type))
  }
  constraints.push(orderBy("position"))

  const { data } = await getDocuments<WaitingPatient>(
    COLLECTIONS.WAITING_ROOM,
    constraints,
    50
  )
  return data
}

export async function getAllWaitingRoom(
  type?: "in-person" | "teleconsultation"
): Promise<WaitingPatient[]> {
  const constraints: QueryConstraint[] = []
  if (type) {
    constraints.push(where("type", "==", type))
  }
  constraints.push(orderBy("position"))

  const { data } = await getDocuments<WaitingPatient>(
    COLLECTIONS.WAITING_ROOM,
    constraints,
    100
  )
  return data
}

export async function addToWaitingRoom(
  patient: Omit<WaitingPatient, "id">
): Promise<string | null> {
  const id = `wait-${Date.now()}`
  const success = await createDocument(COLLECTIONS.WAITING_ROOM, id, { ...patient, id })
  return success ? id : null
}

export async function updateWaitingStatus(
  id: string,
  status: WaitingPatient["status"]
): Promise<boolean> {
  const updates: Partial<WaitingPatient> = { status }
  
  // If marking as arrived, set the arrivedAt time
  if (status === "arrived") {
    updates.arrivedAt = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
  }
  
  return updateDocument(COLLECTIONS.WAITING_ROOM, id, updates)
}

export async function removeFromWaitingRoom(id: string): Promise<boolean> {
  return deleteDocument(COLLECTIONS.WAITING_ROOM, id)
}

// ============================================
// USER PROFILE OPERATIONS
// ============================================

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  return getDocument<UserProfile>(COLLECTIONS.USERS, uid)
}

export async function updateUserProfile(
  uid: string,
  data: Partial<UserProfile>
): Promise<boolean> {
  return updateDocument(COLLECTIONS.USERS, uid, data)
}

// ============================================
// ASSISTANT OPERATIONS
// ============================================

export async function getAssistantById(id: string): Promise<Assistant | null> {
  return getDocument<Assistant>(COLLECTIONS.ASSISTANTS, id)
}

export async function getAssistantByUserId(userId: string): Promise<Assistant | null> {
  const { data } = await getDocuments<Assistant>(
    COLLECTIONS.ASSISTANTS,
    [where("userId", "==", userId), limit(1)],
    1
  )
  return data[0] || null
}

// ============================================
// NOTIFICATION OPERATIONS
// ============================================

export async function getNotificationsByUser(
  userId: string,
  pageSize = 20
): Promise<Notification[]> {
  // Simplified query without orderBy to avoid composite index requirement
  // Sort client-side instead
  const { data } = await getDocuments<Notification>(
    COLLECTIONS.NOTIFICATIONS,
    [where("userId", "==", userId)],
    pageSize
  )
  // Sort by createdAt desc client-side
  return data.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

export async function getUnreadNotifications(
  userId: string
): Promise<Notification[]> {
  // Get all user notifications and filter client-side to avoid composite index
  const { data } = await getDocuments<Notification>(
    COLLECTIONS.NOTIFICATIONS,
    [where("userId", "==", userId)],
    100
  )
  // Filter unread and sort client-side
  return data
    .filter((n) => !n.read)
    .sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
}

export async function markNotificationAsRead(id: string): Promise<boolean> {
  return updateDocument(COLLECTIONS.NOTIFICATIONS, id, { read: true })
}

export async function markAllNotificationsAsRead(userId: string): Promise<boolean> {
  const notifications = await getUnreadNotifications(userId)
  if (notifications.length === 0) return true

  const operations = notifications.map((n) => ({
    type: "update" as const,
    collection: COLLECTIONS.NOTIFICATIONS,
    docId: n.id,
    data: { read: true },
  }))

  return batchWrite(operations)
}

export async function createNotification(
  notification: Omit<Notification, "id" | "createdAt" | "updatedAt">
): Promise<string | null> {
  const id = `notif-${Date.now()}`
  const success = await createDocument(COLLECTIONS.NOTIFICATIONS, id, { ...notification, id })
  return success ? id : null
}

// ============================================
// CONSULTATION HISTORY OPERATIONS
// ============================================

export async function getConsultationHistory(
  doctorId: string,
  pageSize = 20
): Promise<ConsultationHistory[]> {
  // Simplified query without orderBy to avoid composite index requirement
  const { data } = await getDocuments<ConsultationHistory>(
    COLLECTIONS.CONSULTATIONS,
    [where("doctorId", "==", doctorId)],
    pageSize
  )
  // Sort by createdAt desc client-side
  return data.sort((a, b) => 
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}

export async function createConsultationHistory(
  consultation: Omit<ConsultationHistory, "id" | "createdAt" | "updatedAt">
): Promise<string | null> {
  const id = `consult-${Date.now()}`
  const success = await createDocument(COLLECTIONS.CONSULTATIONS, id, { ...consultation, id })
  if (success && consultation.patientId && consultation.doctorId) {
    await addVisitedDoctorToPatient(consultation.patientId, consultation.doctorId)
  }
  return success ? id : null
}
