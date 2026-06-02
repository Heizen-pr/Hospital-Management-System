"use client"

import { Calendar, Users, Clock, MapPin, Video } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/firebase/auth-context"
import { useAssistantAppointments, useAllWaitingRoom } from "@/lib/firebase/hooks"
import { Spinner } from "@/components/ui/spinner"
import { getLocalISODate } from "@/lib/utils/doctor-schedule"

export default function AssistantDashboardPage() {
  const { profile } = useAuth()
  const today = getLocalISODate()
  const todayFormatted = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  
  const { appointments, loading: appointmentsLoading } = useAssistantAppointments()
  const { entries: waitingPatients, loading: waitingLoading } = useAllWaitingRoom("in-person")
  
  const todayAppointments = appointments.filter(
    (apt) => apt.date === today && apt.status !== "cancelled"
  )
  // "En attente" = patients enregistrés dans waitingRoom avec status waiting ou arrived
  const waitingCount = waitingPatients.filter(p => p.status === "waiting" || p.status === "arrived").length
  // "Patients passés" = RDV du jour avec status completed
  const passedCount = appointments.filter(apt => apt.date === today && apt.status === "completed").length
  
  const assistantName = profile?.firstName || profile?.email?.split("@")[0] || "Assistant"
  const isLoading = appointmentsLoading || waitingLoading
  
  const stats = [
    {
      label: "RDV aujourd'hui",
      value: todayAppointments.length.toString(),
      icon: Calendar,
      color: "bg-primary/10 text-primary",
    },
    {
      label: "Patients en attente",
      value: waitingCount.toString(),
      icon: Clock,
      color: "bg-warning/10 text-warning",
    },
    {
      label: "Patients passés",
      value: passedCount.toString(),
      icon: Users,
      color: "bg-success/10 text-success",
    },
  ]

  const upcomingAppointments = todayAppointments.slice(0, 5)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
        <p className="text-muted-foreground">Bienvenue, {assistantName} - {todayFormatted}</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner className="h-8 w-8" />
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="p-4 rounded-xl bg-card border border-border"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <stat.icon className="h-6 w-6" />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-foreground">Rendez-vous du jour</h2>
                <Link href="/assistant/appointments" className="text-sm text-primary hover:underline">
                  Voir tout
                </Link>
              </div>
              <div className="space-y-3">
                {upcomingAppointments.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Aucun rendez-vous aujourd&apos;hui
                  </p>
                ) : (
                  upcomingAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                          {apt.patientName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{apt.patientName}</p>
                          <p className="text-sm text-muted-foreground">{apt.doctorName}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-medium text-foreground">{apt.time}</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            {apt.type === "teleconsultation" ? (
                              <>
                                <Video className="h-3 w-3" />
                                <span>Video</span>
                              </>
                            ) : (
                              <>
                                <MapPin className="h-3 w-3" />
                                <span>Cabinet</span>
                              </>
                            )}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${
                            apt.status === "confirmed"
                              ? "bg-success/10 text-success"
                              : "bg-warning/10 text-warning"
                          }`}
                        >
                          {apt.status === "confirmed" ? "Confirme" : "A confirmer"}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="p-4 rounded-xl bg-card border border-border">
                <h2 className="font-semibold text-foreground mb-4">Actions rapides</h2>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/assistant/appointments/new"
                    className="p-3 rounded-xl bg-primary/10 text-primary text-center hover:bg-primary/20 transition-colors"
                  >
                    <Calendar className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Nouveau RDV</span>
                  </Link>
                  <Link
                    href="/assistant/waiting-room"
                    className="p-3 rounded-xl bg-warning/10 text-warning text-center hover:bg-warning/20 transition-colors"
                  >
                    <Clock className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Salle d&apos;attente</span>
                  </Link>
                  <Link
                    href="/assistant/patients"
                    className="p-3 rounded-xl bg-accent/10 text-accent text-center hover:bg-accent/20 transition-colors"
                  >
                    <Users className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Patients</span>
                  </Link>
                  <Link
                    href="/assistant/appointments"
                    className="p-3 rounded-xl bg-muted text-muted-foreground text-center hover:bg-muted/80 transition-colors"
                  >
                    <Calendar className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Planning</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
