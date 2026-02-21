"use client"

import { use, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ReadinessBadge } from "@/components/tier-badge"
import { KPICard } from "@/components/kpi-card"
import { mockData } from "@/lib/mock-data"
import { useContractors } from "@/hooks/use-data"
import { useRole } from "@/lib/role-context"
import {
  Wrench, Euro, Building2, Clock, FileText, Upload,
  Award, Users, CheckCircle2, Send
} from "lucide-react"
import type { BidStatus } from "@/lib/types"

const BID_STYLES: Record<BidStatus, string> = {
  "Submitted": "bg-status-cold/15 text-status-cold border-status-cold/30",
  "Shortlisted": "bg-status-warm/15 text-status-warm border-status-warm/30",
  "Won": "bg-tier-1/15 text-tier-1 border-tier-1/30",
  "Lost": "bg-tier-not-viable/15 text-tier-not-viable border-tier-not-viable/30",
}

export default function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { role } = useRole()
  const { data: dbContractors = [] } = useContractors()
  const project = mockData.projects.find(p => p.project_id === id) || mockData.projects[0]
  const building = mockData.buildings.find(b => b.building_id === project.building_id)
  const bids = mockData.bids.filter(b => b.project_id === project.project_id)
  const [bidAmount, setBidAmount] = useState("")
  const [bidTimeline, setBidTimeline] = useState("")
  const [bidNotes, setBidNotes] = useState("")

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Wrench className="w-5 h-5 text-primary" />
            {project.project_id}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            {building && <span className="text-sm text-muted-foreground">{building.address_label}</span>}
            <ReadinessBadge status={project.readiness_status} />
            <Badge variant="secondary" className="text-xs">{project.scope.replace(/_/g, " ")}</Badge>
          </div>
        </div>
        {(role === "landlord" || role === "admin") && (
          <Button size="sm" className="text-xs gap-1.5 bg-primary text-primary-foreground">
            <Award className="w-3 h-3" /> Award Bid
          </Button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KPICard label="Budget" value={`${(project.estimated_budget_eur / 1000).toFixed(0)}k EUR`} icon={Euro} />
        <KPICard label="Funding" value={project.funding_status} icon={FileText} />
        <KPICard label="Lease" value={project.lease_status} icon={FileText} />
        <KPICard label="Units" value={building?.unit_count.toString() || "--"} icon={Building2} />
        <KPICard
          label="Deadline"
          value={project.subsidy_deadline_date || "None"}
          icon={Clock}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project snapshot */}
        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground">Project Snapshot</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground">Scope</span>
                <p className="font-medium text-card-foreground mt-0.5">{project.scope.replace(/_/g, " ")}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Created By</span>
                <p className="font-medium text-card-foreground mt-0.5">{project.created_by_role}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Created</span>
                <p className="font-medium text-card-foreground mt-0.5">{new Date(project.created_at).toLocaleDateString()}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Coalition</span>
                <p className="font-medium text-card-foreground mt-0.5">{project.coalition_id || "None"}</p>
              </div>
            </div>

            {building && (
              <div className="border-t border-border pt-3">
                <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Building Details</h4>
                <div className="grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">EPC</span>
                    <p className="font-mono text-card-foreground">{building.epc_rating}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Heating</span>
                    <p className="font-mono text-card-foreground">{building.heating_type}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Annual kWh</span>
                    <p className="font-mono text-card-foreground">{(building.annual_heating_kwh / 1000).toFixed(0)}k</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Area</span>
                    <p className="font-mono text-card-foreground">{building.floor_area_m2} m2</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Built</span>
                    <p className="font-mono text-card-foreground">{building.year_built}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">CO2</span>
                    <p className="font-mono text-card-foreground">{building.co2_kg_m2} kg/m2</p>
                  </div>
                </div>
              </div>
            )}

            <div className="border-t border-border pt-3">
              <h4 className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Documents</h4>
              <div className="space-y-2">
                {["Building energy audit.pdf", "Tenant consent forms.pdf", "Subsidy application.pdf"].map(doc => (
                  <div key={doc} className="flex items-center justify-between p-2 bg-secondary/20 rounded-md">
                    <div className="flex items-center gap-2">
                      <FileText className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-card-foreground">{doc}</span>
                    </div>
                    <Badge variant="secondary" className="text-[10px]">Placeholder</Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bids section */}
        <div className="space-y-4">
          {/* Competing bids table - visible to landlord/admin */}
          {(role === "landlord" || role === "admin") && (
            <Card className="bg-card border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  Competing Bids ({bids.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {bids.length > 0 ? (
                  <div className="space-y-2">
                    {bids.map(bid => {
                      const contractor = dbContractors.find(c => c.contractor_id === bid.contractor_id) || mockData.contractors.find(c => c.contractor_id === bid.contractor_id)
                      return (
                        <div key={bid.bid_id} className="flex items-center justify-between p-3 bg-secondary/20 rounded-md">
                          <div>
                            <p className="text-sm font-medium text-card-foreground">
                              {contractor?.company_name || bid.contractor_id}
                            </p>
                            <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                              <span className="font-mono">{(bid.bid_amount_eur / 1000).toFixed(0)}k EUR</span>
                              <span>{bid.timeline_months} months</span>
                              {contractor && (
                                <span className="flex items-center gap-1">
                                  <Star className="w-3 h-3 text-chart-2" />
                                  {contractor.rating}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={`text-xs ${BID_STYLES[bid.status]}`}>
                              {bid.status}
                            </Badge>
                            {bid.status !== "Won" && bid.status !== "Lost" && (
                              <Button variant="outline" size="sm" className="text-xs h-7">
                                <CheckCircle2 className="w-3 h-3 mr-1" /> Award
                              </Button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Users className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No bids received yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Bid submission form - for contractors */}
          {(role === "contractor" || role === "admin") && (
            <Card className="bg-card border-primary/30">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
                  <Send className="w-4 h-4 text-primary" />
                  Submit Bid
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">Bid Amount (EUR)</label>
                    <input
                      type="number"
                      value={bidAmount}
                      onChange={e => setBidAmount(e.target.value)}
                      placeholder="e.g. 45000"
                      className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">Timeline (months)</label>
                    <input
                      type="number"
                      value={bidTimeline}
                      onChange={e => setBidTimeline(e.target.value)}
                      placeholder="e.g. 6"
                      className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Notes</label>
                  <Textarea
                    value={bidNotes}
                    onChange={e => setBidNotes(e.target.value)}
                    placeholder="Describe your approach, qualifications, and timeline details..."
                    className="text-sm bg-input border-border"
                    rows={3}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="text-xs gap-1.5">
                    <Upload className="w-3 h-3" /> Attach Files
                  </Button>
                  <Badge variant="secondary" className="text-[10px]">Placeholder</Badge>
                </div>
                <Button className="w-full text-xs gap-1.5 bg-primary text-primary-foreground">
                  <Send className="w-3 h-3" /> Submit Bid
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
