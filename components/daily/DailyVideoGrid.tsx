"use client"

/**
 * DailyVideoGrid
 *
 * Renders a 1-or-2-panel video grid using Daily.co tracks:
 *  • Local user  – self-view (bottom-right PiP)
 *  • Remote user – main area
 *
 * Works for both doctor and patient sides.
 */

import { useEffect, useRef, useState } from "react"
import { VideoOff, User, Loader2, WifiOff, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import type { UseDailyCallReturn } from "@/lib/daily/useDailyCall"
import type { DailyCall, DailyParticipant } from "@daily-co/daily-js"

interface DailyVideoGridProps {
  call: UseDailyCallReturn
  localLabel?: string
  remoteLabel?: string
  remoteAvatarFallback?: string
  className?: string
}

// Renders a single remote participant's video + audio tracks
function RemoteVideoSlot({
  participant,
  callObject,
  label,
  avatarFallback,
}: {
  participant: { sessionId: string; hasVideo: boolean; hasAudio: boolean; dailyParticipant: DailyParticipant }
  callObject: DailyCall
  label?: string
  avatarFallback?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  // ── Video track ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || !participant.hasVideo) return
    const track = participant.dailyParticipant.tracks.video?.persistentTrack
    if (!track) return

    const existing = containerRef.current.querySelector("video")
    if (existing) existing.remove()

    const video = document.createElement("video")
    video.autoplay = true
    video.playsInline = true
    video.muted = true // audio is handled separately below
    video.srcObject = new MediaStream([track])
    video.style.cssText = "width:100%;height:100%;object-fit:cover;"
    containerRef.current.appendChild(video)

    return () => {
      video.srcObject = null
      video.remove()
    }
  }, [participant.hasVideo, participant.dailyParticipant.tracks.video?.persistentTrack])

  // ── Audio track ──────────────────────────────────────────────────────────
  // Daily audio MUST be played through a real <audio> element attached to the
  // document. Without this, no sound is heard even though the mic works fine.
  useEffect(() => {
    const track = participant.dailyParticipant.tracks.audio?.persistentTrack
    if (!track) return

    const audio = document.createElement("audio")
    audio.autoplay = true
    audio.srcObject = new MediaStream([track])
    // Hidden but must be in the DOM so the browser actually plays it
    audio.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;"
    document.body.appendChild(audio)

    // Browsers sometimes block autoplay — try to play() explicitly
    audio.play().catch(() => {
      // autoplay blocked; the element will still play once the user interacts
    })

    return () => {
      audio.srcObject = null
      audio.remove()
    }
  }, [participant.dailyParticipant.tracks.audio?.persistentTrack])

  return (
    <div ref={containerRef} className="w-full h-full bg-zinc-900 flex items-center justify-center relative">
      {!participant.hasVideo && (
        <div className="flex flex-col items-center gap-3">
          <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
            {avatarFallback ? (
              <span className="text-3xl font-semibold text-primary">{avatarFallback}</span>
            ) : (
              <User className="h-10 w-10 text-primary" />
            )}
          </div>
          {label && <p className="text-white/70 text-sm">{label}</p>}
          <VideoOff className="h-5 w-5 text-white/40" />
        </div>
      )}
      {label && participant.hasVideo && (
        <div className="absolute bottom-3 left-3 px-2 py-1 rounded bg-black/50 text-white text-xs">
          {label}
        </div>
      )}
    </div>
  )
}

// Local video self-view
function LocalVideoSlot({
  callObject,
  isVideoOff,
  label,
}: {
  callObject: DailyCall
  isVideoOff: boolean
  label?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!containerRef.current || isVideoOff) return
    const local = callObject.participants().local
    const track = local?.tracks.video?.persistentTrack
    if (!track) return

    const existing = containerRef.current.querySelector("video")
    if (existing) existing.remove()

    const video = document.createElement("video")
    video.autoplay = true
    video.playsInline = true
    video.muted = true // mute self-view
    video.srcObject = new MediaStream([track])
    video.style.cssText = "width:100%;height:100%;object-fit:cover;transform:scaleX(-1);"
    containerRef.current.appendChild(video)

    return () => {
      video.srcObject = null
      video.remove()
    }
  }, [callObject, isVideoOff])

  return (
    <div
      ref={containerRef}
      className="absolute bottom-4 right-4 w-28 h-20 sm:w-40 sm:h-28 rounded-xl overflow-hidden border-2 border-white/20 bg-zinc-800 z-20 shadow-lg"
    >
      {isVideoOff && (
        <div className="w-full h-full flex items-center justify-center">
          <VideoOff className="h-6 w-6 text-white/40" />
        </div>
      )}
      {label && (
        <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/50 text-white text-[10px]">
          {label}
        </div>
      )}
    </div>
  )
}

export function DailyVideoGrid({
  call,
  localLabel = "Vous",
  remoteLabel,
  remoteAvatarFallback,
  className,
}: DailyVideoGridProps) {
  const { connectionState, error, remoteParticipants, isVideoOff, callObject } = call

  if (connectionState === "idle" || connectionState === "connecting") {
    return (
      <div className={cn("bg-zinc-950 flex items-center justify-center", className)}>
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-white/60 text-sm">Connexion en cours...</p>
        </div>
      </div>
    )
  }

  if (connectionState === "error" && error) {
    return (
      <div className={cn("bg-zinc-950 flex items-center justify-center", className)}>
        <div className="flex flex-col items-center gap-3 text-center px-6">
          <WifiOff className="h-10 w-10 text-destructive" />
          <p className="text-white font-medium">Erreur de connexion</p>
          <p className="text-white/50 text-sm">{error}</p>
        </div>
      </div>
    )
  }

  if (connectionState === "reconnecting") {
    return (
      <div className={cn("bg-zinc-950 flex items-center justify-center", className)}>
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-yellow-400" />
          <p className="text-white/60 text-sm">Reconnexion...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn("relative bg-zinc-950 overflow-hidden", className)}>
      {/* Remote video – main area */}
      <div className="absolute inset-0">
        {remoteParticipants.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3">
            <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center">
              {remoteAvatarFallback ? (
                <span className="text-3xl font-semibold text-primary">{remoteAvatarFallback}</span>
              ) : (
                <User className="h-12 w-12 text-primary" />
              )}
            </div>
            {remoteLabel && <p className="text-white/60 text-sm">{remoteLabel}</p>}
            <div className="flex items-center gap-2 text-white/40 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>En attente...</span>
            </div>
          </div>
        ) : (
          callObject && (
            <RemoteVideoSlot
              participant={remoteParticipants[0]}
              callObject={callObject}
              label={remoteLabel}
              avatarFallback={remoteAvatarFallback}
            />
          )
        )}
      </div>

      {/* Local self-view PiP */}
      {callObject && (
        <LocalVideoSlot
          callObject={callObject}
          isVideoOff={isVideoOff}
          label={localLabel}
        />
      )}
    </div>
  )
}
