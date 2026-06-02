"use client"

import { User, Bell, Shield, Loader2 } from "lucide-react"
import { useState } from "react"
import { useAuth } from "@/lib/firebase/auth-context"

export default function AssistantSettingsPage() {
  const { user, profile, loading } = useAuth()

  const [notifications, setNotifications] = useState({
    newAppointments: true,
    patientArrivals: true,
    doctorUpdates: true,
    reminders: false,
  })
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const displayName = profile?.displayName || user?.displayName || "Assistant"
  const email = user?.email || ""
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Parametres</h1>
        <p className="text-muted-foreground">Gerez vos preferences</p>
      </div>

      {/* Profile Section */}
      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <div className="flex items-center gap-2 text-foreground">
          <User className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Profil</h2>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
            {initials || "AS"}
          </div>
          <div>
            <p className="font-medium text-foreground">{displayName}</p>
            <p className="text-sm text-muted-foreground">{email}</p>
            <p className="text-sm text-muted-foreground capitalize">{profile?.role || "assistant"}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground mb-2">Medecins assignes</p>
          <p className="text-sm text-muted-foreground italic">
            Les medecins assignes seront affiches ici une fois configures.
          </p>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <div className="flex items-center gap-2 text-foreground">
          <Bell className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Notifications</h2>
        </div>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Nouveaux rendez-vous</p>
              <p className="text-sm text-muted-foreground">Etre notifie des nouvelles reservations</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, newAppointments: !notifications.newAppointments })}
              className={`w-12 h-6 rounded-full transition-colors ${notifications.newAppointments ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${notifications.newAppointments ? "translate-x-6" : "translate-x-0.5"}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Arrivees patients</p>
              <p className="text-sm text-muted-foreground">Notification quand un patient arrive</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, patientArrivals: !notifications.patientArrivals })}
              className={`w-12 h-6 rounded-full transition-colors ${notifications.patientArrivals ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${notifications.patientArrivals ? "translate-x-6" : "translate-x-0.5"}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Mises a jour medecins</p>
              <p className="text-sm text-muted-foreground">Changements de planning des medecins</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, doctorUpdates: !notifications.doctorUpdates })}
              className={`w-12 h-6 rounded-full transition-colors ${notifications.doctorUpdates ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${notifications.doctorUpdates ? "translate-x-6" : "translate-x-0.5"}`} />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Rappels</p>
              <p className="text-sm text-muted-foreground">Rappels automatiques pour les taches</p>
            </div>
            <button
              onClick={() => setNotifications({ ...notifications, reminders: !notifications.reminders })}
              className={`w-12 h-6 rounded-full transition-colors ${notifications.reminders ? "bg-primary" : "bg-muted"}`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${notifications.reminders ? "translate-x-6" : "translate-x-0.5"}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Security Section */}
      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <div className="flex items-center gap-2 text-foreground">
          <Shield className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Securite</h2>
        </div>
        
        <button className="w-full py-3 px-4 rounded-xl bg-muted text-foreground font-medium text-left hover:bg-muted/80 transition-colors">
          Changer le mot de passe
        </button>
        
        <button className="w-full py-3 px-4 rounded-xl bg-muted text-foreground font-medium text-left hover:bg-muted/80 transition-colors">
          Activer l&apos;authentification a deux facteurs
        </button>
      </div>


    </div>
  )
}
