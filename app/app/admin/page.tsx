"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { KPICard } from "@/components/kpi-card"
import {
  ShieldCheck, Upload, Database, Table2, AlertTriangle,
  CheckCircle2, Settings, FileText
} from "lucide-react"

const REQUIRED_FIELDS = [
  { name: "cluster_id", mapped: true },
  { name: "centroid_lat", mapped: true },
  { name: "centroid_lng", mapped: true },
  { name: "annual_heating_kwh", mapped: true },
  { name: "building_count", mapped: true },
  { name: "unit_count", mapped: true },
  { name: "epc_f_share", mapped: true },
  { name: "epc_g_share", mapped: true },
  { name: "pre_1919_share", mapped: true },
  { name: "district", mapped: true },
  { name: "corporate_owner_share", mapped: false },
  { name: "mean_intensity_kwh_m2", mapped: true },
]

export default function AdminPage() {
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "done">("idle")

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-primary" />
          Admin Panel
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage datasets, field mappings, and platform configuration.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KPICard label="Active Dataset" value="v2024.1" sublabel="Provided dataset" icon={Database} />
        <KPICard label="Total Clusters" value="300" sublabel="20x15 grid" icon={Table2} />
        <KPICard label="Fields Mapped" value={`${REQUIRED_FIELDS.filter(f => f.mapped).length}/${REQUIRED_FIELDS.length}`} sublabel="Required fields" icon={Settings} />
        <KPICard label="Warnings" value="1" sublabel="Missing optional fields" icon={AlertTriangle} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upload section */}
        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Upload className="w-4 h-4 text-primary" />
              Upload Dataset
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-border rounded-md p-8 text-center">
              <Upload className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Drop CSV or JSON file here</p>
              <p className="text-xs text-muted-foreground mt-1">Or click to browse</p>
              <Button variant="outline" size="sm" className="mt-3 text-xs">
                Browse Files
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Version Selector</span>
              <Badge variant="secondary" className="text-xs font-mono">Dataset v2024.1</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Field mapping */}
        <Card className="bg-card border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-card-foreground flex items-center gap-2">
              <Table2 className="w-4 h-4 text-primary" />
              Field Mapping
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Map CSV columns to required platform fields.
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              {REQUIRED_FIELDS.map(field => (
                <div key={field.name} className="flex items-center justify-between p-2 bg-secondary/20 rounded-md">
                  <div className="flex items-center gap-2">
                    {field.mapped ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-tier-1" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-tier-2" />
                    )}
                    <span className="text-xs font-mono text-card-foreground">{field.name}</span>
                  </div>
                  <Badge variant={field.mapped ? "secondary" : "outline"} className={`text-[10px] ${!field.mapped ? "border-tier-2/30 text-tier-2" : ""}`}>
                    {field.mapped ? "Mapped" : "Missing"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
