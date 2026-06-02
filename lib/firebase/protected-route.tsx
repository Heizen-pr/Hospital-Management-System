"use client"

// Protected Route Component
// =========================
// Wraps routes that require authentication.
// Redirects to login if not authenticated.
// Checks role-based access.

import { useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "./auth-context"
import type { UserRole } from "./types"

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (loading) return

    // Not authenticated - redirect to login
    if (!user || !profile) {
      // Determine which login page to redirect to based on the route
      const roleFromPath = pathname.split("/")[1] // e.g., "patient", "doctor", "assistant"
      const validRoles = ["patient", "doctor", "assistant"]
      const loginRole = validRoles.includes(roleFromPath) ? roleFromPath : "patient"
      
      router.replace(`/login/${loginRole}`)
      return
    }

    // Check role-based access
    if (allowedRoles && !allowedRoles.includes(profile.role)) {
      // Redirect to the user's correct dashboard
      router.replace(`/${profile.role}`)
      return
    }
  }, [user, profile, loading, router, pathname, allowedRoles])

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Chargement...</p>
        </div>
      </div>
    )
  }

  // Not authenticated or wrong role
  if (!user || !profile) {
    return null
  }

  // Check role access
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return null
  }

  return <>{children}</>
}

// HOC version for page-level protection
export function withProtectedRoute<P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles?: UserRole[]
) {
  return function ProtectedComponent(props: P) {
    return (
      <ProtectedRoute allowedRoles={allowedRoles}>
        <Component {...props} />
      </ProtectedRoute>
    )
  }
}
