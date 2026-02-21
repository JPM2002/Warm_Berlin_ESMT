"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TierBadge } from "@/components/tier-badge"
import { useClusters } from "@/hooks/use-data"
import { formatEur, formatKwh, formatPercent, viabilityScore } from "@/lib/calculations"
import { Download, Search, ArrowUpDown, Table2, Filter, Loader2 } from "lucide-react"
import type { Tier } from "@/lib/types"

const DEFAULT_WEIGHTS = { w_profit: 0.4, w_adoption: 0.35, w_density: 0.25 }

type SortKey = "cluster_id" | "district" | "tier" | "annual_heating_kwh" | "mean_intensity" | "break_even" | "profit" | "units" | "buildings" | "score"

export default function ClustersPage() {
  const { data: clusters = [], isLoading } = useClusters()
  const [search, setSearch] = useState("")
  const [tierFilter, setTierFilter] = useState<string>("all")
  const [sortKey, setSortKey] = useState<SortKey>("score")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [page, setPage] = useState(0)
  const pageSize = 25

  const scoredClusters = useMemo(() => {
    return clusters.map(c => ({
      ...c,
      _score: viabilityScore(c, clusters, DEFAULT_WEIGHTS)
    }))
  }, [clusters])

  const filtered = useMemo(() => {
    return scoredClusters.filter(c => {
      if (tierFilter !== "all" && c.tier !== tierFilter) return false
      if (search && !c.cluster_id.includes(search) && !c.district.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [scoredClusters, tierFilter, search])

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let av: number, bv: number
      switch (sortKey) {
        case "cluster_id": return sortDir === "asc" ? a.cluster_id.localeCompare(b.cluster_id) : b.cluster_id.localeCompare(a.cluster_id)
        case "district": return sortDir === "asc" ? a.district.localeCompare(b.district) : b.district.localeCompare(a.district)
        case "tier":
          const tierOrder = { "Tier-1": 1, "Tier-2": 2, "Tier-3": 3, "Not viable": 4 }
          av = tierOrder[a.tier]; bv = tierOrder[b.tier]
          break
        case "annual_heating_kwh": av = a.annual_heating_kwh; bv = b.annual_heating_kwh; break
        case "mean_intensity": av = a.mean_intensity_kwh_m2; bv = b.mean_intensity_kwh_m2; break
        case "break_even": av = a.break_even_adoption; bv = b.break_even_adoption; break
        case "profit": av = a.modeled_profit_horizon_eur; bv = b.modeled_profit_horizon_eur; break
        case "units": av = a.unit_count; bv = b.unit_count; break
        case "buildings": av = a.building_count; bv = b.building_count; break
        case "score": av = a._score; bv = b._score; break
        default: av = 0; bv = 0
      }
      return sortDir === "asc" ? av - bv : bv - av
    })
  }, [filtered, sortKey, sortDir])

  const paged = sorted.slice(page * pageSize, (page + 1) * pageSize)
  const totalPages = Math.ceil(sorted.length / pageSize)

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortKey(key)
      setSortDir("desc")
    }
  }

  const SortableHeader = ({ label, sortKeyVal }: { label: string; sortKeyVal: SortKey }) => (
    <TableHead>
      <button onClick={() => handleSort(sortKeyVal)} className="flex items-center gap-1 text-xs hover:text-foreground transition-colors">
        {label}
        <ArrowUpDown className="w-3 h-3" />
      </button>
    </TableHead>
  )

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Table2 className="w-6 h-6 text-primary" /> Cluster Explorer
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{filtered.length} clusters matching filters</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2 border-border text-foreground">
          <Download className="w-3.5 h-3.5" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-card border-border/60">
        <CardContent className="py-3 px-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 border border-border rounded-md px-3 py-1.5 bg-secondary/30 flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search cluster ID or district..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(0) }}
                className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none flex-1"
              />
            </div>
            <Select value={tierFilter} onValueChange={(v) => { setTierFilter(v); setPage(0) }}>
              <SelectTrigger className="w-[140px] h-8 text-xs bg-secondary/30 border-border">
                <SelectValue placeholder="All tiers" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All tiers</SelectItem>
                <SelectItem value="Tier-1" className="text-xs">Tier-1</SelectItem>
                <SelectItem value="Tier-2" className="text-xs">Tier-2</SelectItem>
                <SelectItem value="Tier-3" className="text-xs">Tier-3</SelectItem>
                <SelectItem value="Not viable" className="text-xs">Not viable</SelectItem>
              </SelectContent>
            </Select>
            <Badge variant="secondary" className="font-mono text-xs">{sorted.length} results</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-card border-border/60">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <SortableHeader label="Cluster" sortKeyVal="cluster_id" />
                  <SortableHeader label="District" sortKeyVal="district" />
                  <SortableHeader label="Tier" sortKeyVal="tier" />
                  <SortableHeader label="Score" sortKeyVal="score" />
                  <SortableHeader label="Annual kWh" sortKeyVal="annual_heating_kwh" />
                  <SortableHeader label="Intensity" sortKeyVal="mean_intensity" />
                  <SortableHeader label="Break-even" sortKeyVal="break_even" />
                  <SortableHeader label="Profit" sortKeyVal="profit" />
                  <SortableHeader label="Units" sortKeyVal="units" />
                  <SortableHeader label="Buildings" sortKeyVal="buildings" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map((c) => (
                  <TableRow key={c.cluster_id} className="border-border/50 hover:bg-secondary/20">
                    <TableCell className="font-mono text-sm text-foreground">{c.cluster_id}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{c.district}</TableCell>
                    <TableCell><TierBadge tier={c.tier} /></TableCell>
                    <TableCell className="font-mono text-sm text-foreground">{c._score.toFixed(3)}</TableCell>
                    <TableCell className="font-mono text-sm text-foreground">{formatKwh(c.annual_heating_kwh)}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{c.mean_intensity_kwh_m2}</TableCell>
                    <TableCell className="font-mono text-sm text-foreground">{formatPercent(c.break_even_adoption)}</TableCell>
                    <TableCell className={`font-mono text-sm ${c.modeled_profit_horizon_eur >= 0 ? "text-tier-1" : "text-tier-not-viable"}`}>
                      {`\u20AC${formatEur(c.modeled_profit_horizon_eur)}`}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{c.unit_count}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{c.building_count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          Showing {page * pageSize + 1}-{Math.min((page + 1) * pageSize, sorted.length)} of {sorted.length}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)} className="text-xs border-border text-foreground">
            Previous
          </Button>
          <Badge variant="secondary" className="font-mono text-xs">{page + 1} / {totalPages}</Badge>
          <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="text-xs border-border text-foreground">
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
