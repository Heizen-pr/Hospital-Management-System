"use client"

/**
 * useDailyCall – React hook wrapping Daily.co JS SDK.
 *
 * Mirrors the same interface as the old useAgoraCall so that the UI
 * components need minimal changes.
 *
 * Flow:
 *  1. Call `join(roomName, isOwner)` – fetches a room URL + token from
 *     /api/daily-room, then calls DailyIframe.createCallObject().join()
 *  2. The hook exposes mute/video toggles, connection state, and the
 *     list of remote participants so the video grid can render them.
 *  3. Call `leave()` to hang up and destroy the call object.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import type DailyIframe from "@daily-co/daily-js"
import type { DailyCall, DailyParticipant } from "@daily-co/daily-js"

export type ConnectionState =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "error"

export interface RemoteParticipant {
  sessionId: string
  userName: string
  hasVideo: boolean
  hasAudio: boolean
  /** The participant object – pass to Daily's media helpers */
  dailyParticipant: DailyParticipant
}

export interface UseDailyCallOptions {
  /** Called when a remote participant leaves */
  onRemoteLeft?: (sessionId: string) => void
}

export interface UseDailyCallReturn {
  // State
  connectionState: ConnectionState
  error: string | null
  remoteParticipants: RemoteParticipant[]
  isMuted: boolean
  isVideoOff: boolean
  // Actions
  join: (roomName: string, isOwner?: boolean) => Promise<void>
  leave: () => Promise<void>
  toggleMute: () => void
  toggleVideo: () => void
  /** The Daily call object – pass to DailyVideoGrid for track rendering */
  callObject: DailyCall | null
}

export function useDailyCall(options?: UseDailyCallOptions): UseDailyCallReturn {
  const { onRemoteLeft } = options ?? {}

  const callRef = useRef<DailyCall | null>(null)
  const [connectionState, setConnectionState] = useState<ConnectionState>("idle")
  const [error, setError] = useState<string | null>(null)
  const [remoteParticipants, setRemoteParticipants] = useState<RemoteParticipant[]>([])
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [callObject, setCallObject] = useState<DailyCall | null>(null)

  const refreshParticipants = useCallback((call: DailyCall) => {
    const all = call.participants()
    const remote = Object.values(all).filter(p => !p.local)
    setRemoteParticipants(
      remote.map(p => ({
        sessionId: p.session_id,
        userName: p.user_name ?? "Participant",
        hasVideo: !!p.tracks.video?.state && p.tracks.video.state !== "off" && p.tracks.video.state !== "blocked",
        hasAudio: !!p.tracks.audio?.state && p.tracks.audio.state !== "off" && p.tracks.audio.state !== "blocked",
        dailyParticipant: p,
      }))
    )
  }, [])

  const join = useCallback(async (roomName: string, isOwner = false) => {
    if (callRef.current) return // already in a call
    setConnectionState("connecting")
    setError(null)

    try {
      // Fetch room URL + token from our Next.js API
      const res = await fetch("/api/daily-room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomName, isOwner }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Unknown error" }))
        throw new Error(body.error ?? "Failed to get room info")
      }

      const { url, token } = (await res.json()) as { url: string; token: string }

      // Dynamically import Daily SDK (browser only)
      const DailyIframeModule = await import("@daily-co/daily-js")
      const daily: typeof DailyIframe = DailyIframeModule.default

      const call = daily.createCallObject({
        audioSource: true,
        videoSource: true,
        dailyConfig: { experimentalChromeVideoMuteLightOff: true },
      })

      callRef.current = call
      setCallObject(call)

      // Wire up event listeners
      call
        .on("joining-meeting", () => setConnectionState("connecting"))
        .on("joined-meeting", () => {
          setConnectionState("connected")
          refreshParticipants(call)
        })
        .on("participant-joined", () => refreshParticipants(call))
        .on("participant-updated", () => refreshParticipants(call))
        .on("participant-left", (evt) => {
          refreshParticipants(call)
          if (evt?.participant?.session_id) {
            onRemoteLeft?.(evt.participant.session_id)
          }
        })
        .on("error", (evt) => {
          setError(evt?.errorMsg ?? "Connection error")
          setConnectionState("error")
        })
        .on("network-quality-change", (evt) => {
          if (evt?.quality === "very-low") setConnectionState("reconnecting")
          else if (connectionState === "reconnecting") setConnectionState("connected")
        })

      await call.join({ url, token })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Call failed"
      setError(msg)
      setConnectionState("error")
      callRef.current = null
      setCallObject(null)
    }
  }, [onRemoteLeft, refreshParticipants, connectionState])

  const leave = useCallback(async () => {
    if (!callRef.current) return
    try {
      await callRef.current.leave()
      callRef.current.destroy()
    } catch {
      // ignore
    }
    callRef.current = null
    setCallObject(null)
    setConnectionState("disconnected")
    setRemoteParticipants([])
    setIsMuted(false)
    setIsVideoOff(false)
  }, [])

  const toggleMute = useCallback(() => {
    if (!callRef.current) return
    const next = !isMuted
    callRef.current.setLocalAudio(!next)
    setIsMuted(next)
  }, [isMuted])

  const toggleVideo = useCallback(() => {
    if (!callRef.current) return
    const next = !isVideoOff
    callRef.current.setLocalVideo(!next)
    setIsVideoOff(next)
  }, [isVideoOff])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (callRef.current) {
        callRef.current.leave().catch(() => {})
        callRef.current.destroy()
        callRef.current = null
      }
    }
  }, [])

  return {
    connectionState,
    error,
    remoteParticipants,
    isMuted,
    isVideoOff,
    join,
    leave,
    toggleMute,
    toggleVideo,
    callObject,
  }
}
