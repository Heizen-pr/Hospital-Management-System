"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, FileText, User, Calendar, Loader2 } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { usePatients, useCreateDocument } from "@/lib/firebase/hooks"
import { useAuth } from "@/lib/firebase/auth-context"
import type { Patient } from "@/lib/firebase/types"

type DocumentType = "prescription" | "certificate" | "report" | "letter"

const documentTypes = [
  { id: "prescription", label: "Ordonnance", description: "Prescription medicamenteuse" },
  { id: "certificate", label: "Certificat", description: "Certificat medical ou d'aptitude" },
  { id: "report", label: "Compte-rendu", description: "Compte-rendu de consultation" },
  { id: "letter", label: "Lettre", description: "Lettre au specialiste ou confrere" },
]

export default function NewDocumentPage() {
  const router = useRouter()
  const { profile } = useAuth()
  const { data: patients, loading: patientsLoading } = usePatients()
  const { create: createDocument, loading: creating } = useCreateDocument()
  
  const [formData, setFormData] = useState({
    patientId: "",
    type: "" as DocumentType | "",
    title: "",
    content: "",
  })

  const selectedPatient = patients?.find((p: Patient) => p.id === formData.patientId)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!profile?.profileId || !formData.patientId || !formData.type) return

    const docId = await createDocument({
      patientId: formData.patientId,
      doctorId: profile.profileId,
      type: formData.type as DocumentType,
      title: formData.title,
      description: formData.content,
      date: new Date().toISOString().split("T")[0],
    })

    if (docId) {
      router.push("/doctor/documents")
    }
  }

  const generateTitle = (type: DocumentType, patient: Patient) => {
    const typeLabels: Record<DocumentType, string> = {
      prescription: "Ordonnance",
      certificate: "Certificat medical",
      report: "Compte-rendu consultation",
      letter: "Lettre au specialiste",
    }
    return `${typeLabels[type]} - ${patient.firstName} ${patient.lastName}`
  }

  if (patientsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/doctor/documents"
          className="p-2 rounded-lg hover:bg-muted transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Nouveau document</h1>
          <p className="text-muted-foreground">Creer un document medical</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        {/* Patient Selection */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <User className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Patient</h2>
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">
              Selectionner un patient
            </label>
            <select
              value={formData.patientId}
              onChange={(e) => {
                const patientId = e.target.value
                const patient = patients?.find((p: Patient) => p.id === patientId)
                setFormData(prev => ({
                  ...prev,
                  patientId,
                  title: prev.type && patient ? generateTitle(prev.type as DocumentType, patient) : prev.title
                }))
              }}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            >
              <option value="">Choisir un patient...</option>
              {patients?.map((patient: Patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.firstName} {patient.lastName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Document Type */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <FileText className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Type de document</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {documentTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => {
                  const docType = type.id as DocumentType
                  setFormData(prev => ({
                    ...prev,
                    type: docType,
                    title: selectedPatient ? generateTitle(docType, selectedPatient) : prev.title
                  }))
                }}
                className={cn(
                  "p-4 rounded-xl border text-left transition-colors",
                  formData.type === type.id
                    ? "bg-primary/10 border-primary"
                    : "bg-card border-border hover:border-primary/20"
                )}
              >
                <p className="font-medium text-foreground">{type.label}</p>
                <p className="text-sm text-muted-foreground">{type.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Document Details */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Contenu</h2>
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">Titre du document</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Titre du document..."
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">Contenu</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              placeholder={
                formData.type === "prescription" 
                  ? "Medicament 1 - Posologie...\nMedicament 2 - Posologie..."
                  : formData.type === "certificate"
                  ? "Je soussigne certifie avoir examine..."
                  : formData.type === "report"
                  ? "Motif de consultation:\n\nExamen clinique:\n\nConclusion:"
                  : "Cher confrere,\n\nJe vous adresse ce patient pour..."
              }
              rows={10}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none font-mono text-sm"
              required
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <Link
            href="/doctor/documents"
            className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium text-center hover:bg-muted/80 transition-colors"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={creating || !formData.patientId || !formData.type || !formData.title}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creation...
              </>
            ) : (
              "Creer et signer"
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
