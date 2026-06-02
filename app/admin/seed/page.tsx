"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { db } from "@/lib/firebase/config"
import { doc, setDoc, Timestamp } from "firebase/firestore"
import { COLLECTIONS } from "@/lib/firebase/firestore"
import { CheckCircle, Loader2, AlertCircle, Database } from "lucide-react"

// Fonction pour generer un ID unique
function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

export default function SeedPage() {
  const [isSeeding, setIsSeeding] = useState(false)
  const [results, setResults] = useState<Record<string, number> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const seedDatabase = async () => {
    setIsSeeding(true)
    setError(null)
    setResults(null)

    try {
      if (!db) {
        throw new Error("Firebase n'est pas initialise. Verifiez vos variables d'environnement.")
      }

      const seedResults = {
        doctors: 0,
        patients: 0,
        assistants: 0,
        appointments: 0,
        documents: 0,
        waitingRoom: 0,
      }

      // Donnees des medecins
      const doctors = [
        {
          id: generateId("doc"),
          odooId: "DOC-001",
          userId: "doctor_user_1",
          firstName: "Sophie",
          lastName: "Martin",
          email: "sophie.martin@clinique.com",
          phone: "06 12 34 56 78",
          specialty: "Medecine generale",
          licenseNumber: "MED-2024-001",
          avatar: "/placeholder.svg?height=100&width=100",
          bio: "Medecin generaliste avec 15 ans d'experience",
          consultationDuration: 30,
          consultationFee: 25,
          isAvailable: true,
          acceptsNewPatients: true,
          rating: 4.8,
          reviewCount: 124,
          workingHours: {
            monday: { start: "09:00", end: "18:00", isWorking: true },
            tuesday: { start: "09:00", end: "18:00", isWorking: true },
            wednesday: { start: "09:00", end: "12:00", isWorking: true },
            thursday: { start: "09:00", end: "18:00", isWorking: true },
            friday: { start: "09:00", end: "17:00", isWorking: true },
            saturday: { start: "09:00", end: "12:00", isWorking: false },
            sunday: { start: "09:00", end: "12:00", isWorking: false },
          },
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          id: generateId("doc"),
          odooId: "DOC-002",
          userId: "doctor_user_2",
          firstName: "Pierre",
          lastName: "Dubois",
          email: "pierre.dubois@clinique.com",
          phone: "06 23 45 67 89",
          specialty: "Cardiologie",
          licenseNumber: "MED-2024-002",
          avatar: "/placeholder.svg?height=100&width=100",
          bio: "Cardiologue specialise en prevention cardiovasculaire",
          consultationDuration: 45,
          consultationFee: 50,
          isAvailable: true,
          acceptsNewPatients: true,
          rating: 4.9,
          reviewCount: 89,
          workingHours: {
            monday: { start: "08:00", end: "16:00", isWorking: true },
            tuesday: { start: "08:00", end: "16:00", isWorking: true },
            wednesday: { start: "08:00", end: "16:00", isWorking: true },
            thursday: { start: "08:00", end: "16:00", isWorking: true },
            friday: { start: "08:00", end: "14:00", isWorking: true },
            saturday: { start: "09:00", end: "12:00", isWorking: false },
            sunday: { start: "09:00", end: "12:00", isWorking: false },
          },
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          id: generateId("doc"),
          odooId: "DOC-003",
          userId: "doctor_user_3",
          firstName: "Marie",
          lastName: "Laurent",
          email: "marie.laurent@clinique.com",
          phone: "06 34 56 78 90",
          specialty: "Pediatrie",
          licenseNumber: "MED-2024-003",
          avatar: "/placeholder.svg?height=100&width=100",
          bio: "Pediatre passionnee par la sante des enfants",
          consultationDuration: 30,
          consultationFee: 35,
          isAvailable: true,
          acceptsNewPatients: true,
          rating: 4.7,
          reviewCount: 156,
          workingHours: {
            monday: { start: "09:00", end: "17:00", isWorking: true },
            tuesday: { start: "09:00", end: "17:00", isWorking: true },
            wednesday: { start: "09:00", end: "17:00", isWorking: false },
            thursday: { start: "09:00", end: "17:00", isWorking: true },
            friday: { start: "09:00", end: "17:00", isWorking: true },
            saturday: { start: "09:00", end: "12:00", isWorking: true },
            sunday: { start: "09:00", end: "12:00", isWorking: false },
          },
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
      ]

      // Donnees des patients
      const patients = [
        {
          id: generateId("pat"),
          odooId: "PAT-001",
          userId: "patient_user_1",
          firstName: "Jean",
          lastName: "Dupont",
          email: "jean.dupont@email.com",
          phone: "06 11 22 33 44",
          dateOfBirth: "1985-03-15",
          gender: "male",
          address: "12 Rue de la Paix, 75001 Paris",
          socialSecurityNumber: "1 85 03 75 001 001 01",
          bloodType: "A+",
          allergies: ["Penicilline", "Arachides"],
          chronicConditions: ["Hypertension"],
          emergencyContact: {
            name: "Marie Dupont",
            relationship: "Epouse",
            phone: "06 11 22 33 55",
          },
          insuranceProvider: "CPAM",
          insuranceNumber: "185037500100101",
          avatar: "/placeholder.svg?height=100&width=100",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          id: generateId("pat"),
          odooId: "PAT-002",
          userId: "patient_user_2",
          firstName: "Claire",
          lastName: "Bernard",
          email: "claire.bernard@email.com",
          phone: "06 22 33 44 55",
          dateOfBirth: "1990-07-22",
          gender: "female",
          address: "45 Avenue Victor Hugo, 69002 Lyon",
          socialSecurityNumber: "2 90 07 69 002 002 02",
          bloodType: "O-",
          allergies: [],
          chronicConditions: ["Diabete type 2"],
          emergencyContact: {
            name: "Paul Bernard",
            relationship: "Frere",
            phone: "06 22 33 44 66",
          },
          insuranceProvider: "Mutuelle Generale",
          insuranceNumber: "290076900200202",
          avatar: "/placeholder.svg?height=100&width=100",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          id: generateId("pat"),
          odooId: "PAT-003",
          userId: "patient_user_3",
          firstName: "Lucas",
          lastName: "Moreau",
          email: "lucas.moreau@email.com",
          phone: "06 33 44 55 66",
          dateOfBirth: "1978-11-08",
          gender: "male",
          address: "8 Boulevard Gambetta, 33000 Bordeaux",
          socialSecurityNumber: "1 78 11 33 000 003 03",
          bloodType: "B+",
          allergies: ["Latex"],
          chronicConditions: [],
          emergencyContact: {
            name: "Anne Moreau",
            relationship: "Epouse",
            phone: "06 33 44 55 77",
          },
          insuranceProvider: "AXA Sante",
          insuranceNumber: "178113300000303",
          avatar: "/placeholder.svg?height=100&width=100",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          id: generateId("pat"),
          odooId: "PAT-004",
          userId: "patient_user_4",
          firstName: "Emma",
          lastName: "Petit",
          email: "emma.petit@email.com",
          phone: "06 44 55 66 77",
          dateOfBirth: "2015-04-12",
          gender: "female",
          address: "23 Rue des Lilas, 31000 Toulouse",
          socialSecurityNumber: "2 15 04 31 000 004 04",
          bloodType: "AB+",
          allergies: ["Fruits de mer"],
          chronicConditions: ["Asthme"],
          emergencyContact: {
            name: "Sophie Petit",
            relationship: "Mere",
            phone: "06 44 55 66 88",
          },
          insuranceProvider: "CPAM",
          insuranceNumber: "215043100000404",
          avatar: "/placeholder.svg?height=100&width=100",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
      ]

      // Donnees des assistants
      const assistants = [
        {
          id: generateId("ast"),
          odooId: "AST-001",
          userId: "assistant_user_1",
          firstName: "Nathalie",
          lastName: "Roux",
          email: "nathalie.roux@clinique.com",
          phone: "06 55 66 77 88",
          avatar: "/placeholder.svg?height=100&width=100",
          assignedDoctors: [],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
        {
          id: generateId("ast"),
          odooId: "AST-002",
          userId: "assistant_user_2",
          firstName: "Thomas",
          lastName: "Garcia",
          email: "thomas.garcia@clinique.com",
          phone: "06 66 77 88 99",
          avatar: "/placeholder.svg?height=100&width=100",
          assignedDoctors: [],
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        },
      ]

      // Seed doctors
      for (const doctor of doctors) {
        await setDoc(doc(db, COLLECTIONS.DOCTORS, doctor.id), doctor)
        seedResults.doctors++
      }

      // Seed patients
      for (const patient of patients) {
        await setDoc(doc(db, COLLECTIONS.PATIENTS, patient.id), patient)
        seedResults.patients++
      }

      // Seed assistants
      for (const assistant of assistants) {
        await setDoc(doc(db, COLLECTIONS.ASSISTANTS, assistant.id), assistant)
        seedResults.assistants++
      }

      // Generer et seed des rendez-vous
      const statuses = ["scheduled", "confirmed", "completed"] as const
      const types = ["consultation", "follow-up", "checkup"] as const
      const reasons = [
        "Consultation de routine",
        "Suivi traitement",
        "Renouvellement ordonnance",
        "Bilan annuel",
        "Controle tension",
      ]

      // Rendez-vous passes
      for (let i = 0; i < 8; i++) {
        const doctor = doctors[i % doctors.length]
        const patient = patients[i % patients.length]
        const daysAgo = Math.floor(Math.random() * 30) + 1
        const date = new Date()
        date.setDate(date.getDate() - daysAgo)
        date.setHours(9 + Math.floor(Math.random() * 8), 0, 0, 0)

        const appointment = {
          id: generateId("apt"),
          odooId: `APT-${1000 + i}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          doctorId: doctor.id,
          doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
          specialty: doctor.specialty,
          date: Timestamp.fromDate(date),
          time: `${date.getHours().toString().padStart(2, "0")}:00`,
          duration: doctor.consultationDuration,
          type: types[Math.floor(Math.random() * types.length)],
          status: "completed",
          reason: reasons[Math.floor(Math.random() * reasons.length)],
          notes: "Consultation terminee",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }

        await setDoc(doc(db, COLLECTIONS.APPOINTMENTS, appointment.id), appointment)
        seedResults.appointments++
      }

      // Rendez-vous a venir
      for (let i = 0; i < 10; i++) {
        const doctor = doctors[i % doctors.length]
        const patient = patients[i % patients.length]
        const daysAhead = Math.floor(Math.random() * 14) + 1
        const date = new Date()
        date.setDate(date.getDate() + daysAhead)
        date.setHours(9 + Math.floor(Math.random() * 8), 0, 0, 0)

        const appointment = {
          id: generateId("apt"),
          odooId: `APT-${2000 + i}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          doctorId: doctor.id,
          doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
          specialty: doctor.specialty,
          date: Timestamp.fromDate(date),
          time: `${date.getHours().toString().padStart(2, "0")}:00`,
          duration: doctor.consultationDuration,
          type: types[Math.floor(Math.random() * types.length)],
          status: statuses[Math.floor(Math.random() * 2)],
          reason: reasons[Math.floor(Math.random() * reasons.length)],
          notes: "",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }

        await setDoc(doc(db, COLLECTIONS.APPOINTMENTS, appointment.id), appointment)
        seedResults.appointments++
      }

      // Rendez-vous aujourd'hui
      for (let i = 0; i < 5; i++) {
        const doctor = doctors[i % doctors.length]
        const patient = patients[i % patients.length]
        const date = new Date()
        date.setHours(9 + i * 2, 0, 0, 0)

        const appointment = {
          id: generateId("apt"),
          odooId: `APT-${3000 + i}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          doctorId: doctor.id,
          doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
          specialty: doctor.specialty,
          date: Timestamp.fromDate(date),
          time: `${date.getHours().toString().padStart(2, "0")}:00`,
          duration: doctor.consultationDuration,
          type: types[Math.floor(Math.random() * types.length)],
          status: "confirmed",
          reason: reasons[Math.floor(Math.random() * reasons.length)],
          notes: "",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }

        await setDoc(doc(db, COLLECTIONS.APPOINTMENTS, appointment.id), appointment)
        seedResults.appointments++
      }

      // Seed documents
      const documentTypes = ["prescription", "lab_result", "imaging", "report", "certificate"] as const
      const titles: Record<string, string[]> = {
        prescription: ["Ordonnance medicaments", "Ordonnance renouvellement", "Prescription kinesitherapie"],
        lab_result: ["Analyse sanguine", "Bilan lipidique", "Glycemie a jeun", "NFS complete"],
        imaging: ["Radiographie thorax", "Echographie abdominale", "IRM cerebrale"],
        report: ["Compte-rendu consultation", "Rapport hospitalisation", "Synthese medicale"],
        certificate: ["Certificat medical", "Certificat aptitude sport", "Arret de travail"],
      }

      for (let i = 0; i < 12; i++) {
        const doctor = doctors[i % doctors.length]
        const patient = patients[i % patients.length]
        const type = documentTypes[Math.floor(Math.random() * documentTypes.length)]
        const titleOptions = titles[type]
        const title = titleOptions[Math.floor(Math.random() * titleOptions.length)]
        const daysAgo = Math.floor(Math.random() * 60)
        const date = new Date()
        date.setDate(date.getDate() - daysAgo)

        const document = {
          id: generateId("doc"),
          odooId: `DOC-${1000 + i}`,
          patientId: patient.id,
          doctorId: doctor.id,
          doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
          title: title,
          type: type,
          category: type === "prescription" ? "prescription" : type === "certificate" ? "certificate" : "medical",
          description: `${title} pour ${patient.firstName} ${patient.lastName}`,
          fileUrl: "/placeholder.pdf",
          fileType: "application/pdf",
          fileSize: Math.floor(Math.random() * 500000) + 50000,
          isConfidential: Math.random() > 0.8,
          createdAt: Timestamp.fromDate(date),
          updatedAt: Timestamp.fromDate(date),
        }

        await setDoc(doc(db, COLLECTIONS.DOCUMENTS, document.id), document)
        seedResults.documents++
      }

      // Seed waiting room
      const waitingStatuses = ["waiting", "in-consultation", "called"] as const

      for (let i = 0; i < 4; i++) {
        const doctor = doctors[i % doctors.length]
        const patient = patients[i % patients.length]
        const arrivalTime = new Date()
        arrivalTime.setHours(arrivalTime.getHours() - Math.floor(Math.random() * 2))
        arrivalTime.setMinutes(Math.floor(Math.random() * 60))

        const waitingPatient = {
          id: generateId("wr"),
          odooId: `WR-${1000 + i}`,
          patientId: patient.id,
          patientName: `${patient.firstName} ${patient.lastName}`,
          doctorId: doctor.id,
          doctorName: `Dr. ${doctor.firstName} ${doctor.lastName}`,
          arrivalTime: Timestamp.fromDate(arrivalTime),
          estimatedWaitTime: Math.floor(Math.random() * 30) + 5,
          status: waitingStatuses[Math.floor(Math.random() * waitingStatuses.length)],
          priority: Math.random() > 0.8 ? "urgent" : "normal",
          reason: "Consultation de routine",
          notes: "",
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        }

        await setDoc(doc(db, COLLECTIONS.WAITING_ROOM, waitingPatient.id), waitingPatient)
        seedResults.waitingRoom++
      }

      setResults(seedResults)
    } catch (err) {
      console.error("Erreur lors du seed:", err)
      setError(err instanceof Error ? err.message : "Erreur inconnue")
    } finally {
      setIsSeeding(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-6 w-6" />
              Initialisation de la base de donnees
            </CardTitle>
            <CardDescription>
              Cliquez sur le bouton ci-dessous pour peupler Firebase avec des donnees de demonstration.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Button onClick={seedDatabase} disabled={isSeeding} size="lg" className="w-full">
              {isSeeding ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Peuplement en cours...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Peupler la base de donnees
                </>
              )}
            </Button>

            {error && (
              <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
                <div>
                  <p className="font-medium text-destructive">Erreur</p>
                  <p className="text-sm text-destructive/80">{error}</p>
                </div>
              </div>
            )}

            {results && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle className="h-5 w-5" />
                  <span className="font-medium">Base de donnees peuplee avec succes</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">{results.doctors}</p>
                    <p className="text-sm text-muted-foreground">Medecins</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">{results.patients}</p>
                    <p className="text-sm text-muted-foreground">Patients</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">{results.assistants}</p>
                    <p className="text-sm text-muted-foreground">Assistants</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">{results.appointments}</p>
                    <p className="text-sm text-muted-foreground">Rendez-vous</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">{results.documents}</p>
                    <p className="text-sm text-muted-foreground">Documents</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-2xl font-bold">{results.waitingRoom}</p>
                    <p className="text-sm text-muted-foreground">Salle d&apos;attente</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
