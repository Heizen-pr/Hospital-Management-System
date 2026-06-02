"use client"

import { Calendar, Clock, Video, MapPin, X, Users } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Header } from "@/components/shared/header"
import { SearchBar } from "@/components/shared/search-bar"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { usePatientAppointments } from "@/lib/firebase/hooks"
import type { Appointment, AppointmentStatus } from "@/lib/data/appointments"

type FilterStatus = "upcoming" | "completed" | "cancelled"

const tabs = [
  { id: "upcoming", label: "A venir" },
  { id: "completed", label: "Termines" },
  { id: "cancelled", label: "Annules" },
]

export default function AppointmentsPage() {
  const searchParams = useSearchParams()
  const filterParam = searchParams.get("filter") // "teleconsultation" when coming from home

  const [activeTab, setActiveTab] = useState<FilterStatus>("upcoming")
  const [searchQuery, setSearchQuery] = useState("")
  const [typeFilter, setTypeFilter] = useState<"all" | "teleconsultation" | "in-person">(
    filterParam === "teleconsultation" ? "teleconsultation" : "all"
  )
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [showDetails, setShowDetails] = useState(false)

  const { patientData } = useAuth()
  const { appointments, loading, error } = usePatientAppointments(patientData?.id)

  // Sync typeFilter if query param changes
  useEffect(() => {
    if (filterParam === "teleconsultation") setTypeFilter("teleconsultation")
  }, [filterParam])

  const filterByStatus = (apt: Appointment): boolean => {
    const today = new Date().toISOString().split("T")[0]
    switch (activeTab) {
      case "upcoming":
        return (apt.status === "scheduled" || apt.status === "confirmed") && apt.date >= today
      case "completed":
        // Match both "completed" status AND past appointments regardless of exact status
        return apt.status === "completed" || (apt.date < today && apt.status !== "cancelled")
      case "cancelled":
        return apt.status === "cancelled"
      default:
        return true
    }
  }

  const filteredAppointments = appointments.filter(
    (apt) =>
      filterByStatus(apt) &&
      (typeFilter === "all" || apt.type === typeFilter) &&
      (apt.doctorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        apt.reason?.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const handleJoinVideo = (apt: Appointment) => {
    const params = new URLSearchParams({
      appointmentId: apt.id,
      doctorId: apt.doctorId,
    })
    window.location.href = `/patient/waiting-room?${params.toString()}`
  }

  const handleJoinWaitingRoom = (apt: Appointment) => {
    const params = new URLSearchParams({
      appointmentId: apt.id,
      doctorId: apt.doctorId,
      type: "in-person",
    })
    window.location.href = `/patient/waiting-room?${params.toString()}`
  }

  const handleShowDetails = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setShowDetails(true)
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title={typeFilter === "teleconsultation" ? "Mes Téléconsultations" : "Mes rendez-vous"} />

      <main className="p-4 space-y-4">
        <SearchBar
          placeholder="Rechercher un rendez-vous..."
          value={searchQuery}
          onChange={setSearchQuery}
        />

        {/* Type filter pills — shown when coming from Téléconsultation shortcut */}
        <div className="flex gap-2">
          {(["all", "teleconsultation", "in-person"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
                typeFilter === t
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40"
              )}
            >
              {t === "all" && "Tous"}
              {t === "teleconsultation" && <><Video className="h-3.5 w-3.5" />Vidéo</>}
              {t === "in-person" && <><MapPin className="h-3.5 w-3.5" />Cabinet</>}
            </button>
          ))}
        </div>

        {/* Status Tabs */}
        <div className="flex gap-2 p-1 bg-muted rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as FilterStatus)}
              className={cn(
                "flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Appointments List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner className="h-8 w-8" />
            </div>
          ) : error ? (
            <div className="text-center py-12 text-destructive">{error}</div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              Aucun rendez-vous{" "}
              {activeTab === "upcoming" ? "à venir" : activeTab === "completed" ? "terminé" : "annulé"}
              {typeFilter !== "all" && (typeFilter === "teleconsultation" ? " en vidéo" : " en cabinet")}
            </div>
          ) : (
            filteredAppointments.map((appointment) => (
              <div
                key={appointment.id}
                className={cn(
                  "p-4 rounded-xl bg-card border border-border",
                  appointment.status === "cancelled" && "opacity-60"
                )}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={cn(
                      "h-12 w-12 rounded-full flex items-center justify-center font-semibold shrink-0",
                      appointment.status !== "cancelled"
                        ? "bg-primary/10 text-primary"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {appointment.doctorName?.split(" ").map((n) => n[0]).join("").slice(0, 2) || "DR"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-foreground">{appointment.doctorName}</p>
                        <p className="text-sm text-muted-foreground">{appointment.reason}</p>
                      </div>
                      {appointment.type === "teleconsultation" ? (
                        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs shrink-0">
                          <Video className="h-3 w-3" />
                          <span>Vidéo</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-muted text-muted-foreground text-xs shrink-0">
                          <MapPin className="h-3 w-3" />
                          <span>Cabinet</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatDate(appointment.date)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{appointment.time}</span>
                      </div>
                    </div>

                    {activeTab === "upcoming" && (
                      <div className="flex items-center gap-2 mt-3">
                        {/* TELECONSULTATION: "Rejoindre l'appel" (confirmed) or waiting message */}
                        {appointment.type === "teleconsultation" && appointment.status === "confirmed" && (
                          <button
                            onClick={() => handleJoinVideo(appointment)}
                            className="flex-1 py-2 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Video className="h-4 w-4" />
                            Rejoindre l&apos;appel
                          </button>
                        )}
                        {appointment.type === "teleconsultation" && appointment.status === "scheduled" && (
                          <span className="flex-1 py-2 px-4 rounded-lg bg-muted text-muted-foreground text-sm text-center">
                            En attente de confirmation
                          </span>
                        )}

                        {/* IN-PERSON: "Salle d'attente" button for confirmed appointments */}
                        {appointment.type === "in-person" && appointment.status === "confirmed" && (
                          <button
                            onClick={() => handleJoinWaitingRoom(appointment)}
                            className="flex-1 py-2 px-4 rounded-lg bg-warning/10 text-warning border border-warning/20 text-sm font-medium hover:bg-warning/20 transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Users className="h-4 w-4" />
                            Salle d&apos;attente
                          </button>
                        )}
                        {appointment.type === "in-person" && appointment.status === "scheduled" && (
                          <span className="flex-1 py-2 px-4 rounded-lg bg-muted text-muted-foreground text-sm text-center">
                            En attente de confirmation
                          </span>
                        )}

                        <button
                          onClick={() => handleShowDetails(appointment)}
                          className="flex-1 py-2 px-4 rounded-lg bg-secondary text-secondary-foreground text-sm font-medium hover:bg-secondary/80 transition-colors"
                        >
                          Détails
                        </button>
                      </div>
                    )}

                    {/* Completed badge */}
                    {activeTab === "completed" && (
                      <div className="mt-2">
                        <span className="px-2 py-1 rounded-full bg-muted text-muted-foreground text-xs font-medium">
                          Terminé
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Floating Action Button */}
        {activeTab === "upcoming" && (
          <Link
            href="/patient/appointments/new"
            className="fixed bottom-24 right-4 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 transition-colors"
          >
            <span className="text-2xl">+</span>
          </Link>
        )}
      </main>

      {/* Details Modal */}
      {showDetails && selectedAppointment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-lg bg-card rounded-t-2xl p-6 space-y-4 animate-in slide-in-from-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">Détails du rendez-vous</h3>
              <button
                onClick={() => setShowDetails(false)}
                className="p-2 rounded-full hover:bg-muted transition-colors"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                {selectedAppointment.doctorName?.split(" ").map((n) => n[0]).join("").slice(0, 2) || "DR"}
              </div>
              <div>
                <p className="font-semibold text-lg text-foreground">{selectedAppointment.doctorName}</p>
                <p className="text-muted-foreground">{selectedAppointment.reason}</p>
              </div>
            </div>

            <div className="space-y-3 p-4 bg-muted rounded-xl">
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p className="font-medium text-foreground">{formatDate(selectedAppointment.date)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Heure</p>
                  <p className="font-medium text-foreground">{selectedAppointment.time}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {selectedAppointment.type === "teleconsultation" ? (
                  <Video className="h-5 w-5 text-primary" />
                ) : (
                  <MapPin className="h-5 w-5 text-primary" />
                )}
                <div>
                  <p className="text-sm text-muted-foreground">Type</p>
                  <p className="font-medium text-foreground">
                    {selectedAppointment.type === "teleconsultation" ? "Téléconsultation vidéo" : "En cabinet"}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              {selectedAppointment.type === "teleconsultation" &&
                selectedAppointment.status !== "cancelled" &&
                selectedAppointment.status !== "completed" && (
                  <button
                    onClick={() => handleJoinVideo(selectedAppointment)}
                    className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                  >
                    Rejoindre l&apos;appel
                  </button>
                )}
              {selectedAppointment.type === "in-person" &&
                selectedAppointment.status === "confirmed" && (
                  <button
                    onClick={() => handleJoinWaitingRoom(selectedAppointment)}
                    className="flex-1 py-3 rounded-xl bg-warning/10 text-warning border border-warning/20 font-medium hover:bg-warning/20 transition-colors"
                  >
                    Salle d&apos;attente
                  </button>
                )}
              <button
                onClick={() => setShowDetails(false)}
                className="flex-1 py-3 rounded-xl bg-secondary text-secondary-foreground font-medium hover:bg-secondary/80 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
