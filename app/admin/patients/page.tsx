"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, doc, deleteDoc, query, orderBy } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Users, 
  Search,
  Trash2,
  ArrowLeft,
  Loader2,
  Phone,
  Mail,
  Calendar
} from "lucide-react"
import Link from "next/link"
import type { Patient } from "@/lib/firebase/types"

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    loadPatients()
  }, [])

  const loadPatients = async () => {
    try {
      const db = getFirebaseDb()
      const patientsSnap = await getDocs(query(collection(db, COLLECTIONS.PATIENTS), orderBy("createdAt", "desc")))
      setPatients(patientsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Patient)))
    } catch (error) {
      console.error("Error loading patients:", error)
    } finally {
      setLoading(false)
    }
  }

  const deletePatient = async (id: string) => {
    if (!confirm("Etes-vous sur de vouloir supprimer ce patient? Cette action est irreversible.")) return
    
    setActionLoading(id)
    try {
      const db = getFirebaseDb()
      await deleteDoc(doc(db, COLLECTIONS.PATIENTS, id))
      setPatients(patients.filter(p => p.id !== id))
    } catch (error) {
      console.error("Error deleting patient:", error)
    } finally {
      setActionLoading(null)
    }
  }

  const filteredPatients = patients.filter(patient => {
    const searchLower = searchQuery.toLowerCase()
    return (
      patient.firstName?.toLowerCase().includes(searchLower) ||
      patient.lastName?.toLowerCase().includes(searchLower) ||
      patient.email?.toLowerCase().includes(searchLower) ||
      patient.phone?.toLowerCase().includes(searchLower)
    )
  })

  const calculateAge = (dateOfBirth?: string) => {
    if (!dateOfBirth) return null
    const birth = new Date(dateOfBirth)
    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    return age
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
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
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">Gestion des patients</h1>
              <p className="text-sm text-muted-foreground">{patients.length} patients inscrits</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4 max-w-4xl mx-auto">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, email, telephone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Patients List */}
        {filteredPatients.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">Aucun patient trouve</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredPatients.map((patient) => {
              const age = calculateAge(patient.dateOfBirth)
              
              return (
                <Card key={patient.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                          {patient.firstName?.[0]}{patient.lastName?.[0]}
                        </div>
                        <div>
                          <h3 className="font-semibold">
                            {patient.firstName} {patient.lastName}
                          </h3>
                          
                          <div className="flex flex-wrap items-center gap-4 mt-1 text-sm text-muted-foreground">
                            {age && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {age} ans
                              </span>
                            )}
                            {patient.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {patient.phone}
                              </span>
                            )}
                          </div>
                          
                          {patient.email && (
                            <p className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                              <Mail className="h-3 w-3" />
                              {patient.email}
                            </p>
                          )}
                          
                          {(patient.allergies?.length > 0 || patient.chronicConditions?.length > 0) && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {patient.allergies?.slice(0, 2).map((allergy, i) => (
                                <span key={i} className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700">
                                  {allergy}
                                </span>
                              ))}
                              {patient.chronicConditions?.slice(0, 2).map((condition, i) => (
                                <span key={i} className="px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-700">
                                  {condition}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deletePatient(patient.id)}
                        disabled={actionLoading === patient.id}
                        className="text-destructive hover:text-destructive"
                        title="Supprimer"
                      >
                        {actionLoading === patient.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
