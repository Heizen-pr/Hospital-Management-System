"use client"

// Firebase Custom Hooks
// =====================
// Provides easy-to-use hooks for data fetching.
// Uses SWR-like pattern with manual refresh (no real-time listeners).

import { useState, useEffect, useCallback } from "react"
import { useAuth } from "./auth-context"
import * as db from "./firestore"
import { getLocalISODate } from "@/lib/utils/doctor-schedule"
import type {
  Patient,
  Doctor,
  Appointment,
  MedicalDocument,
  WaitingPatient,
  Notification,
  ConsultationHistory,
} from "./types"

// ============================================
// GENERIC DATA HOOK
// ============================================

interface UseDataResult<T> {
  data: T | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

interface UseListResult<T> {
  data: T[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  hasMore?: boolean
}

function useData<T>(
  fetcher: () => Promise<T | null>,
  deps: unknown[] = []
): UseDataResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetcher()
      setData(result)
    } catch (err) {
      setError("Erreur de chargement")
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, deps)

  useEffect(() => {
    fetch()
  }, [fetch])

  return { data, loading, error, refresh: fetch }
}

function useList<T>(
  fetcher: () => Promise<T[]>,
  deps: unknown[] = []
): UseListResult<T> {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetcher()
      setData(result)
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code
      const msg =
        code === "permission-denied"
          ? "Acces refuse Firestore — publiez les regles (firestore.rules) et verifiez role=assistant sur users/{uid}."
          : (err as Error)?.message || "Erreur de chargement"
      setError(msg)
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, deps)

  useEffect(() => {
    fetch()
  }, [fetch])

  return { data, loading, error, refresh: fetch }
}

// ============================================
// PATIENT HOOKS
// ============================================

export function usePatient(patientId: string | null): UseDataResult<Patient> {
  return useData(
    () => (patientId ? db.getPatientById(patientId) : Promise.resolve(null)),
    [patientId]
  )
}

export function useCurrentPatient(): UseDataResult<Patient> {
  const { patientData } = useAuth()
  // patientData is already loaded in auth-context, return it directly
  return {
    data: patientData,
    loading: false,
    error: null,
    refresh: async () => {},
  }
}

export function usePatients(searchQuery?: string): UseListResult<Patient> {
  return useList(
    () => (searchQuery ? db.searchPatients(searchQuery) : db.getAllPatients().then((r) => r.data)),
    [searchQuery]
  )
}

