"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/firebase/auth-context"
import { useRouter } from "next/navigation"
import { collection, getDocs, query, orderBy, limit, where } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { 
  Users, 
  Stethoscope, 
  Calendar, 
  FileText, 
  TrendingUp,
  Settings,
  UserPlus,
  UserCog,
  Loader2,
  ShieldCheck,
  AlertTriangle
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

interface Stats {
  totalPatients: number
  totalDoctors: number
  totalAppointments: number
  totalDocuments: number
  todayAppointments: number
  pendingAppointments: number
}

export default function AdminDashboardPage() {
  const { profile, loading: authLoading } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<Stats>({
    totalPatients: 0,
    totalDoctors: 0,
    totalAppointments: 0,
    totalDocuments: 0,
    todayAppointments: 0,
    pendingAppointments: 0,
  })
  const [loading, setLoading] = useState(true)
  const [recentUsers, setRecentUsers] = useState<Array<{ id: string; email: string; role: string; createdAt: string }>>([])

  // Redirect if not admin
  useEffect(() => {
    if (!authLoading && (!profile || profile.role !== "admin")) {
      router.push("/admin/login")
    }
  }, [profile, authLoading, router])

  useEffect(() => {
    if (!profile || profile.role !== "admin") return
    
    const loadStats = async () => {
      try {
        const db = getFirebaseDb()
        const today = new Date().toISOString().split("T")[0]

        // Get counts (simplified - in production use aggregation)
        const [patientsSnap, doctorsSnap, appointmentsSnap, documentsSnap, todayApptsSnap, usersSnap] = await Promise.all([
          getDocs(collection(db, COLLECTIONS.PATIENTS)),
          getDocs(collection(db, COLLECTIONS.DOCTORS)),
          getDocs(collection(db, COLLECTIONS.APPOINTMENTS)),
          getDocs(collection(db, COLLECTIONS.DOCUMENTS)),
          getDocs(query(collection(db, COLLECTIONS.APPOINTMENTS), where("date", "==", today))),
          getDocs(query(collection(db, COLLECTIONS.USERS), orderBy("createdAt", "desc"), limit(5))),
        ])

        setStats({
          totalPatients: patientsSnap.size,
          totalDoctors: doctorsSnap.size,
          totalAppointments: appointmentsSnap.size,
          totalDocuments: documentsSnap.size,
          todayAppointments: todayApptsSnap.size,
          pendingAppointments: appointmentsSnap.docs.filter(d => d.data().status === "scheduled").length,
        })

        setRecentUsers(usersSnap.docs.map(d => ({
          id: d.id,
          email: d.data().email,
          role: d.data().role,
          createdAt: d.data().createdAt,
        })))

      } catch (error) {
        console.error("Error loading stats:", error)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [profile])

  

  if (authLoading || loading || !profile || profile.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const statCards = [
    { label: "Patients", value: stats.totalPatients, icon: Users, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Medecins", value: stats.totalDoctors, icon: Stethoscope, color: "text-green-600", bg: "bg-green-100" },
    { label: "RDV Total", value: stats.totalAppointments, icon: Calendar, color: "text-purple-600", bg: "bg-purple-100" },
    { label: "Documents", value: stats.totalDocuments, icon: FileText, color: "text-orange-600", bg: "bg-orange-100" },
  ]

  const quickActions = [
    { label: "Gerer les medecins", href: "/admin/doctors", icon: Stethoscope },
    { label: "Gerer les patients", href: "/admin/patients", icon: UserPlus },
    { label: "Gerer les assistantes", href: "/admin/assistants", icon: UserCog },
    { label: "Ajouter medecin/assistant", href: "/admin/users/add", icon: Users },
    { label: "Voir les statistiques", href: "/admin/stats", icon: TrendingUp },
    { label: "Parametres", href: "/admin/settings", icon: Settings },
  ]

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Administration</h1>
              <p className="text-sm text-muted-foreground">Tableau de bord SAHTI</p>
            </div>
          </div>
          <Link href="/">
            <Button variant="outline" size="sm">Retour au site</Button>
          </Link>
        </div>
      </header>

      <main className="p-4 space-y-6 max-w-6xl mx-auto">
        {/* Warning banner */}
        <Card className="bg-warning/10 border-warning/30">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0" />
            <p className="text-sm">
              <span className="font-medium">Attention:</span> Les actions effectuees ici impactent directement la base de donnees.
            </p>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map((stat) => (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className={cn("p-2 rounded-lg", stat.bg)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Today's stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Aujourd&apos;hui</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between py-2 border-b">
                <span className="text-muted-foreground">RDV du jour</span>
                <span className="font-semibold">{stats.todayAppointments}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-muted-foreground">RDV en attente</span>
                <span className="font-semibold text-warning">{stats.pendingAppointments}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">Derniers inscrits</CardTitle>
            </CardHeader>
            <CardContent>
              {recentUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucun utilisateur recent</p>
              ) : (
                <div className="space-y-2">
                  {recentUsers.slice(0, 3).map((user) => (
                    <div key={user.id} className="flex items-center justify-between py-1 text-sm">
                      <span className="truncate">{user.email}</span>
                      <span className={cn(
                        "px-2 py-0.5 rounded-full text-xs",
                        user.role === "doctor" && "bg-green-100 text-green-700",
                        user.role === "patient" && "bg-blue-100 text-blue-700",
                        user.role === "assistant" && "bg-purple-100 text-purple-700",
                      )}>
                        {user.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Actions rapides</CardTitle>
            <CardDescription>Acces aux fonctionnalites d&apos;administration</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {quickActions.map((action) => (
                <Link key={action.href} href={action.href}>
                  <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                    <CardContent className="p-4 flex flex-col items-center justify-center text-center gap-2">
                      <action.icon className="h-8 w-8 text-primary" />
                      <span className="text-sm font-medium">{action.label}</span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
