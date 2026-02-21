"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { KPICard } from "@/components/kpi-card"
import { ReadinessBadge } from "@/components/tier-badge"
import { mockData } from "@/lib/mock-data"
import { useClusters, useContractors, useBuildings } from "@/hooks/use-data"
import { useRole } from "@/lib/role-context"
import {
  Package, Building2, Euro, MapPin, Wrench, Users, Send, Download
} from "lucide-react"

import type { Cluster, Contractor, Building } from "@/lib/types"

interface BundleCandidate {
  id: string
  district: string
  clusterId: string
  projects: typeof mockData.projects
  totalBuildings: number
  totalUnits: number
  totalBudget: number
  scopesMix: string[]
}

function generateBundles(clusters: Cluster[], contractors: Contractor[]): BundleCandidate[] {
  const readyProjects = mockData.projects.filter(
    p => p.readiness_status === "Ready" || p.readiness_status === "Urgent"
  )

  const byCluster: Record<string, typeof mockData.projects> = {}
  for (const p of readyProjects) {
    const building = mockData.buildings.find(b => b.building_id === p.building_id)
    if (building) {
      if (!byCluster[building.cluster_id]) byCluster[building.cluster_id] = []
      byCluster[building.cluster_id].push(p)
    }
  }

  return Object.entries(byCluster)
    .filter(([, projects]) => projects.length >= 2)
    .map(([clusterId, projects], i) => {
      const cluster = clusters.find(c => c.cluster_id === clusterId)
      const buildings = projects.map(p => mockData.buildings.find(b => b.building_id === p.building_id)).filter(Boolean)
      const totalBudget = projects.reduce((sum, p) => sum + p.estimated_budget_eur, 0)
      const scopes = [...new Set(projects.map(p => p.scope))]

      return {
        id: `bundle-${i}`,
        district: cluster?.district || "Unknown",
        clusterId,
        projects,
        totalBuildings: buildings.length,
        totalUnits: buildings.reduce((sum, b) => sum + (b?.unit_count || 0), 0),
        totalBudget,
        scopesMix: scopes,
      }
    })
    .filter(b => {
      const minContract = contractors.length > 0
        ? Math.min(...contractors.map(c => c.min_contract_eur))
        : 10000
      return b.totalBudget >= minContract
    })
    .sort((a, b) => b.totalBudget - a.totalBudget)
}

export default function BundlesPage() {
  const { role } = useRole()
  const { data: dbClusters = [] } = useClusters()
  const { data: dbContractors = [] } = useContractors()
  const bundles = generateBundles(dbClusters, dbContractors)
  const totalBudget = bundles.reduce((sum, b) => sum + b.totalBudget, 0)
  const totalProjects = bundles.reduce((sum, b) => sum + b.projects.length, 0)

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            Area Contract Bundles
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Clusters with multiple ready projects that can be combined into area contracts for efficiency.
          </p>
        </div>
        <Button variant="outline" size="sm" className="text-xs gap-1.5">
          <Download className="w-3 h-3" /> Export Bundles
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard label="Bundle Candidates" value={bundles.length.toString()} sublabel="Multi-project clusters" icon={Package} />
        <KPICard label="Total Projects" value={totalProjects.toString()} sublabel="Ready/Urgent projects" icon={Wrench} />
        <KPICard label="Aggregate Budget" value={`${(totalBudget / 1000).toFixed(0)}k EUR`} sublabel="Combined" icon={Euro} />
        <KPICard label="Contractors" value={dbContractors.length.toString()} sublabel="Available capacity" icon={Users} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {bundles.map(bundle => (
          <Card key={bundle.id} className="bg-card border-border/60 hover:border-primary/30 transition-colors">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                    <Package className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-medium text-card-foreground">
                      {bundle.district} Bundle
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Cluster {bundle.clusterId}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs font-mono">
                  {(bundle.totalBudget / 1000).toFixed(0)}k EUR
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-4 gap-2">
                <div className="text-center p-2 bg-secondary/30 rounded-md">
                  <p className="text-xs text-muted-foreground">Buildings</p>
                  <p className="font-mono text-sm font-semibold text-card-foreground">{bundle.totalBuildings}</p>
                </div>
                <div className="text-center p-2 bg-secondary/30 rounded-md">
                  <p className="text-xs text-muted-foreground">Units</p>
                  <p className="font-mono text-sm font-semibold text-card-foreground">{bundle.totalUnits}</p>
                </div>
                <div className="text-center p-2 bg-secondary/30 rounded-md">
                  <p className="text-xs text-muted-foreground">Projects</p>
                  <p className="font-mono text-sm font-semibold text-card-foreground">{bundle.projects.length}</p>
                </div>
                <div className="text-center p-2 bg-secondary/30 rounded-md">
                  <p className="text-xs text-muted-foreground">Scopes</p>
                  <p className="font-mono text-sm font-semibold text-card-foreground">{bundle.scopesMix.length}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {bundle.scopesMix.map(scope => (
                  <Badge key={scope} variant="outline" className="text-[10px] border-border text-muted-foreground">
                    {scope.replace(/_/g, " ")}
                  </Badge>
                ))}
              </div>

              {/* Individual projects in bundle */}
              <div className="space-y-1.5">
                {bundle.projects.slice(0, 3).map(p => {
                  const bld = mockData.buildings.find(b => b.building_id === p.building_id)
                  return (
                    <div key={p.project_id} className="flex items-center justify-between p-2 bg-secondary/20 rounded-md">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3 h-3 text-muted-foreground" />
                        <span className="text-xs text-card-foreground">{bld?.address_label || p.project_id}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <ReadinessBadge status={p.readiness_status} />
                        <span className="text-xs font-mono text-muted-foreground">
                          {(p.estimated_budget_eur / 1000).toFixed(0)}k
                        </span>
                      </div>
                    </div>
                  )
                })}
                {bundle.projects.length > 3 && (
                  <p className="text-xs text-muted-foreground text-center py-1">
                    + {bundle.projects.length - 3} more projects
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                {role === "contractor" && (
                  <Button size="sm" className="text-xs gap-1.5 bg-primary text-primary-foreground flex-1">
                    <Send className="w-3 h-3" /> Request Bundle Bid
                  </Button>
                )}
                {(role === "admin" || role === "landlord") && (
                  <Button variant="outline" size="sm" className="text-xs gap-1.5 flex-1">
                    <Package className="w-3 h-3" /> Publish Bundle
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {bundles.length === 0 && (
        <Card className="bg-card border-border/60">
          <CardContent className="py-12 text-center">
            <Package className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No bundle candidates found.</p>
            <p className="text-xs text-muted-foreground mt-1">
              Bundles require multiple Ready or Urgent projects in the same cluster with sufficient aggregate budget.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
