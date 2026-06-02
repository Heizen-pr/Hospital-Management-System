"use client"

import { Video, Mic, MicOff, VideoOff, Phone, MessageSquare, Clock, Users, ChevronLeft, MapPin } from "lucide-react"
import Link from "next/link"
import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/lib/firebase/auth-context"
import { usePatientAppointments } from "@/lib/firebase/hooks"
import { getFirebaseDb } from "@/lib/firebase/config"
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore"
import type { WaitingPatient } from "@/lib/firebase/types"

export default function WaitingRoomPage() {
  const searchParams = useSearchParams()
  const appointmentIdParam = searchParams.get("appointmentId")
  const doctorIdParam = searchParams.get("doctorId")
  const typeParam = searchParams.get("type") // "in-person" or null (default = teleconsultation)

  const [waitingTime, setWaitingTime] = useState(0)
  const [isMicOn, setIsMicOn] = useState(true)
  const [isVideoOn, setIsVideoOn] = useState(true)
  const [showChat, setShowChat] = useState(false)
  const [messages, setMessages] = useState<{ id: string; sender: string; text: string; time: string }[]>([
    {
      id: "1",
      sender: "system",
      text: "Bienvenue dans la salle d'attente",
      time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    },
  ])
  const [newMessage, setNewMessage] = useState("")
  const [waitingRoom, setWaitingRoom] = useState<WaitingPatient[]>([])
  const [waitingLoading, setWaitingLoading] = useState(true)

  const { patientData, profile } = useAuth()
  const { appointments, loading: appointmentsLoading } = usePatientAppointments(patientData?.id)

  const isInPerson = typeParam === "in-person"

  // Find the relevant appointment — prefer the one from query params
  const today = new Date().toISOString().split("T")[0]
  const currentAppointment = appointments.find((apt) => {
    if (appointmentIdParam) return apt.id === appointmentIdParam
    const matchType = isInPerson ? apt.type === "in-person" : apt.type === "teleconsultation"
    return apt.date === today && matchType && (apt.status === "scheduled" || apt.status === "confirmed")
  })

  const doctorId = doctorIdParam || currentAppointment?.doctorId || ""
  const doctorName = currentAppointment?.doctorName || "Votre médecin"

  // ── Real-time waiting room listener ──────────────────────────────────────
  useEffect(() => {
    const db = getFirebaseDb()
    if (!db || !doctorId) {
      setWaitingLoading(false)
      return
    }

    const waitingType = isInPerson ? "in-person" : "teleconsultation"
    const q = query(
      collection(db, "waitingRoom"),
      where("doctorId", "==", doctorId),
      where("type", "==", waitingType),
      orderBy("position", "asc")
    )

    const unsub = onSnapshot(
      q,
      (snap) => {
        const entries = snap.docs.map((d) => ({ id: d.id, ...d.data() } as WaitingPatient))
        setWaitingRoom(entries)
        setWaitingLoading(false)
      },
      () => setWaitingLoading(false)
    )
    return () => unsub()
  }, [doctorId, isInPerson])

  // Patient's position in real-time waiting room
  const patientInWaiting = waitingRoom.find((w) => w.patientId === patientData?.id)
  const position = patientInWaiting
    ? waitingRoom.filter((w) => w.position < patientInWaiting.position).length + 1
    : 0
  const isReady = patientInWaiting?.status === "ready" || patientInWaiting?.status === "in-consultation"
  const isInWaitingRoom = !!patientInWaiting

  // Timer
  useEffect(() => {
    const interval = setInterval(() => setWaitingTime((prev) => prev + 1), 1000)
    return () => clearInterval(interval)
  }, [])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender: "patient",
          text: newMessage,
          time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
        },
      ])
      setNewMessage("")
    }
  }

  const handleJoinConsultation = useCallback(() => {
    if (!currentAppointment) return
    const params = new URLSearchParams({
      appointmentId: currentAppointment.id,
      doctorId: currentAppointment.doctorId,
    })
    window.location.href = `/patient/consultation?${params.toString()}`
  }, [currentAppointment])

  const loading = appointmentsLoading || waitingLoading
  const patientName =
    patientData ? `${patientData.firstName} ${patientData.lastName}` : profile?.email?.split("@")[0] || "Patient"
  const initials = patientData
    ? `${patientData.firstName?.[0] || ""}${patientData.lastName?.[0] || ""}`.toUpperCase()
    : "PA"

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }

  if (!currentAppointment) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="bg-card border-b border-border p-4">
          <div className="flex items-center gap-3">
            <Link href="/patient/appointments" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
              <ChevronLeft className="h-5 w-5 text-foreground" />
            </Link>
            <h1 className="font-semibold text-foreground">Salle d&apos;attente</h1>
          </div>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="h-24 w-24 rounded-full bg-muted flex items-center justify-center mb-6">
            {isInPerson ? (
              <MapPin className="h-12 w-12 text-muted-foreground" />
            ) : (
              <Video className="h-12 w-12 text-muted-foreground" />
            )}
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Aucun rendez-vous {isInPerson ? "en cabinet" : "en téléconsultation"} trouvé
          </h2>
          <p className="text-muted-foreground text-center max-w-md mb-6">
            {isInPerson
              ? "Vous n'avez pas de rendez-vous au cabinet prévu aujourd'hui ou ce rendez-vous n'existe pas."
              : "Vous n'avez pas de téléconsultation programmée pour aujourd'hui."}
          </p>
          <Link
            href="/patient/appointments"
            className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
          >
            Mes rendez-vous
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/patient/appointments" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
              <ChevronLeft className="h-5 w-5 text-foreground" />
            </Link>
            <div>
              <h1 className="font-semibold text-foreground">
                {isInPerson ? "Salle d'attente — Cabinet" : "Salle d'attente virtuelle"}
              </h1>
              <p className="text-sm text-muted-foreground">{doctorName}</p>
            </div>
          </div>
          {!isInPerson && (
            <button
              onClick={() => setShowChat(!showChat)}
              className={cn("p-2 rounded-lg transition-colors", showChat ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              <MessageSquare className="h-5 w-5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <div className="flex-1 p-4 flex flex-col">

          {/* In-Person: Physical queue view */}
          {isInPerson ? (
            <div className="flex-1 flex flex-col gap-4">
              {/* Queue card */}
              <div className="p-6 rounded-2xl bg-card border border-border text-center">
                <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl font-bold text-primary">{initials}</span>
                </div>
                <p className="font-semibold text-foreground text-lg">{patientName}</p>
                <p className="text-sm text-muted-foreground mt-1">{currentAppointment.reason}</p>
                <p className="text-sm text-muted-foreground">{currentAppointment.time}</p>
              </div>

              {/* Position info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-card border border-border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-primary/10">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Attente</p>
                      <p className="text-xl font-semibold text-foreground">{formatTime(waitingTime)}</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-card border border-border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-accent/10">
                      <Users className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Position</p>
                      <p className="text-xl font-semibold text-foreground">
                        {!isInWaitingRoom
                          ? "—"
                          : isReady
                          ? "C'est votre tour !"
                          : position === 1
                          ? "Prochain"
                          : `${position - 1} avant vous`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Other patients in queue */}
              {waitingRoom.length > 0 && (
                <div className="p-4 rounded-xl bg-card border border-border">
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <Users className="h-4 w-4 text-primary" />
                    File d&apos;attente ({waitingRoom.length} patient{waitingRoom.length > 1 ? "s" : ""})
                  </h3>
                  <div className="space-y-2">
                    {waitingRoom.map((p, idx) => (
                      <div
                        key={p.id}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg",
                          p.patientId === patientData?.id ? "bg-primary/10 border border-primary/20" : "bg-muted/50"
                        )}
                      >
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-sm font-semibold">
                          {idx + 1}
                        </div>
                        <div className="flex-1">
                          <p className={cn("text-sm font-medium", p.patientId === patientData?.id ? "text-primary" : "text-foreground")}>
                            {p.patientId === patientData?.id ? "Vous" : p.patientName}
                          </p>
                          <p className="text-xs text-muted-foreground">RDV: {p.appointmentTime}</p>
                        </div>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-xs font-medium",
                            p.status === "ready" ? "bg-success/10 text-success" :
                            p.status === "arrived" ? "bg-primary/10 text-primary" :
                            "bg-warning/10 text-warning"
                          )}
                        >
                          {p.status === "ready" ? "Prêt" : p.status === "arrived" ? "Arrivé" : "Attendu"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {waitingRoom.length === 0 && (
                <div className="p-4 rounded-xl bg-muted/50 text-center text-muted-foreground text-sm">
                  Vous n&apos;êtes pas encore enregistré dans la file d&apos;attente.<br />
                  Signalez votre arrivée à l&apos;accueil.
                </div>
              )}

              <Link
                href="/patient/appointments"
                className="w-full py-3 rounded-xl bg-muted text-foreground text-center font-medium hover:bg-muted/80 transition-colors flex items-center justify-center gap-2"
              >
                <ChevronLeft className="h-4 w-4" />
                Retour à mes rendez-vous
              </Link>
            </div>
          ) : (
            /* Teleconsultation: video preview + queue */
            <>
              <div className="flex-1 relative rounded-2xl bg-muted overflow-hidden min-h-[300px]">
                {isVideoOn ? (
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                    <div className="text-center">
                      <div className="h-24 w-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
                        <span className="text-4xl font-semibold text-primary">{initials}</span>
                      </div>
                      <p className="text-foreground font-medium">Aperçu de votre caméra</p>
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-muted">
                    <div className="text-center">
                      <VideoOff className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
                      <p className="text-muted-foreground">Caméra désactivée</p>
                    </div>
                  </div>
                )}

                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/90 backdrop-blur-sm">
                  <span className={cn("h-2 w-2 rounded-full", isReady ? "bg-success animate-pulse" : "bg-warning")} />
                  <span className="text-sm font-medium text-foreground">
                    {isReady ? "Prêt à rejoindre" : "En attente"}
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-4 py-6">
                <button
                  onClick={() => setIsMicOn(!isMicOn)}
                  className={cn("p-4 rounded-full transition-colors", isMicOn ? "bg-muted hover:bg-muted/80" : "bg-destructive text-destructive-foreground")}
                >
                  {isMicOn ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
                </button>
                <button
                  onClick={() => setIsVideoOn(!isVideoOn)}
                  className={cn("p-4 rounded-full transition-colors", isVideoOn ? "bg-muted hover:bg-muted/80" : "bg-destructive text-destructive-foreground")}
                >
                  {isVideoOn ? <Video className="h-6 w-6" /> : <VideoOff className="h-6 w-6" />}
                </button>
                <Link href="/patient/appointments" className="p-4 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors">
                  <Phone className="h-6 w-6 rotate-[135deg]" />
                </Link>
              </div>

              {/* Status Cards */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-4 rounded-xl bg-card border border-border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-primary/10">
                      <Clock className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Attente</p>
                      <p className="text-xl font-semibold text-foreground">{formatTime(waitingTime)}</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-card border border-border">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-accent/10">
                      <Users className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Position</p>
                      <p className="text-xl font-semibold text-foreground">
                        {!isInWaitingRoom
                          ? "Non enregistré"
                          : isReady
                          ? "C'est votre tour !"
                          : position === 1
                          ? "Vous êtes le prochain"
                          : `${position - 1} personne(s) avant vous`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {isReady && (
                <button
                  onClick={handleJoinConsultation}
                  className="w-full py-4 rounded-xl bg-primary text-primary-foreground font-semibold text-lg hover:bg-primary/90 transition-colors animate-pulse"
                >
                  Rejoindre la consultation
                </button>
              )}
            </>
          )}
        </div>

        {/* Chat Section (teleconsultation only) */}
        {showChat && !isInPerson && (
          <div className="w-full lg:w-96 border-t lg:border-t-0 lg:border-l border-border bg-card flex flex-col">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-foreground">Messages</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[200px] max-h-[300px] lg:max-h-none">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[80%] p-3 rounded-xl",
                    msg.sender === "patient"
                      ? "ml-auto bg-primary text-primary-foreground"
                      : msg.sender === "system"
                      ? "mx-auto bg-muted text-muted-foreground text-center text-sm"
                      : "bg-muted text-foreground"
                  )}
                >
                  <p className="text-sm">{msg.text}</p>
                  <p className={cn("text-xs mt-1", msg.sender === "patient" ? "text-primary-foreground/70" : "text-muted-foreground")}>
                    {msg.time}
                  </p>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  placeholder="Votre message..."
                  className="flex-1 h-10 px-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button onClick={handleSendMessage} className="px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors">
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
