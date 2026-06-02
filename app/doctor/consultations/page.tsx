"use client"

import { Video, Mic, MicOff, VideoOff, Phone, MessageSquare, FileText, Clock, Settings } from "lucide-react"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/lib/firebase/auth-context"
import { getFirebaseDb } from "@/lib/firebase/config"
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore"
import { getLocalISODate } from "@/lib/utils/doctor-schedule"
import {
  useConsultationHistory,
  useCreateConsultationHistory,
  useWaitingRoom,
  useRemoveFromWaitingRoom,
  useUpdateWaitingStatus,
} from "@/lib/firebase/hooks"
import type { WaitingPatient } from "@/lib/firebase/types"
import { useDailyCall } from "@/lib/daily/useDailyCall"
import { DailyVideoGrid } from "@/components/daily/DailyVideoGrid"

interface ActiveConsultation {
  id: string
  waitingRoomId: string
  patient: string
  patientId: string
  appointmentId: string
  startTime: string
  duration: number
  reason: string
}

function CallControls({
  call,
  onEnd,
  showChat,
  onToggleChat,
}: {
  call: ReturnType<typeof useDailyCall>
  onEnd: () => void
  showChat: boolean
  onToggleChat: () => void
}) {
  return (
    <div className="flex items-center justify-center gap-3 p-4 border-t border-border bg-card">
      <button
        onClick={call.toggleMute}
        title={call.isMuted ? "Activer le micro" : "Couper le micro"}
        className={cn(
          "p-4 rounded-full transition-colors",
          call.isMuted ? "bg-destructive text-destructive-foreground" : "bg-muted text-foreground hover:bg-muted/80"
        )}
      >
        {call.isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
      </button>

      <button
        onClick={call.toggleVideo}
        title={call.isVideoOff ? "Activer la caméra" : "Désactiver la caméra"}
        className={cn(
          "p-4 rounded-full transition-colors",
          call.isVideoOff ? "bg-destructive text-destructive-foreground" : "bg-muted text-foreground hover:bg-muted/80"
        )}
      >
        {call.isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
      </button>

      <button
        onClick={onToggleChat}
        className={cn(
          "p-4 rounded-full transition-colors",
          showChat ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/80"
        )}
      >
        <MessageSquare className="h-6 w-6" />
      </button>

      <button
        onClick={onEnd}
        className="px-6 py-4 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
      >
        <Phone className="h-6 w-6 rotate-[135deg]" />
      </button>

      <button className="p-4 rounded-full bg-muted text-foreground hover:bg-muted/80 transition-colors">
        <Settings className="h-6 w-6" />
      </button>
    </div>
  )
}

export default function DoctorConsultationsPage() {
  const { doctorData } = useAuth()
  const doctorId = doctorData?.id || ""

  const [activeConsultation, setActiveConsultation] = useState<ActiveConsultation | null>(null)
  const [showChat, setShowChat] = useState(false)
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; sender: string; text: string; time: string }>>([])
  const [messageInput, setMessageInput] = useState("")
  const [consultationTimer, setConsultationTimer] = useState(0)

  const { entries: waitingPatients, loading: waitingLoading, refresh: refreshWaiting } = useWaitingRoom(doctorId, "teleconsultation")
  const { consultations: history, loading: historyLoading, refresh: refreshHistory } = useConsultationHistory(doctorId)
  const { create: createHistory } = useCreateConsultationHistory()
  const { remove: removeFromWaiting } = useRemoveFromWaitingRoom()
  const { update: updateWaitingStatus } = useUpdateWaitingStatus()

  const call = useDailyCall()

  const readyPatients = waitingPatients.filter(p => p.status === "ready" || p.status === "waiting")

  const startConsultation = async (patient: WaitingPatient) => {
    const consultation: ActiveConsultation = {
      id: `consult-${Date.now()}`,
      waitingRoomId: patient.id,
      patient: patient.patientName,
      patientId: patient.patientId,
      appointmentId: patient.appointmentId,
      startTime: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      duration: 0,
      reason: patient.reason,
    }
    setActiveConsultation(consultation)
    setConsultationTimer(0)
    await updateWaitingStatus(patient.id, "in-consultation")
    refreshWaiting()
    const db = getFirebaseDb()
    if (db) {
      await setDoc(
        doc(db, "teleconsultations", patient.appointmentId),
        { status: "active", doctorStartedAt: serverTimestamp() },
        { merge: true }
      )
    }
    // Doctor is the room owner
    await call.join(patient.appointmentId, true)
  }

  useEffect(() => {
    if (!activeConsultation?.appointmentId) return
    const interval = setInterval(() => setConsultationTimer(prev => prev + 1), 60000)
    return () => {
      clearInterval(interval)
      call.leave()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConsultation?.appointmentId])

  useEffect(() => {
    if (!activeConsultation?.appointmentId) return
    const db = getFirebaseDb()
    if (!db) return
    const q = query(
      collection(db, "teleconsultations", activeConsultation.appointmentId, "messages"),
      orderBy("createdAt", "asc")
    )
    return onSnapshot(q, snapshot => {
      setChatMessages(
        snapshot.docs.map(d => {
          const data = d.data() as { sender?: string; text?: string; time?: string }
          return { id: d.id, sender: data.sender ?? "system", text: data.text ?? "", time: data.time ?? "" }
        })
      )
    })
  }, [activeConsultation?.appointmentId])

  const endConsultation = async () => {
    if (!activeConsultation || !doctorId) return
    await call.leave()
    await createHistory({
      doctorId,
      patientId: activeConsultation.patientId,
      patientName: activeConsultation.patient,
      appointmentId: activeConsultation.appointmentId,
      date: getLocalISODate(),
      time: activeConsultation.startTime,
      duration: Math.max(1, consultationTimer),
      type: "teleconsultation",
    })
    await removeFromWaiting(activeConsultation.waitingRoomId)
    const db = getFirebaseDb()
    if (db) {
      await setDoc(
        doc(db, "teleconsultations", activeConsultation.appointmentId),
        { status: "ended", endedAt: serverTimestamp() },
        { merge: true }
      )
    }
    setActiveConsultation(null)
    setShowChat(false)
    setChatMessages([])
    setConsultationTimer(0)
    refreshWaiting()
    refreshHistory()
  }

  const sendMessage = async () => {
    const text = messageInput.trim()
    if (!text || !activeConsultation?.appointmentId) return
    const db = getFirebaseDb()
    if (!db) return
    await addDoc(collection(db, "teleconsultations", activeConsultation.appointmentId, "messages"), {
      sender: "doctor",
      text,
      time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      createdAt: serverTimestamp(),
    })
    setMessageInput("")
  }

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" })

  const patientInitials = activeConsultation?.patient
    .split(" ")
    .map(n => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  if (!activeConsultation) {
    return (
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Consultations</h1>
          <p className="text-muted-foreground">Gérez vos téléconsultations</p>
        </div>

        {waitingLoading ? (
          <div className="flex justify-center py-8"><Spinner className="h-8 w-8" /></div>
        ) : readyPatients.length > 0 ? (
          <div className="p-6 rounded-xl bg-primary/5 border border-primary/20">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Video className="h-5 w-5 text-primary" />
              Patients en attente de téléconsultation
            </h3>
            <div className="space-y-3">
              {readyPatients.map(patient => (
                <div key={patient.id} className="flex items-center justify-between p-4 rounded-lg bg-card border border-border">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                      {patient.patientName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{patient.patientName}</p>
                      <p className="text-sm text-muted-foreground">{patient.reason}</p>
                      <p className="text-xs text-muted-foreground">RDV: {patient.appointmentTime} · Attente: {patient.waitingMinutes} min</p>
                    </div>
                  </div>
                  <button
                    onClick={() => startConsultation(patient)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                  >
                    <Video className="h-4 w-4" />
                    Démarrer
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
              <Video className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">Aucune consultation en cours</h2>
            <p className="text-muted-foreground text-center max-w-md mb-6">
              Les patients en attente de téléconsultation apparaîtront ici lorsqu&apos;ils seront prêts.
            </p>
            <Link href="/doctor/waiting-room" className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
              Voir la salle d&apos;attente
            </Link>
          </div>
        )}

        <div className="p-6 rounded-xl bg-card border border-border">
          <h3 className="font-semibold text-foreground mb-4">Historique des consultations</h3>
          {historyLoading ? (
            <div className="flex justify-center py-8"><Spinner className="h-6 w-6" /></div>
          ) : history.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Aucune consultation passée</p>
          ) : (
            <div className="space-y-3">
              {history.slice(0, 5).map(consultation => (
                <div key={consultation.id} className="flex items-center justify-between p-4 rounded-lg bg-muted">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                      {consultation.patientName.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{consultation.patientName}</p>
                      <p className="text-sm text-muted-foreground">{formatDate(consultation.date)} · {consultation.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">{consultation.duration} min</span>
                    <button className="p-2 rounded-lg bg-background hover:bg-muted transition-colors">
                      <FileText className="h-4 w-4 text-foreground" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-screen flex flex-col bg-background">
      <div className="flex items-center justify-between p-4 border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
            {patientInitials}
          </div>
          <div>
            <p className="font-semibold text-foreground">{activeConsultation.patient}</p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>Début: {activeConsultation.startTime}</span>
              <span className="px-2 py-0.5 rounded-full bg-success/10 text-success text-xs">En cours</span>
              {consultationTimer > 0 && <span className="text-xs">({consultationTimer} min)</span>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowChat(!showChat)}
            className={cn("p-2 rounded-lg transition-colors", showChat ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-muted/80")}
          >
            <MessageSquare className="h-5 w-5" />
          </button>
          <Link href="/doctor/patients" className="p-2 rounded-lg bg-muted text-foreground hover:bg-muted/80 transition-colors">
            <FileText className="h-5 w-5" />
          </Link>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <div className={cn("flex-1 p-2", showChat ? "hidden lg:block" : "")}>
          <DailyVideoGrid
            call={call}
            localLabel="Vous (Médecin)"
            remoteLabel={activeConsultation.patient}
            remoteAvatarFallback={patientInitials}
            className="w-full h-full"
          />
        </div>

        {showChat && (
          <div className="w-full lg:w-80 flex flex-col border-l border-border bg-card">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-foreground">Chat</h3>
            </div>
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {chatMessages.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">Aucun message</p>}
              {chatMessages.map(msg => (
                <div key={msg.id} className={cn("max-w-[80%] p-3 rounded-xl", msg.sender === "doctor" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground")}>
                  <p className="text-sm">{msg.text}</p>
                  <p className={cn("text-xs mt-1", msg.sender === "doctor" ? "text-primary-foreground/70" : "text-muted-foreground")}>{msg.time}</p>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <input type="text" value={messageInput} onChange={e => setMessageInput(e.target.value)} onKeyDown={e => e.key === "Enter" && sendMessage()} placeholder="Votre message..." className="flex-1 h-10 px-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20" />
                <button onClick={sendMessage} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">Envoyer</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <CallControls call={call} onEnd={endConsultation} showChat={showChat} onToggleChat={() => setShowChat(!showChat)} />
    </div>
  )
}
