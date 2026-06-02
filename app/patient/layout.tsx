"use client"

import { BottomNav } from "@/components/shared/bottom-nav"
import { ProtectedRoute } from "@/lib/firebase/protected-route"

export default function PatientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ProtectedRoute allowedRoles={["patient"]}>
      <div className="min-h-screen bg-background pb-20">
        {children}
        <BottomNav />
      </div>
    </ProtectedRoute>
  )
}
