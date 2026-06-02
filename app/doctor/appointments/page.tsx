"use client"

import { Calendar, Clock, Video, MapPin, ChevronLeft, ChevronRight, X, Phone } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/lib/firebase/auth-context"
import { useDoctorAppointments, useUpdateAppointmentStatus } from "@/lib/firebase/hooks"
import type { Appointment, AppointmentStatus } from "@/lib/data/appointments"

const tabs = [
  { id: "all", label: "Tous" },
  { id: "confirmed", label: "Confirmes" },
  { id: "scheduled", label: "En attente" },
  { id: "completed", label: "Termines" },
  { id: "cancelled", label: "Annules" },
]

const hours = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"]

export default function DoctorAppointmentsPage() {
  const [activeTab, setActiveTab] = useState("all")
  const [view, setView] = useState<"list" | "calendar">("list")
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)

  const { doctorData } = useAuth()
  const { appointments, loading, error } = useDoctorAppointments(doctorData?.id)
  const { update: updateStatus } = useUpdateAppointmentStatus()

  const appointmentsForSelectedDate = appointments.filter((apt) => apt.date === selectedDate)

  const filteredAppointments = appointmentsForSelectedDate.filter(
    (apt) => activeTab === "all" || apt.status === activeTab
  )

  const getStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case "confirmed":
        return "bg-success/10 text-success"
      case "scheduled":
        return "bg-warning/10 text-warning"
      case "cancelled":
        return "bg-destructive/10 text-destructive"
      case "completed":
        return "bg-muted text-muted-foreground"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const getStatusLabel = (status: AppointmentStatus) => {
    switch (status) {
      case "confirmed":
        return "Confirme"
      case "scheduled":
        return "En attente"
      case "cancelled":
        return "Annule"
      case "completed":
        return "Termine"
      default:
        return status
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  }

  const changeDate = (direction: number) => {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + direction)
    setSelectedDate(date.toISOString().split("T")[0])
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Rendez-vous</h1>
          <p className="text-muted-foreground">{appointmentsForSelectedDate.length} rendez-vous planifies</p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-muted rounded-lg">
          <button
            onClick={() => setView("list")}
            className={cn(
              "px-3 py-1.5 rounded text-sm font-medium transition-colors",
              view === "list" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            )}
          >
            Liste
          </button>
          <button
            onClick={() => setView("calendar")}
            className={cn(
              "px-3 py-1.5 rounded text-sm font-medium transition-colors",
              view === "calendar" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            )}
          >
            Planning
          </button>
        </div>
      </div>

      {/* Date Navigation */}
      <div className="flex items-center justify-center gap-4 p-3 rounded-xl bg-card border border-border">
        <button
          onClick={() => changeDate(-1)}
          className="p-2 rounded-lg hover:bg-muted transition-colors"
        >
          <ChevronLeft className="h-5 w-5 text-muted-foreground" />
        </button>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-transparent text-foreground font-medium focus:outline-none"
          />
        </div>
        <button
          onClick={() => changeDate(1)}
          className="p-2 rounded-lg hover:bg-muted transition-colors"
        >
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </button>
      </div>

      {view === "list" ? (
        <>
          {/* Tabs */}
          <div className="flex gap-2 p-1 bg-muted rounded-lg overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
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
              <div className="text-center py-12 text-destructive">
                {error}
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                Aucun rendez-vous
              </div>
            ) : (
              filteredAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className={cn(
                    "p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors cursor-pointer",
                    appointment.status === "cancelled" && "opacity-60"
                  )}
                  onClick={() => setSelectedAppointment(appointment)}
                >
                  <div className="flex items-start gap-4">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                      {appointment.patientName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-medium text-foreground">{appointment.patientName}</p>
                          <p className="text-sm text-muted-foreground">{appointment.reason}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {appointment.type === "teleconsultation" ? (
                            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs">
                              <Video className="h-3 w-3" />
                              <span>Video</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-muted text-muted-foreground text-xs">
                              <MapPin className="h-3 w-3" />
                              <span>Cabinet</span>
                            </div>
                          )}
                          <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getStatusColor(appointment.status))}>
                            {getStatusLabel(appointment.status)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{formatDate(appointment.date)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{appointment.time} ({appointment.duration} min)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        /* Calendar View */
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center justify-center mb-4">
            <h2 className="font-semibold text-foreground">{formatDate(selectedDate)}</h2>
          </div>

          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner className="h-8 w-8" />
            </div>
          ) : (
            <div className="space-y-1">
              {hours.map((hour) => {
                const hourAppointments = appointmentsForSelectedDate.filter(apt => apt.time.startsWith(hour.split(":")[0]))
                return (
                  <div key={hour} className="flex gap-4">
                    <div className="w-16 text-sm text-muted-foreground py-3">{hour}</div>
                    <div className="flex-1 border-t border-border py-2 min-h-[60px]">
                      {hourAppointments.map((apt) => (
                        <div
                          key={apt.id}
                          className={cn(
                            "p-2 rounded-lg mb-1 cursor-pointer",
                            apt.status === "confirmed" ? "bg-primary/10 border-l-4 border-primary" :
                            apt.status === "scheduled" ? "bg-warning/10 border-l-4 border-warning" :
                            "bg-muted border-l-4 border-muted-foreground"
                          )}
                          onClick={() => setSelectedAppointment(apt)}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm text-foreground">{apt.patientName}</span>
                            <span className="text-xs text-muted-foreground">{apt.time} - {apt.duration}min</span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            {apt.type === "teleconsultation" && <Video className="h-3 w-3" />}
                            <span>{apt.reason}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Appointment Details Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card rounded-2xl overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <h3 className="text-lg font-semibold text-foreground">Details du rendez-vous</h3>
                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="p-2 rounded-full hover:bg-muted transition-colors"
                >
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                  {selectedAppointment.patientName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                </div>
                <div>
                  <p className="font-semibold text-lg text-foreground">{selectedAppointment.patientName}</p>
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
                    <p className="font-medium text-foreground">{selectedAppointment.time} ({selectedAppointment.duration} min)</p>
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
                      {selectedAppointment.type === "teleconsultation" ? "Teleconsultation" : "En cabinet"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Telephone</p>
                    <p className="font-medium text-foreground">{selectedAppointment.patientPhone}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex gap-3">
                  {selectedAppointment.type === "teleconsultation" && selectedAppointment.status !== "cancelled" && selectedAppointment.status !== "completed" && (
                    <button className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
                      <Video className="h-5 w-5" />
                      Demarrer
                    </button>
                  )}
                  {selectedAppointment.status !== "cancelled" && selectedAppointment.status !== "completed" && (
                    <button
                      onClick={async () => {
                        const ok = await updateStatus(selectedAppointment.id, "completed")
                        if (ok) setSelectedAppointment(null)
                      }}
                      className="flex-1 py-3 rounded-xl bg-success text-success-foreground font-medium hover:bg-success/90 transition-colors"
                    >
                      Marquer terminé
                    </button>
                  )}
                </div>
                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="w-full py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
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
