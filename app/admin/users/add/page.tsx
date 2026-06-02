"use client"

import { useState, useEffect } from "react"
import { collection, getDocs } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  ArrowLeft,
  Loader2,
  UserPlus,
  Stethoscope,
  UserCog,
  Check,
  AlertCircle
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { Doctor } from "@/lib/firebase/types"

type UserRole = "doctor" | "assistant"

interface FormData {
  email: string
  password: string
  confirmPassword: string
  firstName: string
  lastName: string
  phone: string
  specialty: string
  licenseNumber: string
  assignedDoctors: string[]
}

const initialFormData: FormData = {
  email: "",
  password: "",
  confirmPassword: "",
  firstName: "",
  lastName: "",
  phone: "",
  specialty: "Medecine generale",
  licenseNumber: "",
  assignedDoctors: [],
}

const specialties = [
  "Medecine generale",
  "Cardiologie",
  "Dermatologie",
  "Pediatrie",
  "Gynecologie",
  "Ophtalmologie",
  "ORL",
  "Neurologie",
  "Psychiatrie",
  "Chirurgie generale",
  "Orthopédie",
  "Radiologie",
]

export default function AddUserPage() {
  const [role, setRole] = useState<UserRole>("doctor")
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    loadDoctors()
  }, [])

  const loadDoctors = async () => {
    try {
      const db = getFirebaseDb()
      const snap = await getDocs(collection(db, COLLECTIONS.DOCTORS))
      setDoctors(snap.docs.map(d => ({ ...d.data(), id: d.id } as Doctor)))
    } catch (err) {
      console.error("Error loading doctors:", err)
    } finally {
      setLoadingDoctors(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    setError(null)
    setSuccess(null)
  }

  const toggleDoctorAssignment = (doctorId: string) => {
    setFormData(prev => ({
      ...prev,
      assignedDoctors: prev.assignedDoctors.includes(doctorId)
        ? prev.assignedDoctors.filter(id => id !== doctorId)
        : [...prev.assignedDoctors, doctorId]
    }))
  }

  const validateForm = (): string | null => {
    if (!formData.email || !formData.password || !formData.firstName || !formData.lastName) {
      return "Veuillez remplir tous les champs obligatoires"
    }
    if (formData.password.length < 6) {
      return "Le mot de passe doit contenir au moins 6 caracteres"
    }
    if (formData.password !== formData.confirmPassword) {
      return "Les mots de passe ne correspondent pas"
    }
    if (!formData.email.includes("@")) {
      return "Email invalide"
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const response = await fetch("/api/admin/create-user", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          role,
          firstName: formData.firstName,
          lastName: formData.lastName,
          phone: formData.phone,
          specialty: role === "doctor" ? formData.specialty : undefined,
          licenseNumber: role === "doctor" ? formData.licenseNumber : undefined,
          assignedDoctors: role === "assistant" ? formData.assignedDoctors : undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Erreur lors de la creation")
      }

      setSuccess(data.message || `${role === "doctor" ? "Medecin" : "Assistant"} "${formData.firstName} ${formData.lastName}" cree avec succes!`)
      setFormData(initialFormData)
      
      // Reload doctors list if we added a new doctor
      if (role === "doctor") {
        loadDoctors()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de la creation")
    } finally {
      setLoading(false)
    }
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
              <h1 className="text-xl font-bold">Ajouter un utilisateur</h1>
              <p className="text-sm text-muted-foreground">Creer un medecin ou assistant</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 max-w-2xl mx-auto">
        {/* Role Selection */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <button
            type="button"
            onClick={() => setRole("doctor")}
            className={cn(
              "p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2",
              role === "doctor"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <Stethoscope className={cn(
              "h-8 w-8",
              role === "doctor" ? "text-primary" : "text-muted-foreground"
            )} />
            <span className={cn(
              "font-medium",
              role === "doctor" ? "text-primary" : "text-foreground"
            )}>
              Medecin
            </span>
          </button>
          <button
            type="button"
            onClick={() => setRole("assistant")}
            className={cn(
              "p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2",
              role === "assistant"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <UserCog className={cn(
              "h-8 w-8",
              role === "assistant" ? "text-primary" : "text-muted-foreground"
            )} />
            <span className={cn(
              "font-medium",
              role === "assistant" ? "text-primary" : "text-foreground"
            )}>
              Assistant
            </span>
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="mb-4 p-4 rounded-lg bg-destructive/10 text-destructive flex items-center gap-2">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 rounded-lg bg-green-500/10 text-green-600">
            <div className="flex items-center gap-2">
              <Check className="h-5 w-5 flex-shrink-0" />
              <p>{success}</p>
            </div>
          </div>
        )}

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              {role === "doctor" ? "Nouveau medecin" : "Nouvel assistant"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Prenom *</Label>
                  <Input
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleInputChange}
                    placeholder="Jean"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Nom *</Label>
                  <Input
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleInputChange}
                    placeholder="Dupont"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="jean.dupont@clinique.com"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Telephone</Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="0612345678"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe *</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    placeholder="Min. 6 caracteres"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmer *</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="Confirmer le mot de passe"
                    required
                  />
                </div>
              </div>

              {/* Doctor-specific fields */}
              {role === "doctor" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="specialty">Specialite</Label>
                    <select
                      id="specialty"
                      name="specialty"
                      value={formData.specialty}
                      onChange={handleInputChange}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background"
                    >
                      {specialties.map(spec => (
                        <option key={spec} value={spec}>{spec}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="licenseNumber">Numero de licence</Label>
                    <Input
                      id="licenseNumber"
                      name="licenseNumber"
                      value={formData.licenseNumber}
                      onChange={handleInputChange}
                      placeholder="123456789"
                    />
                  </div>
                </>
              )}

              {/* Assistant-specific fields */}
              {role === "assistant" && (
                <div className="space-y-2">
                  <Label>Medecins assignes</Label>
                  {loadingDoctors ? (
                    <div className="flex items-center gap-2 text-muted-foreground py-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Chargement des medecins...</span>
                    </div>
                  ) : doctors.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-2">
                      Aucun medecin disponible. Creez d&apos;abord un medecin.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-2">
                      {doctors.map(doctor => (
                        <label
                          key={doctor.id}
                          className={cn(
                            "flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors",
                            formData.assignedDoctors.includes(doctor.id)
                              ? "bg-primary/10"
                              : "hover:bg-muted"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={formData.assignedDoctors.includes(doctor.id)}
                            onChange={() => toggleDoctorAssignment(doctor.id)}
                            className="h-4 w-4 rounded border-input"
                          />
                          <div>
                            <p className="font-medium">
                              Dr. {doctor.firstName} {doctor.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {doctor.specialty}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Creation en cours...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Creer {role === "doctor" ? "le medecin" : "l'assistant"}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
