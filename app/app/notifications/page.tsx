"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { mockData } from "@/lib/mock-data"
import { Bell, CheckCheck, Store, Users, FlaskConical, Building2 } from "lucide-react"

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  bid: Store,
  coalition: Users,
  scenario: FlaskConical,
  readiness: Building2,
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState(mockData.notifications)

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Bell className="w-5 h-5 text-primary" />
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
          </p>
        </div>
        <Button variant="outline" size="sm" className="text-xs gap-1.5" onClick={markAllRead}>
          <CheckCheck className="w-3 h-3" /> Mark All Read
        </Button>
      </div>

      <div className="space-y-2">
        {notifications.map(n => {
          const Icon = TYPE_ICONS[n.type] || Bell
          return (
            <Card
              key={n.id}
              className={`bg-card border-border/60 transition-colors ${!n.read ? "border-l-2 border-l-primary" : ""}`}
            >
              <CardContent className="pt-4 pb-3 px-4">
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0 ${!n.read ? "bg-primary/10" : "bg-secondary/30"}`}>
                    <Icon className={`w-4 h-4 ${!n.read ? "text-primary" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-medium ${!n.read ? "text-card-foreground" : "text-muted-foreground"}`}>{n.title}</p>
                      <span className="text-xs text-muted-foreground">{new Date(n.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                  </div>
                  {!n.read && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2" />}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
