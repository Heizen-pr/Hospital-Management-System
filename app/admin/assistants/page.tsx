"use client"

import { useState, useEffect } from "react"
import { collection, getDocs, doc, deleteDoc } from "firebase/firestore"
import { getFirebaseDb } from "@/lib/firebase/config"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  UserCog,
  Search,
  Trash2,
  ArrowLeft,
  Loader2,
  Phone,
  Mail,
  Stethoscope,
} from "lucide-react"
import Link from "next/link"

interface AssistantDoc {
  id: string
  userId?: string
  firstName?: string
  lastName?: string
  email?: string
  phone?: string
  assignedDoctors?: string[]
  createdAt?: unknown
}

export default function AdminAssistantsPage() {
  const [assistants, setAssistants] = useState<AssistantDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  useEffect(() => {
    loadAssistants()
  }, [])

  const loadAssistants = async () => {
    setLoadError(null)
    try {
      const db = getFirebaseDb()
      const snap = await getDocs(collection(db, COLLECTIONS.ASSISTANTS))
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as AssistantDoc))
      list.sort((a, b) => {
        const toStr = (v: unknown) =>
          !v ? "" : typeof v === "string" ? v : typeof (v as {toDate?:()=>Date}).toDate === "function" ? (v as {toDate:()=>Date}).toDate().toISOString() : String(v)
        return toStr(b.createdAt).localeCompare(toStr(a.createdAt))
      })
      setAssistants(list)
    } catch (error) {
      console.error("Error loading assistants:", error)
      setLoadError(
        error instanceof Error ? error.message : "Erreur de chargement des assistantes"
      )
    } finally {
      setLoading(false)
    }
  }

  const deleteAssistant = async (id: string) => {
    if (!confirm("Etes-vous sur de vouloir supprimer cette assistante? Cette action est irreversible.")) return

    setActionLoading(id)
    try {
      const db = getFirebaseDb()
      const assistant = assistants.find(a => a.id === id)
      const uid = assistant?.userId ?? null

      if (uid) {
        const res = await fetch("/api/admin/delete-user", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid }),
        })
        if (!res.ok) {
          const data = await res.json().catch(() => ({}))
          throw new Error(data.error || "Erreur lors de la suppression")
        }
      } else {
        await deleteDoc(doc(db, COLLECTIONS.ASSISTANTS, id))
      }

      setAssistants(prev => prev.filter(a => a.id !== id))
    } catch (error) {
      console.error("Error deleting assistant:", error)
      alert("Erreur: " + (error instanceof Error ? error.message : "Erreur inconnue"))
    } finally {
      setActionLoading(null)
    }
  }

  const filtered = assistants.filter(a => {
    const s = searchQuery.toLowerCase()
    return (
      a.firstName?.toLowerCase().includes(s) ||
      a.lastName?.toLowerCase().includes(s) ||
      a.email?.toLowerCase().includes(s) ||
      a.phone?.toLowerCase().includes(s)
    )
  })

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-10 bg-background border-b border-border">
          <div className="flex items-center gap-3 p-4">
            <Link href="/admin" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-6 w-6" />
            </Link>
            <h1 className="text-xl font-bold">Gestion des assistantes</h1>
          </div>
        </header>
        <div className="p-8 text-center">
          <p className="text-destructive font-medium mb-2">Erreur de chargement</p>
          <p className="text-sm text-muted-foreground mb-4">{loadError}</p>
          <button
            onClick={loadAssistants}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            Reessayer
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background border-b border-border">
        <div className="flex items-center gap-3 p-4">
          <Link href="/admin" className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">Gestion des assistantes</h1>
            <p className="text-sm text-muted-foreground">{assistants.length} assistante(s) inscrite(s)</p>
          </div>
        </div>
      </header>

      <main className="p-4 space-y-4 max-w-4xl mx-auto">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, email, telephone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {filtered.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <UserCog className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">Aucune assistante trouvee</p>
              <Link
                href="/admin/users/add"
                className="mt-4 inline-block px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
              >
                Ajouter une assistante
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((assistant) => (
              <Card key={assistant.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center text-purple-600 font-semibold text-lg">
                        {assistant.firstName?.[0]}{assistant.lastName?.[0]}
                      </div>
                      <div>
                        <h3 className="font-semibold">
                          {assistant.firstName} {assistant.lastName}
                        </h3>
                        <div className="flex flex-wrap items-center gap-4 mt-1 text-sm text-muted-foreground">
                          {assistant.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {assistant.phone}
                            </span>
                          )}
                          {(assistant.assignedDoctors?.length ?? 0) > 0 && (
                            <span className="flex items-center gap-1">
                              <Stethoscope className="h-3 w-3" />
                              {assistant.assignedDoctors!.length} medecin(s) assigne(s)
                            </span>
                          )}
                        </div>
                        {assistant.email && (
                          <p className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                            <Mail className="h-3 w-3" />
                            {assistant.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteAssistant(assistant.id)}
                      disabled={actionLoading === assistant.id}
                      className="text-destructive hover:text-destructive"
                      title="Supprimer"
                    >
                      {actionLoading === assistant.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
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
