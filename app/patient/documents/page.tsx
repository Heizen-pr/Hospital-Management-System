"use client"

import { FileText, Download, Eye, ChevronRight, Image as ImageIcon, X } from "lucide-react"
import { useState } from "react"
import { Header } from "@/components/shared/header"
import { SearchBar } from "@/components/shared/search-bar"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { usePatientDocuments } from "@/lib/firebase/hooks"
import type { MedicalDocument, DocumentType } from "@/lib/data/documents"

type DocumentCategory = "all" | "prescription" | "lab-results" | "imaging" | "other"

const categories = [
  { id: "all", label: "Tous" },
  { id: "prescription", label: "Ordonnances" },
  { id: "lab-results", label: "Analyses" },
  { id: "imaging", label: "Imagerie" },
  { id: "other", label: "Autres" },
]

// ── PDF generation (no external library required) ──────────────────────────
function generateDocumentPDF(doc: MedicalDocument) {
  // Build an HTML page and print it to PDF using the browser's print dialog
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
  const content = (doc as MedicalDocument & { description?: string }).description ?? doc.content ?? "(Aucun contenu)"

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
    .footer { margin-top: 48px; border-top: 1px solid #e5e7eb; padding-top: 16px; display: flex; justify-content: space-between; font-size: 12px; color: #9ca3af; }
    .signature-box { margin-top: 48px; text-align: right; }
    .signature-line { display: inline-block; border-top: 1px solid #374151; width: 200px; padding-top: 6px; font-size: 12px; color: #6b7280; }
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
  if (!win) {
    alert("Veuillez autoriser les popups pour télécharger le document.")
    return
  }
  win.document.write(html)
  win.document.close()
  win.focus()
  // Give the browser time to render before printing
  setTimeout(() => {
    win.print()
    // Don't auto-close — user may want to save as PDF
  }, 500)
}

export default function DocumentsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState<DocumentCategory>("all")
  const [selectedDoc, setSelectedDoc] = useState<MedicalDocument | null>(null)
  const [viewMode, setViewMode] = useState(false)
  
  const { patientData } = useAuth()
  const { documents, loading, error } = usePatientDocuments(patientData?.id)

  const mapCategoryToType = (category: DocumentCategory): DocumentType[] => {
    switch (category) {
      case "prescription": return ["prescription"]
      case "lab-results": return ["lab-results"]
      case "imaging": return ["imaging"]
      case "other": return ["certificate", "report", "letter", "other"]
      default: return []
    }
  }

  const filteredDocuments = documents.filter(
    (doc) =>
      (activeCategory === "all" || mapCategoryToType(activeCategory).includes(doc.type)) &&
      (doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.doctorName?.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const getCategoryColor = (type: DocumentType) => {
    switch (type) {
      case "prescription": return "bg-primary/10 text-primary"
      case "lab-results": return "bg-accent/10 text-accent"
      case "imaging": return "bg-warning/10 text-warning"
      default: return "bg-muted text-muted-foreground"
    }
  }

  const isImageType = (type: DocumentType) => type === "imaging"

  return (
    <div className="min-h-screen bg-background">
      <Header title="Mes documents" />

      <main className="p-4 space-y-4">
        <SearchBar
          placeholder="Rechercher un document..."
          value={searchQuery}
          onChange={setSearchQuery}
        />

        {/* Category Filter */}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id as DocumentCategory)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Documents List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner className="h-8 w-8" />
            </div>
          ) : error ? (
            <div className="text-center py-12 text-destructive">{error}</div>
          ) : filteredDocuments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">Aucun document trouve</div>
          ) : (
            filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors cursor-pointer"
                onClick={() => { setSelectedDoc(doc); setViewMode(false) }}
              >
                <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center", getCategoryColor(doc.type))}>
                  {isImageType(doc.type) ? <ImageIcon className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{doc.title}</p>
                  <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                    <span>{doc.doctorName || "Laboratoire"}</span>
                    <span>•</span>
                    <span>{doc.date}</span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </div>
            ))
          )}
        </div>
      </main>

      {/* Document Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-lg bg-card rounded-t-2xl overflow-hidden animate-in slide-in-from-bottom max-h-[90vh] flex flex-col">
            <div className="p-6 space-y-4 overflow-y-auto">
              {/* Header */}
              <div className="flex items-start gap-4">
                <div className={cn("h-16 w-16 rounded-xl flex items-center justify-center shrink-0", getCategoryColor(selectedDoc.type))}>
                  {isImageType(selectedDoc.type) ? <ImageIcon className="h-8 w-8" /> : <FileText className="h-8 w-8" />}
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-foreground">{selectedDoc.title}</h3>
                  <p className="text-muted-foreground">{selectedDoc.doctorName || "Laboratoire"}</p>
                  <p className="text-sm text-muted-foreground mt-1">{selectedDoc.date}</p>
                </div>
                <button onClick={() => setSelectedDoc(null)} className="p-1 rounded-lg hover:bg-muted">
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              {/* Content preview when in view mode */}
              {viewMode && (
                <div className="p-4 rounded-xl bg-muted/50 border border-border">
                  <p className="text-sm font-medium text-muted-foreground mb-2">Contenu du document :</p>
                  <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                    {(selectedDoc as MedicalDocument & { description?: string }).description
                      ?? selectedDoc.content
                      ?? "(Aucun contenu disponible)"}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => setViewMode(!viewMode)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                >
                  <Eye className="h-5 w-5" />
                  {viewMode ? "Masquer" : "Visualiser"}
                </button>
                <button
                  onClick={() => generateDocumentPDF(selectedDoc)}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-secondary text-secondary-foreground font-medium hover:bg-secondary/80 transition-colors"
                >
                  <Download className="h-5 w-5" />
                  Télécharger PDF
                </button>
              </div>

              <button
                onClick={() => setSelectedDoc(null)}
                className="w-full py-3 rounded-xl bg-muted text-muted-foreground font-medium hover:bg-muted/80 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
