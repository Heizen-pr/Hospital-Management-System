"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Eye, EyeOff, Stethoscope, UserCog, Loader2 } from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/firebase/auth-context"
import { cn } from "@/lib/utils"

type ProfessionalRole = "doctor" | "assistant"

const specialties = [
  "Medecin generaliste",
  "Cardiologue",
  "Dermatologue",
  "Gynécologue",
  "Ophtalmologue",
  "Pediatre",
  "Psychiatre",
  "Radiologue",
  "Chirurgien",
  "ORL",
  "Neurologue",
  "Rhumatologue",
  "Urologue",
  "Pneumologue",
  "Gastro-enterologue",
]

const wilayas = [
  "Alger", "Oran", "Constantine", "Annaba", "Blida", "Batna", "Setif", "Sidi Bel Abbes",
  "Biskra", "Tebessa", "El Oued", "Skikda", "Tiaret", "Bechar", "Tlemcen", "Ouargla",
  "Djelfa", "Msila", "Jijel", "Relizane", "Chlef", "Laghouat", "Mostaganem", "Mascara",
  "Bordj Bou Arreridj", "Bouira", "Medea", "Tizi Ouzou", "Bejaia", "El Tarf", "Ain Defla",
  "Guelma", "Khenchela", "Souk Ahras", "Mila", "Ain Temouchent", "Ghardaia", "Naama",
  "Tissemsilt", "Oum El Bouaghi", "Saida", "Tamanrasset", "Illizi", "Tindouf", "Adrar",
  "Tipaza", "Boumerdes"
]

