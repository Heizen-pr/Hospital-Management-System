"use client"

import { User, FileText, Globe, Bell, Shield, HelpCircle, LogOut, ChevronRight, Moon, Sun, Camera, Users } from "lucide-react"
import Link from "next/link"
import { useTheme } from "next-themes"
import { useState, useEffect } from "react"
import { Header } from "@/components/shared/header"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"

const menuItems = [
  {
    id: "personal",
    icon: User,
    label: "Informations personnelles",
    href: "/patient/profile/personal",
    color: "bg-primary/10 text-primary",
  },
  {
    id: "medical",
    icon: FileText,
    label: "Dossier medical",
    href: "/patient/profile/medical",
    color: "bg-accent/10 text-accent",
  },
  {
    id: "family",
    icon: Users,
    label: "Profils famille",
    href: "/patient/profile/family",
    color: "bg-success/10 text-success",
  },
  {
    id: "language",
    icon: Globe,
    label: "Langue",
    href: "/patient/profile/language",
    color: "bg-warning/10 text-warning",
  },
  {
    id: "notifications",
    icon: Bell,
    label: "Notifications",
    href: "/patient/profile/notifications",
    color: "bg-muted text-muted-foreground",
  },
  {
    id: "security",
    icon: Shield,
    label: "Securite",
    href: "/patient/profile/security",
    color: "bg-destructive/10 text-destructive",
  },
  {
    id: "help",
    icon: HelpCircle,
    label: "Aide et support",
    href: "/patient/profile/help",
    color: "bg-primary/10 text-primary",
  },
]

export default function ProfilePage() {
  const { theme, setTheme } = useTheme()
  const { user, profile, patientData, signOut } = useAuth()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Get user display info
  const displayName = patientData 
    ? `${patientData.firstName} ${patientData.lastName}`
    : profile?.email?.split("@")[0] || "Patient"
  
  const initials = patientData
    ? `${patientData.firstName?.[0] || ""}${patientData.lastName?.[0] || ""}`
    : profile?.email?.[0]?.toUpperCase() || "P"
  
  const email = profile?.email || user?.email || ""
  
  const memberSince = profile?.createdAt 
    ? new Date(profile.createdAt.seconds * 1000).getFullYear()
    : new Date().getFullYear()

  const handleLogout = async () => {
    await signOut()
    window.location.href = "/"
  }

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark")
  }

  return (
    <div className="min-h-screen bg-background">
      <Header title="Mon profil" showNotifications={false} showThemeToggle={false} />

      <main className="p-4 space-y-6">
        {/* Profile Card */}
        <div className="flex flex-col items-center p-6 rounded-2xl bg-card border border-border">
          <div className="relative">
            <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-semibold">
              {initials}
            </div>
            <button className="absolute bottom-0 right-0 p-2 rounded-full bg-primary text-primary-foreground shadow-lg">
              <Camera className="h-4 w-4" />
            </button>
          </div>
          <h2 className="mt-4 text-xl font-semibold text-foreground">{displayName}</h2>
          <p className="text-muted-foreground">{email}</p>
          <p className="text-sm text-muted-foreground mt-1">Patient depuis {memberSince}</p>
        </div>

        {/* Theme Toggle */}
        <div className="p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {mounted && theme === "dark" ? (
                <div className="p-2 rounded-full bg-primary/10">
                  <Moon className="h-5 w-5 text-primary" />
                </div>
              ) : (
                <div className="p-2 rounded-full bg-warning/10">
                  <Sun className="h-5 w-5 text-warning" />
                </div>
              )}
              <div>
                <p className="font-medium text-foreground">Mode sombre</p>
                <p className="text-sm text-muted-foreground">
                  {mounted ? (theme === "dark" ? "Active" : "Desactive") : "..."}
                </p>
              </div>
            </div>
            <button
              onClick={toggleTheme}
              className={cn(
                "relative w-12 h-6 rounded-full transition-colors",
                mounted && theme === "dark" ? "bg-primary" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                  mounted && theme === "dark" ? "translate-x-7" : "translate-x-1"
                )}
              />
            </button>
          </div>
        </div>

        {/* Menu Items */}
        <div className="space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors"
            >
              <div className={cn("p-2 rounded-full", item.color)}>
                <item.icon className="h-5 w-5" />
              </div>
              <span className="flex-1 font-medium text-foreground">{item.label}</span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          ))}
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-4 w-full p-4 rounded-xl bg-destructive/10 border border-destructive/20 hover:bg-destructive/20 transition-colors"
        >
          <div className="p-2 rounded-full bg-destructive/20">
            <LogOut className="h-5 w-5 text-destructive" />
          </div>
          <span className="flex-1 font-medium text-destructive text-left">Deconnexion</span>
        </button>

        {/* App Version */}
        <p className="text-center text-sm text-muted-foreground">
          Version 1.0.0
        </p>
      </main>
    </div>
  )
}
