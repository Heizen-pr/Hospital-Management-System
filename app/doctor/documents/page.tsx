"use client"

import { FileText, Plus, Download, Trash2, Eye, Calendar, User, X } from "lucide-react"
import { useState } from "react"
import Link from "next/link"
import { SearchBar } from "@/components/shared/search-bar"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { useDoctorDocuments, useSignDocument, useDeleteDocument } from "@/lib/firebase/hooks"
import type { MedicalDocument, DocumentType } from "@/lib/data/documents"

// ── PDF generation via browser print dialog ─────────────────────────────────
function generateDocumentPDF(doc: MedicalDocument & { description?: string }) {
  const typeLabels: Record<string, string> = {
    prescription: "Ordonnance",
    certificate: "Certificat médical",
    report: "Compte-rendu de consultation",
    letter: "Lettre",
    "lab-results": "Résultats d'analyses",
    imaging: "Imagerie",
    other: "Document médical",
  }
  const typeLabel = typeLabels[doc.type] ?? "Document médical"
  const content = doc.description ?? doc.content ?? "(Aucun contenu)"

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>${doc.title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; font-size: 14px; color: #1f2937; background: #fff; padding: 40px; }
    .header { border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 28px; display: flex; justify-content: space-between; align-items: flex-start; }
    .clinic-name { font-size: 22px; font-weight: 700; color: #1e3a5f; }
    .doc-type { font-size: 13px; color: #6b7280; margin-top: 4px; }
    .meta { text-align: right; font-size: 13px; color: #6b7280; line-height: 1.7; }
    .meta strong { color: #1f2937; }
    .title { font-size: 18px; font-weight: 700; color: #1e3a5f; margin-bottom: 20px; border-left: 4px solid #2563eb; padding-left: 12px; }
    .content { line-height: 1.9; white-space: pre-wrap; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 20px; min-height: 180px; }
    .signature-box { margin-top: 48px; text-align: right; }
    .signature-line { display: inline-block; border-top: 1px solid #374151; width: 200px; padding-top: 6px; font-size: 12px; color: #6b7280; }
    .footer { margin-top: 32px; border-top: 1px solid #e5e7eb; padding-top: 16px; display: flex; justify-content: space-between; font-size: 12px; color: #9ca3af; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="clinic-name">SAHTI — Plateforme Médicale</div>
      <div class="doc-type">${typeLabel}</div>
    </div>
    <div class="meta">
      <div><strong>Date :</strong> ${doc.date}</div>
      <div><strong>Médecin :</strong> ${doc.doctorName ?? "N/A"}</div>
      <div><strong>Patient :</strong> ${doc.patientName ?? "N/A"}</div>
      ${doc.signed ? '<div style="color:#16a34a;font-weight:600;">✓ Signé électroniquement</div>' : ""}
    </div>
  </div>
  <div class="title">${doc.title}</div>
  <div class="content">${content}</div>
  <div class="signature-box">
    <div class="signature-line">Signature du médecin</div>
  </div>
  <div class="footer">
    <span>Ref : ${doc.id}</span>
    <span>Généré le ${new Date().toLocaleDateString("fr-FR")}</span>
  </div>
</body>
</html>`

  const win = window.open("", "_blank", "width=800,height=900")
  if (!win) { alert("Autorisez les popups pour télécharger."); return }
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 500)
}

const documentTypes = [
  { id: "all", label: "Tous" },
  { id: "prescription", label: "Ordonnances" },
  { id: "certificate", label: "Certificats" },
  { id: "report", label: "Compte-rendus" },
  { id: "letter", label: "Lettres" },
]

export default function DoctorDocumentsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeFilter, setActiveFilter] = useState("all")
  const [selectedDocument, setSelectedDocument] = useState<MedicalDocument | null>(null)

  const { doctorData } = useAuth()
  const { documents, loading, error, refresh } = useDoctorDocuments(doctorData?.id)
  const { sign: signDocument, loading: signing } = useSignDocument()
  const { deleteDoc, loading: deleting } = useDeleteDocument()

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.patientName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = activeFilter === "all" || doc.type === activeFilter
    return matchesSearch && matchesFilter
  })

  const handleSign = async (id: string) => {
    const success = await signDocument(id)
    if (success) {
      refresh()
    }
  }

  const handleDelete = async (id: string) => {
    const success = await deleteDoc(id)
    if (success) {
      refresh()
      setSelectedDocument(null)
    }
  }

  const getTypeColor = (type: DocumentType) => {
    switch (type) {
      case "prescription":
        return "bg-primary/10 text-primary"
      case "certificate":
        return "bg-success/10 text-success"
      case "report":
        return "bg-accent/10 text-accent"
      case "letter":
        return "bg-warning/10 text-warning"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const getTypeLabel = (type: DocumentType) => {
    switch (type) {
      case "prescription":
        return "Ordonnance"
      case "certificate":
        return "Certificat"
      case "report":
        return "Compte-rendu"
      case "letter":
        return "Lettre"
      case "lab-results":
        return "Resultats"
      case "imaging":
        return "Imagerie"
      default:
        return "Autre"
    }
  }

  const unsignedCount = documents.filter(d => !d.signed).length

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Documents</h1>
          <p className="text-muted-foreground">
            {documents.length} documents
            {unsignedCount > 0 && (
              <span className="ml-2 text-warning">({unsignedCount} a signer)</span>
            )}
          </p>
        </div>
        <Link
          href="/doctor/documents/new"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-5 w-5" />
          Nouveau document
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <SearchBar
          placeholder="Rechercher un document..."
          value={searchQuery}
          onChange={setSearchQuery}
        />

        <div className="flex gap-2 overflow-x-auto pb-2">
          {documentTypes.map((type) => (
            <button
              key={type.id}
              onClick={() => setActiveFilter(type.id)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap",
                activeFilter === type.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Documents List */}
      <div className="space-y-3">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner className="h-8 w-8" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-destructive">
            {error}
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Aucun document trouve</p>
          </div>
        ) : (
          filteredDocuments.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-primary/10">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-foreground">{doc.title}</p>
                      {!doc.signed && (
                        <span className="px-2 py-0.5 rounded-full bg-warning/10 text-warning text-xs font-medium">
                          A signer
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        <span>{doc.patientName}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{doc.date}</span>
                      </div>
                    </div>
                    <div className="mt-2">
                      <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getTypeColor(doc.type))}>
                        {getTypeLabel(doc.type)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {!doc.signed && (
                    <button
                      onClick={() => handleSign(doc.id)}
                      disabled={signing}
                      className="px-3 py-1.5 rounded-lg bg-warning text-warning-foreground text-sm font-medium hover:bg-warning/90 transition-colors disabled:opacity-50"
                    >
                      Signer
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedDocument(doc)}
                    className="p-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                    title="Voir"
                  >
                    <Eye className="h-4 w-4 text-foreground" />
                  </button>
                  <button className="p-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors" title="Telecharger"
                    onClick={() => generateDocumentPDF(doc)}>
                    <Download className="h-4 w-4 text-foreground" />
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    disabled={deleting}
                    className="p-2 rounded-lg bg-muted hover:bg-destructive/10 text-foreground hover:text-destructive transition-colors disabled:opacity-50"
                    title="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Document Preview Modal */}
      {selectedDocument && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-card rounded-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-foreground">{selectedDocument.title}</h3>
                  <p className="text-muted-foreground">{selectedDocument.patientName} - {selectedDocument.date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={cn("px-3 py-1 rounded-full text-sm font-medium", getTypeColor(selectedDocument.type))}>
                    {getTypeLabel(selectedDocument.type)}
                  </span>
                  <button
                    onClick={() => setSelectedDocument(null)}
                    className="p-2 rounded-full hover:bg-muted transition-colors"
                  >
                    <X className="h-5 w-5 text-muted-foreground" />
                  </button>
                </div>
              </div>

              {/* Document content preview */}
              <div className="bg-muted rounded-xl p-6">
                <p className="text-sm font-medium text-muted-foreground mb-3">Contenu :</p>
                <p className="text-foreground whitespace-pre-wrap leading-relaxed text-sm">
                  {(selectedDocument as MedicalDocument & { description?: string }).description
                    ?? selectedDocument.content
                    ?? "(Aucun contenu)"}
                </p>
                <div className="mt-4 pt-4 border-t border-border text-sm text-muted-foreground">
                  <p>Patient : {selectedDocument.patientName}</p>
                  <p>Date : {selectedDocument.date}</p>
                  {selectedDocument.signed ? (
                    <p className="text-success mt-2">✓ Document signé électroniquement</p>
                  ) : (
                    <p className="text-warning mt-2">⚠ En attente de signature</p>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => generateDocumentPDF(selectedDocument)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
                  <Download className="h-5 w-5" />
                  Télécharger PDF
                </button>
                {!selectedDocument.signed && (
                  <button
                    onClick={async () => {
                      await handleSign(selectedDocument.id)
                      setSelectedDocument({ ...selectedDocument, signed: true })
                    }}
                    disabled={signing}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-warning text-warning-foreground font-medium hover:bg-warning/90 transition-colors disabled:opacity-50"
                  >
                    Signer
                  </button>
                )}
                <button
                  onClick={() => setSelectedDocument(null)}
                  className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
