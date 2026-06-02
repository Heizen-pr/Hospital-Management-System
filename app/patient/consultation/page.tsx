"use client"

/**
 * Patient Consultation Page – Daily.co
 *
 * - Reads appointmentId + doctorId from query params
 * - Watches Firebase teleconsultations/{appointmentId} for { status: "active" }
 *   before auto-joining (patient waits until doctor starts)
 * - Full chat via Firestore sub-collection
 */

import { Video, Mic, MicOff, VideoOff, Phone, MessageSquare, MoreVertical, Maximize, Minimize, Loader2 } from "lucide-react"
import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { useAuth } from "@/lib/firebase/auth-context"
import { useDoctors } from "@/lib/firebase/hooks"
import { getFirebaseDb } from "@/lib/firebase/config"
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp } from "firebase/firestore"
import type { Doctor } from "@/lib/data/doctors"
import { useDailyCall } from "@/lib/daily/useDailyCall"
import { DailyVideoGrid } from "@/components/daily/DailyVideoGrid"

export default function PatientConsultationPage() {
  const searchParams = useSearchParams()
  const appointmentId = searchParams.get("appointmentId") ?? ""
  const doctorId = searchParams.get("doctorId") ?? ""

  const { patientData, loading: authLoading } = useAuth()
  const { data: doctors, loading: doctorsLoading } = useDoctors()

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [duration, setDuration] = useState(0)
  const [messages, setMessages] = useState<Array<{ id: string; sender: string; text: string; time: string }>>([])
  const [newMessage, setNewMessage] = useState("")
  const [consultationActive, setConsultationActive] = useState(false)
  const [consultationEnded, setConsultationEnded] = useState(false)

  const doctor = doctors?.find((d: Doctor) => d.id === doctorId) || doctors?.[0]

  // ── Daily.co ─────────────────────────────────────────────────────────────
  const call = useDailyCall({
    onRemoteLeft: useCallback(() => {
      setConsultationEnded(true)
    }, []),
  })

  // ── Watch Firebase for doctor starting the call ──────────────────────────
  useEffect(() => {
    if (!appointmentId) return
    const db = getFirebaseDb()
    if (!db) return
    return onSnapshot(doc(db, "teleconsultations", appointmentId), snap => {
      const data = snap.data() as { status?: string } | undefined
      if (data?.status === "active" && !consultationActive) {
        setConsultationActive(true)
      }
      if (data?.status === "ended") {
        setConsultationEnded(true)
      }
    })
  }, [appointmentId, consultationActive])

  // Auto-join when doctor activates
  useEffect(() => {
    if (consultationActive && appointmentId) {
      call.join(appointmentId, false) // patient is not owner
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consultationActive, appointmentId])

  // Cleanup on unmount
  useEffect(() => {
    return () => { call.leave() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Duration timer ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!consultationActive) return
    const interval = setInterval(() => setDuration(prev => prev + 1), 1000)
    return () => clearInterval(interval)
  }, [consultationActive])

  // ── Firebase chat ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!appointmentId) return
    const db = getFirebaseDb()
    if (!db) return
    const q = query(
      collection(db, "teleconsultations", appointmentId, "messages"),
      orderBy("createdAt", "asc")
    )
    return onSnapshot(q, snapshot => {
      setMessages(
        snapshot.docs.map(d => {
          const data = d.data() as { sender?: string; text?: string; time?: string }
          return { id: d.id, sender: data.sender ?? "system", text: data.text ?? "", time: data.time ?? "" }
        })
      )
    })
  }, [appointmentId])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !appointmentId) return
    const db = getFirebaseDb()
    if (!db) return
    await addDoc(collection(db, "teleconsultations", appointmentId, "messages"), {
      sender: "patient",
      text: newMessage.trim(),
      time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      createdAt: serverTimestamp(),
    })
    setNewMessage("")
  }

  const handleEndCall = async () => {
    await call.leave()
    window.location.href = "/patient/appointments"
  }

  const getInitials = (firstName?: string, lastName?: string) =>
    `${firstName?.charAt(0).toUpperCase() ?? ""}${lastName?.charAt(0).toUpperCase() ?? ""}`

  if (authLoading || doctorsLoading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-white" />
      </div>
    )
  }

  const patientInitials = getInitials(patientData?.firstName, patientData?.lastName)
  const doctorInitials = getInitials(doctor?.firstName, doctor?.lastName)
  const doctorName = doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : "Médecin"
  const doctorSpecialty = doctor?.specialty || "Médecin"

  // ── Ended screen ─────────────────────────────────────────────────────────
  if (consultationEnded) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-6 px-4">
        <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
          <Phone className="h-10 w-10 text-primary rotate-[135deg]" />
        </div>
        <div className="text-center">
          <h2 className="text-white text-2xl font-semibold mb-2">Consultation terminée</h2>
          <p className="text-white/50">Durée: {formatDuration(duration)}</p>
        </div>
        <button
          onClick={() => window.location.href = "/patient/appointments"}
          className="px-8 py-3 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
        >
          Retour aux rendez-vous
        </button>
      </div>
    )
  }

  // ── Waiting for doctor screen ────────────────────────────────────────────
  if (!consultationActive) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center gap-6 px-4">
        <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center">
          {doctorInitials ? (
            <span className="text-3xl font-semibold text-primary">{doctorInitials}</span>
          ) : (
            <Video className="h-12 w-12 text-primary" />
          )}
        </div>
        <div className="text-center">
          <h2 className="text-white text-xl font-semibold mb-1">{doctorName}</h2>
          <p className="text-white/50 text-sm">{doctorSpecialty}</p>
        </div>
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <p className="text-white/60 text-sm">En attente que le médecin démarre la consultation...</p>
        </div>
        <button
          onClick={handleEndCall}
          className="px-6 py-3 rounded-full bg-destructive text-white font-medium hover:bg-destructive/90 transition-colors flex items-center gap-2"
        >
          <Phone className="h-5 w-5 rotate-[135deg]" />
          Annuler
        </button>
      </div>
    )
  }

  // ── Active call ──────────────────────────────────────────────────────────
  return (
    <div className={cn("bg-zinc-950 flex flex-col", isFullscreen ? "fixed inset-0 z-50" : "min-h-screen")}>
      {/* Video area */}
      <div className="flex-1 relative">
        <DailyVideoGrid
          call={call}
          localLabel={`${patientData?.firstName ?? ""} ${patientData?.lastName ?? ""}`.trim() || "Vous"}
          remoteLabel={doctorName}
          remoteAvatarFallback={doctorInitials || "MD"}
          className="absolute inset-0 w-full h-full rounded-none"
        />

        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent z-10">
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            <span className="text-white text-sm font-medium">En direct</span>
            <span className="text-white/70 text-sm">{formatDuration(duration)}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              {isFullscreen ? <Minimize className="h-5 w-5 text-white" /> : <Maximize className="h-5 w-5 text-white" />}
            </button>
            <button className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors">
              <MoreVertical className="h-5 w-5 text-white" />
            </button>
          </div>
        </div>

        {/* Chat panel */}
        {showChat && (
          <div className="absolute left-4 top-16 bottom-24 w-72 sm:w-80 bg-card/95 backdrop-blur-sm rounded-2xl border border-border flex flex-col overflow-hidden z-10">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-foreground">Messages</h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <p className="text-center text-muted-foreground text-sm py-8">Aucun message</p>
              )}
              {messages.map(msg => (
                <div
                  key={msg.id}
                  className={cn(
                    "max-w-[80%] p-3 rounded-xl",
                    msg.sender === "patient" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground"
                  )}
                >
                  {msg.sender === "doctor" && (
                    <p className="text-xs text-muted-foreground mb-1">{doctorName}</p>
                  )}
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
                  onChange={e => setNewMessage(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSendMessage()}
                  placeholder="Message..."
                  className="flex-1 h-10 px-4 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={handleSendMessage}
                  className="px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Envoyer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="bg-card/95 backdrop-blur-sm border-t border-border p-4 z-10">
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={call.toggleMute}
            className={cn(
              "p-4 rounded-full transition-colors",
              call.isMuted ? "bg-destructive text-destructive-foreground" : "bg-muted hover:bg-muted/80 text-foreground"
            )}
          >
            {call.isMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </button>

          <button
            onClick={call.toggleVideo}
            className={cn(
              "p-4 rounded-full transition-colors",
              call.isVideoOff ? "bg-destructive text-destructive-foreground" : "bg-muted hover:bg-muted/80 text-foreground"
            )}
          >
            {call.isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
          </button>

          <button
            onClick={() => setShowChat(!showChat)}
            className={cn(
              "p-4 rounded-full transition-colors",
              showChat ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80 text-foreground"
            )}
          >
            <MessageSquare className="h-6 w-6" />
          </button>

          <button
            onClick={handleEndCall}
            className="px-8 py-4 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors"
          >
            <Phone className="h-6 w-6 rotate-[135deg]" />
          </button>
        </div>
      </div>
    </div>
  )
}
