"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  ArrowLeft,
  Settings,
  Database,
  Shield,
  Bell,
  Globe,
  Save,
  Loader2,
  AlertTriangle
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export default function AdminSettingsPage() {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [settings, setSettings] = useState({
    appName: "SAHTI",
    supportEmail: "support@sahti.dz",
    maxAppointmentsPerDay: 20,
    appointmentDuration: 30,
    teleconsultationEnabled: true,
    maintenanceMode: false,
    registrationEnabled: true,
    doctorRegistrationEnabled: true,
  })

  const handleSave = async () => {
    setSaving(true)
    // Simulate save
    await new Promise(resolve => setTimeout(resolve, 1000))
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">Parametres</h1>
              <p className="text-sm text-muted-foreground">Configuration de l&apos;application</p>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {saved ? "Enregistre!" : "Enregistrer"}
          </Button>
        </div>
      </header>

      <main className="p-4 space-y-6 max-w-2xl mx-auto">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              General
            </CardTitle>
            <CardDescription>Parametres generaux de l&apos;application</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="appName">Nom de l&apos;application</Label>
              <Input
                id="appName"
                value={settings.appName}
                onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="supportEmail">Email de support</Label>
              <Input
                id="supportEmail"
                type="email"
                value={settings.supportEmail}
                onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        {/* Appointments Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Rendez-vous
            </CardTitle>
            <CardDescription>Configuration des rendez-vous</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="maxAppts">Max RDV/jour par medecin</Label>
                <Input
                  id="maxAppts"
                  type="number"
                  value={settings.maxAppointmentsPerDay}
                  onChange={(e) => setSettings({ ...settings, maxAppointmentsPerDay: parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="duration">Duree par defaut (min)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={settings.appointmentDuration}
                  onChange={(e) => setSettings({ ...settings, appointmentDuration: parseInt(e.target.value) })}
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium">Teleconsultation</p>
                <p className="text-sm text-muted-foreground">Activer les consultations video</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, teleconsultationEnabled: !settings.teleconsultationEnabled })}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  settings.teleconsultationEnabled ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    settings.teleconsultationEnabled ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Securite & Acces
            </CardTitle>
            <CardDescription>Controle d&apos;acces a l&apos;application</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium">Inscription patients</p>
                <p className="text-sm text-muted-foreground">Permettre les nouvelles inscriptions</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, registrationEnabled: !settings.registrationEnabled })}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  settings.registrationEnabled ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    settings.registrationEnabled ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium">Inscription medecins</p>
                <p className="text-sm text-muted-foreground">Permettre l&apos;inscription des professionnels</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, doctorRegistrationEnabled: !settings.doctorRegistrationEnabled })}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  settings.doctorRegistrationEnabled ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    settings.doctorRegistrationEnabled ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-t pt-4">
              <div>
                <p className="font-medium flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  Mode maintenance
                </p>
                <p className="text-sm text-muted-foreground">Desactive l&apos;acces a l&apos;application</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  settings.maintenanceMode ? "bg-destructive" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    settings.maintenanceMode ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
