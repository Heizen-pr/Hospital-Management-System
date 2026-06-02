"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Calendar, Clock, User, Stethoscope, Loader2, UserPlus } from "lucide-react"
import Link from "next/link"
import { usePatients, useDoctors, useCreateAppointment } from "@/lib/firebase/hooks"
import { createPatient, getAppointmentsByDoctorOnDate } from "@/lib/firebase/firestore"
import type { Patient, Doctor } from "@/lib/firebase/types"
import {
  filterSlotsExcludingBookings,
  getAvailableTimeSlotsForDoctor,
  getLocalISODate,
  isDoctorClosedOnDate,
} from "@/lib/utils/doctor-schedule"

type PatientSource = "existing" | "new"

export default function NewAppointmentPage() {
  const router = useRouter()
  const { data: patients, loading: patientsLoading, refresh: refreshPatients } = usePatients()
  const { data: doctors, loading: doctorsLoading } = useDoctors()
  const { create: createAppointment, loading: creating } = useCreateAppointment()

  const [patientSource, setPatientSource] = useState<PatientSource>("existing")
  const [formData, setFormData] = useState({
    patientId: "",
    doctorId: "",
    date: "",
    time: "",
    duration: "30",
    reason: "",
    notes: "",
  })

  const [newPatient, setNewPatient] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "other" as Patient["gender"],
    address: "",
    city: "",
    postalCode: "",
  })

  const [booked, setBooked] = useState<Array<{ time: string; duration: number }>>([])

  const selectedDoctor = useMemo(
    () => doctors.find((d: Doctor) => d.id === formData.doctorId),
    [doctors, formData.doctorId]
  )

  const todayStr = getLocalISODate()

  useEffect(() => {
    if (!formData.doctorId || !formData.date) {
      setBooked([])
      return
    }
    let cancelled = false
    ;(async () => {
      const list = await getAppointmentsByDoctorOnDate(formData.doctorId, formData.date)
      if (!cancelled) {
        setBooked(list.map((a) => ({ time: a.time, duration: a.duration })))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [formData.doctorId, formData.date])

  const availableTimes = useMemo(() => {
    if (!selectedDoctor || !formData.date) return []
    const slotMin = parseInt(formData.duration, 10) || 30
    const raw = getAvailableTimeSlotsForDoctor(selectedDoctor, formData.date, slotMin)
    return filterSlotsExcludingBookings(raw, slotMin, booked)
  }, [selectedDoctor, formData.date, formData.duration, booked])

  const dateError = useMemo(() => {
    if (!formData.date) return null
    if (formData.date < todayStr) return "La date ne peut pas etre dans le passe."
    if (selectedDoctor && isDoctorClosedOnDate(selectedDoctor, formData.date)) {
      return "Le medecin ne consulte pas ce jour."
    }
    return null
  }, [formData.date, todayStr, selectedDoctor])

  useEffect(() => {
    if (formData.time && !availableTimes.includes(formData.time)) {
      setFormData((prev) => ({ ...prev, time: "" }))
    }
  }, [availableTimes, formData.time])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (dateError) return

    const selectedDoc = doctors.find((d: Doctor) => d.id === formData.doctorId)
    if (!selectedDoc) return

    let patientId = formData.patientId
    let patientName = ""
    let patientPhone = ""

    if (patientSource === "new") {
      const pid = await createPatient({
        userId: "",
        firstName: newPatient.firstName.trim(),
        lastName: newPatient.lastName.trim(),
        email: newPatient.email.trim() || `sans-email-${Date.now()}@registre.local`,
        phone: newPatient.phone.trim(),
        dateOfBirth: newPatient.dateOfBirth,
        gender: newPatient.gender,
        address: newPatient.address.trim(),
        city: newPatient.city.trim(),
        postalCode: newPatient.postalCode.trim(),
        allergies: [],
        chronicConditions: [],
        emergencyContact: { name: "", phone: "", relationship: "other" },
        visitedDoctors: [],
        hiddenFromDoctorIds: [],
      })
      if (!pid) return
      patientId = pid
      patientName = `${newPatient.firstName.trim()} ${newPatient.lastName.trim()}`
      patientPhone = newPatient.phone.trim()
      await refreshPatients()
    } else {
      const selectedPatient = patients.find((p: Patient) => p.id === formData.patientId)
      if (!selectedPatient) return
      patientName = `${selectedPatient.firstName} ${selectedPatient.lastName}`
      patientPhone = selectedPatient.phone || ""
    }

    const appointmentData: Parameters<typeof createAppointment>[0] = {
      patientId,
      patientName,
      patientPhone,
      doctorId: formData.doctorId,
      doctorName: `Dr. ${selectedDoc.firstName} ${selectedDoc.lastName}`,
      date: formData.date,
      time: formData.time,
      duration: parseInt(formData.duration, 10),
      type: "in-person",
      status: "scheduled",
      reason: formData.reason,
    }

    if (formData.notes) {
      appointmentData.notes = formData.notes
    }

    const appointmentId = await createAppointment(appointmentData)

    if (appointmentId) {
      router.push("/assistant/appointments")
    }
  }

  const isLoading = patientsLoading || doctorsLoading

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  const newPatientValid =
    newPatient.firstName.trim() &&
    newPatient.lastName.trim() &&
    newPatient.phone.trim() &&
    newPatient.dateOfBirth &&
    newPatient.address.trim() &&
    newPatient.city.trim() &&
    newPatient.postalCode.trim()

  const canSubmit =
    !dateError &&
    formData.doctorId &&
    formData.date &&
    formData.time &&
    formData.reason &&
    (patientSource === "existing" ? !!formData.patientId : newPatientValid)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/assistant/appointments" className="p-2 rounded-lg hover:bg-muted transition-colors">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Nouveau rendez-vous</h1>
          <p className="text-muted-foreground">Planifier un rendez-vous en cabinet</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="max-w-2xl space-y-6">
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <User className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Patient</h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPatientSource("existing")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border ${
                patientSource === "existing"
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground"
              }`}
            >
              Patient existant
            </button>
            <button
              type="button"
              onClick={() => setPatientSource("new")}
              className={`flex-1 py-2 rounded-lg text-sm font-medium border flex items-center justify-center gap-2 ${
                patientSource === "new"
                  ? "border-primary bg-primary/10 text-foreground"
                  : "border-border text-muted-foreground"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Nouveau patient
            </button>
          </div>

          {patientSource === "existing" ? (
            <div>
              <label className="block text-sm text-muted-foreground mb-2">Selectionner un patient</label>
              <select
                value={formData.patientId}
                onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                required={patientSource === "existing"}
              >
                <option value="">Choisir un patient...</option>
                {patients.map((patient: Patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.firstName} {patient.lastName} - {patient.phone}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                placeholder="Prenom *"
                value={newPatient.firstName}
                onChange={(e) => setNewPatient({ ...newPatient, firstName: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
              <input
                placeholder="Nom *"
                value={newPatient.lastName}
                onChange={(e) => setNewPatient({ ...newPatient, lastName: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
              <input
                type="tel"
                placeholder="Telephone *"
                value={newPatient.phone}
                onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
              <input
                type="email"
                placeholder="Email (optionnel)"
                value={newPatient.email}
                onChange={(e) => setNewPatient({ ...newPatient, email: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
              />
              <input
                type="date"
                placeholder="Date de naissance"
                value={newPatient.dateOfBirth}
                max={todayStr}
                onChange={(e) => setNewPatient({ ...newPatient, dateOfBirth: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
              <select
                value={newPatient.gender}
                onChange={(e) =>
                  setNewPatient({ ...newPatient, gender: e.target.value as Patient["gender"] })
                }
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
              >
                <option value="male">Homme</option>
                <option value="female">Femme</option>
                <option value="other">Autre</option>
              </select>
              <input
                placeholder="Adresse *"
                value={newPatient.address}
                onChange={(e) => setNewPatient({ ...newPatient, address: e.target.value })}
                className="sm:col-span-2 px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
              <input
                placeholder="Code postal *"
                value={newPatient.postalCode}
                onChange={(e) => setNewPatient({ ...newPatient, postalCode: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
              <input
                placeholder="Ville *"
                value={newPatient.city}
                onChange={(e) => setNewPatient({ ...newPatient, city: e.target.value })}
                className="px-4 py-2 rounded-lg border border-border bg-background text-foreground"
                required
              />
            </div>
          )}
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <Stethoscope className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Medecin</h2>
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">Selectionner un medecin</label>
            <select
              value={formData.doctorId}
              onChange={(e) => setFormData({ ...formData, doctorId: e.target.value, time: "" })}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            >
              <option value="">Choisir un medecin...</option>
              {doctors.map((doctor: Doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  Dr. {doctor.firstName} {doctor.lastName} - {doctor.specialty}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <Calendar className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Date et heure</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-muted-foreground mb-2">Date</label>
              <input
                type="date"
                value={formData.date}
                min={todayStr}
                onChange={(e) => setFormData({ ...formData, date: e.target.value, time: "" })}
                className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
              />
              {dateError && <p className="text-sm text-destructive mt-1">{dateError}</p>}
            </div>
            <div>
              <label className="block text-sm text-muted-foreground mb-2">Heure</label>
              <select
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                required
                disabled={!formData.doctorId || !formData.date || !!dateError || availableTimes.length === 0}
              >
                <option value="">
                  {!formData.doctorId || !formData.date
                    ? "Choisir medecin et date"
                    : dateError
                      ? "—"
                      : availableTimes.length === 0
                        ? "Aucun creneau libre"
                        : "Choisir une heure..."}
                </option>
                {availableTimes.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">Duree</label>
            <select
              value={formData.duration}
              onChange={(e) => setFormData({ ...formData, duration: e.target.value, time: "" })}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="45">45 minutes</option>
              <option value="60">1 heure</option>
            </select>
          </div>
        </div>

        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <Clock className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Details</h2>
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">Motif de consultation</label>
            <input
              type="text"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              placeholder="Ex: Consultation generale, Suivi..."
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>
          <div>
            <label className="block text-sm text-muted-foreground mb-2">Notes (optionnel)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Notes supplementaires..."
              rows={3}
              className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-4">
          <Link
            href="/assistant/appointments"
            className="flex-1 py-3 rounded-xl bg-muted text-foreground font-medium text-center hover:bg-muted/80 transition-colors"
          >
            Annuler
          </Link>
          <button
            type="submit"
            disabled={creating || !canSubmit}
            className="flex-1 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {creating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creation...
              </>
            ) : (
              "Creer le rendez-vous"
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
