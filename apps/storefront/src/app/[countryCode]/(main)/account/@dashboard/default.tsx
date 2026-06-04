import { retrieveCustomer } from "@lib/data/customer"
import { redirect } from "next/navigation"

export default async function DefaultDashboard({ params }: { params: { countryCode: string } }) {
  const countryCode = params?.countryCode ?? ""

  const customer = await retrieveCustomer().catch(() => null)

  if (!customer) {
    // Not signed in — send to login
    redirect(`/${countryCode}/account`)
  }

  const role = (customer?.metadata as any)?.role || "buyer"

  if (role === "seller") {
    redirect(`/${countryCode}/account/seller`)
  }

  // Default to buyer dashboard
  redirect(`/${countryCode}/account/buyer`)
}
