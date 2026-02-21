"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { TierBadge } from "@/components/tier-badge"
import { KPICard } from "@/components/kpi-card"
import { mockData } from "@/lib/mock-data"
import { useClusters } from "@/hooks/use-data"
import { useRole } from "@/lib/role-context"
import {
  Users, Building2, PlusCircle, Mail, Calculator, FileText,
  ShieldCheck, Eye, ArrowRight, MapPin
} from "lucide-react"
import type { Coalition, CoalitionStatus } from "@/lib/types"

const STATUS_COLORS: Record<CoalitionStatus, string> = {
  "Forming": "bg-status-cold/15 text-status-cold border-status-cold/30",
  "Near threshold": "bg-status-warm/15 text-status-warm border-status-warm/30",
  "Qualified": "bg-tier-1/15 text-tier-1 border-tier-1/30",
  "Contracting": "bg-primary/15 text-primary border-primary/30",
}

function CoalitionCard({ coalition }: { coalition: Coalition }) {
  const { role } = useRole()
  const { data: dbClusters = [] } = useClusters()
  const cluster = dbClusters.find(c => c.cluster_id === coalition.cluster_id)
  const progressPercent = coalition.target_adoption_percent > 0
    ? Math.min((coalition.current_adoption_percent / coalition.target_adoption_percent) * 100, 100)
    : 0
  const aggregateBudget = mockData.projects
    .filter(p => p.coalition_id === coalition.coalition_id)
    .reduce((sum, p) => sum + p.estimated_budget_eur, 0)

  return (
    <Card className="bg-card border-border/60 hover:border-primary/30 transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <div>
              <CardTitle className="text-sm font-medium text-card-foreground">
                Coalition {coalition.coalition_id}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {cluster?.district || "Unknown district"}
              </p>
            </div>
          </div>
          <Badge variant="outline" className={`text-xs ${STATUS_COLORS[coalition.status]}`}>
            {coalition.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-3 space-y-3">
        <div>
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
            <span>Adoption Progress</span>
            <span className="font-mono">
              {(coalition.current_adoption_percent * 100).toFixed(0)}% / {(coalition.target_adoption_percent * 100).toFixed(0)}%
            </span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="text-center p-2 bg-secondary/30 rounded-md">
            <p className="text-xs text-muted-foreground">Buildings</p>
            <p className="font-mono text-sm font-semibold text-card-foreground">{coalition.pledged_buildings_count}</p>
          </div>
          <div className="text-center p-2 bg-secondary/30 rounded-md">
            <p className="text-xs text-muted-foreground">Units</p>
            <p className="font-mono text-sm font-semibold text-card-foreground">{coalition.pledged_units}</p>
          </div>
          <div className="text-center p-2 bg-secondary/30 rounded-md">
            <p className="text-xs text-muted-foreground">Budget</p>
            <p className="font-mono text-sm font-semibold text-card-foreground">
              {aggregateBudget > 0 ? `${(aggregateBudget / 1000).toFixed(0)}k` : "--"}
            </p>
          </div>
        </div>

        {cluster && (
          <div className="flex items-center gap-2">
            <TierBadge tier={cluster.tier} />
            <span className="text-xs text-muted-foreground">
              Cluster {cluster.cluster_id}
            </span>
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-0 pb-3 flex flex-wrap gap-2">
        {(role === "landlord" || role === "admin") && (
          <>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <Building2 className="w-3 h-3" /> Pledge Building
            </Button>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <Mail className="w-3 h-3" /> Invite Tenants
            </Button>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <Calculator className="w-3 h-3" /> Funding Matcher
            </Button>
          </>
        )}
        {role === "tenant" && (
          <>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <Eye className="w-3 h-3" /> View Proposal
            </Button>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <Calculator className="w-3 h-3" /> Protection Calc
            </Button>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <FileText className="w-3 h-3" /> Sign Green Lease
            </Button>
          </>
        )}
        {role === "energy_company" && (
          <>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <ShieldCheck className="w-3 h-3" /> Priority Zone
            </Button>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 h-7">
              <ArrowRight className="w-3 h-3" /> Offer Program
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  )
}

function NearbyClusterCard({ cluster }: { cluster: (typeof mockData.clusters)[0] }) {
  return (
    <Card className="bg-card border-border/60">
      <CardContent className="pt-4 pb-3 px-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium text-card-foreground">{cluster.district}</p>
              <p className="text-xs text-muted-foreground">Cluster {cluster.cluster_id}</p>
            </div>
          </div>
          <TierBadge tier={cluster.tier} />
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          <div className="text-xs">
            <span className="text-muted-foreground">Buildings: </span>
            <span className="font-mono text-card-foreground">{cluster.building_count}</span>
          </div>
          <div className="text-xs">
            <span className="text-muted-foreground">Units: </span>
            <span className="font-mono text-card-foreground">{cluster.unit_count}</span>
          </div>
          <div className="text-xs">
            <span className="text-muted-foreground">Break-even: </span>
            <span className="font-mono text-card-foreground">{(cluster.break_even_adoption * 100).toFixed(0)}%</span>
          </div>
          <div className="text-xs">
            <span className="text-muted-foreground">Spend: </span>
            <span className="font-mono text-card-foreground">{(cluster.heating_spend_est_eur / 1000).toFixed(0)}k</span>
          </div>
        </div>
        <Button variant="outline" size="sm" className="w-full mt-3 text-xs gap-1.5 h-7">
          <PlusCircle className="w-3 h-3" /> Start Coalition
        </Button>
      </CardContent>
    </Card>
  )
}

export default function CoalitionsHub() {
  const { role } = useRole()
  const { data: allClusters = [] } = useClusters()
  const coalitions = mockData.coalitions
  const myCoalitions = coalitions.slice(0, 5)
  const nearbyClusters = allClusters
    .filter(c => c.tier === "Tier-1" || c.tier === "Tier-2")
    .slice(0, 6)

  const totalPledgedUnits = coalitions.reduce((sum, c) => sum + c.pledged_units, 0)
  const qualifiedCount = coalitions.filter(c => c.status === "Qualified" || c.status === "Contracting").length
  const averageAdoption = coalitions.reduce((sum, c) => sum + c.current_adoption_percent, 0) / coalitions.length

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Coalition Hub</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Coordinate with building owners and tenants to reach adoption thresholds for heat transition projects.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard
          label="Active Coalitions"
          value={coalitions.length.toString()}
          sublabel="Across all districts"
          icon={Users}
        />
        <KPICard
          label="Pledged Units"
          value={totalPledgedUnits.toLocaleString()}
          sublabel="Total across coalitions"
          icon={Building2}
        />
        <KPICard
          label="Qualified / Contracting"
          value={qualifiedCount.toString()}
          sublabel="Ready for project execution"
          icon={ShieldCheck}
        />
        <KPICard
          label="Avg Adoption"
          value={`${(averageAdoption * 100).toFixed(1)}%`}
          sublabel="Average current adoption"
          formula="avg(current_adoption_percent)"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column: Nearby clusters */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
              {role === "landlord" || role === "tenant" ? "Clusters Near You" : "Eligible Clusters"}
            </h2>
            <Badge variant="secondary" className="text-xs">{nearbyClusters.length} found</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {nearbyClusters.map(c => (
              <NearbyClusterCard key={c.cluster_id} cluster={c} />
            ))}
          </div>
        </div>

        {/* Right column: My Coalitions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">My Coalitions</h2>
            <Badge variant="secondary" className="text-xs">{myCoalitions.length} active</Badge>
          </div>
          <div className="space-y-3">
            {myCoalitions.map(c => (
              <CoalitionCard key={c.coalition_id} coalition={c} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
