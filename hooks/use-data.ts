import useSWR from "swr"
import type { Cluster, Building, Contractor } from "@/lib/types"
import type { OverviewStats } from "@/lib/db"

const fetcher = (url: string) => fetch(url).then(r => {
  if (!r.ok) throw new Error(`API error: ${r.status}`)
  return r.json()
})

export function useOverviewStats() {
  return useSWR<OverviewStats>("/api/data?type=overview", fetcher)
}

export function useClusters() {
  return useSWR<Cluster[]>("/api/data?type=clusters", fetcher)
}

export function useBuildings(options?: {
  district?: string
  clusterId?: string
  limit?: number
  offset?: number
}) {
  const params = new URLSearchParams({ type: "buildings" })
  if (options?.district) params.set("district", options.district)
  if (options?.clusterId) params.set("clusterId", options.clusterId)
  if (options?.limit) params.set("limit", options.limit.toString())
  if (options?.offset) params.set("offset", options.offset.toString())
  return useSWR<Building[]>(`/api/data?${params}`, fetcher)
}

export function useBuilding(id: string | null) {
  return useSWR<Building>(id ? `/api/data?type=building&id=${id}` : null, fetcher)
}

export function useContractors() {
  return useSWR<Contractor[]>("/api/data?type=contractors", fetcher)
}

export function useFinancialProfile(buildingId: string | null) {
  return useSWR(
    buildingId ? `/api/data?type=financial&buildingId=${buildingId}` : null,
    fetcher
  )
}

export function useEnergyConsumption(buildingId: string | null) {
  return useSWR(
    buildingId ? `/api/data?type=energy&buildingId=${buildingId}` : null,
    fetcher
  )
}

export function useRetrofitMeasures() {
  return useSWR("/api/data?type=retrofit", fetcher)
}

export function useDistrictSummary() {
  return useSWR("/api/data?type=districts", fetcher)
}
