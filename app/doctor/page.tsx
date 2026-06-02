"use client"

import { Calendar, Users, Clock, Video, FileText, MapPin } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/firebase/auth-context"
import { useConfirmedDoctorAppointments, useDoctorDocuments, useWaitingRoom } from "@/lib/firebase/hooks"
import { Spinner } from "@/components/ui/spinner"
import { getLocalISODate } from "@/lib/utils/doctor-schedule"

export default function DoctorDashboardPage() {
  const { doctorData, profile } = useAuth()
  const doctorId = doctorData?.id || ""
  
  const today = getLocalISODate()
  const todayFormatted = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
  
  const { appointments, loading: appointmentsLoading } = useConfirmedDoctorAppointments(doctorId, today)
  const { documents, loading: documentsLoading } = useDoctorDocuments(doctorId)
  const { entries: inPersonWaiting, loading: inPersonLoading } = useWaitingRoom(doctorId, "in-person")
  const { entries: remoteWaiting, loading: remoteLoading } = useWaitingRoom(doctorId, "teleconsultation")
  
  // Filter today's appointments
  const todayAppointments = appointments.filter(apt => apt.date === today && apt.status !== "cancelled")
  const completedToday = todayAppointments.filter(apt => apt.status === "completed").length
  
  // Count waiting room
  const inPersonCount = inPersonWaiting.filter(p => p.status === "waiting" || p.status === "arrived" || p.status === "ready").length
  const remoteCount = remoteWaiting.filter(p => p.status === "waiting" || p.status === "ready").length
  
  // Doctor name for greeting
  const doctorName = doctorData ? `Dr. ${doctorData.lastName}` : profile?.email?.split("@")[0] || "Docteur"
  
  const isLoading = appointmentsLoading || documentsLoading || inPersonLoading || remoteLoading
  
  const stats = [
    {
      label: "Consultations aujourd'hui",
      value: todayAppointments.length.toString(),
      change: `${completedToday} terminees`,
      icon: Calendar,
      color: "bg-primary/10 text-primary",
    },
    {
      label: "Patients en cabinet",
      value: inPersonCount.toString(),
      change: "En attente",
      icon: MapPin,
      color: "bg-warning/10 text-warning",
    },
    {
      label: "Patients en ligne",
      value: remoteCount.toString(),
      change: "Teleconsultation",
      icon: Video,
      color: "bg-accent/10 text-accent",
    },
  ]

  const upcomingConsultations = todayAppointments
    .filter(apt => apt.status !== "completed")
    .slice(0, 5)

  const recentDocuments = documents.slice(0, 3)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
        <p className="text-muted-foreground">Bonjour {doctorName} - {todayFormatted}</p>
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
                    <p className="text-xs text-muted-foreground mt-1">{stat.change}</p>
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
            {/* Upcoming Consultations */}
            <div className="lg:col-span-2 p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-foreground">Prochaines consultations</h2>
                <Link href="/doctor/appointments" className="text-sm text-primary hover:underline">
                  Voir tout
                </Link>
              </div>
              <div className="space-y-3">
                {upcomingConsultations.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">
                    Aucune consultation prevue pour aujourd&apos;hui
                  </p>
                ) : (
                  upcomingConsultations.map((consultation) => (
                    <div
                      key={consultation.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                          {consultation.patientName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{consultation.patientName}</p>
                          <p className="text-sm text-muted-foreground">{consultation.reason}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="font-medium text-foreground">{consultation.time}</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            {consultation.type === "teleconsultation" ? (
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
                            consultation.status === "confirmed"
                              ? "bg-success/10 text-success"
                              : "bg-warning/10 text-warning"
                          }`}
                        >
                          {consultation.status === "confirmed" ? "Confirme" : "A confirmer"}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              {/* Quick Actions */}
              <div className="p-4 rounded-xl bg-card border border-border">
                <h2 className="font-semibold text-foreground mb-4">Actions rapides</h2>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    href="/doctor/waiting-room"
                    className="p-3 rounded-xl bg-primary/10 text-primary text-center hover:bg-primary/20 transition-colors"
                  >
                    <Clock className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Salle d&apos;attente</span>
                  </Link>
                  <Link
                    href="/doctor/consultations"
                    className="p-3 rounded-xl bg-accent/10 text-accent text-center hover:bg-accent/20 transition-colors"
                  >
                    <Video className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Consultations</span>
                  </Link>
                  <Link
                    href="/doctor/documents/new"
                    className="p-3 rounded-xl bg-warning/10 text-warning text-center hover:bg-warning/20 transition-colors"
                  >
                    <FileText className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Creer document</span>
                  </Link>
                  <Link
                    href="/doctor/patients"
                    className="p-3 rounded-xl bg-muted text-muted-foreground text-center hover:bg-muted/80 transition-colors"
                  >
                    <Users className="h-6 w-6 mx-auto mb-1" />
                    <span className="text-sm font-medium">Mes patients</span>
                  </Link>
                </div>
              </div>

              {/* Recent Documents */}
              <div className="p-4 rounded-xl bg-card border border-border">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-foreground">Documents recents</h2>
                  <Link href="/doctor/documents" className="text-sm text-primary hover:underline">
                    Voir tout
                  </Link>
                </div>
                <div className="space-y-3">
                  {recentDocuments.length === 0 ? (
                    <p className="text-center text-muted-foreground py-4 text-sm">
                      Aucun document recent
                    </p>
                  ) : (
                    recentDocuments.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted transition-colors cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-primary/10">
                          <FileText className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{doc.title}</p>
                          <p className="text-xs text-muted-foreground">{doc.patientName} - {doc.date}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