/** Patients who have a consultation history with this doctor; excludes those hidden from this doctor's list. */
export function useDoctorConsultedPatients(
  doctorId: string | undefined,
  searchQuery?: string
): UseListResult<Patient> {
  const q = (searchQuery ?? "").trim().toLowerCase()
  return useList(
    async () => {
      if (!doctorId) return []
      const all = await db.getPatientsVisitedByDoctor(doctorId)
      const visible = all.filter((p) => !p.hiddenFromDoctorIds?.includes(doctorId))
      if (q.length < 2) return visible
      return visible.filter(
        (p) =>
          `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
          (p.email && p.email.toLowerCase().includes(q)) ||
          (p.phone && p.phone.replace(/\s/g, "").includes(q.replace(/\s/g, "")))
      )
    },
    [doctorId, q]
  )
}

export function useDeletePatient() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remove = useCallback(async (patientId: string) => {
    setLoading(true)
    setError(null)
    try {
      const ok = await db.deletePatient(patientId)
      if (!ok) setError("Suppression impossible")
      return ok
    } catch (e) {
      setError("Erreur lors de la suppression")
      console.error(e)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { remove, loading, error }
}

export function useHidePatientFromDoctor() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const hide = useCallback(async (patientId: string, doctorId: string) => {
    setLoading(true)
    setError(null)
    try {
      const ok = await db.hidePatientFromDoctorList(patientId, doctorId)
      if (!ok) setError("Action impossible")
      return ok
    } catch (e) {
      setError("Erreur")
      console.error(e)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { hide, loading, error }
}

// ============================================
// DOCTOR HOOKS
// ============================================

export function useDoctor(doctorId: string | null): UseDataResult<Doctor> {
  return useData(
    () => (doctorId ? db.getDoctorById(doctorId) : Promise.resolve(null)),
    [doctorId]
  )
}

export function useCurrentDoctor(): UseDataResult<Doctor> {
  const { doctorData } = useAuth()
  // doctorData is already loaded in auth-context, return it directly
  return {
    data: doctorData,
    loading: false,
    error: null,
    refresh: async () => {},
  }
}

export function useDoctors(specialty?: string): UseListResult<Doctor> {
  return useList(
    () => (specialty ? db.getDoctorsBySpecialty(specialty) : db.getAllDoctors()),
    [specialty]
  )
}

export function useDoctorSearch(searchQuery: string): UseListResult<Doctor> {
  return useList(
    () => (searchQuery.length >= 2 ? db.searchDoctors(searchQuery) : Promise.resolve([])),
    [searchQuery]
  )
}

// ============================================
// APPOINTMENT HOOKS
// ============================================

export function useAppointment(appointmentId: string | null): UseDataResult<Appointment> {
  return useData(
    () => (appointmentId ? db.getAppointmentById(appointmentId) : Promise.resolve(null)),
    [appointmentId]
  )
}

export function usePatientAppointments(patientId?: string): { appointments: Appointment[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { patientData } = useAuth()
  const id = patientId || patientData?.id

  // Use real-time listener so status changes (e.g. "completed" set by doctor) are
  // immediately reflected on the patient side without waiting for a manual refresh.
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setAppointments([])
      setLoading(false)
      return
    }

    // Dynamic import to keep bundle lean when not needed
    let unsub: (() => void) | undefined
    ;(async () => {
      const { getFirebaseDb } = await import("./config")
      const { collection, onSnapshot, query, where, orderBy } = await import("firebase/firestore")
      const firestoreDb = getFirebaseDb()
      if (!firestoreDb) {
        setLoading(false)
        return
      }
      const q = query(
        collection(firestoreDb, "appointments"),
        where("patientId", "==", id),
        orderBy("date", "desc")
      )
      unsub = onSnapshot(
        q,
        (snap) => {
          const data = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Appointment[]
          // Also clear internal document cache so manual refreshes are consistent
          data.forEach((a) => db.clearCache(`appointments/${a.id}`))
          setAppointments(data)
          setLoading(false)
          setError(null)
        },
        (err) => {
          console.error("Patient appointments listener error:", err)
          setError("Erreur de chargement en temps réel.")
          setLoading(false)
        }
      )
    })()

    return () => {
      if (unsub) unsub()
    }
  }, [id])

  const refresh = useCallback(async () => {
    if (!id) return
    const fresh = await db.getAppointmentsByPatient(id)
    setAppointments(fresh)
  }, [id])

  return { appointments, loading, error, refresh }
}

export function useDoctorAppointments(doctorId?: string): { appointments: Appointment[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { doctorData } = useAuth()
  const id = doctorId || doctorData?.id

  // Real-time listener so "completed" status set here is immediately visible
  // and any external changes (assistant, patient) are also reflected.
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      setAppointments([])
      setLoading(false)
      return
    }

    let unsub: (() => void) | undefined
    ;(async () => {
      const { getFirebaseDb } = await import("./config")
      const { collection, onSnapshot, query, where, orderBy } = await import("firebase/firestore")
      const firestoreDb = getFirebaseDb()
      if (!firestoreDb) { setLoading(false); return }

      const q = query(
        collection(firestoreDb, "appointments"),
        where("doctorId", "==", id),
        orderBy("date", "desc")
      )
      unsub = onSnapshot(
        q,
        (snap) => {
          const data = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Appointment[]
          data.forEach((a) => db.clearCache(`appointments/${a.id}`))
          setAppointments(data)
          setLoading(false)
          setError(null)
        },
        (err) => {
          console.error("Doctor appointments listener error:", err)
          setError("Erreur de chargement en temps réel.")
          setLoading(false)
        }
      )
    })()

    return () => { if (unsub) unsub() }
  }, [id])

  const refresh = useCallback(async () => {
    if (!id) return
    const fresh = await db.getAppointmentsByDoctor(id)
    setAppointments(fresh)
  }, [id])

  return { appointments, loading, error, refresh }
}

export function useUpcomingAppointments(): UseListResult<Appointment> {
  const { profile, patientData, doctorData, assistantData } = useAuth()

  return useList(
    () => {
      if (!profile?.role) return Promise.resolve([])
      
      if (profile.role === "patient" && patientData?.id) {
        return db.getUpcomingAppointments(patientData.id, "patient")
      } else if (profile.role === "doctor" && doctorData?.id) {
        return db.getUpcomingAppointments(doctorData.id, "doctor")
      } else if (profile.role === "assistant") {
        const assignedDoctorId = assistantData?.assignedDoctors?.[0]
        if (assignedDoctorId) {
          return db.getUpcomingAppointments(assignedDoctorId, "doctor")
        }
        // Fallback for legacy assistant records that might still rely on doctorData
        if (doctorData?.id) {
          return db.getUpcomingAppointments(doctorData.id, "doctor")
        }
      }
      return Promise.resolve([])
    },
    [profile?.role, patientData?.id, doctorData?.id, assistantData?.assignedDoctors]
  )
}

export function useAppointmentsByDate(date: string, doctorId?: string): UseListResult<Appointment> {
  return useList(
    () => db.getAppointmentsByDate(date, doctorId),
    [date, doctorId]
  )
}

// ============================================
// DOCUMENT HOOKS
// ============================================

export function useMedicalDocument(documentId: string | null): UseDataResult<MedicalDocument> {
  return useData(
    () => (documentId ? db.getMedicalDocumentById(documentId) : Promise.resolve(null)),
    [documentId]
  )
}

export function usePatientDocuments(patientId?: string): { documents: MedicalDocument[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { patientData } = useAuth()
  const id = patientId || patientData?.id

  const result = useList(
    () => (id ? db.getDocumentsByPatient(id) : Promise.resolve([])),
    [id]
  )
  
  return { documents: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

export function useDoctorDocuments(doctorId?: string): { documents: MedicalDocument[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { doctorData } = useAuth()
  const id = doctorId || doctorData?.id

  const result = useList(
    () => (id ? db.getDocumentsByDoctor(id) : Promise.resolve([])),
    [id]
  )
  return { documents: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

export function useUnsignedDocuments(): UseListResult<MedicalDocument> {
  const { doctorData } = useAuth()

  return useList(
    () => (doctorData?.id ? db.getUnsignedDocuments(doctorData.id) : Promise.resolve([])),
    [doctorData?.id]
  )
}

// ============================================
// WAITING ROOM HOOKS
// ============================================

export function useWaitingRoom(
  doctorId?: string,
  type?: "in-person" | "teleconsultation"
): { entries: WaitingPatient[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { doctorData } = useAuth()
  const id = doctorId || doctorData?.id

  const result = useList(
    () => (id ? db.getWaitingRoom(id, type) : Promise.resolve([])),
    [id, type]
  )
  return { entries: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

export function useAllWaitingRoom(
  type?: "in-person" | "teleconsultation"
): { entries: WaitingPatient[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const result = useList(() => db.getAllWaitingRoom(type), [type])
  return { entries: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

// ============================================
// MUTATION HOOKS
// ============================================

export function useCreateAppointment() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const create = useCallback(
    async (appointment: Omit<Appointment, "id" | "createdAt" | "updatedAt">) => {
      setLoading(true)
      setError(null)
      try {
        const id = await db.createAppointment(appointment)
        return id
      } catch (err) {
        setError("Erreur lors de la creation du rendez-vous")
        console.error(err)
        return null
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return { create, loading, error }
}

export function useCancelAppointment() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cancel = useCallback(async (appointmentId: string, reason?: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.cancelAppointment(appointmentId, reason)
      return success
    } catch (err) {
      setError("Erreur lors de l'annulation du rendez-vous")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { cancel, loading, error }
}

export function useCreateDocument() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const create = useCallback(
    async (document: Omit<MedicalDocument, "id" | "createdAt" | "updatedAt">) => {
      setLoading(true)
      setError(null)
      try {
        const id = await db.createMedicalDocument(document)
        return id
      } catch (err) {
        setError("Erreur lors de la creation du document")
        console.error(err)
        return null
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return { create, loading, error }
}

export function useSignDocument() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sign = useCallback(async (documentId: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.signDocument(documentId)
      return success
    } catch (err) {
      setError("Erreur lors de la signature du document")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { sign, loading, error }
}

// ============================================
// ADDITIONAL HOOKS FOR ALL APPOINTMENTS
// ============================================

export function useAllAppointments(date?: string): UseListResult<Appointment> {
  return useList(
    () => date ? db.getAppointmentsByDate(date) : Promise.resolve([]),
    [date]
  )
}

export function useAllAppointmentsByDate(date: string, doctorId?: string): { 
  appointments: Appointment[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
} {
  const result = useList(
    () => db.getAppointmentsByDate(date, doctorId),
    [date, doctorId]
  )
  return { appointments: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

// Hook for doctor - only shows CONFIRMED appointments
export function useConfirmedDoctorAppointments(doctorId?: string, date?: string): {
  appointments: Appointment[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
} {
  const { doctorData } = useAuth()
  const id = doctorId || doctorData?.id

  const result = useList(
    () => (id ? db.getConfirmedAppointmentsByDoctor(id, date) : Promise.resolve([])),
    [id, date]
  )
  return { appointments: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

/** Sans date serveur : charge les RDV les plus recents puis filtrez par jour dans l UI (evite requete vide / fuseaux). optionnel serverDate =YYYY-MM-DD. */
export function useAssistantAppointments(serverDateFilter?: string | null): {
  appointments: Appointment[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
} {
  const { assistantData } = useAuth()

  // Get the first assigned doctorId for this assistant
  const assignedDoctorId = assistantData?.assignedDoctors?.[0] ?? null

  const serverArg =
    typeof serverDateFilter === "string" && serverDateFilter.trim() !== ""
      ? serverDateFilter.trim()
      : undefined

  const result = useList(
    () => db.getAllAppointmentsForAssistant(serverArg, 350, assignedDoctorId ?? undefined),
    [serverArg ?? "__recent__", assignedDoctorId ?? "__nodoc__"]
  )
  return { appointments: result.data, loading: result.loading, error: result.error, refresh: result.refresh }
}

// ============================================
// WAITING ROOM MUTATION HOOKS
// ============================================

export function useUpdateWaitingStatus() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = useCallback(async (id: string, status: WaitingPatient["status"]) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.updateWaitingStatus(id, status)
      return success
    } catch (err) {
      setError("Erreur lors de la mise a jour du statut")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { update, loading, error }
}

export function useAddToWaitingRoom() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const add = useCallback(async (patient: Omit<WaitingPatient, "id">) => {
    setLoading(true)
    setError(null)
    try {
      const id = await db.addToWaitingRoom(patient)
      return id
    } catch (err) {
      setError("Erreur lors de l'ajout a la salle d'attente")
      console.error(err)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  return { add, loading, error }
}

export function useRemoveFromWaitingRoom() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remove = useCallback(async (id: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.removeFromWaitingRoom(id)
      return success
    } catch (err) {
      setError("Erreur lors du retrait de la salle d'attente")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { remove, loading, error }
}

// ============================================
// APPOINTMENT UPDATE HOOK
// ============================================

export function useUpdateAppointmentStatus() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = useCallback(async (id: string, status: Appointment["status"], notes?: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.updateAppointmentStatus(id, status, notes)
      return success
    } catch (err) {
      setError("Erreur lors de la mise a jour du rendez-vous")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { update, loading, error }
}

export function useRescheduleAppointment() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reschedule = useCallback(async (id: string, newDate: string, newTime: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.rescheduleAppointment(id, newDate, newTime)
      return success
    } catch (err) {
      setError("Erreur lors du report du rendez-vous")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { reschedule, loading, error }
}

// Hook to confirm appointment AND add patient to waiting room
export function useConfirmAppointmentWithWaiting() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = useCallback(async (appointmentId: string) => {
    setLoading(true)
    setError(null)
    try {
      // Get the appointment details first
      const appointment = await db.getAppointmentById(appointmentId)
      if (!appointment) {
        setError("Rendez-vous non trouve")
        return false
      }

      // Update appointment status to confirmed
      const statusUpdated = await db.updateAppointmentStatus(appointmentId, "confirmed")
      if (!statusUpdated) {
        setError("Erreur lors de la confirmation")
        return false
      }

      // Check if the appointment is today - only add to waiting room if it's today
      const today = getLocalISODate()
      if (appointment.date === today) {
        // Add patient to waiting room
        await db.addToWaitingRoom({
          patientId: appointment.patientId,
          patientName: appointment.patientName,
          patientPhone: appointment.patientPhone || "",
          doctorId: appointment.doctorId,
          doctorName: appointment.doctorName,
          appointmentId: appointmentId,
          appointmentTime: appointment.time,
          reason: appointment.reason || "Consultation",
          type: appointment.type === "teleconsultation" ? "teleconsultation" : "in-person",
          status: "waiting",
          priority: "normal",
          position: Date.now(),
          waitingMinutes: 0,
        })
      }

      return true
    } catch (err) {
      setError("Erreur lors de la confirmation du rendez-vous")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { confirm, loading, error }
}

// ============================================
// DOCUMENT MUTATION HOOKS
// ============================================

export function useDeleteDocument() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const deleteDoc = useCallback(async (documentId: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.deleteDocument(db.COLLECTIONS.DOCUMENTS, documentId)
      return success
    } catch (err) {
      setError("Erreur lors de la suppression du document")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { deleteDoc, loading, error }
}

// ============================================
// PATIENT MUTATION HOOKS  
// ============================================

export function useUpdatePatient() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = useCallback(async (id: string, data: Partial<Patient>) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.updatePatient(id, data)
      return success
    } catch (err) {
      setError("Erreur lors de la mise a jour du patient")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { update, loading, error }
}

// ============================================
// NOTIFICATION HOOKS
// ============================================

export function useNotifications(): { 
  notifications: Notification[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  unreadCount: number
} {
  const { user } = useAuth()
  
  const result = useList(
    () => (user?.uid ? db.getNotificationsByUser(user.uid) : Promise.resolve([])),
    [user?.uid]
  )
  
  const unreadCount = result.data.filter((n) => !n.read).length
  
  return { 
    notifications: result.data, 
    loading: result.loading, 
    error: result.error, 
    refresh: result.refresh,
    unreadCount
  }
}

export function useMarkNotificationAsRead() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const markAsRead = useCallback(async (notificationId: string) => {
    setLoading(true)
    setError(null)
    try {
      const success = await db.markNotificationAsRead(notificationId)
      return success
    } catch (err) {
      setError("Erreur lors de la mise a jour de la notification")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [])

  return { markAsRead, loading, error }
}

export function useMarkAllNotificationsAsRead() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const markAllAsRead = useCallback(async () => {
    if (!user?.uid) return false
    setLoading(true)
    setError(null)
    try {
      const success = await db.markAllNotificationsAsRead(user.uid)
      return success
    } catch (err) {
      setError("Erreur lors de la mise a jour des notifications")
      console.error(err)
      return false
    } finally {
      setLoading(false)
    }
  }, [user?.uid])

  return { markAllAsRead, loading, error }
}

// ============================================
// CONSULTATION HISTORY HOOKS
// ============================================

export function useConsultationHistory(doctorId?: string): {
  consultations: ConsultationHistory[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
} {
  const { doctorData } = useAuth()
  const id = doctorId || doctorData?.id

  const result = useList(
    () => (id ? db.getConsultationHistory(id) : Promise.resolve([])),
    [id]
  )
  
  return { 
    consultations: result.data, 
    loading: result.loading, 
    error: result.error, 
    refresh: result.refresh 
  }
}

export function useCreateConsultationHistory() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const create = useCallback(
    async (consultation: Omit<ConsultationHistory, "id" | "createdAt" | "updatedAt">) => {
      setLoading(true)
      setError(null)
      try {
        const id = await db.createConsultationHistory(consultation)
        return id
      } catch (err) {
        setError("Erreur lors de la creation de l'historique de consultation")
        console.error(err)
        return null
      } finally {
        setLoading(false)
      }
    },
    []
  )

  return { create, loading, error }
}
