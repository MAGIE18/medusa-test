import { Metadata } from "next"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Customers",
}

export default async function SellerCustomersPage() {
  const customer = await retrieveCustomer().catch(() => null)
  if (!customer) return notFound()
  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Customers</h1>
      <p className="mt-4 text-ui-fg-subtle">Customer information related to your orders.</p>
    </div>
  )
}
