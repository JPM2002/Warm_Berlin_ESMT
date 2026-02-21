"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { KPICard } from "@/components/kpi-card"
import { useBuildings } from "@/hooks/use-data"
import {
  Calculator, CheckCircle2, AlertTriangle, ArrowRight,
  Building2, Euro, Clock, FileText
} from "lucide-react"

interface FundingPath {
  name: string
  provider: string
  type: "grant" | "loan" | "subsidy"
  maxAmount: string
  interestRate: string | null
  eligibility: { label: string; met: boolean }[]
  deadline: string
  description: string
}

const FUNDING_PATHS: FundingPath[] = [
  {
    name: "BEG EM (Federal Energy Grant)",
    provider: "BAFA / KfW",
    type: "grant",
    maxAmount: "Up to 20% of investment",
    interestRate: null,
    eligibility: [
      { label: "Building older than 2002", met: true },
      { label: "EPC rating E or worse", met: true },
      { label: "Qualified energy consultant engaged", met: false },
      { label: "Application before construction", met: true },
    ],
    deadline: "2025-12-31",
    description: "Federal subsidy for individual energy efficiency measures in existing buildings."
  },
  {
    name: "KfW 261 Low-Interest Loan",
    provider: "KfW Bank",
    type: "loan",
    maxAmount: "Up to 150,000 EUR per unit",
    interestRate: "0.01% - 1.24%",
    eligibility: [
      { label: "Residential building", met: true },
      { label: "Achieves Effizienzhaus standard", met: true },
      { label: "Energy consultant certification", met: false },
      { label: "BAFA confirmation number", met: true },
    ],
    deadline: "Open (rolling)",
    description: "Low-interest loan for comprehensive energy-efficient renovation to Effizienzhaus standard."
  },
  {
    name: "Berlin IBB Zuschuss",
    provider: "Investitionsbank Berlin",
    type: "subsidy",
    maxAmount: "Up to 15,000 EUR per building",
    interestRate: null,
    eligibility: [
      { label: "Building located in Berlin", met: true },
      { label: "District heating connection scope", met: true },
      { label: "Building in target neighborhood", met: true },
      { label: "Owner occupant or WEG", met: false },
    ],
    deadline: "2025-06-30",
    description: "Berlin state subsidy program for district heating connections and local heat network integration."
  },
]

export default function FundingMatcherPage() {
  const { data: dbBuildings = [], isLoading } = useBuildings({ limit: 12 })
  const buildings = dbBuildings
  const [selectedBuilding, setSelectedBuilding] = useState<typeof buildings[0] | null>(null)
  const activeBuilding = selectedBuilding || buildings[0]

  if (isLoading || !activeBuilding) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Calculator className="w-8 h-8 animate-pulse text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" />
          Funding Matcher
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Match your building projects with available funding programs and subsidies.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard label="Available Programs" value="3" sublabel="Federal + State" icon={Euro} />
        <KPICard label="Max Combined" value="~185k EUR" sublabel="Per building (estimated)" icon={Calculator} />
        <KPICard label="Nearest Deadline" value="Jun 2025" sublabel="Berlin IBB Zuschuss" icon={Clock} />
        <KPICard label="Buildings Eligible" value={buildings.length.toString()} sublabel="In your portfolio" icon={Building2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Building selector */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Select Building</h2>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {buildings.map(b => (
              <button
                key={b.building_id}
                onClick={() => setSelectedBuilding(b)}
                className={`w-full text-left p-3 rounded-md border transition-colors ${
                  activeBuilding.building_id === b.building_id
                    ? "bg-primary/10 border-primary/30"
                    : "bg-card border-border/60 hover:border-border"
                }`}
              >
                <p className="text-sm font-medium text-card-foreground">{b.address_label}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary" className="text-[10px]">EPC {b.epc_rating}</Badge>
                  <span className="text-xs text-muted-foreground">{b.unit_count} units</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Funding paths */}
        <div className="lg:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
              Funding Paths for {activeBuilding.address_label}
            </h2>
            <Badge variant="secondary" className="text-xs">3 programs matched</Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FUNDING_PATHS.map((path, i) => {
              const eligibleCount = path.eligibility.filter(e => e.met).length
              const totalChecks = path.eligibility.length
              return (
                <Card key={i} className="bg-card border-border/60">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className={`text-[10px] ${
                        path.type === "grant" ? "border-tier-1/30 text-tier-1" :
                        path.type === "loan" ? "border-primary/30 text-primary" :
                        "border-tier-2/30 text-tier-2"
                      }`}>
                        {path.type.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{path.provider}</span>
                    </div>
                    <CardTitle className="text-sm font-medium text-card-foreground mt-2">
                      {path.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-xs text-muted-foreground">{path.description}</p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Max Amount</span>
                        <span className="font-mono text-card-foreground">{path.maxAmount}</span>
                      </div>
                      {path.interestRate && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Interest</span>
                          <span className="font-mono text-card-foreground">{path.interestRate}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Deadline</span>
                        <span className="font-mono text-card-foreground">{path.deadline}</span>
                      </div>
                    </div>

                    <div className="border-t border-border pt-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-muted-foreground">Eligibility</span>
                        <span className={`text-xs font-mono ${
                          eligibleCount === totalChecks ? "text-tier-1" : "text-tier-2"
                        }`}>{eligibleCount}/{totalChecks}</span>
                      </div>
                      <div className="space-y-1.5">
                        {path.eligibility.map((check, ci) => (
                          <div key={ci} className="flex items-center gap-1.5">
                            {check.met ? (
                              <CheckCircle2 className="w-3 h-3 text-tier-1 flex-shrink-0" />
                            ) : (
                              <AlertTriangle className="w-3 h-3 text-tier-2 flex-shrink-0" />
                            )}
                            <span className="text-xs text-muted-foreground">{check.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <Button variant="outline" size="sm" className="w-full text-xs gap-1.5">
                      <ArrowRight className="w-3 h-3" /> Start Application
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
