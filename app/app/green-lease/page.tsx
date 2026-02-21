"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { mockData } from "@/lib/mock-data"
import { useBuildings } from "@/hooks/use-data"
import { FileText, Download, CheckCircle2, Clock, AlertCircle, Building2, Loader2 } from "lucide-react"
import { KPICard } from "@/components/kpi-card"
import type { LeaseStatus, Building } from "@/lib/types"
import Link from "next/link"

const LEASE_STYLES: Record<LeaseStatus, string> = {
  "None": "bg-secondary/30 text-muted-foreground border-border",
  "In review": "bg-status-warm/15 text-status-warm border-status-warm/30",
  "Signed intent": "bg-tier-2/15 text-tier-2 border-tier-2/30",
  "Signed": "bg-tier-1/15 text-tier-1 border-tier-1/30",
}

const LEASE_ICONS: Record<LeaseStatus, React.ComponentType<{ className?: string }>> = {
  "None": AlertCircle,
  "In review": Clock,
  "Signed intent": FileText,
  "Signed": CheckCircle2,
}

export default function GreenLeasePage() {
  const { data: dbBuildings = [], isLoading } = useBuildings()
  const buildingMap = new Map(dbBuildings.map(b => [b.building_id, b]))

  const projects = mockData.projects
  const leaseGroups = {
    "Signed": projects.filter(p => p.lease_status === "Signed"),
    "Signed intent": projects.filter(p => p.lease_status === "Signed intent"),
    "In review": projects.filter(p => p.lease_status === "In review"),
    "None": projects.filter(p => p.lease_status === "None"),
  }

  const totalSigned = leaseGroups["Signed"].length + leaseGroups["Signed intent"].length
  const totalInReview = leaseGroups["In review"].length
  const signedBudget = [...leaseGroups["Signed"], ...leaseGroups["Signed intent"]]
    .reduce((sum, p) => sum + p.estimated_budget_eur, 0)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Green Lease Tracker</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track green lease agreements across your projects and buildings.
          </p>
        </div>
        <Button variant="outline" size="sm" className="text-xs gap-1.5">
          <Download className="w-3 h-3" /> Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard label="Signed / Intent" value={totalSigned.toString()} sublabel="Active agreements" icon={CheckCircle2} />
        <KPICard label="In Review" value={totalInReview.toString()} sublabel="Awaiting signatures" icon={Clock} />
        <KPICard label="Budget Covered" value={`${(signedBudget / 1000).toFixed(0)}k EUR`} sublabel="Under signed leases" icon={FileText} />
        <KPICard label="Total Projects" value={projects.length.toString()} sublabel="Across all statuses" icon={Building2} />
      </div>

      <div className="space-y-6">
        {(Object.entries(leaseGroups) as [LeaseStatus, typeof projects][]).map(([status, group]) => {
          if (group.length === 0) return null
          const Icon = LEASE_ICONS[status]
          return (
            <div key={status}>
              <div className="flex items-center gap-2 mb-3">
                <Icon className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">{status}</h2>
                <Badge variant="secondary" className="text-xs">{group.length}</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {group.map(p => {
                  const building: Building | undefined = buildingMap.get(p.building_id) || mockData.buildings.find(b => b.building_id === p.building_id)
                  return (
                    <Card key={p.project_id} className="bg-card border-border/60 hover:border-primary/30 transition-colors">
                      <CardContent className="pt-4 pb-3 px-4">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="text-sm font-medium text-card-foreground">{p.project_id}</p>
                            {building && (
                              <p className="text-xs text-muted-foreground mt-0.5">{building.address_label}</p>
                            )}
                          </div>
                          <Badge variant="outline" className={`text-xs ${LEASE_STYLES[p.lease_status]}`}>
                            {p.lease_status}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs mt-3">
                          <div>
                            <span className="text-muted-foreground">Scope: </span>
                            <span className="text-card-foreground">{p.scope}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Budget: </span>
                            <span className="font-mono text-card-foreground">{(p.estimated_budget_eur / 1000).toFixed(0)}k</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Funding: </span>
                            <span className="text-card-foreground">{p.funding_status}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Role: </span>
                            <span className="text-card-foreground">{p.created_by_role}</span>
                          </div>
                        </div>
                        {building && (
                          <Link href={`/app/buildings/${building.building_id}`}>
                            <Button variant="ghost" size="sm" className="mt-2 text-xs text-primary p-0 h-auto">
                              View building details
                            </Button>
                          </Link>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
