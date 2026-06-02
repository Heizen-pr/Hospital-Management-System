"use client"

import { Clock, Video, Phone, UserCheck, AlertCircle, Play, FileText, User, MapPin } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import Link from "next/link"
import { useAuth } from "@/lib/firebase/auth-context"
import { useWaitingRoom, useUpdateWaitingStatus, useRemoveFromWaitingRoom } from "@/lib/firebase/hooks"
import type { WaitingPatient } from "@/lib/data/waiting-room"

type TabType = "in-person" | "remote"

export default function DoctorWaitingRoomPage() {
  const [activeTab, setActiveTab] = useState<TabType>("in-person")
  const [selectedPatient, setSelectedPatient] = useState<WaitingPatient | null>(null)

  const { doctorData } = useAuth()
  const { entries: inPersonPatients, loading: inPersonLoading, refresh: refreshInPerson } = useWaitingRoom(doctorData?.id, "in-person")
  const { entries: remotePatients, loading: remoteLoading, refresh: refreshRemote } = useWaitingRoom(doctorData?.id, "teleconsultation")
  const { update: updateStatus, loading: updating } = useUpdateWaitingStatus()
  const { remove: removePatient, loading: removing } = useRemoveFromWaitingRoom()

  const patients = activeTab === "in-person" ? inPersonPatients : remotePatients
  const loading = activeTab === "in-person" ? inPersonLoading : remoteLoading
  const refresh = activeTab === "in-person" ? refreshInPerson : refreshRemote

  const callPatient = async (id: string) => {
    await updateStatus(id, "ready")
    refresh()
  }

  const startConsultation = async (id: string) => {
    await updateStatus(id, "in-consultation")
    refresh()
  }

  const finishConsultation = async (id: string) => {
    await removePatient(id)
    refresh()
  }

  const getStatusColor = (status: WaitingPatient["status"], priority: WaitingPatient["priority"]) => {
    if (priority === "urgent") return "bg-destructive/10 text-destructive border-destructive/20"
    switch (status) {
      case "ready":
        return "bg-success/10 text-success border-success/20"
      case "in-consultation":
        return "bg-primary/10 text-primary border-primary/20"
      default:
        return "bg-warning/10 text-warning border-warning/20"
    }
  }

  const getStatusLabel = (status: WaitingPatient["status"]) => {
    switch (status) {
      case "ready":
        return "Pret"
      case "in-consultation":
        return "En consultation"
      case "arrived":
        return "Arrive"
      default:
        return "En attente"
    }
  }

  const inPersonCount = inPersonPatients.length
  const remoteCount = remotePatients.length
  const urgentCount = [...inPersonPatients, ...remotePatients].filter(p => p.priority === "urgent").length

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Salle d&apos;attente</h1>
        <p className="text-muted-foreground">
          Gerez vos patients - {inPersonCount + remoteCount} patient(s) au total
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-muted">
              <MapPin className="h-5 w-5 text-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{inPersonCount}</p>
              <p className="text-sm text-muted-foreground">En cabinet</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/10">
              <Video className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{remoteCount}</p>
              <p className="text-sm text-muted-foreground">En ligne</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-success/10">
              <UserCheck className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {[...inPersonPatients, ...remotePatients].filter(p => p.status === "ready").length}
              </p>
              <p className="text-sm text-muted-foreground">Prets</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-destructive/10">
              <AlertCircle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{urgentCount}</p>
              <p className="text-sm text-muted-foreground">Urgent</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-muted rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("in-person")}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors",
            activeTab === "in-person"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <MapPin className="h-4 w-4" />
          En cabinet ({inPersonCount})
        </button>
        <button
          onClick={() => setActiveTab("remote")}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors",
            activeTab === "remote"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Video className="h-4 w-4" />
          En ligne ({remoteCount})
        </button>
      </div>

      {/* Patients List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner className="h-8 w-8" />
          </div>
        ) : patients.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Aucun patient {activeTab === "in-person" ? "en cabinet" : "en ligne"}</p>
          </div>
        ) : (
          patients.map((patient) => (
            <div
              key={patient.id}
              className={cn(
                "p-4 rounded-xl border transition-colors",
                getStatusColor(patient.status, patient.priority)
              )}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="h-12 w-12 rounded-full bg-background flex items-center justify-center font-semibold text-foreground">
                    {patient.patientName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-foreground">{patient.patientName}</p>
                      {patient.priority === "urgent" && (
                        <span className="px-2 py-0.5 rounded-full bg-destructive text-destructive-foreground text-xs font-medium">
                          URGENT
                        </span>
                      )}
                      {activeTab === "remote" && (
                        <Video className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{patient.reason}</p>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span>RDV: {patient.appointmentTime}</span>
                      <span className={cn(
                        patient.waitingMinutes > 10 ? "text-warning" : "",
                        patient.waitingMinutes > 20 ? "text-destructive" : ""
                      )}>
                        Attente: {patient.waitingMinutes} min
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-sm font-medium",
                    patient.status === "ready" ? "bg-success text-success-foreground" :
                    patient.status === "in-consultation" ? "bg-primary text-primary-foreground" :
                    patient.status === "arrived" ? "bg-accent text-accent-foreground" :
                    "bg-warning text-warning-foreground"
                  )}>
                    {getStatusLabel(patient.status)}
                  </span>

                  {(patient.status === "waiting" || patient.status === "arrived") && (
                    <button
                      onClick={() => callPatient(patient.id)}
                      disabled={updating}
                      className="px-4 py-2 rounded-lg bg-success text-success-foreground text-sm font-medium hover:bg-success/90 transition-colors disabled:opacity-50"
                    >
                      Marquer pret
                    </button>
                  )}

                  {patient.status === "ready" && (
                    <button
                      onClick={() => startConsultation(patient.id)}
                      disabled={updating}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      <Play className="h-4 w-4" />
                      {activeTab === "remote" ? "Demarrer video" : "Demarrer"}
                    </button>
                  )}

                  {patient.status === "in-consultation" && (
                    <button
                      onClick={() => finishConsultation(patient.id)}
                      disabled={removing}
                      className="px-4 py-2 rounded-lg bg-muted text-foreground text-sm font-medium hover:bg-muted/80 transition-colors disabled:opacity-50"
                    >
                      Terminer
                    </button>
                  )}

                  <button
                    onClick={() => setSelectedPatient(patient)}
                    className="p-2 rounded-lg bg-background hover:bg-muted transition-colors"
                    title="Voir le dossier"
                  >
                    <FileText className="h-4 w-4 text-foreground" />
                  </button>

                  <a
                    href={`tel:${patient.patientPhone.replace(/\s/g, "")}`}
                    className="p-2 rounded-lg bg-background hover:bg-muted transition-colors"
                    title="Appeler"
                  >
                    <Phone className="h-4 w-4 text-foreground" />
                  </a>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Patient Quick View Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card rounded-2xl overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                  {selectedPatient.patientName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{selectedPatient.patientName}</h3>
                  <p className="text-muted-foreground">{selectedPatient.reason}</p>
                </div>
              </div>

              <div className="space-y-3 p-4 bg-muted rounded-xl">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Heure RDV</span>
                  <span className="font-medium text-foreground">{selectedPatient.appointmentTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Temps d&apos;attente</span>
                  <span className={cn(
                    "font-medium",
                    selectedPatient.waitingMinutes > 20 ? "text-destructive" :
                    selectedPatient.waitingMinutes > 10 ? "text-warning" : "text-foreground"
                  )}>
                    {selectedPatient.waitingMinutes} minutes
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium text-foreground">
                    {selectedPatient.type === "teleconsultation" ? "Teleconsultation" : "En cabinet"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Telephone</span>
                  <span className="font-medium text-foreground">{selectedPatient.patientPhone}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <Link
                  href={`/doctor/patients`}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                >
                  <FileText className="h-5 w-5" />
                  Dossier complet
                </Link>
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
