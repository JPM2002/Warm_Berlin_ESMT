"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Settings, Database, Bell, Shield, Bookmark, Download } from "lucide-react"

export default function SettingsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Configure your platform preferences.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              Dataset
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Active Version</span>
              <Badge variant="secondary" className="text-xs font-mono">v2024.1</Badge>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Source</span>
              <span className="text-card-foreground">Provided dataset (2024)</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Clusters</span>
              <span className="font-mono text-card-foreground">300</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              Notification Preferences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {["New bids received", "Coalition thresholds", "Scenario changes", "Building readiness updates"].map(item => (
              <div key={item} className="flex items-center justify-between p-2 bg-secondary/20 rounded-md">
                <span className="text-xs text-card-foreground">{item}</span>
                <Badge variant="outline" className="text-[10px] border-tier-1/30 text-tier-1">On</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-primary" />
              Saved Views
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {["Tier-1 Mitte clusters", "High EPC F/G zones", "My portfolio overview"].map(view => (
              <div key={view} className="flex items-center justify-between p-2 bg-secondary/20 rounded-md">
                <span className="text-xs text-card-foreground">{view}</span>
                <Button variant="ghost" size="sm" className="text-xs h-6 text-primary">Load</Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Download className="w-4 h-4 text-primary" />
              Exports
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 justify-start">
              <Download className="w-3 h-3" /> Export Cluster Data (CSV)
            </Button>
            <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 justify-start">
              <Download className="w-3 h-3" /> Export Projects (CSV)
            </Button>
            <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 justify-start">
              <Download className="w-3 h-3" /> Generate Report (PDF)
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
