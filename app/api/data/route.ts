import { NextRequest, NextResponse } from "next/server"
import {
  getOverviewStats,
  getClusters,
  getBuildings,
  getBuildingById,
  getContractors,
  getFinancialProfile,
  getEnergyConsumption,
  getRetrofitMeasures,
  getDistrictSummary,
} from "@/lib/db"

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const type = searchParams.get("type")

  try {
    switch (type) {
      case "overview":
        return NextResponse.json(await getOverviewStats())

      case "clusters":
        return NextResponse.json(await getClusters())

      case "buildings": {
        const district = searchParams.get("district") || undefined
        const clusterId = searchParams.get("clusterId") || undefined
        const limit = parseInt(searchParams.get("limit") || "100")
        const offset = parseInt(searchParams.get("offset") || "0")
        return NextResponse.json(
          await getBuildings({ district, clusterId, limit, offset })
        )
      }

      case "building": {
        const id = searchParams.get("id")
        if (!id) return NextResponse.json({ error: "id required" }, { status: 400 })
        const building = await getBuildingById(id)
        if (!building) return NextResponse.json({ error: "not found" }, { status: 404 })
        return NextResponse.json(building)
      }

      case "contractors":
        return NextResponse.json(await getContractors())

      case "financial": {
        const buildingId = searchParams.get("buildingId")
        if (!buildingId) return NextResponse.json({ error: "buildingId required" }, { status: 400 })
        return NextResponse.json(await getFinancialProfile(buildingId))
      }

      case "energy": {
        const buildingId = searchParams.get("buildingId")
        if (!buildingId) return NextResponse.json({ error: "buildingId required" }, { status: 400 })
        return NextResponse.json(await getEnergyConsumption(buildingId))
      }

      case "retrofit":
        return NextResponse.json(await getRetrofitMeasures())

      case "districts":
        return NextResponse.json(await getDistrictSummary())

      default:
        return NextResponse.json({ error: "Unknown data type" }, { status: 400 })
    }
  } catch (error) {
    console.error("[v0] API data error:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}
