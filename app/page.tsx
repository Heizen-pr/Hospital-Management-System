"use client"

import { User, UserCog, Stethoscope, ChevronRight, Shield } from "lucide-react"
import Link from "next/link"
import { ThemeToggle } from "@/components/shared/theme-toggle"

const roles = [
  {
    id: "patient",
    title: "Patient",
    description: "Accedez a vos rendez-vous, documents et dossier medical",
    icon: User,
    href: "/login/patient",
    color: "bg-primary/10 text-primary hover:bg-primary/20",
  },
  {
    id: "assistant",
    title: "Assistant(e)",
    description: "Gerez les rendez-vous, patients et la salle d'attente",
    icon: UserCog,
    href: "/login/assistant",
    color: "bg-accent/10 text-accent hover:bg-accent/20",
  },
  {
    id: "doctor",
    title: "Medecin",
    description: "Consultez vos patients et gerez votre planning",
    icon: Stethoscope,
    href: "/login/doctor",
    color: "bg-primary/10 text-primary hover:bg-primary/20",
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="p-4 flex items-center justify-between">
        <div />
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          {/* Logo & Title */}
          <div className="text-center space-y-2">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Shield className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold text-foreground">SAHTI</h1>
            <p className="text-muted-foreground">
              Plateforme de gestion medicale
            </p>
          </div>

          {/* Role Selection */}
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground text-center">
              Selectionnez votre profil pour continuer
            </p>
            
            {roles.map((role) => (
              <Link
                key={role.id}
                href={role.href}
                className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card transition-colors hover:border-primary/20"
              >
                <div className={`p-3 rounded-xl ${role.color}`}>
                  <role.icon className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-foreground">{role.title}</p>
                  <p className="text-sm text-muted-foreground">{role.description}</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </Link>
            ))}
          </div>

          {/* Security Notice */}
          <div className="p-4 rounded-xl bg-muted/50 border border-border">
            <p className="text-sm text-muted-foreground text-center">
              <span className="font-medium text-foreground">Connexion securisee</span>
              <br />
              Vos donnees medicales sont protegees
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-sm text-muted-foreground">
        SAHTI v1.0.0 - Application de gestion medicale
      </footer>
    </div>
  )
}
