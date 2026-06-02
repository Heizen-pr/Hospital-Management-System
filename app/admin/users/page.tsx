"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Users, 
  Search,
  Trash2,
  Ban,
  CheckCircle,
  ArrowLeft,
  Loader2,
  Filter,
  Plus
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import type { UserProfile } from "@/lib/firebase/types"

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterRole, setFilterRole] = useState<string>("all")
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    loadUsers()
  }, [])

  const loadUsers = async () => {
    try {
      const db = getFirebaseDb()
      const usersSnap = await getDocs(query(collection(db, COLLECTIONS.USERS), orderBy("createdAt", "desc")))
      setUsers(usersSnap.docs.map(d => ({ ...d.data(), uid: d.id } as UserProfile)))
    } catch (error) {
      console.error("Error loading users:", error)
    } finally {
      setLoading(false)
    }
  }

  const toggleUserStatus = async (uid: string, currentStatus: boolean) => {
    setActionLoading(uid)
    try {
      const db = getFirebaseDb()
      await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
        isActive: !currentStatus,
        updatedAt: new Date().toISOString(),
      })
      setUsers(users.map(u => u.uid === uid ? { ...u, isActive: !currentStatus } : u))
    } catch (error) {
      console.error("Error updating user:", error)
    } finally {
      setActionLoading(null)
    }
  }

  const deleteUser = async (uid: string) => {
    if (!confirm("Etes-vous sur de vouloir supprimer cet utilisateur? Cette action est irreversible.")) return
    
    setActionLoading(uid)
    try {
      const db = getFirebaseDb()
      await deleteDoc(doc(db, COLLECTIONS.USERS, uid))
      setUsers(users.filter(u => u.uid !== uid))
    } catch (error) {
      console.error("Error deleting user:", error)
    } finally {
      setActionLoading(null)
    }
  }

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.lastName?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesRole = filterRole === "all" || user.role === filterRole
    return matchesSearch && matchesRole
  })

  const getRoleBadgeStyle = (role: string) => {
    switch (role) {
      case "doctor": return "bg-green-100 text-green-700"
      case "patient": return "bg-blue-100 text-blue-700"
      case "assistant": return "bg-purple-100 text-purple-700"
      default: return "bg-gray-100 text-gray-700"
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case "doctor": return "Medecin"
      case "patient": return "Patient"
      case "assistant": return "Assistant"
      default: return role
    }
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
              <h1 className="text-xl font-bold">Gestion des utilisateurs</h1>
              <p className="text-sm text-muted-foreground">{users.length} utilisateurs</p>
            </div>
          </div>
          <Link href="/admin/users/add">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Ajouter
            </Button>
          </Link>
        </div>
      </header>

      <main className="p-4 space-y-4 max-w-4xl mx-auto">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par email ou nom..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="h-10 px-3 rounded-lg border border-input bg-background"
            >
              <option value="all">Tous les roles</option>
              <option value="patient">Patients</option>
              <option value="doctor">Medecins</option>
              <option value="assistant">Assistants</option>
            </select>
          </div>
        </div>

        {/* Users List */}
        <Card>
          <CardContent className="p-0">
            {filteredUsers.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">Aucun utilisateur trouve</p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredUsers.map((user) => (
                  <div key={user.uid} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center font-semibold",
                        user.isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      )}>
                        {user.firstName?.[0] || user.email[0].toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">
                            {user.firstName && user.lastName 
                              ? `${user.firstName} ${user.lastName}`
                              : user.email}
                          </p>
                          {!user.isActive && (
                            <span className="px-2 py-0.5 rounded-full text-xs bg-destructive/10 text-destructive">
                              Desactive
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-xs font-medium",
                        getRoleBadgeStyle(user.role)
                      )}>
                        {getRoleLabel(user.role)}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => toggleUserStatus(user.uid, user.isActive)}
                          disabled={actionLoading === user.uid}
                          title={user.isActive ? "Desactiver" : "Activer"}
                        >
                          {actionLoading === user.uid ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : user.isActive ? (
                            <Ban className="h-4 w-4 text-warning" />
                          ) : (
                            <CheckCircle className="h-4 w-4 text-success" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteUser(user.uid)}
                          disabled={actionLoading === user.uid}
                          className="text-destructive hover:text-destructive"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
