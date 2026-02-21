"use client"

import Link from "next/link"
import {
  Flame, Building2, Wrench, TrendingUp, Users, BarChart3,
  Map, Calculator, ArrowRight, Shield, Zap, Target, ChevronRight
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary">
        <Flame className="w-5 h-5 text-primary-foreground" />
      </div>
      <span className="font-semibold text-lg text-foreground tracking-tight">BerlinHeat</span>
    </div>
  )
}

function Navbar() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl flex items-center justify-between px-6 h-16">
        <Logo />
        <div className="hidden md:flex items-center gap-8">
          <Link href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Features</Link>
          <Link href="#stakeholders" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Stakeholders</Link>
          <Link href="/pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Pricing</Link>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth/signin">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">Sign in</Button>
          </Link>
          <Link href="/auth/signup">
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90">Get started</Button>
          </Link>
        </div>
      </div>
    </nav>
  )
}

function HeroSection() {
  return (
    <section className="relative pt-32 pb-20 px-6">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--primary)_0%,_transparent_50%)] opacity-[0.08]" />
      <div className="relative mx-auto max-w-5xl text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-secondary/50 px-4 py-1.5 text-xs text-muted-foreground mb-8">
          <Zap className="w-3.5 h-3.5 text-primary" />
          <span>Berlin 2024 Heating Market Intelligence</span>
        </div>
        <h1 className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-tight">
          Micro-cluster intelligence for{" "}
          <span className="text-primary">district heating</span>{" "}
          investment
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground leading-relaxed">
          3.63 TWh annual consumption. 67.1% EPC F/G rated buildings. Transform Berlin&apos;s residential
          heating data into 500m grid investment targets, coalition coordination, and contractor marketplace opportunities.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link href="/app/overview">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2">
              <BarChart3 className="w-4 h-4" />
              Energy Company Demo
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          <Link href="/app/hub">
            <Button size="lg" variant="outline" className="border-border text-foreground hover:bg-secondary gap-2">
              <Users className="w-4 h-4" />
              Landlord / Tenant Hub
            </Button>
          </Link>
          <Link href="/app/marketplace">
            <Button size="lg" variant="outline" className="border-border text-foreground hover:bg-secondary gap-2">
              <Wrench className="w-4 h-4" />
              Contractor Marketplace
            </Button>
          </Link>
        </div>
      </div>
    </section>
  )
}

