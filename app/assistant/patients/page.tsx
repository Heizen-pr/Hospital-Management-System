"use client"

import { Users, Phone, Mail, X, Trash2, Loader2 } from "lucide-react"
import { useState } from "react"
import { SearchBar } from "@/components/shared/search-bar"
import { Spinner } from "@/components/ui/spinner"
import { usePatients, useDeletePatient } from "@/lib/firebase/hooks"
import type { Patient } from "@/lib/data/patients"

export default function AssistantPatientsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)

  const { data: patients, loading, error, refresh } = usePatients(searchQuery.length >= 2 ? searchQuery : undefined)
  const { remove: deletePatient, loading: deleting } = useDeletePatient()

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Registre patients</h1>
        <p className="text-muted-foreground">
          {patients.length} patients — registre central de l&apos;etablissement (suppression reservee au secretariat)
        </p>
      </div>

      {/* Search */}
      <SearchBar
        placeholder="Rechercher un patient..."
        value={searchQuery}
        onChange={setSearchQuery}
      />

      {/* Patients List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="h-8 w-8" />
        </div>
      ) : error ? (
        <div className="text-center py-12 text-destructive">
          {error}
        </div>
      ) : patients.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>Aucun patient trouve</p>
        </div>
      ) : (
        <div className="space-y-3">
          {patients.map((patient) => (
            <div
              key={patient.id}
              onClick={() => setSelectedPatient(patient)}
              className="p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                    {patient.firstName[0]}{patient.lastName[0]}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">
                      {patient.firstName} {patient.lastName}
                    </p>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />
                        {patient.phone}
                      </span>
                      <span className="flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5" />
                        {patient.email}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Patient Details Modal */}
      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card rounded-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xl">
                    {selectedPatient.firstName[0]}{selectedPatient.lastName[0]}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-foreground">
                      {selectedPatient.firstName} {selectedPatient.lastName}
                    </h3>
                    <p className="text-muted-foreground">
                      Ne(e) le {formatDate(selectedPatient.dateOfBirth)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="p-2 rounded-full hover:bg-muted transition-colors"
                >
                  <X className="h-5 w-5 text-muted-foreground" />
                </button>
              </div>

              {/* Contact Info */}
              <div className="space-y-3 p-4 bg-muted rounded-xl">
                <h4 className="font-medium text-foreground">Coordonnees</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">{selectedPatient.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span className="text-foreground">{selectedPatient.email}</span>
                  </div>
                  <div className="text-muted-foreground">
                    {selectedPatient.address}, {selectedPatient.postalCode} {selectedPatient.city}
                  </div>
                </div>
              </div>

              {/* Medical Info */}
              <div className="space-y-3 p-4 bg-muted rounded-xl">
                <h4 className="font-medium text-foreground">Informations medicales</h4>
                <div className="space-y-2 text-sm">
                  {selectedPatient.bloodType && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Groupe sanguin</span>
                      <span className="font-medium text-foreground">{selectedPatient.bloodType}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-muted-foreground">Allergies</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedPatient.allergies.length > 0 ? (
                        selectedPatient.allergies.map((allergy) => (
                          <span key={allergy} className="px-2 py-1 rounded-full bg-destructive/10 text-destructive text-xs">
                            {allergy}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground text-xs">Aucune allergie connue</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Pathologies chroniques</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {selectedPatient.chronicConditions.length > 0 ? (
                        selectedPatient.chronicConditions.map((condition) => (
                          <span key={condition} className="px-2 py-1 rounded-full bg-warning/10 text-warning text-xs">
                            {condition}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground text-xs">Aucune pathologie chronique</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="space-y-3 p-4 bg-muted rounded-xl">
                <h4 className="font-medium text-foreground">Contact d&apos;urgence</h4>
                <div className="text-sm">
                  <p className="text-foreground">{selectedPatient.emergencyContact.name}</p>
                  <p className="text-muted-foreground">{selectedPatient.emergencyContact.relationship}</p>
                  <p className="text-muted-foreground">{selectedPatient.emergencyContact.phone}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3">
                <div className="flex gap-3">
                  <a
                    href={`tel:${selectedPatient.phone.replace(/\s/g, "")}`}
                    className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                  >
                    <Phone className="h-5 w-5" />
                    Appeler
                  </a>
                  <button
                    type="button"
                    onClick={() => setSelectedPatient(null)}
                    className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
                  >
                    Fermer
                  </button>
                </div>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Supprimer definitivement ${selectedPatient.firstName} ${selectedPatient.lastName} du registre ? Cette action est irreversible.`
                      )
                    ) {
                      return
                    }
                    const ok = await deletePatient(selectedPatient.id)
                    if (ok) {
                      setSelectedPatient(null)
                      await refresh()
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-destructive text-destructive font-medium hover:bg-destructive/10 transition-colors disabled:opacity-50"
                >
                  {deleting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Trash2 className="h-5 w-5" />}
                  Supprimer du registre
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
