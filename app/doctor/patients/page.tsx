"use client"

import { Phone, Mail, Calendar, ChevronRight, FileText, AlertTriangle, X, UserMinus } from "lucide-react"
import { useState } from "react"
import { SearchBar } from "@/components/shared/search-bar"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { useDoctorConsultedPatients, useHidePatientFromDoctor } from "@/lib/firebase/hooks"
import type { Patient } from "@/lib/data/patients"

export default function DoctorPatientsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)

  const { doctorData } = useAuth()
  const doctorId = doctorData?.id

  const { data: patients, loading, error, refresh } = useDoctorConsultedPatients(
    doctorId,
    searchQuery.length >= 2 ? searchQuery : undefined
  )
  const { hide, loading: hideLoading } = useHidePatientFromDoctor()

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })
  }

  const handleRemoveFromMyList = async () => {
    if (!selectedPatient || !doctorId) return
    const ok = await hide(selectedPatient.id, doctorId)
    if (ok) {
      setSelectedPatient(null)
      await refresh()
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Mes patients</h1>
        <p className="text-muted-foreground">
          {patients.length} patient{patients.length !== 1 ? "s" : ""} avec au moins une consultation enregistree
          avec vous
        </p>
      </div>

      <SearchBar
        placeholder="Rechercher (min. 2 caracteres)..."
        value={searchQuery}
        onChange={setSearchQuery}
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner className="h-8 w-8" />
        </div>
      ) : error ? (
        <div className="text-center py-12 text-destructive">{error}</div>
      ) : patients.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          Aucun patient pour l&apos;instant. Les patients apparaissent ici apres une consultation terminee
          (historique enregistre).
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {patients.map((patient) => (
            <div
              key={patient.id}
              className="p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors cursor-pointer"
              onClick={() => setSelectedPatient(patient)}
            >
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-lg">
                  {patient.firstName[0]}
                  {patient.lastName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-foreground">
                        {patient.firstName} {patient.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">Ne(e) le {formatDate(patient.dateOfBirth)}</p>
                    </div>
                    {patient.bloodType && (
                      <span className="px-2 py-1 rounded-full bg-destructive/10 text-destructive text-xs font-medium">
                        {patient.bloodType}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Dossier mis a jour: {formatDate(patient.updatedAt)}</span>
                    </div>
                  </div>

                  {(patient.allergies && patient.allergies.length > 0) ||
                  (patient.chronicConditions && patient.chronicConditions.length > 0) ? (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {patient.allergies?.map((allergy) => (
                        <span
                          key={allergy}
                          className="px-2 py-1 rounded-full bg-destructive/10 text-destructive text-xs flex items-center gap-1"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {allergy}
                        </span>
                      ))}
                      {patient.chronicConditions?.map((condition) => (
                        <span key={condition} className="px-2 py-1 rounded-full bg-warning/10 text-warning text-xs">
                          {condition}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPatient && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-card rounded-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-6">
              <div className="flex items-start gap-4">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-2xl">
                  {selectedPatient.firstName[0]}
                  {selectedPatient.lastName[0]}
                </div>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-2xl font-semibold text-foreground">
                        {selectedPatient.firstName} {selectedPatient.lastName}
                      </h2>
                      <p className="text-muted-foreground">Ne(e) le {formatDate(selectedPatient.dateOfBirth)}</p>
                      {selectedPatient.bloodType && (
                        <span className="inline-block mt-2 px-3 py-1 rounded-full bg-destructive/10 text-destructive text-sm font-medium">
                          Groupe sanguin: {selectedPatient.bloodType}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => setSelectedPatient(null)}
                      className="p-2 rounded-full hover:bg-muted transition-colors"
                    >
                      <X className="h-5 w-5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-muted rounded-xl space-y-3">
                <h3 className="font-semibold text-foreground">Contact</h3>
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-foreground">{selectedPatient.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <span className="text-foreground">{selectedPatient.email}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-muted rounded-xl">
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    Allergies
                  </h3>
                  {selectedPatient.allergies && selectedPatient.allergies.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedPatient.allergies.map((allergy) => (
                        <span key={allergy} className="px-3 py-1 rounded-full bg-destructive/10 text-destructive text-sm">
                          {allergy}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">Aucune allergie connue</p>
                  )}
                </div>

                <div className="p-4 bg-muted rounded-xl">
                  <h3 className="font-semibold text-foreground mb-3">Pathologies chroniques</h3>
                  {selectedPatient.chronicConditions && selectedPatient.chronicConditions.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedPatient.chronicConditions.map((condition) => (
                        <span key={condition} className="px-3 py-1 rounded-full bg-warning/10 text-warning text-sm">
                          {condition}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">Aucune pathologie chronique</p>
                  )}
                </div>
              </div>

              <div className="p-4 bg-muted rounded-xl">
                <h3 className="font-semibold text-foreground mb-3">Contact d&apos;urgence</h3>
                <div className="text-sm">
                  <p className="text-foreground">{selectedPatient.emergencyContact.name}</p>
                  <p className="text-muted-foreground">{selectedPatient.emergencyContact.relationship}</p>
                  <p className="text-muted-foreground">{selectedPatient.emergencyContact.phone}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                >
                  <FileText className="h-5 w-5" />
                  Dossier medical
                </button>
                <button
                  type="button"
                  onClick={handleRemoveFromMyList}
                  disabled={hideLoading}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-border text-foreground font-medium hover:bg-muted transition-colors disabled:opacity-50"
                >
                  <UserMinus className="h-5 w-5" />
                  Retirer de ma liste
                </button>
              </div>

              <button
                onClick={() => setSelectedPatient(null)}
                className="w-full py-3 rounded-xl bg-muted text-foreground font-medium hover:bg-muted/80 transition-colors"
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
