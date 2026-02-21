"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { KPICard } from "@/components/kpi-card"
import { ReadinessBadge } from "@/components/tier-badge"
import { mockData } from "@/lib/mock-data"
import { useClusters, useContractors } from "@/hooks/use-data"
import {
  Store, MapPin, Euro, Clock, Filter, Star, ShieldCheck,
  Wrench, AlertTriangle, Building2, ChevronDown, Settings2
} from "lucide-react"
import Link from "next/link"
import type { ReadinessStatus, ProjectScope } from "@/lib/types"

const READINESS_ORDER: Record<ReadinessStatus, number> = { "Urgent": 4, "Ready": 3, "Warm": 2, "Cold": 1 }

interface Weights {
  budget: number
  proximity: number
  urgency: number
  readiness: number
}

function normalize(val: number, min: number, max: number) {
  if (max === min) return 0
  return (val - min) / (max - min)
}

export default function MarketplacePage() {
  const [districtFilter, setDistrictFilter] = useState<string>("all")
  const [budgetMin, setBudgetMin] = useState(0)
  const [budgetMax, setBudgetMax] = useState(100000)
  const [scopeFilter, setScopeFilter] = useState<string>("all")
  const [showWeightsEditor, setShowWeightsEditor] = useState(false)
  const [weights, setWeights] = useState<Weights>({ budget: 0.3, proximity: 0.2, urgency: 0.25, readiness: 0.25 })

  const { data: dbClusters = [] } = useClusters()
  const { data: dbContractors = [] } = useContractors()
  const projects = mockData.projects
  const buildings = mockData.buildings

  const enrichedProjects = useMemo(() => {
    return projects
      .map(p => {
        const building = buildings.find(b => b.building_id === p.building_id)
        return { ...p, building }
      })
      .filter(p => p.building)
      .filter(p => {
        if (districtFilter !== "all") {
          const cluster = dbClusters.find(c => c.cluster_id === p.building!.cluster_id)
          if (cluster && cluster.district !== districtFilter) return false
        }
        if (p.estimated_budget_eur < budgetMin || p.estimated_budget_eur > budgetMax) return false
        if (scopeFilter !== "all" && p.scope !== scopeFilter) return false
        return true
      })
  }, [projects, buildings, dbClusters, districtFilter, budgetMin, budgetMax, scopeFilter])

  const scored = useMemo(() => {
    const budgets = enrichedProjects.map(p => p.estimated_budget_eur)
    const readinesses = enrichedProjects.map(p => READINESS_ORDER[p.readiness_status])
    const minBud = Math.min(...budgets, 0)
    const maxBud = Math.max(...budgets, 1)
    const minRead = Math.min(...readinesses, 0)
    const maxRead = Math.max(...readinesses, 1)

    return enrichedProjects
      .map(p => {
        const hasDeadline = p.subsidy_deadline_date ? 1 : 0
        const urgency = hasDeadline * 0.8 + READINESS_ORDER[p.readiness_status] * 0.2
        const score =
          weights.budget * normalize(p.estimated_budget_eur, minBud, maxBud) +
          weights.urgency * urgency +
          weights.readiness * normalize(READINESS_ORDER[p.readiness_status], minRead, maxRead) +
          weights.proximity * 0.5 // placeholder proximity
        return { ...p, score }
      })
      .sort((a, b) => b.score - a.score)
  }, [enrichedProjects, weights])

  const districts = [...new Set(dbClusters.map(c => c.district))].sort()
  const totalBudget = scored.reduce((sum, p) => sum + p.estimated_budget_eur, 0)
  const urgentCount = scored.filter(p => p.readiness_status === "Urgent" || p.readiness_status === "Ready").length

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Store className="w-5 h-5 text-primary" />
            Contractor Marketplace
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Find and bid on heat transition projects ranked by transparent scoring.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="text-xs gap-1.5"
          onClick={() => setShowWeightsEditor(!showWeightsEditor)}
        >
          <Settings2 className="w-3 h-3" /> Edit Ranking Weights
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard label="Available Projects" value={scored.length.toString()} sublabel="Matching filters" icon={Wrench} />
        <KPICard label="Total Budget" value={`${(totalBudget / 1000).toFixed(0)}k EUR`} sublabel="Aggregate" icon={Euro} />
        <KPICard label="Urgent / Ready" value={urgentCount.toString()} sublabel="High priority" icon={AlertTriangle} />
        <KPICard label="Districts" value={districts.length.toString()} sublabel="Berlin areas" icon={MapPin} />
      </div>

      {/* Weights editor */}
      {showWeightsEditor && (
        <Card className="bg-card border-primary/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-primary" />
              Ranking Weight Editor
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {"contractor_score = w_budget * normalize(budget) + w_proximity * normalize(1/distance) + w_urgency * normalize(urgency) + w_readiness * normalize(readiness_level)"}
            </p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(Object.keys(weights) as (keyof Weights)[]).map(key => (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs text-muted-foreground capitalize">{key}</label>
                    <span className="text-xs font-mono text-card-foreground">{weights[key].toFixed(2)}</span>
                  </div>
                  <Slider
                    value={[weights[key]]}
                    min={0}
                    max={1}
                    step={0.05}
                    onValueChange={([v]) => setWeights(prev => ({ ...prev, [key]: v }))}
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Sum: <span className="font-mono">{Object.values(weights).reduce((a, b) => a + b, 0).toFixed(2)}</span>
              {Math.abs(Object.values(weights).reduce((a, b) => a + b, 0) - 1) > 0.01 && (
                <span className="text-tier-not-viable ml-2">(Weights should sum to 1.0)</span>
              )}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters sidebar */}
        <Card className="bg-card border-border/60 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-xs text-muted-foreground block mb-1.5">District</label>
              <Select value={districtFilter} onValueChange={setDistrictFilter}>
                <SelectTrigger className="h-8 text-xs bg-secondary/30 border-border">
                  <SelectValue placeholder="All Districts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All Districts</SelectItem>
                  {districts.map(d => (
                    <SelectItem key={d} value={d} className="text-xs">{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs text-muted-foreground block mb-1.5">Scope</label>
              <Select value={scopeFilter} onValueChange={setScopeFilter}>
                <SelectTrigger className="h-8 text-xs bg-secondary/30 border-border">
                  <SelectValue placeholder="All Scopes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" className="text-xs">All Scopes</SelectItem>
                  <SelectItem value="district_heating_connection" className="text-xs">District Heating</SelectItem>
                  <SelectItem value="envelope" className="text-xs">Envelope</SelectItem>
                  <SelectItem value="hvac" className="text-xs">HVAC</SelectItem>
                  <SelectItem value="both" className="text-xs">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-muted-foreground">Budget Range (EUR)</label>
                <span className="text-xs font-mono text-card-foreground">{(budgetMin/1000).toFixed(0)}k - {(budgetMax/1000).toFixed(0)}k</span>
              </div>
              <Slider
                value={[budgetMin, budgetMax]}
                min={0}
                max={100000}
                step={5000}
                onValueChange={([min, max]) => { setBudgetMin(min); setBudgetMax(max) }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Project leads */}
        <div className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Ranked Projects</h2>
            <Badge variant="secondary" className="text-xs">{scored.length} results</Badge>
          </div>
          <div className="space-y-3">
            {scored.slice(0, 15).map((p, rank) => (
              <Card key={p.project_id} className="bg-card border-border/60 hover:border-primary/30 transition-colors">
                <CardContent className="pt-4 pb-3 px-4">
                  <div className="flex items-start gap-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-secondary/50 text-xs font-mono text-muted-foreground flex-shrink-0">
                      #{rank + 1}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <Link href={`/app/projects/${p.project_id}`} className="text-sm font-medium text-card-foreground hover:text-primary transition-colors">
                            {p.project_id}
                          </Link>
                          {p.building && (
                            <p className="text-xs text-muted-foreground mt-0.5">{p.building.address_label}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <ReadinessBadge status={p.readiness_status} />
                          <div className="text-right">
                            <p className="text-sm font-mono font-semibold text-card-foreground">
                              {(p.estimated_budget_eur / 1000).toFixed(0)}k EUR
                            </p>
                            <p className="text-xs text-muted-foreground">Score: {p.score.toFixed(3)}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Wrench className="w-3 h-3" /> {p.scope.replace(/_/g, " ")}
                        </span>
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3" /> {p.building?.unit_count} units
                        </span>
                        <span className="flex items-center gap-1">
                          <Euro className="w-3 h-3" /> Funding: {p.funding_status}
                        </span>
                        {p.subsidy_deadline_date && (
                          <span className="flex items-center gap-1 text-tier-not-viable">
                            <Clock className="w-3 h-3" /> Deadline: {p.subsidy_deadline_date}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link href={`/app/projects/${p.project_id}`}>
                      <Button variant="outline" size="sm" className="text-xs gap-1.5 flex-shrink-0">
                        View & Bid
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
