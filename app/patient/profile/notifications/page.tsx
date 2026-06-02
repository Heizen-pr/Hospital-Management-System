"use client"

import { ArrowLeft, Bell, Calendar, FileText, MessageSquare, Mail, Smartphone } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/lib/utils"

interface NotificationSetting {
  id: string
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  enabled: boolean
}

export default function NotificationsPage() {
  const [settings, setSettings] = useState<NotificationSetting[]>([
    {
      id: "appointments",
      icon: Calendar,
      title: "Rappels de rendez-vous",
      description: "Recevoir des rappels avant vos rendez-vous",
      enabled: true,
    },
    {
      id: "messages",
      icon: MessageSquare,
      title: "Nouveaux messages",
      description: "Notification lors de la reception d'un message",
      enabled: true,
    },
    {
      id: "documents",
      icon: FileText,
      title: "Documents disponibles",
      description: "Notification quand un document est ajoute",
      enabled: true,
    },
    {
      id: "promotions",
      icon: Bell,
      title: "Actualites et conseils",
      description: "Conseils de sante et actualites medicales",
      enabled: false,
    },
  ])

  const [emailNotifications, setEmailNotifications] = useState(true)
  const [pushNotifications, setPushNotifications] = useState(true)

  const toggleSetting = (id: string) => {
    setSettings((prev) =>
      prev.map((setting) =>
        setting.id === id ? { ...setting, enabled: !setting.enabled } : setting
      )
    )
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="flex items-center gap-3 h-14 px-4">
          <Link href="/patient/profile" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </Link>
          <h1 className="font-semibold text-lg text-foreground">Notifications</h1>
        </div>
      </header>

      <main className="p-4 space-y-6">
        {/* Notification Channels */}
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Canaux de notification
          </h3>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/10">
                  <Smartphone className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Notifications push</p>
                  <p className="text-sm text-muted-foreground">Sur votre appareil mobile</p>
                </div>
              </div>
              <button
                onClick={() => setPushNotifications(!pushNotifications)}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  pushNotifications ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    pushNotifications ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-accent/10">
                  <Mail className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Notifications email</p>
                  <p className="text-sm text-muted-foreground">jean.dupont@email.com</p>
                </div>
              </div>
              <button
                onClick={() => setEmailNotifications(!emailNotifications)}
                className={cn(
                  "relative w-12 h-6 rounded-full transition-colors",
                  emailNotifications ? "bg-primary" : "bg-muted"
                )}
              >
                <span
                  className={cn(
                    "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                    emailNotifications ? "translate-x-7" : "translate-x-1"
                  )}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Notification Types */}
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Types de notifications
          </h3>
          <div className="space-y-2">
            {settings.map((setting) => (
              <div
                key={setting.id}
                className="flex items-center justify-between p-4 rounded-xl bg-card border border-border"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-full bg-muted">
                    <setting.icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{setting.title}</p>
                    <p className="text-sm text-muted-foreground">{setting.description}</p>
                  </div>
                </div>
                <button
                  onClick={() => toggleSetting(setting.id)}
                  className={cn(
                    "relative w-12 h-6 rounded-full transition-colors",
                    setting.enabled ? "bg-primary" : "bg-muted"
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                      setting.enabled ? "translate-x-7" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
