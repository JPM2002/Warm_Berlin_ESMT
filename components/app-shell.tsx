"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import {
  Flame, LayoutDashboard, Map, Table2, FlaskConical, Briefcase,
  FileBarChart, Users, Building2, FileText, Calculator, Store,
  Wrench, Package, Target, Bell, Settings, ShieldCheck,
  ChevronDown, Search, Menu, X
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { useRole } from "@/lib/role-context"
import type { UserRole } from "@/lib/types"

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  energy_company: "Energy Analyst",
  consultant: "Consultant",
  landlord: "Landlord",
  tenant: "Tenant",
  contractor: "Contractor",
}

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  roles: UserRole[]
}

const NAV_ITEMS: NavItem[] = [
  { href: "/app/overview", label: "Overview", icon: LayoutDashboard, roles: ["admin", "energy_company", "consultant", "landlord", "tenant", "contractor"] },
  { href: "/app/map", label: "Heatmap", icon: Map, roles: ["admin", "energy_company", "consultant"] },
  { href: "/app/clusters", label: "Clusters", icon: Table2, roles: ["admin", "energy_company", "consultant"] },
  { href: "/app/scenario-lab", label: "Scenario Lab", icon: FlaskConical, roles: ["admin", "energy_company"] },
  { href: "/app/portfolios", label: "Portfolios", icon: Briefcase, roles: ["admin", "energy_company"] },
  { href: "/app/reports", label: "Reports", icon: FileBarChart, roles: ["admin", "energy_company"] },
  { href: "/app/hub", label: "Coalitions", icon: Users, roles: ["admin", "energy_company", "landlord", "tenant"] },
  { href: "/app/buildings/bld-0_0-0", label: "Buildings", icon: Building2, roles: ["admin", "landlord", "tenant"] },
  { href: "/app/green-lease", label: "Green Lease", icon: FileText, roles: ["admin", "landlord", "tenant"] },
  { href: "/app/funding-matcher", label: "Funding Matcher", icon: Calculator, roles: ["admin", "landlord"] },
  { href: "/app/marketplace", label: "Marketplace", icon: Store, roles: ["admin", "contractor", "landlord"] },
  { href: "/app/projects/prj-0", label: "Projects", icon: Wrench, roles: ["admin", "contractor", "landlord"] },
  { href: "/app/bundles", label: "Bundles", icon: Package, roles: ["admin", "contractor"] },
  { href: "/app/consultants/leads", label: "Lead Generator", icon: Target, roles: ["admin", "consultant"] },
  { href: "/app/notifications", label: "Notifications", icon: Bell, roles: ["admin", "energy_company", "consultant", "landlord", "tenant", "contractor"] },
  { href: "/app/settings", label: "Settings", icon: Settings, roles: ["admin", "energy_company", "consultant", "landlord", "tenant", "contractor"] },
  { href: "/app/admin", label: "Admin Panel", icon: ShieldCheck, roles: ["admin"] },
]

function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname()
  const { role } = useRole()
  const visibleItems = NAV_ITEMS.filter(item => item.roles.includes(role))

  return (
    <aside className={`fixed left-0 top-0 bottom-0 z-40 flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-200 ${collapsed ? "w-16" : "w-60"}`}>
      <div className="flex items-center gap-2 h-14 px-4 border-b border-sidebar-border flex-shrink-0">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary flex-shrink-0">
            <Flame className="w-5 h-5 text-primary-foreground" />
          </div>
          {!collapsed && <span className="font-semibold text-sm text-sidebar-foreground tracking-tight">BerlinHeat</span>}
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto w-7 h-7 text-sidebar-foreground/50 hover:text-sidebar-foreground"
          onClick={onToggle}
        >
          {collapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
        </Button>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/")
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                isActive
                  ? "bg-sidebar-accent text-sidebar-primary font-medium"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-sidebar-primary" : ""}`} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>
      {!collapsed && (
        <div className="px-3 py-3 border-t border-sidebar-border">
          <div className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-1.5 px-1">Role</div>
          <div className="text-xs text-sidebar-foreground/70 px-1">{ROLE_LABELS[role]}</div>
        </div>
      )}
    </aside>
  )
}

function TopBar() {
  const { role, setRole } = useRole()

  return (
    <header className="h-14 border-b border-border bg-background/80 backdrop-blur-sm flex items-center gap-4 px-6">
      <div className="flex items-center gap-3 flex-1">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline" className="border-border text-foreground font-mono text-xs">Berlin</Badge>
          <Badge variant="outline" className="border-border text-foreground font-mono text-xs">2024</Badge>
        </div>
        <div className="hidden md:flex items-center gap-2 ml-4">
          <span className="text-xs text-muted-foreground">Scenario:</span>
          <Badge variant="secondary" className="text-xs">Baseline 2024</Badge>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 border border-border rounded-md px-3 py-1.5 bg-secondary/30 max-w-xs flex-1">
        <Search className="w-3.5 h-3.5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search address, cluster, building..."
          className="bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none flex-1"
        />
      </div>

      <div className="flex items-center gap-3">
        <Link href="/app/notifications">
          <Button variant="ghost" size="icon" className="relative w-8 h-8 text-muted-foreground hover:text-foreground">
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
          </Button>
        </Link>

        <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
          <SelectTrigger className="w-[150px] h-8 text-xs bg-secondary/30 border-border">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(ROLE_LABELS) as UserRole[]).map(r => (
              <SelectItem key={r} value={r} className="text-xs">{ROLE_LABELS[r]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </header>
  )
}

function DisclaimerBar() {
  const [dismissed, setDismissed] = useState(false)
  if (dismissed) return null
  return (
    <div className="bg-chart-2/10 border-b border-chart-2/20 px-6 py-2 flex items-center justify-between text-xs text-muted-foreground">
      <p>All economics are estimates for decision support. Verify with engineering and regulatory review before investment.</p>
      <Button variant="ghost" size="sm" className="text-xs h-6 text-muted-foreground" onClick={() => setDismissed(true)}>Dismiss</Button>
    </div>
  )
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      <div className={`transition-all duration-200 ${collapsed ? "ml-16" : "ml-60"}`}>
        <TopBar />
        <DisclaimerBar />
        <main className="min-h-[calc(100vh-3.5rem)]">
          {children}
        </main>
      </div>
    </div>
  )
}
