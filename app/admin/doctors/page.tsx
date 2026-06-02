"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Stethoscope, 
  Search,
  Trash2,
  Ban,
  CheckCircle,
  ArrowLeft,
  Loader2,
  MapPin,
  Star,
  Phone,
  Mail,
  Edit2
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { Doctor } from "@/lib/firebase/types"

export default function AdminDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    loadDoctors()
  }, [])

  const loadDoctors = async () => {
    try {
      const db = getFirebaseDb()
      const doctorsSnap = await getDocs(query(collection(db, COLLECTIONS.DOCTORS), orderBy("createdAt", "desc")))
      setDoctors(doctorsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Doctor)))
    } catch (error) {
      console.error("Error loading doctors:", error)
    } finally {
      setLoading(false)
    }
  }

  const toggleDoctorStatus = async (id: string, currentStatus: boolean) => {
    setActionLoading(id)
    try {
      const db = getFirebaseDb()
      await updateDoc(doc(db, COLLECTIONS.DOCTORS, id), {
        acceptsNewPatients: !currentStatus,
        updatedAt: new Date().toISOString(),
      })
      setDoctors(doctors.map(d => d.id === id ? { ...d, acceptsNewPatients: !currentStatus } : d))
    } catch (error) {
      console.error("Error updating doctor:", error)
    } finally {
      setActionLoading(null)
    }
  }

  const deleteDoctor = async (id: string) => {
    if (!confirm("Etes-vous sur de vouloir supprimer ce medecin? Cette action est irreversible.")) return
    
    setActionLoading(id)
    try {
      const db = getFirebaseDb()
      await deleteDoc(doc(db, COLLECTIONS.DOCTORS, id))
      setDoctors(doctors.filter(d => d.id !== id))
    } catch (error) {
      console.error("Error deleting doctor:", error)
    } finally {
      setActionLoading(null)
    }
  }

  const filteredDoctors = doctors.filter(doctor => {
    const searchLower = searchQuery.toLowerCase()
    return (
      doctor.firstName?.toLowerCase().includes(searchLower) ||
      doctor.lastName?.toLowerCase().includes(searchLower) ||
      doctor.specialty?.toLowerCase().includes(searchLower) ||
      doctor.wilaya?.toLowerCase().includes(searchLower) ||
      doctor.email?.toLowerCase().includes(searchLower)
    )
  })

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
              <h1 className="text-xl font-bold">Gestion des medecins</h1>
              <p className="text-sm text-muted-foreground">{doctors.length} medecins inscrits</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4 max-w-4xl mx-auto">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, specialite, wilaya..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Doctors List */}
        {filteredDoctors.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Stethoscope className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">Aucun medecin trouve</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredDoctors.map((doctor) => (
              <Card key={doctor.id} className={cn(!doctor.acceptsNewPatients && "opacity-60")}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-lg">
                        {doctor.firstName?.[0]}{doctor.lastName?.[0]}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">
                            Dr. {doctor.firstName} {doctor.lastName}
                          </h3>
                          {!doctor.acceptsNewPatients && (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-warning/10 text-warning">
                              Indisponible
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-primary">{doctor.specialty}</p>
                        
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                          {doctor.wilaya && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {doctor.wilaya}
                            </span>
                          )}
                          {doctor.rating > 0 && (
                            <span className="flex items-center gap-1">
                              <Star className="h-3 w-3 fill-warning text-warning" />
                              {doctor.rating.toFixed(1)}
                            </span>
                          )}
                          {doctor.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {doctor.phone}
                            </span>
                          )}
                        </div>
                        
                        {doctor.email && (
                          <p className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                            <Mail className="h-3 w-3" />
                            {doctor.email}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => toggleDoctorStatus(doctor.id, doctor.acceptsNewPatients)}
                        disabled={actionLoading === doctor.id}
                        title={doctor.acceptsNewPatients ? "Desactiver" : "Activer"}
                      >
                        {actionLoading === doctor.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : doctor.acceptsNewPatients ? (
                          <Ban className="h-4 w-4 text-warning" />
                        ) : (
                          <CheckCircle className="h-4 w-4 text-success" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteDoctor(doctor.id)}
                        disabled={actionLoading === doctor.id}
                        className="text-destructive hover:text-destructive"
                        title="Supprimer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
