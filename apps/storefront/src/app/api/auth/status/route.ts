import { NextResponse } from "next/server"
import { retrieveCustomer } from "@lib/data/customer"

export async function GET() {
  try {
    const customer = await retrieveCustomer().catch(() => null)

    if (!customer) return NextResponse.json({ authenticated: false })

    const role = (customer?.metadata as any)?.role || null

    return NextResponse.json({ authenticated: true, role })
  } catch (err) {
    return NextResponse.json({ authenticated: false })
  }
}
