"use client"

import { User, Bell, Lock, Calendar, Clock, Globe, Palette, Mail, Phone, Save, Camera, Loader2 } from "lucide-react"
import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { ThemeToggle } from "@/components/shared/theme-toggle"
import { useAuth } from "@/lib/firebase/auth-context"
import { doc, updateDoc } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"

const tabs = [
  { id: "profile", label: "Profil", icon: User },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Securite", icon: Lock },
  { id: "availability", label: "Disponibilites", icon: Calendar },
]

const daysOfWeek = [
  { id: "monday", label: "Lundi" },
  { id: "tuesday", label: "Mardi" },
  { id: "wednesday", label: "Mercredi" },
  { id: "thursday", label: "Jeudi" },
  { id: "friday", label: "Vendredi" },
  { id: "saturday", label: "Samedi" },
  { id: "sunday", label: "Dimanche" },
]

export default function DoctorSettingsPage() {
  const { user, doctorData, loading: authLoading } = useAuth()
  const [activeTab, setActiveTab] = useState("profile")
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  // Profile state
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    specialty: "",
    email: "",
    phone: "",
    address: "",
    bio: "",
    rpps: "",
  })

  // Load doctor data when available
  useEffect(() => {
    if (doctorData) {
      setProfile({
        firstName: doctorData.firstName || "",
        lastName: doctorData.lastName || "",
        specialty: doctorData.specialty || "",
        email: doctorData.email || user?.email || "",
        phone: doctorData.phone || "",
        address: doctorData.address || "",
        bio: doctorData.bio || "",
        rpps: doctorData.rpps || "",
      })
    }
  }, [doctorData, user])

  // Notification settings
  const [notifications, setNotifications] = useState({
    newAppointment: true,
    appointmentReminder: true,
    appointmentCancellation: true,
    patientMessage: true,
    emailNotifications: true,
    smsNotifications: false,
  })

  // Availability state
  const [availability, setAvailability] = useState({
    monday: { enabled: true, start: "09:00", end: "18:00" },
    tuesday: { enabled: true, start: "09:00", end: "18:00" },
    wednesday: { enabled: true, start: "09:00", end: "12:00" },
    thursday: { enabled: true, start: "09:00", end: "18:00" },
    friday: { enabled: true, start: "09:00", end: "17:00" },
    saturday: { enabled: false, start: "09:00", end: "12:00" },
    sunday: { enabled: false, start: "09:00", end: "12:00" },
  })

  const [consultationDuration, setConsultationDuration] = useState("30")
  const [teleconsultationEnabled, setTeleconsultationEnabled] = useState(true)

  const handleSave = async () => {
    if (!doctorData?.id) return
    
    setSaving(true)
    try {
      const db = getFirebaseDb()
      const doctorRef = doc(db, COLLECTIONS.DOCTORS, doctorData.id)
      
      await updateDoc(doctorRef, {
        firstName: profile.firstName,
        lastName: profile.lastName,
        specialty: profile.specialty,
        phone: profile.phone,
        address: profile.address,
        bio: profile.bio,
        rpps: profile.rpps,
        workingHours: availability,
        consultationDuration: parseInt(consultationDuration),
        teleconsultationEnabled,
        notifications,
        updatedAt: new Date(),
      })
      
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (error) {
      console.error("Error saving settings:", error)
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Parametres</h1>
          <p className="text-muted-foreground">Gerez votre profil et vos preferences</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-colors",
            saved
              ? "bg-success text-success-foreground"
              : "bg-primary text-primary-foreground hover:bg-primary/90",
            saving && "opacity-50 cursor-not-allowed"
          )}
        >
          {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
          {saved ? "Enregistre!" : saving ? "Enregistrement..." : "Enregistrer"}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-muted rounded-lg overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex items-center gap-2 py-2 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
              activeTab === tab.id
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-card border border-border">
            <div className="flex flex-col sm:flex-row items-start gap-6">
              <div className="relative">
                <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-3xl">
                  {profile.firstName.charAt(0)}{profile.lastName.charAt(0)}
                </div>
                <button className="absolute bottom-0 right-0 p-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  <Camera className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Prenom</label>
                    <input
                      type="text"
                      value={profile.firstName}
                      onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                      className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground">Nom</label>
                    <input
                      type="text"
                      value={profile.lastName}
                      onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                      className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Specialite</label>
                  <input
                    type="text"
                    value={profile.specialty}
                    onChange={(e) => setProfile({ ...profile, specialty: e.target.value })}
                    className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Numero RPPS</label>
                  <input
                    type="text"
                    value={profile.rpps}
                    onChange={(e) => setProfile({ ...profile, rpps: e.target.value })}
                    className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground">Coordonnees</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  Email
                </label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Telephone
                </label>
                <input
                  type="tel"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Adresse du cabinet</label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Biographie</label>
              <textarea
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                rows={3}
                className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="p-6 rounded-xl bg-card border border-border">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-foreground">Theme de l&apos;application</h3>
                <p className="text-sm text-muted-foreground">Choisissez le theme clair ou sombre</p>
              </div>
              <ThemeToggle />
            </div>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <div className="p-6 rounded-xl bg-card border border-border space-y-6">
          <h3 className="font-semibold text-foreground">Preferences de notification</h3>
          
          <div className="space-y-4">
            {[
              { key: "newAppointment", label: "Nouveau rendez-vous", desc: "Recevoir une notification pour chaque nouveau RDV" },
              { key: "appointmentReminder", label: "Rappel de rendez-vous", desc: "Rappel 15 minutes avant chaque consultation" },
              { key: "appointmentCancellation", label: "Annulation de RDV", desc: "Etre notifie en cas d'annulation" },
              { key: "patientMessage", label: "Messages patients", desc: "Recevoir une notification pour les messages" },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between p-4 rounded-lg bg-muted">
                <div>
                  <p className="font-medium text-foreground">{item.label}</p>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
                <button
                  onClick={() => setNotifications({ ...notifications, [item.key]: !notifications[item.key as keyof typeof notifications] })}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative",
                    notifications[item.key as keyof typeof notifications] ? "bg-primary" : "bg-muted-foreground/30"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                      notifications[item.key as keyof typeof notifications] ? "translate-x-7" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-border space-y-4">
            <h4 className="font-medium text-foreground">Canaux de notification</h4>
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <div>
                <p className="font-medium text-foreground">Notifications par email</p>
                <p className="text-sm text-muted-foreground">{profile.email}</p>
              </div>
              <button
                onClick={() => setNotifications({ ...notifications, emailNotifications: !notifications.emailNotifications })}
                className={cn(
                  "w-12 h-6 rounded-full transition-colors relative",
                  notifications.emailNotifications ? "bg-primary" : "bg-muted-foreground/30"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    notifications.emailNotifications ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <div>
                <p className="font-medium text-foreground">Notifications par SMS</p>
                <p className="text-sm text-muted-foreground">{profile.phone}</p>
              </div>
              <button
                onClick={() => setNotifications({ ...notifications, smsNotifications: !notifications.smsNotifications })}
                className={cn(
                  "w-12 h-6 rounded-full transition-colors relative",
                  notifications.smsNotifications ? "bg-primary" : "bg-muted-foreground/30"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    notifications.smsNotifications ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security Tab */}
      {activeTab === "security" && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground">Changer le mot de passe</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Mot de passe actuel</label>
                <input
                  type="password"
                  placeholder="********"
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Nouveau mot de passe</label>
                <input
                  type="password"
                  placeholder="********"
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Confirmer le mot de passe</label>
                <input
                  type="password"
                  placeholder="********"
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
                Modifier le mot de passe
              </button>
            </div>
          </div>

          <div className="p-6 rounded-xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground">Authentification a deux facteurs</h3>
            <p className="text-sm text-muted-foreground">
              Ajoutez une couche de securite supplementaire a votre compte
            </p>
            <button className="px-4 py-2 rounded-lg bg-accent text-accent-foreground font-medium hover:bg-accent/90 transition-colors">
              Activer la 2FA
            </button>
          </div>

          <div className="p-6 rounded-xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground">Sessions actives</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
                <div>
                  <p className="font-medium text-foreground">Cet appareil</p>
                  <p className="text-sm text-muted-foreground">Chrome sur Windows - Paris, France</p>
                </div>
                <span className="px-2 py-1 rounded-full bg-success/10 text-success text-xs">Actif</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Availability Tab */}
      {activeTab === "availability" && (
        <div className="space-y-6">
          <div className="p-6 rounded-xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground">Horaires de consultation</h3>
            <div className="space-y-3">
              {daysOfWeek.map((day) => (
                <div key={day.id} className="flex items-center gap-4 p-4 rounded-lg bg-muted">
                  <button
                    onClick={() => setAvailability({
                      ...availability,
                      [day.id]: { ...availability[day.id as keyof typeof availability], enabled: !availability[day.id as keyof typeof availability].enabled }
                    })}
                    className={cn(
                      "w-12 h-6 rounded-full transition-colors relative shrink-0",
                      availability[day.id as keyof typeof availability].enabled ? "bg-primary" : "bg-muted-foreground/30"
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                        availability[day.id as keyof typeof availability].enabled ? "translate-x-7" : "translate-x-1"
                      )}
                    />
                  </button>
                  <span className="w-24 font-medium text-foreground">{day.label}</span>
                  {availability[day.id as keyof typeof availability].enabled && (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={availability[day.id as keyof typeof availability].start}
                        onChange={(e) => setAvailability({
                          ...availability,
                          [day.id]: { ...availability[day.id as keyof typeof availability], start: e.target.value }
                        })}
                        className="h-8 px-2 rounded border border-border bg-background text-foreground text-sm"
                      />
                      <span className="text-muted-foreground">-</span>
                      <input
                        type="time"
                        value={availability[day.id as keyof typeof availability].end}
                        onChange={(e) => setAvailability({
                          ...availability,
                          [day.id]: { ...availability[day.id as keyof typeof availability], end: e.target.value }
                        })}
                        className="h-8 px-2 rounded border border-border bg-background text-foreground text-sm"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 rounded-xl bg-card border border-border space-y-4">
            <h3 className="font-semibold text-foreground">Parametres de consultation</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Duree de consultation par defaut
                </label>
                <select
                  value={consultationDuration}
                  onChange={(e) => setConsultationDuration(e.target.value)}
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="15">15 minutes</option>
                  <option value="20">20 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </div>

              <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
                <div>
                  <p className="font-medium text-foreground">Teleconsultation</p>
                  <p className="text-sm text-muted-foreground">Autoriser les consultations video</p>
                </div>
                <button
                  onClick={() => setTeleconsultationEnabled(!teleconsultationEnabled)}
                  className={cn(
                    "w-12 h-6 rounded-full transition-colors relative",
                    teleconsultationEnabled ? "bg-primary" : "bg-muted-foreground/30"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                      teleconsultationEnabled ? "translate-x-7" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
