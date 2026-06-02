"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, query, where } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  ArrowLeft,
  Loader2,
  Users,
  Stethoscope,
  Calendar,
  FileText,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  Video
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface DetailedStats {
  patients: {
    total: number
    thisMonth: number
    withFamilyMembers: number
  }
  doctors: {
    total: number
    activeAccepting: number
    bySpecialty: Record<string, number>
    byWilaya: Record<string, number>
  }
  appointments: {
    total: number
    completed: number
    cancelled: number
    scheduled: number
    teleconsultation: number
    inPerson: number
  }
  documents: {
    total: number
    signed: number
    unsigned: number
    byType: Record<string, number>
  }
}

export default function AdminStatsPage() {
  const [stats, setStats] = useState<DetailedStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDetailedStats()
  }, [])

  const loadDetailedStats = async () => {
    try {
      const db = getFirebaseDb()
      const thisMonth = new Date()
      thisMonth.setDate(1)
      const thisMonthStr = thisMonth.toISOString()

      const [patientsSnap, doctorsSnap, appointmentsSnap, documentsSnap] = await Promise.all([
        getDocs(collection(db, COLLECTIONS.PATIENTS)),
        getDocs(collection(db, COLLECTIONS.DOCTORS)),
        getDocs(collection(db, COLLECTIONS.APPOINTMENTS)),
        getDocs(collection(db, COLLECTIONS.DOCUMENTS)),
      ])

      // Process patients
      const patients = patientsSnap.docs.map(d => d.data())
      const patientsThisMonth = patients.filter(p => p.createdAt >= thisMonthStr).length
      const withFamilyMembers = patients.filter(p => p.familyMembers?.length > 0).length

      // Process doctors
      const doctors = doctorsSnap.docs.map(d => d.data())
      const activeAccepting = doctors.filter(d => d.acceptsNewPatients).length
      const bySpecialty: Record<string, number> = {}
      const byWilaya: Record<string, number> = {}
      doctors.forEach(d => {
        if (d.specialty) bySpecialty[d.specialty] = (bySpecialty[d.specialty] || 0) + 1
        if (d.wilaya) byWilaya[d.wilaya] = (byWilaya[d.wilaya] || 0) + 1
      })

      // Process appointments
      const appointments = appointmentsSnap.docs.map(d => d.data())
      const appointmentStats = {
        total: appointments.length,
        completed: appointments.filter(a => a.status === "completed").length,
        cancelled: appointments.filter(a => a.status === "cancelled").length,
        scheduled: appointments.filter(a => a.status === "scheduled" || a.status === "confirmed").length,
        teleconsultation: appointments.filter(a => a.type === "teleconsultation").length,
        inPerson: appointments.filter(a => a.type === "in-person").length,
      }

      // Process documents
      const documents = documentsSnap.docs.map(d => d.data())
      const byType: Record<string, number> = {}
      documents.forEach(d => {
        if (d.type) byType[d.type] = (byType[d.type] || 0) + 1
      })
      const documentStats = {
        total: documents.length,
        signed: documents.filter(d => d.signed).length,
        unsigned: documents.filter(d => !d.signed).length,
        byType,
      }

      setStats({
        patients: {
          total: patients.length,
          thisMonth: patientsThisMonth,
          withFamilyMembers,
        },
        doctors: {
          total: doctors.length,
          activeAccepting,
          bySpecialty,
          byWilaya,
        },
        appointments: appointmentStats,
        documents: documentStats,
      })
    } catch (error) {
      console.error("Error loading stats:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Erreur de chargement des statistiques</p>
      </div>
    )
  }

  const topSpecialties = Object.entries(stats.doctors.bySpecialty)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const topWilayas = Object.entries(stats.doctors.byWilaya)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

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
              <h1 className="text-xl font-bold">Statistiques</h1>
              <p className="text-sm text-muted-foreground">Vue d&apos;ensemble de l&apos;activite</p>
            </div>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-6 max-w-6xl mx-auto">
        {/* Patients Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-blue-50">
                <p className="text-3xl font-bold text-blue-600">{stats.patients.total}</p>
                <p className="text-sm text-muted-foreground">Total inscrits</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-green-50">
                <p className="text-3xl font-bold text-green-600">{stats.patients.thisMonth}</p>
                <p className="text-sm text-muted-foreground">Ce mois-ci</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-purple-50">
                <p className="text-3xl font-bold text-purple-600">{stats.patients.withFamilyMembers}</p>
                <p className="text-sm text-muted-foreground">Avec famille</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Doctors Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-green-600" />
              Medecins
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 rounded-lg bg-green-50">
                <p className="text-3xl font-bold text-green-600">{stats.doctors.total}</p>
                <p className="text-sm text-muted-foreground">Total medecins</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-emerald-50">
                <p className="text-3xl font-bold text-emerald-600">{stats.doctors.activeAccepting}</p>
                <p className="text-sm text-muted-foreground">Acceptent patients</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Top specialties */}
              <div>
                <h4 className="font-medium mb-2">Top specialites</h4>
                <div className="space-y-2">
                  {topSpecialties.map(([specialty, count]) => (
                    <div key={specialty} className="flex items-center justify-between text-sm">
                      <span className="truncate">{specialty}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                  ))}
                  {topSpecialties.length === 0 && (
                    <p className="text-sm text-muted-foreground">Aucune donnee</p>
                  )}
                </div>
              </div>

              {/* Top wilayas */}
              <div>
                <h4 className="font-medium mb-2">Top wilayas</h4>
                <div className="space-y-2">
                  {topWilayas.map(([wilaya, count]) => (
                    <div key={wilaya} className="flex items-center justify-between text-sm">
                      <span className="truncate">{wilaya}</span>
                      <span className="font-medium">{count}</span>
                    </div>
                  ))}
                  {topWilayas.length === 0 && (
                    <p className="text-sm text-muted-foreground">Aucune donnee</p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Appointments Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-purple-600" />
              Rendez-vous
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-purple-50">
                <p className="text-3xl font-bold text-purple-600">{stats.appointments.total}</p>
                <p className="text-sm text-muted-foreground">Total RDV</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-green-50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <p className="text-2xl font-bold text-green-600">{stats.appointments.completed}</p>
                <p className="text-sm text-muted-foreground">Termines</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-red-50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <XCircle className="h-5 w-5 text-red-600" />
                </div>
                <p className="text-2xl font-bold text-red-600">{stats.appointments.cancelled}</p>
                <p className="text-sm text-muted-foreground">Annules</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-blue-50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <p className="text-2xl font-bold text-blue-600">{stats.appointments.scheduled}</p>
                <p className="text-sm text-muted-foreground">Planifies</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-indigo-50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Video className="h-5 w-5 text-indigo-600" />
                </div>
                <p className="text-2xl font-bold text-indigo-600">{stats.appointments.teleconsultation}</p>
                <p className="text-sm text-muted-foreground">Teleconsult.</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-amber-50">
                <div className="flex items-center justify-center gap-1 mb-1">
                  <Users className="h-5 w-5 text-amber-600" />
                </div>
                <p className="text-2xl font-bold text-amber-600">{stats.appointments.inPerson}</p>
                <p className="text-sm text-muted-foreground">En cabinet</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Documents Stats */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-orange-600" />
              Documents medicaux
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="text-center p-4 rounded-lg bg-orange-50">
                <p className="text-3xl font-bold text-orange-600">{stats.documents.total}</p>
                <p className="text-sm text-muted-foreground">Total</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-green-50">
                <p className="text-3xl font-bold text-green-600">{stats.documents.signed}</p>
                <p className="text-sm text-muted-foreground">Signes</p>
              </div>
              <div className="text-center p-4 rounded-lg bg-yellow-50">
                <p className="text-3xl font-bold text-yellow-600">{stats.documents.unsigned}</p>
                <p className="text-sm text-muted-foreground">Non signes</p>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Par type</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(stats.documents.byType).map(([type, count]) => (
                  <span key={type} className="px-3 py-1 rounded-full text-sm bg-muted">
                    {type}: <strong>{count}</strong>
                  </span>
                ))}
                {Object.keys(stats.documents.byType).length === 0 && (
                  <p className="text-sm text-muted-foreground">Aucun document</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
