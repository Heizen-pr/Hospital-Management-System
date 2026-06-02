"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Calendar, Clock, User, Stethoscope, Video, MapPin } from "lucide-react"
import { Header } from "@/components/shared/header"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { useDoctors, useCreateAppointment } from "@/lib/firebase/hooks"
import { getAppointmentsByDoctorOnDate } from "@/lib/firebase/firestore"
import type { Doctor } from "@/lib/data/doctors"
import {
  filterSlotsExcludingBookings,
  getAvailableTimeSlotsForDoctor,
  getLocalISODate,
  isDoctorClosedOnDate,
} from "@/lib/utils/doctor-schedule"

type Step = "doctor" | "type" | "datetime" | "family" | "confirm"

export default function NewAppointmentPage() {
  const router = useRouter()
  const { patientData } = useAuth()
  const { data: doctors, loading: doctorsLoading } = useDoctors()
  const { create: createAppointment, loading: isSubmitting } = useCreateAppointment()
  
  const [step, setStep] = useState<Step>("doctor")
  const [formData, setFormData] = useState({
    doctorId: "",
    appointmentType: "" as "in-person" | "teleconsultation" | "",
    date: "",
    time: "",
    reason: "",
    forFamilyMember: false,
    familyMemberId: "",
  })

  const selectedDoctor = doctors?.find(d => d.id === formData.doctorId)
  const selectedFamilyMember = patientData?.familyMembers?.find(m => m.id === formData.familyMemberId)

  const todayStr = getLocalISODate()
  const slotDurationMin = 30

  const [booked, setBooked] = useState<Array<{ time: string; duration: number }>>([])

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
    const raw = getAvailableTimeSlotsForDoctor(selectedDoctor, formData.date, slotDurationMin)
    return filterSlotsExcludingBookings(raw, slotDurationMin, booked)
  }, [selectedDoctor, formData.date, booked])

  const dateError = useMemo(() => {
    if (!formData.date) return null
    if (formData.date < todayStr) return "La date ne peut pas etre dans le passe."
    if (selectedDoctor && isDoctorClosedOnDate(selectedDoctor, formData.date)) {
      return "Ce medecin ne consulte pas ce jour. Choisissez une autre date."
    }
    return null
  }, [formData.date, todayStr, selectedDoctor])

  useEffect(() => {
    if (formData.time && !availableTimes.includes(formData.time)) {
      setFormData((prev) => ({ ...prev, time: "" }))
    }
  }, [availableTimes, formData.time])

  const handleDoctorSelect = (doctorId: string) => {
    setFormData({ ...formData, doctorId, date: "", time: "" })
    setStep("type")
  }

  const handleTypeSelect = (type: "in-person" | "teleconsultation") => {
    setFormData({ ...formData, appointmentType: type })
    setStep("datetime")
  }

  const handleDateTimeConfirm = () => {
    if (patientData?.familyMembers && patientData.familyMembers.length > 0) {
      setStep("family")
    } else {
      setStep("confirm")
    }
  }

  const handleFamilyConfirm = () => {
    setStep("confirm")
  }

  const handleSubmit = async () => {
    if (!patientData || !selectedDoctor) return
    
    // Build appointment data - only include bookedForFamilyMember if selecting a family member
    const appointmentData: Parameters<typeof createAppointment>[0] = {
      patientId: patientData.id,
      patientName: formData.forFamilyMember && selectedFamilyMember
        ? `${selectedFamilyMember.firstName} ${selectedFamilyMember.lastName}`
        : `${patientData.firstName} ${patientData.lastName}`,
      patientPhone: patientData.phone || "",
      doctorId: selectedDoctor.id,
      doctorName: `Dr. ${selectedDoctor.firstName} ${selectedDoctor.lastName}`,
      date: formData.date,
      time: formData.time,
      duration: 30,
      type: formData.appointmentType as "in-person" | "teleconsultation",
      status: "scheduled" as const,
      reason: formData.reason,
    }
    
    // Only add bookedForFamilyMember if it's for a family member
    if (formData.forFamilyMember && selectedFamilyMember) {
      appointmentData.bookedForFamilyMember = {
        id: selectedFamilyMember.id,
        name: `${selectedFamilyMember.firstName} ${selectedFamilyMember.lastName}`,
        relationship: selectedFamilyMember.relationship,
      }
    }
    
    const id = await createAppointment(appointmentData)
    if (id) {
      router.push("/patient/appointments")
    }
  }

  const goBack = () => {
    switch (step) {
      case "type":
        setStep("doctor")
        break
      case "datetime":
        setStep("type")
        break
      case "family":
        setStep("datetime")
        break
      case "confirm":
        if (patientData?.familyMembers && patientData.familyMembers.length > 0) {
          setStep("family")
        } else {
          setStep("datetime")
        }
        break
    }
  }

  return (
    <div className="min-h-screen bg-background pb-6">
      <Header 
        title="Nouveau rendez-vous" 
        showBack 
        onBack={step === "doctor" ? undefined : goBack}
      />

      <main className="p-4 space-y-6">
        {/* Progress */}
        <div className="flex items-center gap-2">
          {["doctor", "type", "datetime", "family", "confirm"].map((s, index) => (
            <div
              key={s}
              className={cn(
                "flex-1 h-1 rounded-full transition-colors",
                ["doctor", "type", "datetime", "family", "confirm"].indexOf(step) >= index
                  ? "bg-primary"
                  : "bg-muted"
              )}
            />
          ))}
        </div>

        {/* Step 1: Select Doctor */}
        {step === "doctor" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Choisissez un medecin</h2>
              <p className="text-muted-foreground">Selectionnez le medecin pour votre consultation</p>
            </div>

            {doctorsLoading ? (
              <div className="flex justify-center py-12">
                <Spinner className="h-8 w-8" />
              </div>
            ) : !doctors || doctors.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                Aucun medecin disponible
              </div>
            ) : (
              <div className="space-y-3">
                {doctors.map((doctor) => (
                  <button
                    key={doctor.id}
                    onClick={() => handleDoctorSelect(doctor.id)}
                    className="w-full p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors text-left"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                        {doctor.firstName[0]}{doctor.lastName[0]}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">Dr. {doctor.firstName} {doctor.lastName}</p>
                        <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {(doctor.consultationTypes?.includes("in-person") || !doctor.consultationTypes?.length) && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-xs">
                              <MapPin className="h-3 w-3" />
                              Cabinet
                            </span>
                          )}
                          {(doctor.consultationTypes?.includes("teleconsultation") || !doctor.consultationTypes?.length) && (
                            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs">
                              <Video className="h-3 w-3" />
                              Video
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-primary">{doctor.consultationPrice}&#8364;</p>
                        <p className="text-xs text-muted-foreground">consultation</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Select Type */}
        {step === "type" && selectedDoctor && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Type de consultation</h2>
              <p className="text-muted-foreground">Comment souhaitez-vous consulter?</p>
            </div>

            <div className="space-y-3">
              {(selectedDoctor.consultationTypes?.includes("in-person") || !selectedDoctor.consultationTypes?.length) && (
                <button
                  onClick={() => handleTypeSelect("in-person")}
                  className="w-full p-6 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
                      <MapPin className="h-7 w-7 text-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">En cabinet</p>
                      <p className="text-sm text-muted-foreground">Consultation physique au cabinet du medecin</p>
                      <p className="text-sm text-muted-foreground mt-1">{selectedDoctor.address}, {selectedDoctor.city}</p>
                    </div>
                    <p className="font-semibold text-primary">{selectedDoctor.consultationPrice}&#8364;</p>
                  </div>
                </button>
              )}

              {(selectedDoctor.consultationTypes?.includes("teleconsultation") || !selectedDoctor.consultationTypes?.length) && (
                <button
                  onClick={() => handleTypeSelect("teleconsultation")}
                  className="w-full p-6 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                      <Video className="h-7 w-7 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">Teleconsultation</p>
                      <p className="text-sm text-muted-foreground">Consultation video depuis chez vous</p>
                      <p className="text-sm text-success mt-1">Disponible immediatement</p>
                    </div>
                    <p className="font-semibold text-primary">{selectedDoctor.teleconsultationPrice}&#8364;</p>
                  </div>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Step 3: Select Date & Time */}
        {step === "datetime" && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Date et heure</h2>
              <p className="text-muted-foreground">Choisissez votre creneau</p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-4">
              <div>
                <label className="block text-sm text-muted-foreground mb-2">Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value, time: "" })}
                  min={todayStr}
                  className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {dateError && <p className="text-sm text-destructive mt-2">{dateError}</p>}
              </div>

              {formData.date && !dateError && (
                <div>
                  <label className="block text-sm text-muted-foreground mb-2">Heure</label>
                  {availableTimes.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      Aucun creneau disponible ce jour.
                    </p>
                  ) : (
                    <div className="grid grid-cols-4 gap-2">
                      {availableTimes.map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setFormData({ ...formData, time })}
                          className={cn(
                            "py-2 px-3 rounded-lg text-sm font-medium transition-colors",
                            formData.time === time
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground hover:bg-muted/80"
                          )}
                        >
                          {time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-sm text-muted-foreground mb-2">Motif de consultation</label>
                <input
                  type="text"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Ex: Consultation generale, Suivi..."
                  className="w-full px-4 py-3 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <button
              onClick={handleDateTimeConfirm}
              disabled={!formData.date || !!dateError || !formData.time || !formData.reason}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              Continuer
            </button>
          </div>
        )}

        {/* Step 4: Family Member Selection */}
        {step === "family" && patientData && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Pour qui est ce rendez-vous?</h2>
              <p className="text-muted-foreground">Vous pouvez reserver pour vous ou un membre de votre famille</p>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  setFormData({ ...formData, forFamilyMember: false, familyMemberId: "" })
                  handleFamilyConfirm()
                }}
                className={cn(
                  "w-full p-4 rounded-xl border transition-colors text-left",
                  !formData.forFamilyMember
                    ? "bg-primary/10 border-primary"
                    : "bg-card border-border hover:border-primary/20"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                    {patientData.firstName[0]}{patientData.lastName[0]}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{patientData.firstName} {patientData.lastName}</p>
                    <p className="text-sm text-muted-foreground">Moi-meme</p>
                  </div>
                </div>
              </button>

              {patientData.familyMembers?.map((member) => (
                <button
                  key={member.id}
                  onClick={() => {
                    setFormData({ ...formData, forFamilyMember: true, familyMemberId: member.id })
                    handleFamilyConfirm()
                  }}
                  className={cn(
                    "w-full p-4 rounded-xl border transition-colors text-left",
                    formData.familyMemberId === member.id
                      ? "bg-primary/10 border-primary"
                      : "bg-card border-border hover:border-primary/20"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full bg-accent/10 flex items-center justify-center text-accent font-semibold">
                      {member.firstName[0]}{member.lastName[0]}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{member.firstName} {member.lastName}</p>
                      <p className="text-sm text-muted-foreground">
                        {member.relationship === "spouse" && "Conjoint(e)"}
                        {member.relationship === "son" && "Fils"}
                        {member.relationship === "daughter" && "Fille"}
                        {member.relationship === "parent" && "Parent"}
                        {member.relationship === "sibling" && "Frere/Soeur"}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 5: Confirmation */}
        {step === "confirm" && selectedDoctor && patientData && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Confirmation</h2>
              <p className="text-muted-foreground">Verifiez les details de votre rendez-vous</p>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border space-y-4">
              <div className="flex items-center gap-4 pb-4 border-b border-border">
                <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                  {selectedDoctor.firstName[0]}{selectedDoctor.lastName[0]}
                </div>
                <div>
                  <p className="font-semibold text-foreground">Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}</p>
                  <p className="text-sm text-muted-foreground">{selectedDoctor.specialty}</p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  {formData.appointmentType === "teleconsultation" ? (
                    <Video className="h-5 w-5 text-primary" />
                  ) : (
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Type</p>
                    <p className="font-medium text-foreground">
                      {formData.appointmentType === "teleconsultation" ? "Teleconsultation" : "En cabinet"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Date</p>
                    <p className="font-medium text-foreground">
                      {new Date(formData.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Heure</p>
                    <p className="font-medium text-foreground">{formData.time}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Patient</p>
                    <p className="font-medium text-foreground">
                      {formData.forFamilyMember && selectedFamilyMember
                        ? `${selectedFamilyMember.firstName} ${selectedFamilyMember.lastName}`
                        : `${patientData.firstName} ${patientData.lastName}`
                      }
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Stethoscope className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Motif</p>
                    <p className="font-medium text-foreground">{formData.reason}</p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-between items-center">
                <span className="text-muted-foreground">Total</span>
                <span className="text-xl font-bold text-primary">
                  {formData.appointmentType === "teleconsultation" 
                    ? selectedDoctor.teleconsultationPrice 
                    : selectedDoctor.consultationPrice}&#8364;
                </span>
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Spinner className="h-5 w-5" />
                  Reservation en cours...
                </>
              ) : (
                "Confirmer le rendez-vous"
              )}
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
