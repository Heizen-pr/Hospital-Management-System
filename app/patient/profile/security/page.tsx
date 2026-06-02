"use client"

import { ArrowLeft, Lock, Smartphone, Shield, Eye, EyeOff, Check } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/lib/utils"

export default function SecurityPage() {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [biometricEnabled, setBiometricEnabled] = useState(true)
  
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      return
    }
    
    setIsChangingPassword(true)
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500))
    setIsChangingPassword(false)
    setSuccessMessage("Mot de passe modifie avec succes!")
    setCurrentPassword("")
    setNewPassword("")
    setConfirmPassword("")
    
    setTimeout(() => setSuccessMessage(""), 3000)
  }

  const passwordStrength = () => {
    if (newPassword.length === 0) return { level: 0, text: "", color: "" }
    if (newPassword.length < 6) return { level: 1, text: "Faible", color: "bg-destructive" }
    if (newPassword.length < 10) return { level: 2, text: "Moyen", color: "bg-warning" }
    return { level: 3, text: "Fort", color: "bg-success" }
  }

  const strength = passwordStrength()

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="flex items-center gap-3 h-14 px-4">
          <Link href="/patient/profile" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </Link>
          <h1 className="font-semibold text-lg text-foreground">Securite</h1>
        </div>
      </header>

      <main className="p-4 space-y-6">
        {/* Success Message */}
        {successMessage && (
          <div className="p-4 rounded-xl bg-success/10 border border-success/20 flex items-center gap-3">
            <Check className="h-5 w-5 text-success" />
            <p className="text-success font-medium">{successMessage}</p>
          </div>
        )}

        {/* Change Password */}
        <section className="p-4 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-primary/10">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Modifier le mot de passe</h3>
              <p className="text-sm text-muted-foreground">Derniere modification: il y a 3 mois</p>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Mot de passe actuel</label>
              <div className="relative">
                <input
                  type={showCurrentPassword ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full h-11 px-4 pr-10 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Nouveau mot de passe</label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full h-11 px-4 pr-10 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {newPassword && (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn("h-full transition-all", strength.color)}
                      style={{ width: `${(strength.level / 3) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{strength.text}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Confirmer le mot de passe</label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={cn(
                    "w-full h-11 px-4 pr-10 rounded-lg border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20",
                    confirmPassword && confirmPassword !== newPassword
                      ? "border-destructive"
                      : "border-border focus:border-primary"
                  )}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPassword && confirmPassword !== newPassword && (
                <p className="text-xs text-destructive">Les mots de passe ne correspondent pas</p>
              )}
            </div>

            <button
              onClick={handleChangePassword}
              disabled={!currentPassword || !newPassword || newPassword !== confirmPassword || isChangingPassword}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isChangingPassword ? "Modification en cours..." : "Modifier le mot de passe"}
            </button>
          </div>
        </section>

        {/* Security Options */}
        <section className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
            Options de securite
          </h3>
          
          <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-accent/10">
                <Shield className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="font-medium text-foreground">Authentification a deux facteurs</p>
                <p className="text-sm text-muted-foreground">Securite supplementaire par SMS</p>
              </div>
            </div>
            <button
              onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
              className={cn(
                "relative w-12 h-6 rounded-full transition-colors",
                twoFactorEnabled ? "bg-primary" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                  twoFactorEnabled ? "translate-x-7" : "translate-x-1"
                )}
              />
            </button>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-card border border-border">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-warning/10">
                <Smartphone className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="font-medium text-foreground">Connexion biometrique</p>
                <p className="text-sm text-muted-foreground">Face ID / Empreinte digitale</p>
              </div>
            </div>
            <button
              onClick={() => setBiometricEnabled(!biometricEnabled)}
              className={cn(
                "relative w-12 h-6 rounded-full transition-colors",
                biometricEnabled ? "bg-primary" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "absolute top-1 w-4 h-4 rounded-full bg-white transition-transform",
                  biometricEnabled ? "translate-x-7" : "translate-x-1"
                )}
              />
            </button>
          </div>
        </section>

        {/* Active Sessions */}
        <section className="p-4 rounded-xl bg-card border border-border space-y-4">
          <h3 className="font-semibold text-foreground">Sessions actives</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">iPhone 15 Pro</p>
                  <p className="text-xs text-muted-foreground">Paris, France - Actif maintenant</p>
                </div>
              </div>
              <span className="text-xs text-success font-medium">Cet appareil</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">MacBook Pro</p>
                  <p className="text-xs text-muted-foreground">Paris, France - Il y a 2h</p>
                </div>
              </div>
              <button className="text-xs text-destructive font-medium hover:underline">
                Deconnecter
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
