"use client"

import { ArrowLeft, Heart, Pill, AlertTriangle, Syringe, Activity, Plus, X, Loader2 } from "lucide-react"
import Link from "next/link"
import { useState, useEffect } from "react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { doc, updateDoc, getDoc, setDoc } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"

interface MedicalItem {
  id: string
  name: string
  details?: string
}

interface MedicalRecord {
  bloodType: string
  height: string
  weight: string
  allergies: MedicalItem[]
  medications: MedicalItem[]
  conditions: MedicalItem[]
  vaccines: MedicalItem[]
}

export default function MedicalRecordPage() {
  const { patientData, loading: authLoading } = useAuth()
  
  const [medicalData, setMedicalData] = useState<MedicalRecord>({
    bloodType: "",
    height: "",
    weight: "",
    allergies: [],
    medications: [],
    conditions: [],
    vaccines: [],
  })
  
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [newItem, setNewItem] = useState("")
  const [newItemDetails, setNewItemDetails] = useState("")
  const [activeSection, setActiveSection] = useState<string | null>(null)

  // Load medical data from Firebase
  useEffect(() => {
    const loadMedicalData = async () => {
      if (!patientData?.id) {
        setIsLoading(false)
        return
      }

      try {
        const db = getFirebaseDb()
        const medicalRef = doc(db, "patients", patientData.id, "medical", "record")
        const medicalDoc = await getDoc(medicalRef)

        if (medicalDoc.exists()) {
          const data = medicalDoc.data() as MedicalRecord
          setMedicalData({
            bloodType: data.bloodType || "",
            height: data.height || "",
            weight: data.weight || "",
            allergies: data.allergies || [],
            medications: data.medications || [],
            conditions: data.conditions || [],
            vaccines: data.vaccines || [],
          })
        }
      } catch (error) {
        console.error("Error loading medical data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadMedicalData()
  }, [patientData])

  // Save medical data to Firebase
  const saveMedicalData = async () => {
    if (!patientData?.id) return

    setIsSaving(true)
    setSaveMessage(null)

    try {
      const db = getFirebaseDb()
      const medicalRef = doc(db, "patients", patientData.id, "medical", "record")
      
      await setDoc(medicalRef, {
        ...medicalData,
        updatedAt: new Date().toISOString(),
      }, { merge: true })

      setSaveMessage("Dossier medical enregistre avec succes")
      setIsEditing(false)
    } catch (error) {
      console.error("Error saving medical data:", error)
      setSaveMessage("Erreur lors de la sauvegarde")
    } finally {
      setIsSaving(false)
    }
  }

  const addItem = (section: keyof Pick<MedicalRecord, 'allergies' | 'medications' | 'conditions' | 'vaccines'>) => {
    if (!newItem.trim()) return
    
    const item: MedicalItem = { 
      id: Date.now().toString(), 
      name: newItem,
      details: newItemDetails || undefined
    }
    
    setMedicalData(prev => ({
      ...prev,
      [section]: [...prev[section], item]
    }))
    
    setNewItem("")
    setNewItemDetails("")
    setActiveSection(null)
  }

  const removeItem = (section: keyof Pick<MedicalRecord, 'allergies' | 'medications' | 'conditions' | 'vaccines'>, id: string) => {
    setMedicalData(prev => ({
      ...prev,
      [section]: prev[section].filter((item) => item.id !== id)
    }))
  }

  const sections = [
    {
      id: "allergies" as const,
      title: "Allergies",
      icon: AlertTriangle,
      color: "bg-destructive/10 text-destructive",
      items: medicalData.allergies,
    },
    {
      id: "medications" as const,
      title: "Medicaments actuels",
      icon: Pill,
      color: "bg-primary/10 text-primary",
      items: medicalData.medications,
    },
    {
      id: "conditions" as const,
      title: "Antecedents medicaux",
      icon: Activity,
      color: "bg-accent/10 text-accent",
      items: medicalData.conditions,
    },
    {
      id: "vaccines" as const,
      title: "Vaccinations",
      icon: Syringe,
      color: "bg-warning/10 text-warning",
      items: medicalData.vaccines,
    },
  ]

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Link href="/patient/profile" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
              <ArrowLeft className="h-5 w-5 text-foreground" />
            </Link>
            <h1 className="font-semibold text-lg text-foreground">Dossier medical</h1>
          </div>
          {isEditing ? (
            <button
              onClick={saveMedicalData}
              disabled={isSaving}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSaving ? "Enregistrement..." : "Enregistrer"}
            </button>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              Modifier
            </button>
          )}
        </div>
      </header>

      <main className="p-4 space-y-6">
        {/* Save Message */}
        {saveMessage && (
          <div className={`p-3 rounded-lg text-sm ${
            saveMessage.includes("succes") 
              ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" 
              : "bg-destructive/10 text-destructive"
          }`}>
            {saveMessage}
          </div>
        )}

        {/* Basic Info */}
        <div className="p-4 rounded-xl bg-card border border-border">
          <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
            <Heart className="h-5 w-5 text-primary" />
            Informations de base
          </h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Groupe sanguin</label>
              {isEditing ? (
                <select
                  value={medicalData.bloodType}
                  onChange={(e) => setMedicalData(prev => ({ ...prev, bloodType: e.target.value }))}
                  className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">--</option>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              ) : (
                <p className="text-lg font-semibold text-foreground">{medicalData.bloodType || "--"}</p>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Taille (cm)</label>
              {isEditing ? (
                <input
                  type="number"
                  value={medicalData.height}
                  onChange={(e) => setMedicalData(prev => ({ ...prev, height: e.target.value }))}
                  placeholder="175"
                  className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              ) : (
                <p className="text-lg font-semibold text-foreground">{medicalData.height ? `${medicalData.height} cm` : "--"}</p>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Poids (kg)</label>
              {isEditing ? (
                <input
                  type="number"
                  value={medicalData.weight}
                  onChange={(e) => setMedicalData(prev => ({ ...prev, weight: e.target.value }))}
                  placeholder="72"
                  className="w-full h-10 px-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              ) : (
                <p className="text-lg font-semibold text-foreground">{medicalData.weight ? `${medicalData.weight} kg` : "--"}</p>
              )}
            </div>
          </div>
        </div>

        {/* Medical Sections */}
        {sections.map((section) => (
          <div key={section.id} className="p-4 rounded-xl bg-card border border-border">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground flex items-center gap-2">
                <section.icon className={cn("h-5 w-5", section.color.split(" ")[1])} />
                {section.title}
              </h3>
              {isEditing && (
                <button
                  onClick={() => setActiveSection(activeSection === section.id ? null : section.id)}
                  className="p-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>

            {activeSection === section.id && (
              <div className="space-y-2 mb-4">
                <input
                  type="text"
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  placeholder={`Nom...`}
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <input
                  type="text"
                  value={newItemDetails}
                  onChange={(e) => setNewItemDetails(e.target.value)}
                  placeholder="Details (optionnel)..."
                  className="w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={() => addItem(section.id)}
                  className="w-full h-10 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Ajouter
                </button>
              </div>
            )}

            <div className="space-y-2">
              {section.items.length === 0 ? (
                <p className="text-muted-foreground text-sm">Aucun element</p>
              ) : (
                section.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div>
                      <p className="font-medium text-foreground">{item.name}</p>
                      {item.details && (
                        <p className="text-sm text-muted-foreground">{item.details}</p>
                      )}
                    </div>
                    {isEditing && (
                      <button
                        onClick={() => removeItem(section.id, item.id)}
                        className="p-1.5 rounded-full hover:bg-destructive/10 text-destructive transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </main>
    </div>
  )
}
