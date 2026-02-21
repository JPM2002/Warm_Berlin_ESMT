"use client"

import { useEffect, useRef, useState } from "react"
import type { Cluster, Tier } from "@/lib/types"

// Berlin bounds
const BERLIN_CENTER: [number, number] = [52.52, 13.405]
const BERLIN_ZOOM = 11

const TIER_COLORS: Record<Tier, string> = {
  "Tier-1": "#34d399",
  "Tier-2": "#fbbf24",
  "Tier-3": "#f97316",
  "Not viable": "#ef4444",
}

function getClusterColor(cluster: Cluster, layer: string): string {
  switch (layer) {
    case "tier":
      return TIER_COLORS[cluster.tier]
    case "annual_heating_kwh": {
      const norm = Math.min(cluster.annual_heating_kwh / 8000000, 1)
      return norm > 0.66 ? "#ef4444" : norm > 0.33 ? "#fbbf24" : "#34d399"
    }
    case "mean_intensity": {
      const norm = Math.min(cluster.mean_intensity_kwh_m2 / 300, 1)
      return norm > 0.66 ? "#ef4444" : norm > 0.33 ? "#fbbf24" : "#34d399"
    }
    case "epc_fg_share": {
      const share = cluster.epc_f_share + cluster.epc_g_share
      return share > 0.6 ? "#ef4444" : share > 0.3 ? "#fbbf24" : "#34d399"
    }
    case "break_even": {
      return cluster.break_even_adoption > 0.5 ? "#ef4444" : cluster.break_even_adoption > 0.35 ? "#fbbf24" : "#34d399"
    }
    case "modeled_profit": {
      return cluster.modeled_profit_horizon_eur > 500000 ? "#34d399" : cluster.modeled_profit_horizon_eur > 0 ? "#fbbf24" : "#ef4444"
    }
    case "corporate_owner": {
      return cluster.corporate_owner_share > 0.5 ? "#34d399" : cluster.corporate_owner_share > 0.25 ? "#fbbf24" : "#f97316"
    }
    default:
      return "#6b7280"
  }
}

function getClusterOpacity(cluster: Cluster, layer: string): number {
  switch (layer) {
    case "tier":
      return cluster.tier === "Tier-1" ? 0.7 : cluster.tier === "Tier-2" ? 0.55 : 0.4
    case "annual_heating_kwh":
      return 0.3 + Math.min(cluster.annual_heating_kwh / 8000000, 1) * 0.5
    case "mean_intensity":
      return 0.3 + Math.min(cluster.mean_intensity_kwh_m2 / 300, 1) * 0.5
    default:
      return 0.5
  }
}

interface BerlinMapProps {
  clusters: Cluster[]
  selectedLayer: string
  selectedCluster: Cluster | null
  onSelectCluster: (cluster: Cluster) => void
}

export default function BerlinMap({
  clusters,
  selectedLayer,
  selectedCluster,
  onSelectCluster,
}: BerlinMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerGroupRef = useRef<L.LayerGroup | null>(null)
  const [L, setL] = useState<typeof import("leaflet") | null>(null)

  // Dynamic import of leaflet (client-side only)
  useEffect(() => {
    let cancelled = false
    async function loadLeaflet() {
      const leaflet = await import("leaflet")
      if (!cancelled) setL(leaflet.default || leaflet)
    }
    loadLeaflet()
    return () => { cancelled = true }
  }, [])

  // Initialize map
  useEffect(() => {
    if (!L || !mapContainerRef.current || mapRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: BERLIN_CENTER,
      zoom: BERLIN_ZOOM,
      zoomControl: false,
      attributionControl: false,
    })

    // Base tile layer - Voyager (muted colors, still readable for Berlin geography)
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      maxZoom: 18,
      subdomains: "abcd",
    }).addTo(map)

    // Zoom control bottom-right
    L.control.zoom({ position: "bottomright" }).addTo(map)

    // Attribution bottom-left
    L.control
      .attribution({ position: "bottomleft" })
      .addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>')
      .addTo(map)

    layerGroupRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      layerGroupRef.current = null
    }
  }, [L])

  // Update cluster layer when clusters / layer / selection changes
  useEffect(() => {
    if (!L || !layerGroupRef.current) return

    layerGroupRef.current.clearLayers()

    // Grid cell half-size in degrees (500m grid)
    const dLat = 0.0045 / 2
    const dLng = 0.006 / 2

    for (const cluster of clusters) {
      const color = getClusterColor(cluster, selectedLayer)
      const opacity = getClusterOpacity(cluster, selectedLayer)
      const isSelected = selectedCluster?.cluster_id === cluster.cluster_id

      const bounds: L.LatLngBoundsExpression = [
        [cluster.centroid_lat - dLat, cluster.centroid_lng - dLng],
        [cluster.centroid_lat + dLat, cluster.centroid_lng + dLng],
      ]

      const rect = L.rectangle(bounds, {
        color: isSelected ? "#ffffff" : color,
        fillColor: color,
        fillOpacity: isSelected ? 0.85 : opacity,
        weight: isSelected ? 2.5 : 0.5,
        className: "cursor-pointer",
      })

      rect.bindTooltip(
        `<div style="font-family:monospace;font-size:11px;line-height:1.5">
          <strong>${cluster.district}</strong><br/>
          <span style="color:${color}">${cluster.tier}</span><br/>
          ${cluster.building_count} buildings | ${cluster.unit_count} units<br/>
          Break-even: ${(cluster.break_even_adoption * 100).toFixed(1)}%
        </div>`,
        { direction: "top", className: "cluster-tooltip" }
      )

      rect.on("click", () => onSelectCluster(cluster))

      rect.addTo(layerGroupRef.current!)
    }
  }, [L, clusters, selectedLayer, selectedCluster, onSelectCluster])

  // Fly to selected cluster
  useEffect(() => {
    if (!mapRef.current || !selectedCluster) return
    mapRef.current.flyTo(
      [selectedCluster.centroid_lat, selectedCluster.centroid_lng],
      14,
      { duration: 0.8 }
    )
  }, [selectedCluster])

  return (
    <>
      <link
        rel="stylesheet"
        href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
        crossOrigin=""
      />
      <style>{`
        .cluster-tooltip {
          background: rgba(15, 23, 42, 0.94) !important;
          border: 1px solid rgba(100, 116, 139, 0.25) !important;
          border-radius: 6px !important;
          color: #e2e8f0 !important;
          padding: 8px 10px !important;
          box-shadow: 0 4px 20px rgba(0,0,0,0.3) !important;
        }
        .cluster-tooltip::before {
          border-top-color: rgba(15, 23, 42, 0.94) !important;
        }
        .leaflet-control-zoom a {
          background: rgba(15, 23, 42, 0.88) !important;
          color: #e2e8f0 !important;
          border-color: rgba(100, 116, 139, 0.2) !important;
        }
        .leaflet-control-zoom a:hover {
          background: rgba(30, 41, 59, 0.95) !important;
        }
        .leaflet-control-attribution {
          background: rgba(248, 250, 252, 0.75) !important;
          color: rgba(71, 85, 105, 0.8) !important;
          font-size: 10px !important;
        }
        .leaflet-control-attribution a {
          color: rgba(51, 65, 85, 0.9) !important;
        }
      `}</style>
      <div ref={mapContainerRef} className="absolute inset-0 z-0" />
    </>
  )
}
