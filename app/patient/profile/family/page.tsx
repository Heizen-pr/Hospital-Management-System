"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/firebase/auth-context"
import { doc, updateDoc, getDoc } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  ArrowLeft, 
  Users, 
  Plus, 
  Trash2, 
  Edit2, 
  User, 
  Baby, 
  Heart,
  Loader2,
  Save,
  X,
  Calendar
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { FamilyMember } from "@/lib/data/patients"

const relationships = [
  { value: "spouse", label: "Conjoint(e)", icon: Heart },
  { value: "son", label: "Fils", icon: Baby },
  { value: "daughter", label: "Fille", icon: Baby },
  { value: "parent", label: "Parent", icon: User },
  { value: "sibling", label: "Frere/Soeur", icon: Users },
  { value: "other", label: "Autre", icon: User },
] as const

type Relationship = typeof relationships[number]["value"]

export default function FamilyProfilesPage() {
  const { patientData, loading: authLoading } = useAuth()
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  
  // Form state
  const [isAdding, setIsAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Partial<FamilyMember>>({
    firstName: "",
    lastName: "",
    relationship: "spouse",
    dateOfBirth: "",
    gender: "male",
  })

  // Load family members
  useEffect(() => {
    const loadFamilyMembers = async () => {
      if (!patientData?.id) {
        console.log("[v0] No patientData.id, skipping load")
        setLoading(false)
        return
      }
      
      console.log("[v0] Loading family members for patient:", patientData.id)
      
      try {
        const db = getFirebaseDb()
        const patientRef = doc(db, COLLECTIONS.PATIENTS, patientData.id)
        const patientDoc = await getDoc(patientRef)
        
        if (patientDoc.exists()) {
          const data = patientDoc.data()
          console.log("[v0] Patient data loaded:", data)
          console.log("[v0] Family members found:", data.familyMembers)
          setFamilyMembers(data.familyMembers || [])
        } else {
          console.log("[v0] Patient document does not exist:", patientData.id)
        }
      } catch (error) {
        console.error("[v0] Error loading family members:", error)
      } finally {
        setLoading(false)
      }
    }

    if (patientData) {
      loadFamilyMembers()
    } else {
      console.log("[v0] patientData is null/undefined")
    }
  }, [patientData])

  const saveFamilyMembers = async (updatedMembers: FamilyMember[]) => {
    if (!patientData?.id) {
      console.log("[v0] No patientData.id found, cannot save family members")
      return
    }
    
    console.log("[v0] Saving family members for patient:", patientData.id)
    console.log("[v0] Members to save:", updatedMembers)
    
    setSaving(true)
    try {
      const db = getFirebaseDb()
      const patientRef = doc(db, COLLECTIONS.PATIENTS, patientData.id)
      
      await updateDoc(patientRef, {
        familyMembers: updatedMembers,
        updatedAt: new Date().toISOString(),
      })
      
      console.log("[v0] Family members saved successfully")
      setFamilyMembers(updatedMembers)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (error) {
      console.error("[v0] Error saving family members:", error)
    } finally {
      setSaving(false)
    }
  }

  const handleAddMember = () => {
    if (!formData.firstName || !formData.lastName || !formData.dateOfBirth) return
    
    const newMember: FamilyMember = {
      id: `family-${Date.now()}`,
      firstName: formData.firstName,
      lastName: formData.lastName,
      relationship: formData.relationship as Relationship,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender as "male" | "female" | "other",
    }
    
    const updatedMembers = [...familyMembers, newMember]
    saveFamilyMembers(updatedMembers)
    
    // Reset form
    setFormData({
      firstName: "",
      lastName: "",
      relationship: "spouse",
      dateOfBirth: "",
      gender: "male",
    })
    setIsAdding(false)
  }

  const handleUpdateMember = () => {
    if (!editingId || !formData.firstName || !formData.lastName) return
    
    const updatedMembers = familyMembers.map(member => 
      member.id === editingId 
        ? { 
            ...member, 
            firstName: formData.firstName!,
            lastName: formData.lastName!,
            relationship: formData.relationship as Relationship,
            dateOfBirth: formData.dateOfBirth!,
            gender: formData.gender as "male" | "female" | "other",
          }
        : member
    )
    
    saveFamilyMembers(updatedMembers)
    setEditingId(null)
    setFormData({
      firstName: "",
      lastName: "",
      relationship: "spouse",
      dateOfBirth: "",
      gender: "male",
    })
  }

  const handleDeleteMember = (id: string) => {
    const updatedMembers = familyMembers.filter(member => member.id !== id)
    saveFamilyMembers(updatedMembers)
  }

  const startEditing = (member: FamilyMember) => {
    setEditingId(member.id)
    setFormData({
      firstName: member.firstName,
      lastName: member.lastName,
      relationship: member.relationship,
      dateOfBirth: member.dateOfBirth,
      gender: member.gender,
    })
    setIsAdding(false)
  }

  const cancelForm = () => {
    setIsAdding(false)
    setEditingId(null)
    setFormData({
      firstName: "",
      lastName: "",
      relationship: "spouse",
      dateOfBirth: "",
      gender: "male",
    })
  }

  const getRelationshipLabel = (value: string) => {
    return relationships.find(r => r.value === value)?.label || value
  }

  const getRelationshipIcon = (value: string) => {
    const rel = relationships.find(r => r.value === value)
    return rel?.icon || User
  }

  const calculateAge = (dateOfBirth: string) => {
    const birth = new Date(dateOfBirth)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    return age
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <Link href="/patient/profile" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">Profils Famille</h1>
              <p className="text-sm text-muted-foreground">Gerez les profils de votre famille</p>
            </div>
          </div>
          {saved && (
            <span className="text-sm text-green-600 font-medium">Enregistre!</span>
          )}
        </div>
      </header>

      <main className="p-4 space-y-6 max-w-2xl mx-auto">
        {/* Info card */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <Users className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium">Profils famille</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Ajoutez les membres de votre famille pour prendre des rendez-vous en leur nom. 
                  Chaque profil peut avoir son propre dossier medical.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Family members list */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Membres de la famille ({familyMembers.length})</h2>
            {!isAdding && !editingId && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsAdding(true)}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Ajouter
              </Button>
            )}
          </div>

          {/* Add/Edit form */}
          {(isAdding || editingId) && (
            <Card className="border-primary/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">
                  {isAdding ? "Ajouter un membre" : "Modifier le profil"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">Prenom *</Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      placeholder="Prenom"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">Nom *</Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      placeholder="Nom"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="relationship">Lien de parente *</Label>
                  <select
                    id="relationship"
                    value={formData.relationship}
                    onChange={(e) => setFormData({ ...formData, relationship: e.target.value as Relationship })}
                    className="w-full h-10 px-3 rounded-lg border border-input bg-background"
                  >
                    {relationships.map((rel) => (
                      <option key={rel.value} value={rel.value}>{rel.label}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth">Date de naissance *</Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="gender">Genre *</Label>
                    <select
                      id="gender"
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as "male" | "female" | "other" })}
                      className="w-full h-10 px-3 rounded-lg border border-input bg-background"
                    >
                      <option value="male">Masculin</option>
                      <option value="female">Feminin</option>
                      <option value="other">Autre</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={cancelForm}>
                    <X className="h-4 w-4 mr-2" />
                    Annuler
                  </Button>
                  <Button 
                    onClick={isAdding ? handleAddMember : handleUpdateMember}
                    disabled={saving || !formData.firstName || !formData.lastName || !formData.dateOfBirth}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    {isAdding ? "Ajouter" : "Enregistrer"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Members list */}
          {familyMembers.length === 0 && !isAdding ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">Aucun membre de famille ajoute</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Ajoutez des membres pour prendre des rendez-vous en leur nom
                </p>
                <Button 
                  variant="outline" 
                  className="mt-4" 
                  onClick={() => setIsAdding(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Ajouter un membre
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {familyMembers.map((member) => {
                const Icon = getRelationshipIcon(member.relationship)
                const age = calculateAge(member.dateOfBirth)
                
                return (
                  <Card 
                    key={member.id} 
                    className={cn(
                      "transition-all",
                      editingId === member.id && "border-primary/50 bg-primary/5"
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className={cn(
                            "h-12 w-12 rounded-full flex items-center justify-center",
                            member.gender === "female" ? "bg-pink-100 text-pink-600" : "bg-blue-100 text-blue-600"
                          )}>
                            <Icon className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="font-semibold">
                              {member.firstName} {member.lastName}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {getRelationshipLabel(member.relationship)}
                            </p>
                            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {age} ans
                              </span>
                              <span>
                                {member.gender === "female" ? "Femme" : member.gender === "male" ? "Homme" : "Autre"}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => startEditing(member)}
                            disabled={!!editingId || isAdding}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteMember(member.id)}
                            disabled={!!editingId || isAdding || saving}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