function StatsBar() {
  const stats = [
    { label: "Annual Consumption", value: "3.63 TWh" },
    { label: "Annual Spend", value: "\u20AC435M" },
    { label: "Mean Intensity", value: "183.6 kWh/m\u00B2" },
    { label: "EPC F/G Share", value: "67.1%" },
  ]
  return (
    <section className="border-y border-border/50 bg-secondary/30">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-2xl font-bold text-foreground font-mono">{s.value}</div>
              <div className="mt-1 text-xs text-muted-foreground uppercase tracking-wider">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function TriangleFeatures() {
  const features = [
    {
      icon: TrendingUp,
      title: "Investment Targeting",
      description: "500m grid viability scoring, scenario simulation, and portfolio aggregation for energy companies and investors.",
      color: "text-chart-1",
      items: ["Heatmap + grid overlay", "Scenario Lab", "Portfolio builder", "Export reports"]
    },
    {
      icon: Users,
      title: "Coalition Coordination",
      description: "Landlords and tenants collaborate to reach minimum adoption thresholds, unlocking projects for contractor bidding.",
      color: "text-chart-2",
      items: ["Building profiles", "Tenant protection calculator", "Green Lease flow", "Funding matcher"]
    },
    {
      icon: Wrench,
      title: "Contractor Marketplace",
      description: "Area-based project bundles ranked by transparent scoring. Contractors bid on ready, verified projects.",
      color: "text-chart-3",
      items: ["Proximity-ranked leads", "Bundle contracts", "Bid management", "Capacity matching"]
    },
  ]

  return (
    <section id="features" className="py-20 px-6">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-foreground text-balance">Three-sided platform</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-pretty">
            Connect energy companies, building stakeholders, and contractors through data-driven intelligence.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f) => (
            <Card key={f.title} className="bg-card border-border/60 hover:border-primary/30 transition-colors">
              <CardContent className="pt-6">
                <f.icon className={`w-10 h-10 ${f.color} mb-4`} />
                <h3 className="text-lg font-semibold text-card-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{f.description}</p>
                <ul className="space-y-2">
                  {f.items.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <ChevronRight className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

function StakeholderSection() {
  const roles = [
    {
      icon: BarChart3,
      role: "Energy Companies",
      desc: "Full heat intelligence dashboard with scenario simulation, portfolio aggregation, and deployment plan builder.",
      cta: "Explore Dashboard",
      href: "/app/overview"
    },
    {
      icon: Building2,
      role: "Landlords",
      desc: "Building profiles, ROI calculators, funding matcher, tenant coordination tools, and coalition pledging.",
      cta: "Manage Buildings",
      href: "/app/hub"
    },
    {
      icon: Shield,
      role: "Tenants",
      desc: "Rent protection calculator, net outcome projections, Green Lease intent signing, and dispute flagging.",
      cta: "Check Protections",
      href: "/app/green-lease"
    },
    {
      icon: Wrench,
      role: "Contractors",
      desc: "Proximity-ranked marketplace leads, area-based bundle contracts, bid submission, and capacity management.",
      cta: "Browse Projects",
      href: "/app/marketplace"
    },
    {
      icon: Map,
      role: "Consultants (iSFP)",
      desc: "Lead generation heatmap, outreach templates, pipeline tracking, and conversion funnel analytics.",
      cta: "Generate Leads",
      href: "/app/consultants/leads"
    },
    {
      icon: Calculator,
      role: "Admins",
      desc: "Dataset management, field mapping, scoring preset configuration, user management, and tier threshold controls.",
      cta: "Admin Panel",
      href: "/app/admin"
    },
  ]

  return (
    <section id="stakeholders" className="py-20 px-6 bg-secondary/20">
      <div className="mx-auto max-w-7xl">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-foreground text-balance">Built for every stakeholder</h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto text-pretty">
            Role-based access with purpose-built tools for each participant in Berlin&apos;s heating transition.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map((r) => (
            <Card key={r.role} className="bg-card border-border/60 hover:border-primary/30 transition-colors group">
              <CardContent className="pt-6">
                <r.icon className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold text-card-foreground mb-1">{r.role}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{r.desc}</p>
                <Link href={r.href}>
                  <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 gap-1 px-0">
                    {r.cta}
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}

function DisclaimerBanner() {
  return (
    <div className="bg-chart-2/10 border-t border-chart-2/20 px-6 py-3">
      <p className="text-center text-xs text-muted-foreground max-w-4xl mx-auto">
        All economics are estimates for decision support. Verify with engineering and regulatory review before investment.
        Data source: Provided dataset (2024). No investment advice.
      </p>
    </div>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border/50 bg-background">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-muted-foreground max-w-xs">
              Micro-cluster intelligence for Berlin&apos;s residential heating market transformation.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Platform</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/app/overview" className="hover:text-foreground transition-colors">Dashboard</Link></li>
                <li><Link href="/app/map" className="hover:text-foreground transition-colors">Heatmap</Link></li>
                <li><Link href="/app/scenario-lab" className="hover:text-foreground transition-colors">Scenario Lab</Link></li>
                <li><Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/legal/privacy" className="hover:text-foreground transition-colors">Privacy</Link></li>
                <li><Link href="/legal/terms" className="hover:text-foreground transition-colors">Terms</Link></li>
                <li><Link href="/legal/disclaimer" className="hover:text-foreground transition-colors">Disclaimer</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <HeroSection />
        <StatsBar />
        <TriangleFeatures />
        <StakeholderSection />
      </main>
      <DisclaimerBanner />
      <Footer />
    </div>
  )
}
