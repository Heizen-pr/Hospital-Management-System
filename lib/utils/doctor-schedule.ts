import type { Doctor, DaySchedule, WorkingHours } from "@/lib/data/doctors"

const DAY_KEYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const

const DEFAULT_WORKING_HOURS: WorkingHours = {
  monday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "18:00" } },
  tuesday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "18:00" } },
  wednesday: { morning: { start: "09:00", end: "12:00" }, afternoon: null },
  thursday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "18:00" } },
  friday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "16:00" } },
  saturday: null,
  sunday: null,
}

function isSlotBlock(v: unknown): v is { start: string; end: string } {
  if (v == null || typeof v !== "object") return false
  const o = v as Record<string, unknown>
  return typeof o.start === "string" && typeof o.end === "string"
}

/**
 * Un jour au format inscription medecin (Firestore) : { enabled, start, end }
 * Le code de prise de RDV attend { morning, afternoon }.
 */
function normalizeDaySchedule(raw: unknown): DaySchedule | null {
  if (raw == null) return null
  if (typeof raw !== "object") return null
  const d = raw as Record<string, unknown>

  if ("morning" in d || "afternoon" in d) {
    const morning = isSlotBlock(d.morning) ? (d.morning as { start: string; end: string }) : null
    const afternoon = isSlotBlock(d.afternoon) ? (d.afternoon as { start: string; end: string }) : null
    if (!morning && !afternoon) return null
    return { morning, afternoon }
  }

  if (typeof d.start === "string" && typeof d.end === "string") {
    if (d.enabled === false) return null
    return { morning: { start: d.start, end: d.end }, afternoon: null }
  }

  return null
}

/**
 * Accepte horaires type "morning/afternoon" OU legacy "enabled + start/end" (inscription pro / vieux seeds).
 */
export function normalizeWorkingHours(raw: unknown): WorkingHours {
  if (raw == null || typeof raw !== "object") {
    return { ...DEFAULT_WORKING_HOURS }
  }
  const r = raw as Record<string, unknown>
  const out: WorkingHours = { ...DEFAULT_WORKING_HOURS }
  for (const key of DAY_KEYS) {
    if (!(key in r)) continue
    const normalized = normalizeDaySchedule(r[key])
    if (normalized !== null) {
      out[key] = normalized
    } else {
      out[key] = null
    }
  }
  return out
}

/** Local calendar date YYYY-MM-DD (avoids UTC drift for "today"). */
export function getLocalISODate(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function getWorkingDayKeyForDate(dateStr: string): keyof WorkingHours {
  const d = new Date(`${dateStr}T12:00:00`)
  return DAY_KEYS[d.getDay()]
}

export function isDoctorClosedOnDate(doctor: Doctor, dateStr: string): boolean {
  const key = getWorkingDayKeyForDate(dateStr)
  const day = doctor.workingHours[key]
  if (day == null) return true
  if (!day.morning && !day.afternoon) return true
  return false
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + m
}

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

function generateSlotsInRange(start: string, end: string, slotMinutes: number): string[] {
  const slots: string[] = []
  let cur = parseTimeToMinutes(start)
  const endM = parseTimeToMinutes(end)
  while (cur + slotMinutes <= endM) {
    slots.push(formatMinutes(cur))
    cur += slotMinutes
  }
  return slots
}

function slotsForDaySchedule(day: DaySchedule | null, slotMinutes: number): string[] {
  if (!day) return []
  const out: string[] = []
  if (day.morning) {
    out.push(...generateSlotsInRange(day.morning.start, day.morning.end, slotMinutes))
  }
  if (day.afternoon) {
    out.push(...generateSlotsInRange(day.afternoon.start, day.afternoon.end, slotMinutes))
  }
  return [...new Set(out)].sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b))
}

export function getAvailableTimeSlotsForDoctor(
  doctor: Doctor,
  dateStr: string,
  slotMinutes: number
): string[] {
  if (isDoctorClosedOnDate(doctor, dateStr)) return []
  const key = getWorkingDayKeyForDate(dateStr)
  const day = doctor.workingHours[key]
  return slotsForDaySchedule(day, slotMinutes)
}

function appointmentBlocksSlot(
  aptTime: string,
  aptDurationMin: number,
  slotStart: string,
  slotDurationMin: number
): boolean {
  const a0 = parseTimeToMinutes(aptTime)
  const a1 = a0 + aptDurationMin
  const b0 = parseTimeToMinutes(slotStart)
  const b1 = b0 + slotDurationMin
  return a0 < b1 && b0 < a1
}

export function filterSlotsExcludingBookings(
  slots: string[],
  slotDurationMin: number,
  booked: Array<{ time: string; duration: number }>
): string[] {
  return slots.filter((slot) =>
    !booked.some((apt) => appointmentBlocksSlot(apt.time, apt.duration, slot, slotDurationMin))
  )
}
