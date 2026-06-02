"use client"

import { Clock, Phone, Plus, ChevronLeft, ChevronRight, Edit2, Trash2, RefreshCw, Check, X, Video } from "lucide-react"
import { useState } from "react"
import Link from "next/link"
import { SearchBar } from "@/components/shared/search-bar"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAssistantAppointments, useConfirmAppointmentWithWaiting, useCancelAppointment, useRescheduleAppointment, useUpdateAppointmentStatus } from "@/lib/firebase/hooks"
import type { Appointment, AppointmentStatus } from "@/lib/data/appointments"
import { getLocalISODate } from "@/lib/utils/doctor-schedule"

function addDaysToLocalISODate(isoDate: string, delta: number): string {
  const parts = isoDate.split("-").map(Number)
  const y = parts[0] ?? new Date().getFullYear()
  const m = parts[1] ?? 1
  const d = parts[2] ?? 1
  return getLocalISODate(new Date(y, m - 1, d + delta))
}

const statusFilters = [
  { id: "all", label: "Tous" },
  { id: "confirmed", label: "Confirmes" },
  { id: "scheduled", label: "A confirmer" },
  { id: "completed", label: "Termines" },
  { id: "cancelled", label: "Annules" },
]

export default function AssistantAppointmentsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [selectedDate, setSelectedDate] = useState(() => getLocalISODate())
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [showModal, setShowModal] = useState(false)
  const [modalMode, setModalMode] = useState<"view" | "delete" | "reschedule">("view")
  const [rescheduleDate, setRescheduleDate] = useState("")
  const [rescheduleTime, setRescheduleTime] = useState("")
  const [rescheduling, setRescheduling] = useState(false)

  const { appointments, loading, error, refresh } = useAssistantAppointments()
  const { confirm: confirmAppointment, loading: confirming } = useConfirmAppointmentWithWaiting()
  const { cancel: cancelAppointment, loading: cancelling } = useCancelAppointment()
  const { reschedule: rescheduleAppointmentFn, loading: rescheduleLoading } = useRescheduleAppointment()
  const { update: updateStatus, loading: markingDone } = useUpdateAppointmentStatus()

  const filteredAppointments = appointments.filter((apt) => {
    const matchesDate = apt.date === selectedDate
    const matchesSearch =
      apt.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.doctorName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = selectedStatus === "all" || apt.status === selectedStatus
    return matchesDate && matchesSearch && matchesStatus
  })

  const handleConfirm = async (id: string) => {
    await confirmAppointment(id)
    refresh()
  }

  const handleMarkDone = async (id: string) => {
    await updateStatus(id, "completed")
    refresh()
  }

  const handleCancel = async (id: string) => {
    await cancelAppointment(id)
    refresh()
    setShowModal(false)
  }

  const handleReschedule = async () => {
    if (!selectedAppointment || !rescheduleDate || !rescheduleTime) return
    setRescheduling(true)
    const success = await rescheduleAppointmentFn(selectedAppointment.id, rescheduleDate, rescheduleTime)
    setRescheduling(false)
    if (success) {
      refresh()
      setShowModal(false)
      setRescheduleDate("")
      setRescheduleTime("")
    }
  }

  const openModal = (apt: Appointment, mode: "view" | "delete" | "reschedule") => {
    setSelectedAppointment(apt)
    setModalMode(mode)
    setRescheduleDate(apt.date)
    setRescheduleTime(apt.time)
    setShowModal(true)
  }

  const getStatusBadge = (status: AppointmentStatus) => {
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
        return "A confirmer"
      case "cancelled":
        return "Annule"
      case "completed":
        return "Termine"
      default:
        return status
    }
  }

  const changeDate = (direction: number) => {
    setSelectedDate((prev) => addDaysToLocalISODate(prev, direction))
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(`${dateStr}T12:00:00`)
    return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gestion des rendez-vous</h1>
          <p className="text-muted-foreground">
            Cabinet et video — derniers RDV charges; filtre par date ci-dessous.
          </p>
        </div>
        <Link 
          href="/assistant/appointments/new"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-5 w-5" />
          Nouveau rendez-vous
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1">
          <SearchBar
            placeholder="Rechercher un patient ou medecin..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>
        <div className="flex flex-wrap gap-3">
          {/* Date Picker */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-card">
            <button
              onClick={() => changeDate(-1)}
              className="p-1 rounded hover:bg-muted transition-colors"
            >
              <ChevronLeft className="h-4 w-4 text-muted-foreground" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-foreground focus:outline-none"
            />
            <button
              onClick={() => changeDate(1)}
              className="p-1 rounded hover:bg-muted transition-colors"
            >
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            {statusFilters.map((status) => (
              <option key={status.id} value={status.id}>
                {status.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">Patient</th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">Medecin</th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">Heure</th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">Type</th>
                <th className="text-left p-4 text-sm font-medium text-muted-foreground">Statut</th>
                <th className="text-right p-4 text-sm font-medium text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    <Spinner className="h-8 w-8 mx-auto" />
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-destructive">
                    {error}
                  </td>
                </tr>
              ) : filteredAppointments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    Aucun rendez-vous pour le {formatDate(selectedDate)}. Changez la date ou ouvrez la console (erreur Firestore).
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-muted/50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                          {apt.patientName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{apt.patientName}</p>
                          <p className="text-sm text-muted-foreground">{apt.patientPhone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-foreground">{apt.doctorName}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 text-foreground">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        {apt.time}
                        <span className="text-muted-foreground text-sm">({apt.duration} min)</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {apt.type === "teleconsultation" ? (
                        <span className="inline-flex items-center gap-1">
                          <Video className="h-4 w-4 text-primary" />
                          Video
                        </span>
                      ) : (
                        "Cabinet"
                      )}
                    </td>
                    <td className="p-4">
                      <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getStatusBadge(apt.status))}>
                        {getStatusLabel(apt.status)}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-end gap-2">
                        {apt.status === "scheduled" && (
                          <button
                            onClick={() => handleConfirm(apt.id)}
                            disabled={confirming}
                            className="p-2 rounded-lg text-success hover:bg-success/10 transition-colors disabled:opacity-50"
                            title="Confirmer"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        {(apt.status === "confirmed" || apt.status === "scheduled") && (
                          <button
                            onClick={() => handleMarkDone(apt.id)}
                            disabled={markingDone}
                            className="px-2 py-1.5 rounded-lg text-xs font-medium text-success border border-success/30 hover:bg-success/10 transition-colors disabled:opacity-50 whitespace-nowrap"
                            title="Marquer comme fait"
                          >
                            ✓ Fait
                          </button>
                        )}
                        <button
                          onClick={() => openModal(apt, "reschedule")}
                          className="p-2 rounded-lg text-primary hover:bg-primary/10 transition-colors"
                          title="Reporter"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openModal(apt, "view")}
                          className="p-2 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
                          title="Details"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => openModal(apt, "delete")}
                          className="p-2 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
                          title="Supprimer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        {apt.patientPhone ? (
                          <a
                            href={`tel:${apt.patientPhone.replace(/\s/g, "")}`}
                            className="p-2 rounded-lg text-accent hover:bg-accent/10 transition-colors"
                            title="Appeler"
                          >
                            <Phone className="h-4 w-4" />
                          </a>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && selectedAppointment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card rounded-2xl overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-foreground">
                  {modalMode === "view" && "Details du rendez-vous"}
                  {modalMode === "delete" && "Annuler le rendez-vous"}
                  {modalMode === "reschedule" && "Reporter le rendez-vous"}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-full hover:bg-muted transition-colors"
                >
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              {modalMode === "delete" ? (
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Etes-vous sur de vouloir annuler le rendez-vous de{" "}
                    <span className="font-medium text-foreground">{selectedAppointment.patientName}</span> ?
                  </p>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowModal(false)}
                      className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                    >
                      Retour
                    </button>
                    <button
                      onClick={() => handleCancel(selectedAppointment.id)}
                      disabled={cancelling}
                      className="flex-1 py-3 rounded-xl bg-destructive text-destructive-foreground font-medium hover:bg-destructive/90 transition-colors disabled:opacity-50"
                    >
                      {cancelling ? "Annulation..." : "Annuler le RDV"}
                    </button>
                  </div>
                </div>
              ) : modalMode === "reschedule" ? (
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Reporter le rendez-vous de{" "}
                    <span className="font-medium text-foreground">{selectedAppointment.patientName}</span>
                  </p>
                  <div className="space-y-3 p-4 bg-muted rounded-xl">
                    <div>
                      <label className="block text-sm text-muted-foreground mb-1">Nouvelle date</label>
                      <input
                        type="date"
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        min={getLocalISODate()}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-muted-foreground mb-1">Nouvelle heure</label>
                      <input
                        type="time"
                        value={rescheduleTime}
                        onChange={(e) => setRescheduleTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowModal(false)}
                      disabled={rescheduling}
                      className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors disabled:opacity-50"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={handleReschedule}
                      disabled={rescheduling || !rescheduleDate || !rescheduleTime}
                      className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {rescheduling ? "Report en cours..." : "Confirmer le report"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                      {selectedAppointment.patientName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-semibold text-lg text-foreground">{selectedAppointment.patientName}</p>
                      <p className="text-muted-foreground">{selectedAppointment.patientPhone}</p>
                    </div>
                  </div>

                  <div className="space-y-3 p-4 bg-muted rounded-xl">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Medecin</span>
                      <span className="font-medium text-foreground">{selectedAppointment.doctorName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Date</span>
                      <span className="font-medium text-foreground">{formatDate(selectedAppointment.date)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Heure</span>
                      <span className="font-medium text-foreground">{selectedAppointment.time}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Duree</span>
                      <span className="font-medium text-foreground">{selectedAppointment.duration} min</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Type</span>
                      <span className="font-medium text-foreground">
                        {selectedAppointment.type === "teleconsultation" ? "Teleconsultation" : "En cabinet"}
                      </span>
                    </div>
                    {selectedAppointment.notes && (
                      <div className="pt-2 border-t border-border">
                        <span className="text-muted-foreground text-sm">Notes:</span>
                        <p className="text-foreground mt-1">{selectedAppointment.notes}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-3">
                    {selectedAppointment.status !== "cancelled" && (
                      <button
                        onClick={() => handleCancel(selectedAppointment.id)}
                        disabled={cancelling}
                        className="flex-1 py-3 rounded-xl bg-destructive/10 text-destructive font-medium hover:bg-destructive/20 transition-colors disabled:opacity-50"
                      >
                        Annuler le RDV
                      </button>
                    )}
                    <button
                      onClick={() => setShowModal(false)}
                      className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                    >
                      Fermer
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
