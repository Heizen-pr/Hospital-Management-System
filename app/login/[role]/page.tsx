"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Eye, EyeOff, User, Stethoscope, UserCog } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/firebase/auth-context"

const roleConfig = {
  patient: {
    title: "Espace Patient",
    description: "Connectez-vous pour acceder a vos rendez-vous et dossier medical",
    icon: User,
    color: "bg-primary",
    redirect: "/patient"
  },
  assistant: {
    title: "Espace Assistant",
    description: "Connectez-vous pour gerer les rendez-vous et patients",
    icon: UserCog,
    color: "bg-accent",
    redirect: "/assistant"
  },
  doctor: {
    title: "Espace Medecin",
    description: "Connectez-vous pour acceder a vos consultations et patients",
    icon: Stethoscope,
    color: "bg-primary",
    redirect: "/doctor"
  }
}

export default function LoginPage() {
  const params = useParams()
  const router = useRouter()
  const { signIn, user, profile, loading: authLoading, error: authError, clearError } = useAuth()
  const role = params.role as string
  const config = roleConfig[role as keyof typeof roleConfig]

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // Redirect if already authenticated AND role matches
  useEffect(() => {
    if (!authLoading && user && profile) {
      // Only auto-redirect if the user's role matches the current login page
      const expectedRole = role as string
      if (profile.role === expectedRole) {
        router.push(`/${profile.role}`)
      }
      // If roles don't match, don't auto-redirect - let user login with correct account
    }
  }, [authLoading, user, profile, router, role])

  // Sync auth errors
  useEffect(() => {
    if (authError) {
      setError(authError)
      clearError()
    }
  }, [authError, clearError])

  if (!config) {
    router.push("/")
    return null
  }

  const Icon = config.icon

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    if (!email || !password) {
      setError("Veuillez remplir tous les champs")
      setIsLoading(false)
      return
    }

    // Use Firebase authentication
    const result = await signIn(email, password)

    if (result.success && result.role) {
      // Verify that the user's role matches the expected role for this page
      const expectedRole = role === "doctor" ? "doctor" : role
      
      if (result.role !== expectedRole) {
        // Role mismatch - user is trying to login on the wrong page
        setError(`Ce compte est un compte ${getRoleName(result.role)}. Veuillez utiliser la page de connexion appropriee.`)
        // Sign out the user since they used the wrong login page
        await import("firebase/auth").then(async ({ signOut }) => {
          const { getFirebaseAuth } = await import("@/lib/firebase/config")
          const auth = getFirebaseAuth()
          if (auth) await signOut(auth)
        })
        setIsLoading(false)
        return
      }
      
      // Role matches, redirect to the appropriate dashboard
      router.push(`/${result.role}`)
    } else {
      setError(result.error || "Erreur de connexion")
      setIsLoading(false)
    }
  }

  // Helper function to get role display name
  const getRoleName = (userRole: string): string => {
    switch (userRole) {
      case "patient": return "Patient"
      case "doctor": return "Medecin"
      case "assistant": return "Assistant"
      case "admin": return "Administrateur"
      default: return userRole
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="p-4">
        <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
          <span>Retour</span>
        </Link>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center space-y-4">
            <div className={`mx-auto w-16 h-16 ${config.color} rounded-full flex items-center justify-center`}>
              <Icon className="h-8 w-8 text-primary-foreground" />
            </div>
            <div>
              <CardTitle className="text-2xl">{config.title}</CardTitle>
              <CardDescription className="mt-2">{config.description}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm text-center">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Mot de passe</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Votre mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <Link href="/forgot-password" className="text-sm text-primary hover:underline">
                  Mot de passe oublie?
                </Link>
              </div>

              <Button type="submit" className="w-full h-12" disabled={isLoading}>
                {isLoading ? "Connexion en cours..." : "Se connecter"}
              </Button>

              {role === "patient" && (
                <p className="text-center text-sm text-muted-foreground">
                  Pas encore de compte?{" "}
                  <Link href="/register" className="text-primary hover:underline">
                    Creer un compte
                  </Link>
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-sm text-muted-foreground">
        <p>SAHTI - Application Medicale Securisee</p>
      </footer>
    </div>
  )
}
