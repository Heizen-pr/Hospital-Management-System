"use client"

import { Clock, Phone, UserCheck, X, MapPin, Video } from "lucide-react"
import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { useUpdateWaitingStatus, useRemoveFromWaitingRoom } from "@/lib/firebase/hooks"
import { getFirebaseDb } from "@/lib/firebase/config"
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore"
import type { WaitingPatient } from "@/lib/data/waiting-room"

type WaitingType = "in-person" | "teleconsultation"

// Real-time hook using onSnapshot for live updates
function useRealtimeWaitingRoom(type: WaitingType) {
  const [entries, setEntries] = useState<WaitingPatient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const db = getFirebaseDb()
    if (!db) {
      setLoading(false)
      return
    }

    const q = query(
      collection(db, "waitingRoom"),
      where("type", "==", type),
      orderBy("position", "asc")
    )

    const unsub = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs.map((d) => ({ id: d.id, ...d.data() } as WaitingPatient))
        setEntries(data)
        setLoading(false)
        setError(null)
      },
      (err) => {
        console.error("Waiting room listener error:", err)
        setError(
          err.code === "permission-denied"
            ? "Accès refusé Firestore — vérifiez les règles de sécurité."
            : "Erreur de chargement en temps réel."
        )
        setLoading(false)
      }
    )

    return () => unsub()
  }, [type])

  return { entries, loading, error }
}

