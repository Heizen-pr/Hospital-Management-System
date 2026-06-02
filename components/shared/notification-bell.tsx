"use client"

import { Bell, Calendar, FileText, MessageSquare } from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { Spinner } from "@/components/ui/spinner"
import { useNotifications, useMarkNotificationAsRead, useMarkAllNotificationsAsRead } from "@/lib/firebase/hooks"
import type { NotificationType } from "@/lib/firebase/types"

const iconMap: Record<NotificationType, typeof Bell> = {
  appointment: Calendar,
  message: MessageSquare,
  document: FileText,
  system: Bell,
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "A l'instant"
  if (diffMins < 60) return `Il y a ${diffMins} min`
  if (diffHours < 24) return `Il y a ${diffHours}h`
  if (diffDays < 7) return `Il y a ${diffDays}j`
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false)
  const { notifications, loading, unreadCount, refresh } = useNotifications()
  const { markAsRead } = useMarkNotificationAsRead()
  const { markAllAsRead } = useMarkAllNotificationsAsRead()

  const handleMarkAsRead = async (id: string) => {
    await markAsRead(id)
    refresh()
  }

  const handleMarkAllAsRead = async () => {
    await markAllAsRead()
    refresh()
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg hover:bg-muted transition-colors"
      >
        <Bell className="h-5 w-5 text-foreground" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center font-medium">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-border bg-card shadow-lg z-50 overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <h3 className="font-semibold text-foreground">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-primary hover:text-primary/80 transition-colors"
                >
                  Tout marquer comme lu
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {loading ? (
                <div className="flex justify-center py-8">
                  <Spinner className="h-6 w-6" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  Aucune notification
                </div>
              ) : (
                notifications.map((notification) => {
                  const Icon = iconMap[notification.type]
                  return (
                    <div
                      key={notification.id}
                      className={cn(
                        "flex gap-3 p-4 border-b border-border last:border-0 hover:bg-muted/50 transition-colors cursor-pointer",
                        !notification.read && "bg-primary/5"
                      )}
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      <div className={cn(
                        "h-9 w-9 rounded-full flex items-center justify-center shrink-0",
                        notification.type === "appointment" && "bg-primary/10 text-primary",
                        notification.type === "message" && "bg-accent/10 text-accent",
                        notification.type === "document" && "bg-warning/10 text-warning",
                        notification.type === "system" && "bg-muted text-muted-foreground"
                      )}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className={cn(
                            "text-sm truncate",
                            !notification.read ? "font-semibold text-foreground" : "text-foreground"
                          )}>
                            {notification.title}
                          </p>
                          {!notification.read && (
                            <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-1.5" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {formatRelativeTime(notification.createdAt)}
                        </p>
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <div className="p-3 border-t border-border">
              <button className="w-full text-sm text-primary hover:text-primary/80 transition-colors">
                Voir toutes les notifications
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
