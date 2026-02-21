"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { KPICard } from "@/components/kpi-card"
import { TierBadge, ReadinessBadge } from "@/components/tier-badge"
import { useBuildings, useClusters } from "@/hooks/use-data"
import {
  Target, Copy, Mail, Users, TrendingUp,
  Building2, ChevronRight, MapPin, Zap
} from "lucide-react"
import type { PipelineStage, Building, Cluster } from "@/lib/types"

const STAGES: PipelineStage[] = ["Identified", "Contacted", "Meeting booked", "Contract signed"]

const STAGE_COLORS: Record<PipelineStage, string> = {
  "Identified": "bg-status-cold/15 text-status-cold border-status-cold/30",
  "Contacted": "bg-status-warm/15 text-status-warm border-status-warm/30",
  "Meeting booked": "bg-tier-2/15 text-tier-2 border-tier-2/30",
  "Contract signed": "bg-tier-1/15 text-tier-1 border-tier-1/30",
}

interface Lead {
  building: Building
  cluster: Cluster | undefined
  stage: PipelineStage
}

export default function LeadGeneratorPage() {
  const { data: dbBuildings = [], isLoading: loadingBuildings } = useBuildings({ limit: 100 })
  const { data: dbClusters = [], isLoading: loadingClusters } = useClusters()
  const [leadStages, setLeadStages] = useState<Record<string, PipelineStage>>({})

  const leads: Lead[] = dbBuildings
    .filter(b => b.consent_contact_available && (b.epc_rating === "F" || b.epc_rating === "G" || b.epc_rating === "E"))
    .slice(0, 20)
    .map((b, i) => ({
      building: b,
      cluster: dbClusters.find(c => c.cluster_id === b.cluster_id),
      stage: STAGES[Math.min(Math.floor(i / 5), 3)]
    }))

  // Build default stages from leads if not yet populated
  const effectiveStages: Record<string, PipelineStage> = leads.reduce((acc, l) => {
    acc[l.building.building_id] = leadStages[l.building.building_id] || l.stage
    return acc
  }, {} as Record<string, PipelineStage>)

  const stageCount = STAGES.map(s => ({
    stage: s,
    count: Object.values(effectiveStages).filter(v => v === s).length
  }))

  const totalHeatingSpend = leads.reduce((sum, l) => {
    const cluster = l.cluster
    return sum + (cluster ? cluster.heating_spend_est_eur / cluster.building_count : 0)
  }, 0)

  if (loadingBuildings || loadingClusters) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Target className="w-8 h-8 animate-pulse text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" />
          Consultant Lead Generator
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Identify high-opportunity buildings, contact consent-gated owners, and track your outreach pipeline.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard label="Total Leads" value={leads.length.toString()} sublabel="Consent-available, EPC E-G" icon={Target} />
        <KPICard label="Heating Exposure" value={`${(totalHeatingSpend / 1000).toFixed(0)}k EUR`} sublabel="Estimated annual spend" icon={Zap} />
        <KPICard label="Meetings Booked" value={stageCount.find(s => s.stage === "Meeting booked")?.count.toString() || "0"} icon={Users} />
        <KPICard label="Contracts Signed" value={stageCount.find(s => s.stage === "Contract signed")?.count.toString() || "0"} icon={TrendingUp} />
      </div>

      {/* Pipeline funnel */}
      <Card className="bg-card border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-card-foreground">Pipeline Funnel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            {stageCount.map((s, i) => (
              <div key={s.stage} className="flex-1 flex items-center gap-2">
                <div className={`flex-1 p-3 rounded-md text-center ${STAGE_COLORS[s.stage].split(" ")[0]}`}>
                  <p className="text-lg font-mono font-bold text-card-foreground">{s.count}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{s.stage}</p>
                </div>
                {i < stageCount.length - 1 && (
                  <ChevronRight className="w-4 h-4 text-muted-foreground/30 flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Lead cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Leads</h2>
          <Badge variant="secondary" className="text-xs">{leads.length} leads</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {leads.map(lead => {
            const currentStage = effectiveStages[lead.building.building_id] || lead.stage
            return (
              <Card key={lead.building.building_id} className="bg-card border-border/60 hover:border-primary/30 transition-colors">
                <CardContent className="pt-4 pb-3 px-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-card-foreground">{lead.building.address_label}</p>
                        <p className="text-xs text-muted-foreground">{lead.cluster?.district}</p>
                      </div>
                    </div>
                    {lead.cluster && <TierBadge tier={lead.cluster.tier} />}
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 mb-3">
                    <div className="text-xs">
                      <span className="text-muted-foreground block">EPC</span>
                      <span className="font-mono text-card-foreground">{lead.building.epc_rating}</span>
                    </div>
                    <div className="text-xs">
                      <span className="text-muted-foreground block">Units</span>
                      <span className="font-mono text-card-foreground">{lead.building.unit_count}</span>
                    </div>
                    <div className="text-xs">
                      <span className="text-muted-foreground block">Built</span>
                      <span className="font-mono text-card-foreground">{lead.building.year_built}</span>
                    </div>
                  </div>

                  <ReadinessBadge status={lead.building.readiness_status} />

                  <div className="mt-3 flex items-center gap-2">
                    <Select
                      value={currentStage}
                      onValueChange={(v) => setLeadStages(prev => ({ ...prev, [lead.building.building_id]: v as PipelineStage }))}
                    >
                      <SelectTrigger className="h-7 text-xs flex-1 bg-secondary/30 border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGES.map(s => (
                          <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="outline" size="icon" className="h-7 w-7" title="Copy outreach email">
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button variant="outline" size="icon" className="h-7 w-7" title="Send email">
                      <Mail className="w-3 h-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