export default function ProfessionalRegisterPage() {
  const router = useRouter()
  const { signUpProfessional, user, profile, loading: authLoading, error: authError, clearError } = useAuth()

  const [step, setStep] = useState(1)
  const [role, setRole] = useState<ProfessionalRole | null>(null)
  
  // Common fields
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  
  // Doctor specific
  const [specialty, setSpecialty] = useState("")
  const [rpps, setRpps] = useState("")
  const [wilaya, setWilaya] = useState("")
  const [address, setAddress] = useState("")
  const [consultationPrice, setConsultationPrice] = useState("")
  
  // Assistant specific
  const [assignedDoctorEmail, setAssignedDoctorEmail] = useState("")
  
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user && profile) {
      router.push(`/${profile.role}`)
    }
  }, [authLoading, user, profile, router])

  // Sync auth errors
  useEffect(() => {
    if (authError) {
      setError(authError)
      clearError()
    }
  }, [authError, clearError])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!role) {
      setError("Veuillez selectionner un type de compte")
      return
    }

    // Validation
    if (!firstName || !lastName || !email || !password || !confirmPassword || !phone) {
      setError("Veuillez remplir tous les champs obligatoires")
      return
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas")
      return
    }

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caracteres")
      return
    }

    if (role === "doctor" && (!specialty || !rpps || !wilaya || !address)) {
      setError("Veuillez remplir tous les champs professionnels")
      return
    }

    setIsLoading(true)

    const professionalData = role === "doctor" 
      ? {
          specialty,
          rpps,
          wilaya,
          address,
          consultationPrice: parseFloat(consultationPrice) || 2000,
          phone,
        }
      : {
          assignedDoctorEmail,
          phone,
        }

    const result = await signUpProfessional(
      email, 
      password, 
      role, 
      firstName, 
      lastName,
      professionalData
    )

    if (result.success) {
      router.push(`/${role}`)
    } else {
      setError(result.error || "Erreur lors de l'inscription")
      setIsLoading(false)
    }
  }

  const renderRoleSelection = () => (
    <div className="space-y-4">
      <p className="text-center text-muted-foreground mb-6">
        Selectionnez votre profession pour creer votre compte
      </p>
      
      <div className="grid grid-cols-1 gap-4">
        <button
          type="button"
          onClick={() => { setRole("doctor"); setStep(2) }}
          className={cn(
            "flex items-center gap-4 p-6 rounded-xl border-2 transition-all text-left",
            "hover:border-primary hover:bg-primary/5",
            role === "doctor" ? "border-primary bg-primary/5" : "border-border"
          )}
        >
          <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
            <Stethoscope className="h-7 w-7 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Medecin</h3>
            <p className="text-sm text-muted-foreground">
              Gerez vos patients, rendez-vous et consultations
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => { setRole("assistant"); setStep(2) }}
          className={cn(
            "flex items-center gap-4 p-6 rounded-xl border-2 transition-all text-left",
            "hover:border-primary hover:bg-primary/5",
            role === "assistant" ? "border-primary bg-primary/5" : "border-border"
          )}
        >
          <div className="h-14 w-14 rounded-full bg-secondary/50 flex items-center justify-center">
            <UserCog className="h-7 w-7 text-secondary-foreground" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">Assistant(e) Medical(e)</h3>
            <p className="text-sm text-muted-foreground">
              Gerez le planning et les patients du medecin
            </p>
          </div>
        </button>
      </div>
    </div>
  )

  const renderPersonalInfo = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-sm text-muted-foreground">Etape 2/3 - Informations personnelles</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="firstName">Prenom *</Label>
          <Input
            id="firstName"
            type="text"
            placeholder="Votre prenom"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            className="h-12"
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Nom *</Label>
          <Input
            id="lastName"
            type="text"
            placeholder="Votre nom"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            className="h-12"
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">Email professionnel *</Label>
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
        <Label htmlFor="phone">Telephone *</Label>
        <Input
          id="phone"
          type="tel"
          placeholder="0555 123 456"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="h-12"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Mot de passe *</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Minimum 6 caracteres"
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

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirmer le mot de passe *</Label>
        <Input
          id="confirmPassword"
          type={showPassword ? "text" : "password"}
          placeholder="Repetez votre mot de passe"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="h-12"
          required
        />
      </div>

      <Button 
        type="button" 
        className="w-full h-12 mt-4" 
        onClick={() => setStep(3)}
        disabled={!firstName || !lastName || !email || !phone || !password || !confirmPassword}
      >
        Continuer
      </Button>
    </div>
  )

  const renderProfessionalInfo = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => setStep(2)}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <span className="text-sm text-muted-foreground">Etape 3/3 - Informations professionnelles</span>
      </div>

      {role === "doctor" ? (
        <>
          <div className="space-y-2">
            <Label htmlFor="specialty">Specialite *</Label>
            <select
              id="specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full h-12 px-3 rounded-lg border border-input bg-background"
              required
            >
              <option value="">Selectionnez votre specialite</option>
              {specialties.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="rpps">Numero RPPS / Ordre des Medecins *</Label>
            <Input
              id="rpps"
              type="text"
              placeholder="Numero d'inscription"
              value={rpps}
              onChange={(e) => setRpps(e.target.value)}
              className="h-12"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="wilaya">Wilaya *</Label>
            <select
              id="wilaya"
              value={wilaya}
              onChange={(e) => setWilaya(e.target.value)}
              className="w-full h-12 px-3 rounded-lg border border-input bg-background"
              required
            >
              <option value="">Selectionnez votre wilaya</option>
              {wilayas.sort().map((w) => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Adresse du cabinet *</Label>
            <Input
              id="address"
              type="text"
              placeholder="Adresse complete"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="h-12"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="consultationPrice">Tarif de consultation (DZD)</Label>
            <Input
              id="consultationPrice"
              type="number"
              placeholder="2000"
              value={consultationPrice}
              onChange={(e) => setConsultationPrice(e.target.value)}
              className="h-12"
            />
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="assignedDoctorEmail">Email du medecin referent</Label>
          <Input
            id="assignedDoctorEmail"
            type="email"
            placeholder="Email du medecin que vous assistez"
            value={assignedDoctorEmail}
            onChange={(e) => setAssignedDoctorEmail(e.target.value)}
            className="h-12"
          />
          <p className="text-xs text-muted-foreground">
            Optionnel - Vous pourrez l&apos;ajouter plus tard
          </p>
        </div>
      )}

      <Button type="submit" className="w-full h-12 mt-4" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Inscription en cours...
          </>
        ) : (
          "Creer mon compte professionnel"
        )}
      </Button>
    </div>
  )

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
            <div className="mx-auto w-16 h-16 bg-primary rounded-full flex items-center justify-center">
              {role === "doctor" ? (
                <Stethoscope className="h-8 w-8 text-primary-foreground" />
              ) : role === "assistant" ? (
                <UserCog className="h-8 w-8 text-primary-foreground" />
              ) : (
                <Stethoscope className="h-8 w-8 text-primary-foreground" />
              )}
            </div>
            <div>
              <CardTitle className="text-2xl">Inscription Professionnelle</CardTitle>
              <CardDescription className="mt-2">
                {step === 1 && "Creez votre compte professionnel SAHTI"}
                {step === 2 && "Renseignez vos informations personnelles"}
                {step === 3 && "Completez votre profil professionnel"}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit}>
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm text-center mb-4">
                  {error}
                </div>
              )}

              {step === 1 && renderRoleSelection()}
              {step === 2 && renderPersonalInfo()}
              {step === 3 && renderProfessionalInfo()}

              <p className="text-center text-sm text-muted-foreground mt-6">
                Deja inscrit?{" "}
                <Link href={`/login/${role || "doctor"}`} className="text-primary hover:underline">
                  Se connecter
                </Link>
              </p>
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
