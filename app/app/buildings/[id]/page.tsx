"use client"

import { useState, use } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReadinessBadge } from "@/components/tier-badge"
import { KPICard } from "@/components/kpi-card"
import { mockData } from "@/lib/mock-data"
import { useBuilding, useFinancialProfile, useEnergyConsumption, useRetrofitMeasures } from "@/hooks/use-data"
import { useRole } from "@/lib/role-context"
import {
  Building2, Thermometer, Leaf, CalendarClock, Shield, FileText,
  ArrowRight, CheckCircle2, Circle, Zap, Users, Calculator,
  AlertTriangle, Copy
} from "lucide-react"

function UpgradePathCard({
  title, icon: Icon, cost, savings, co2Reduction, subsidyTags
}: {
  title: string
  icon: React.ComponentType<{ className?: string }>
  cost: string
  savings: string
  co2Reduction: string
  subsidyTags: string[]
}) {
  return (
    <Card className="bg-secondary/30 border-border/60">
      <CardContent className="pt-4 pb-4 px-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
            <Icon className="w-4 h-4 text-primary" />
          </div>
          <h4 className="text-sm font-medium text-card-foreground">{title}</h4>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Estimated Cost</span>
            <span className="font-mono text-card-foreground">{cost}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Expected Savings</span>
            <span className="font-mono text-tier-1">{savings}</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">CO2 Reduction</span>
            <span className="font-mono text-tier-1">{co2Reduction}</span>
          </div>
        </div>
        {subsidyTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {subsidyTags.map(tag => (
              <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ROIScenarioCard({
  scenario, monthlyDelta, roiYears, risk
}: {
  scenario: string
  monthlyDelta: string
  roiYears: string
  risk: "low" | "medium" | "high"
}) {
  const riskColor = risk === "low" ? "text-tier-1" : risk === "medium" ? "text-tier-2" : "text-tier-not-viable"
  return (
    <Card className="bg-secondary/30 border-border/60 flex-1">
      <CardContent className="pt-4 pb-4 px-4 text-center">
        <h4 className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{scenario}</h4>
        <p className="text-lg font-mono font-bold text-card-foreground">{monthlyDelta}</p>
        <p className="text-xs text-muted-foreground mt-1">ROI in {roiYears}</p>
        <p className={`text-xs mt-1 ${riskColor}`}>Risk: {risk}</p>
      </CardContent>
    </Card>
  )
}

function TenantProtectionCalculator() {
  const [currentRent, setCurrentRent] = useState(800)
  const [apartmentSize, setApartmentSize] = useState(65)
  const [currentHeating, setCurrentHeating] = useState(120)
  const [postHeating, setPostHeating] = useState(70)
  const [proposedIncrease, setProposedIncrease] = useState(50)
  const maxLegalIncrease = 2 * apartmentSize / 12  // simplified placeholder
  const heatingSavings = currentHeating - postHeating
  const netMonthlyChange = proposedIncrease - heatingSavings
  const isOverLegal = proposedIncrease > maxLegalIncrease

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
          <Shield className="w-4 h-4 text-primary" />
          Tenant Rent Protection Calculator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Current Rent (EUR/mo)</label>
            <input
              type="number"
              value={currentRent}
              onChange={e => setCurrentRent(+e.target.value)}
              className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Apt Size (m2)</label>
            <input
              type="number"
              value={apartmentSize}
              onChange={e => setApartmentSize(+e.target.value)}
              className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Current Heating (EUR/mo)</label>
            <input
              type="number"
              value={currentHeating}
              onChange={e => setCurrentHeating(+e.target.value)}
              className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Post-Change Heating (EUR/mo)</label>
            <input
              type="number"
              value={postHeating}
              onChange={e => setPostHeating(+e.target.value)}
              className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground"
            />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-muted-foreground block mb-1">Proposed Rent Increase (EUR/mo)</label>
            <input
              type="number"
              value={proposedIncrease}
              onChange={e => setProposedIncrease(+e.target.value)}
              className="w-full bg-input border border-border rounded-md px-3 py-1.5 text-sm font-mono text-foreground"
            />
          </div>
        </div>

        {isOverLegal && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-md">
            <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0" />
            <p className="text-xs text-destructive">
              Proposed increase ({proposedIncrease.toFixed(0)} EUR) exceeds estimated max legal increase ({maxLegalIncrease.toFixed(0)} EUR).
            </p>
          </div>
        )}

        <div className="bg-secondary/30 rounded-md p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Max Legal Increase (est.)</span>
            <span className="font-mono text-card-foreground">{maxLegalIncrease.toFixed(0)} EUR/mo</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Heating Savings</span>
            <span className="font-mono text-tier-1">-{heatingSavings.toFixed(0)} EUR/mo</span>
          </div>
          <div className="flex items-center justify-between text-xs border-t border-border pt-2">
            <span className="text-muted-foreground font-medium">Net Monthly Change</span>
            <span className={`font-mono font-semibold ${netMonthlyChange > 0 ? "text-tier-not-viable" : "text-tier-1"}`}>
              {netMonthlyChange > 0 ? "+" : ""}{netMonthlyChange.toFixed(0)} EUR/mo
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="text-xs gap-1.5">
            <Copy className="w-3 h-3" /> Generate Summary
          </Button>
          <Button size="sm" className="text-xs gap-1.5 bg-primary text-primary-foreground">
            <FileText className="w-3 h-3" /> Sign Green Lease Intent
          </Button>
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
            Dispute / Get Help
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function NextStepsWizard() {
  const [activeStep, setActiveStep] = useState(0)
  const steps = [
    { label: "Confirm building data", description: "Review and validate EPC, heating type, and unit data." },
    { label: "Choose scope + target window", description: "Select upgrade scope (district heating / retrofit) and target start date." },
    { label: "Invite tenants + collect signatures", description: "Send invitations and track tenant consent signatures." },
    { label: "Mark Ready & publish", description: "Publish project to contractor marketplace for bidding." },
  ]

  return (
    <Card className="bg-card border-border/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
          <ArrowRight className="w-4 h-4 text-primary" />
          Next Steps
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {steps.map((step, i) => (
            <button
              key={i}
              onClick={() => setActiveStep(i)}
              className={`flex items-start gap-3 w-full text-left p-3 rounded-md transition-colors ${
                i === activeStep ? "bg-primary/10 border border-primary/30" : "bg-secondary/20 border border-transparent hover:border-border"
              }`}
            >
              <div className="flex-shrink-0 mt-0.5">
                {i < activeStep ? (
                  <CheckCircle2 className="w-5 h-5 text-tier-1" />
                ) : i === activeStep ? (
                  <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  </div>
                ) : (
                  <Circle className="w-5 h-5 text-muted-foreground/30" />
                )}
              </div>
              <div>
                <p className={`text-sm font-medium ${i <= activeStep ? "text-card-foreground" : "text-muted-foreground"}`}>
                  Step {i + 1}: {step.label}
                </p>
                {i === activeStep && (
                  <p className="text-xs text-muted-foreground mt-1">{step.description}</p>
                )}
              </div>
            </button>
          ))}
        </div>
        <div className="flex gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            disabled={activeStep === 0}
            onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
          >
            Back
          </Button>
          <Button
            size="sm"
            className="text-xs bg-primary text-primary-foreground"
            onClick={() => setActiveStep(Math.min(steps.length - 1, activeStep + 1))}
          >
            {activeStep === steps.length - 1 ? "Publish to Marketplace" : "Continue"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function BuildingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const { role } = useRole()
  const { data: building, isLoading } = useBuilding(id)
  const { data: financialProfile } = useFinancialProfile(id)
  const { data: energyData } = useEnergyConsumption(id)
  const { data: retrofitMeasures } = useRetrofitMeasures()
  const projects = mockData.projects.filter(p => p.building_id === id)

  if (isLoading || !building) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Building2 className="w-8 h-8 animate-pulse text-primary" />
          <p className="text-sm text-muted-foreground">Loading building data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            {building.address_label}
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-sm text-muted-foreground">Built {building.year_built}</span>
            <span className="text-sm text-muted-foreground">{building.unit_count} units</span>
            <ReadinessBadge status={building.readiness_status} />
            {building.subsidy_deadline_date && (
              <Badge variant="outline" className="text-xs border-tier-not-viable/30 text-tier-not-viable">
                <CalendarClock className="w-3 h-3 mr-1" />
                Deadline: {building.subsidy_deadline_date}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Snapshot KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KPICard label="EPC Rating" value={building.epc_rating || "N/A"} icon={Leaf} />
        <KPICard label="Heating Type" value={building.heating_type} icon={Thermometer} />
        <KPICard label="Annual kWh" value={(building.annual_heating_kwh / 1000).toFixed(0) + "k"} icon={Zap} />
        <KPICard label="CO2 kg/m2" value={building.co2_kg_m2.toFixed(1)} icon={Leaf} />
        <KPICard label="Floor Area" value={building.floor_area_m2.toLocaleString() + " m2"} icon={Building2} />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="upgrades" className="space-y-4">
        <TabsList className="bg-secondary/30 border border-border">
          <TabsTrigger value="upgrades" className="text-xs">Upgrade Paths</TabsTrigger>
          <TabsTrigger value="calculators" className="text-xs">Calculators</TabsTrigger>
          <TabsTrigger value="coalition" className="text-xs">Coalition & Agreements</TabsTrigger>
          <TabsTrigger value="steps" className="text-xs">Next Steps</TabsTrigger>
        </TabsList>

        <TabsContent value="upgrades">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <UpgradePathCard
              title="District Heating Connection"
              icon={Zap}
              cost={`${((building.estimated_project_budget_eur || 30000) * 0.6 / 1000).toFixed(0)}k EUR`}
              savings="35-50%"
              co2Reduction="40-60%"
              subsidyTags={["BEG EM", "KfW 261", "Fernwarme-Zuschuss"]}
            />
            <UpgradePathCard
              title="Retrofit (Envelope / HVAC)"
              icon={Shield}
              cost={`${((building.estimated_project_budget_eur || 30000) / 1000).toFixed(0)}k EUR`}
              savings="20-35%"
              co2Reduction="25-40%"
              subsidyTags={["BEG WG", "KfW 261", "BAFA"]}
            />
          </div>
        </TabsContent>

        <TabsContent value="calculators" className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" />
              Landlord ROI Scenarios
            </h3>
            <div className="flex gap-3">
              <ROIScenarioCard scenario="Do Nothing" monthlyDelta="+0 EUR" roiYears="N/A" risk="high" />
              <ROIScenarioCard scenario="Partial Upgrade" monthlyDelta="-180 EUR" roiYears="8 years" risk="medium" />
              <ROIScenarioCard scenario="Full Upgrade" monthlyDelta="-320 EUR" roiYears="12 years" risk="low" />
            </div>
          </div>

          {(role === "tenant" || role === "admin") && <TenantProtectionCalculator />}

          <Card className="bg-card border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
                <Calculator className="w-4 h-4 text-primary" />
                Funding Matcher
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-3">
                {["BEG EM (Federal)", "KfW Low-Interest Loan", "Berlin State Subsidy"].map((path, i) => (
                  <Card key={i} className="bg-secondary/30 border-border/60">
                    <CardContent className="pt-3 pb-3 px-3">
                      <h4 className="text-xs font-medium text-card-foreground mb-2">{path}</h4>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-tier-1" />
                          <span className="text-xs text-muted-foreground">EPC eligible</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-tier-1" />
                          <span className="text-xs text-muted-foreground">Building age qualifies</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {i === 2 ? (
                            <AlertTriangle className="w-3 h-3 text-tier-2" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3 text-tier-1" />
                          )}
                          <span className="text-xs text-muted-foreground">
                            {i === 2 ? "Deadline approaching" : "Application open"}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="coalition">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-card border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  Tenant Invite List
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {Array.from({ length: Math.min(building.unit_count, 8) }).map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-2 bg-secondary/20 rounded-md">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center">
                          <span className="text-xs text-muted-foreground font-mono">{i + 1}</span>
                        </div>
                        <span className="text-sm text-card-foreground">Unit {i + 1} Tenant</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {i < 3 ? "Signed" : i < 5 ? "Pending" : "Not contacted"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  Green Lease Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {projects.length > 0 ? (
                  projects.map(p => (
                    <div key={p.project_id} className="p-3 bg-secondary/20 rounded-md">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-card-foreground">{p.project_id}</span>
                        <Badge variant="outline" className={`text-xs ${
                          p.lease_status === "Signed" ? "border-tier-1/30 text-tier-1" :
                          p.lease_status === "Signed intent" ? "border-tier-2/30 text-tier-2" :
                          "border-border text-muted-foreground"
                        }`}>
                          {p.lease_status}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <div>Scope: <span className="text-card-foreground">{p.scope}</span></div>
                        <div>Funding: <span className="text-card-foreground">{p.funding_status}</span></div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6">
                    <FileText className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No projects linked yet.</p>
                    <Button variant="outline" size="sm" className="mt-2 text-xs">Create Project</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="steps">
          <NextStepsWizard />
        </TabsContent>
      </Tabs>
    </div>
  )
}