export default function AssistantWaitingRoomPage() {
  const [activeTab, setActiveTab] = useState<WaitingType>("in-person")

  const { entries: inPersonPatients, loading: inPersonLoading, error: inPersonError } = useRealtimeWaitingRoom("in-person")
  const { entries: telePatients, loading: teleLoading, error: teleError } = useRealtimeWaitingRoom("teleconsultation")

  const patients = activeTab === "in-person" ? inPersonPatients : telePatients
  const loading = activeTab === "in-person" ? inPersonLoading : teleLoading
  const error = activeTab === "in-person" ? inPersonError : teleError

  const { update: updateStatus, loading: updating } = useUpdateWaitingStatus()
  const { remove: removePatient, loading: removing } = useRemoveFromWaitingRoom()

  // No need to refresh — onSnapshot updates automatically
  const markArrived = async (id: string) => {
    await updateStatus(id, "arrived")
  }

  const markReady = async (id: string) => {
    await updateStatus(id, "ready")
  }

  const removeFromWaiting = async (id: string) => {
    await removePatient(id)
  }

  const getStatusColor = (status: WaitingPatient["status"], priority: WaitingPatient["priority"]) => {
    if (priority === "urgent") return "bg-destructive/10 text-destructive border-destructive/20"
    switch (status) {
      case "ready":        return "bg-success/10 text-success border-success/20"
      case "arrived":      return "bg-primary/10 text-primary border-primary/20"
      case "in-consultation": return "bg-accent/10 text-accent border-accent/20"
      default:             return "bg-warning/10 text-warning border-warning/20"
    }
  }

  const getStatusLabel = (status: WaitingPatient["status"]) => {
    switch (status) {
      case "ready":           return "Prêt"
      case "arrived":         return "Arrivé"
      case "in-consultation": return "En consultation"
      default:                return "Attendu"
    }
  }

  // Group patients by doctor
  const patientsByDoctor = patients.reduce((acc, patient) => {
    if (!acc[patient.doctorName]) acc[patient.doctorName] = []
    acc[patient.doctorName].push(patient)
    return acc
  }, {} as Record<string, WaitingPatient[]>)

  const waitingCount = patients.filter(p => p.status === "waiting").length
  const arrivedCount = patients.filter(p => p.status === "arrived").length
  const readyCount   = patients.filter(p => p.status === "ready").length

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Salle d&apos;attente</h1>
          <p className="text-muted-foreground">
            Mise à jour en temps réel · {patients.length} patient(s)
          </p>
        </div>
        {/* Live indicator */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-success/10 border border-success/20">
          <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
          <span className="text-xs font-medium text-success">En direct</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-muted rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("in-person")}
          className={cn(
            "flex items-center gap-2 py-2 px-4 rounded-md text-sm font-medium transition-colors",
            activeTab === "in-person" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <MapPin className="h-4 w-4" />
          En cabinet ({inPersonPatients.length})
        </button>
        <button
          onClick={() => setActiveTab("teleconsultation")}
          className={cn(
            "flex items-center gap-2 py-2 px-4 rounded-md text-sm font-medium transition-colors",
            activeTab === "teleconsultation" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Video className="h-4 w-4" />
          Téléconsultation ({telePatients.length})
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-warning/10">
              <Clock className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{waitingCount}</p>
              <p className="text-sm text-muted-foreground">Attendus</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/10">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{arrivedCount}</p>
              <p className="text-sm text-muted-foreground">Arrivés</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-success/10">
              <UserCheck className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{readyCount}</p>
              <p className="text-sm text-muted-foreground">Prêts</p>
            </div>
          </div>
        </div>
      </div>

      {/* Patient lists */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="h-8 w-8" />
        </div>
      ) : error ? (
        <div className="text-center py-12 text-destructive">{error}</div>
      ) : Object.keys(patientsByDoctor).length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Aucun patient en salle d&apos;attente</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {Object.entries(patientsByDoctor).map(([doctor, doctorPatients]) => (
            <div key={doctor} className="p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-foreground">{doctor}</h2>
                <span className="text-sm text-muted-foreground">{doctorPatients.length} patient(s)</span>
              </div>

              <div className="space-y-3">
                {doctorPatients.map((patient) => (
                  <div
                    key={patient.id}
                    className={cn("p-4 rounded-xl border transition-colors", getStatusColor(patient.status, patient.priority))}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-background flex items-center justify-center font-semibold text-foreground">
                          {patient.patientName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-foreground">{patient.patientName}</p>
                            {patient.priority === "urgent" && (
                              <span className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-xs font-medium">
                                URGENT
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>RDV: {patient.appointmentTime}</span>
                            {patient.arrivedAt && (
                              <>
                                <span>·</span>
                                <span>Arrivé: {patient.arrivedAt}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "px-2 py-1 rounded-full text-xs font-medium",
                          patient.status === "ready"    ? "bg-success text-success-foreground" :
                          patient.status === "arrived"  ? "bg-primary text-primary-foreground" :
                          patient.status === "in-consultation" ? "bg-accent text-accent-foreground" :
                          "bg-warning text-warning-foreground"
                        )}
                      >
                        {getStatusLabel(patient.status)}
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground mb-3">{patient.reason}</p>

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* 
                        LOGIQUE UNIFORMISÉE (cabinet ET téléconsultation) :
                        - "waiting"  → bouton "Marquer arrivé"   (patient présent / connecté)
                        - "arrived"  → bouton "Marquer prêt"     (patient est le prochain)
                        - "ready"    → bouton "Notifier médecin"
                      */}
                      {patient.status === "waiting" && (
                        <button
                          onClick={() => markArrived(patient.id)}
                          disabled={updating}
                          className="flex-1 py-2 px-3 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                        >
                          Marquer arrivé
                        </button>
                      )}
                      {patient.status === "arrived" && (
                        <button
                          onClick={() => markReady(patient.id)}
                          disabled={updating}
                          className="flex-1 py-2 px-3 rounded-lg bg-success text-success-foreground text-sm font-medium hover:bg-success/90 transition-colors disabled:opacity-50"
                        >
                          Marquer prêt
                        </button>
                      )}
                      {patient.status === "ready" && (
                        <span className="flex-1 py-2 px-3 rounded-lg bg-success/10 text-success text-sm font-medium text-center border border-success/20">
                          ✓ Médecin notifié
                        </span>
                      )}
                      {patient.patientPhone && (
                        <a
                          href={`tel:${patient.patientPhone.replace(/\s/g, "")}`}
                          className="p-2 rounded-lg bg-background hover:bg-muted transition-colors"
                          title="Appeler"
                        >
                          <Phone className="h-4 w-4 text-foreground" />
                        </a>
                      )}
                      <button
                        onClick={() => removeFromWaiting(patient.id)}
                        disabled={removing}
                        className="p-2 rounded-lg bg-background hover:bg-destructive/10 text-destructive transition-colors disabled:opacity-50"
                        title="Retirer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
