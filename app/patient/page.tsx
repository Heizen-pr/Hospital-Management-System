"use client"

import { Calendar, Clock, FileText, User, Video, ChevronRight, Stethoscope } from "lucide-react"
import Link from "next/link"
import { Header } from "@/components/shared/header"
import { SearchBar } from "@/components/shared/search-bar"
import { useState, useEffect } from "react"
import { useAuth } from "@/lib/firebase/auth-context"
import { usePatientAppointments, usePatientDocuments } from "@/lib/firebase/hooks"
import { Spinner } from "@/components/ui/spinner"

const quickActions = [
  { icon: Calendar, label: "Prendre RDV", href: "/patient/appointments/new", color: "bg-primary/10 text-primary" },
  { icon: Video, label: "Teleconsultation", href: "/patient/appointments?filter=teleconsultation", color: "bg-accent/10 text-accent" },
  { icon: FileText, label: "Mes documents", href: "/patient/documents", color: "bg-warning/10 text-warning" },
  { icon: User, label: "Mon profil", href: "/patient/profile", color: "bg-muted text-muted-foreground" },
]

export default function PatientHomePage() {
  const [searchQuery, setSearchQuery] = useState("")
  const { user, profile, patientData } = useAuth()
  const { appointments, loading: appointmentsLoading } = usePatientAppointments(patientData?.id || "")
  const { documents, loading: documentsLoading } = usePatientDocuments(patientData?.id || "")

  // Get first name for greeting
  const firstName = patientData?.firstName || profile?.email?.split("@")[0] || "Patient"
  
  // Get upcoming appointments (limit 2)
  const upcomingAppointments = appointments
    .filter(apt => apt.status === "scheduled" || apt.status === "confirmed")
    .slice(0, 2)
  
  // Get recent documents (limit 2)
  const recentDocuments = documents.slice(0, 2)

  return (
    <div className="min-h-screen bg-background">
      <Header title="Accueil" />
      
      <main className="p-4 space-y-6">
        {/* Welcome Section */}
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-foreground">Bonjour, {firstName}</h2>
          <p className="text-muted-foreground">Comment allez-vous aujourd&apos;hui ?</p>
        </div>

        {/* Search Bar */}
        <SearchBar 
          placeholder="Rechercher un medecin, specialite..." 
          value={searchQuery}
          onChange={setSearchQuery}
        />

        {/* Quick Actions */}
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors"
            >
              <div className={`p-2.5 rounded-full ${action.color}`}>
                <action.icon className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium text-center text-foreground">{action.label}</span>
            </Link>
          ))}
        </div>

        {/* Upcoming Appointments */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Prochains rendez-vous</h3>
            <Link href="/patient/appointments" className="text-sm text-primary hover:text-primary/80">
              Voir tout
            </Link>
          </div>
          <div className="space-y-3">
            {appointmentsLoading ? (
              <div className="flex justify-center p-4">
                <Spinner className="h-6 w-6" />
              </div>
            ) : upcomingAppointments.length === 0 ? (
              <div className="p-4 rounded-xl bg-card border border-border text-center">
                <p className="text-muted-foreground">Aucun rendez-vous a venir</p>
                <Link href="/patient/appointments/new" className="text-primary text-sm hover:underline">
                  Prendre un rendez-vous
                </Link>
              </div>
            ) : (
              upcomingAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border"
                >
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                    {appointment.doctorName?.split(" ").map(n => n[0]).join("") || "DR"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground">{appointment.doctorName || "Medecin"}</p>
                    <p className="text-sm text-muted-foreground">{appointment.reason || "Consultation"}</p>
                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{appointment.date}</span>
                      <Clock className="h-3.5 w-3.5 ml-2" />
                      <span>{appointment.time}</span>
                    </div>
                  </div>
                  {appointment.type === "teleconsultation" ? (
                    <Link
                      href="/patient/waiting-room"
                      className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
                    >
                      Rejoindre
                    </Link>
                  ) : (
                    <div className="px-3 py-1.5 rounded-lg bg-muted text-muted-foreground text-sm">
                      Cabinet
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        {/* Recent Documents */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Documents recents</h3>
            <Link href="/patient/documents" className="text-sm text-primary hover:text-primary/80">
              Voir tout
            </Link>
          </div>
          <div className="space-y-2">
            {documentsLoading ? (
              <div className="flex justify-center p-4">
                <Spinner className="h-6 w-6" />
              </div>
            ) : recentDocuments.length === 0 ? (
              <div className="p-4 rounded-xl bg-card border border-border text-center">
                <p className="text-muted-foreground text-sm">Aucun document</p>
              </div>
            ) : (
              recentDocuments.map((doc) => (
                <Link
                  key={doc.id}
                  href="/patient/documents"
                  className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors"
                >
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-foreground truncate">{doc.title}</p>
                    <p className="text-xs text-muted-foreground">{doc.type} - {doc.date}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Health Tips Card */}
        <section className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-primary/20">
              <Stethoscope className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-semibold text-foreground">Conseil sante du jour</h4>
              <p className="text-sm text-muted-foreground mt-1">
                N&apos;oubliez pas de boire au moins 1.5L d&apos;eau par jour pour rester bien hydrate.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
