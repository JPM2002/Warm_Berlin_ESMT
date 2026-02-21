"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { FileBarChart, Download, Share2, FileText, Plus } from "lucide-react"

const MOCK_REPORTS = [
  { id: "1", name: "Berlin 2024 Baseline Report", type: "Investor Brief", date: "Dec 15, 2024", status: "Draft" },
  { id: "2", name: "Tier-1 Cluster Analysis", type: "Cluster Export", date: "Dec 14, 2024", status: "Complete" },
  { id: "3", name: "Mitte Portfolio Summary", type: "Deployment Plan", date: "Dec 12, 2024", status: "Complete" },
  { id: "4", name: "Q4 Market Overview", type: "Investor Brief", date: "Dec 10, 2024", status: "Draft" },
]

export default function ReportsPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <FileBarChart className="w-6 h-6 text-primary" /> Reports
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Generate investor briefs, export data, and share analysis</p>
        </div>
        <Button size="sm" className="gap-2 bg-primary text-primary-foreground">
          <Plus className="w-3.5 h-3.5" /> Generate Report
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card className="bg-card border-border/60 hover:border-primary/30 transition-colors cursor-pointer">
          <CardContent className="pt-6 text-center">
            <FileText className="w-8 h-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold text-card-foreground text-sm">Investor Brief PDF</h3>
            <p className="text-xs text-muted-foreground mt-1">Generate formatted report for stakeholder presentation</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border/60 hover:border-primary/30 transition-colors cursor-pointer">
          <CardContent className="pt-6 text-center">
            <Download className="w-8 h-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold text-card-foreground text-sm">Export CSV</h3>
            <p className="text-xs text-muted-foreground mt-1">Download cluster data with current scenario parameters</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border/60 hover:border-primary/30 transition-colors cursor-pointer">
          <CardContent className="pt-6 text-center">
            <Share2 className="w-8 h-8 text-primary mx-auto mb-3" />
            <h3 className="font-semibold text-card-foreground text-sm">Shareable Link</h3>
            <p className="text-xs text-muted-foreground mt-1">Create a view-only link with current filters and scenario</p>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base text-card-foreground">Recent Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {MOCK_REPORTS.map(r => (
              <div key={r.id} className="flex items-center gap-4 rounded-md px-4 py-3 hover:bg-secondary/30 transition-colors">
                <FileText className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1">
                  <div className="text-sm text-foreground">{r.name}</div>
                  <div className="text-xs text-muted-foreground">{r.type} | {r.date}</div>
                </div>
                <Badge variant={r.status === "Complete" ? "secondary" : "outline"} className="text-xs">
                  {r.status}
                </Badge>
                <Button variant="ghost" size="icon" className="w-7 h-7 text-muted-foreground">
                  <Download className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
