"use client"

import { ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { NotificationBell } from "./notification-bell"
import { ThemeToggle } from "./theme-toggle"

interface HeaderProps {
  title: string
  showBack?: boolean
  showNotifications?: boolean
  showThemeToggle?: boolean
  onBack?: () => void
}

export function Header({ 
  title, 
  showBack = false, 
  showNotifications = true,
  showThemeToggle = true,
  onBack
}: HeaderProps) {
  const router = useRouter()

  const handleBack = () => {
    if (onBack) {
      onBack()
    } else {
      router.back()
    }
  }

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border">
      <div className="flex items-center justify-between h-14 px-4">
        <div className="flex items-center gap-3">
          {showBack && (
            <button
              onClick={handleBack}
              className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors"
            >
              <ArrowLeft className="h-5 w-5 text-foreground" />
            </button>
          )}
          <h1 className="font-semibold text-lg text-foreground">{title}</h1>
        </div>
        <div className="flex items-center gap-1">
          {showThemeToggle && <ThemeToggle />}
          {showNotifications && <NotificationBell />}
        </div>
      </div>
    </header>
  )
}
