import { Metadata } from "next"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"
import { listOrders } from "@lib/data/orders"

export const metadata: Metadata = {
  title: "Orders Received",
}

export default async function SellerOrdersPage() {
  const customer = await retrieveCustomer().catch(() => null)
  if (!customer) return notFound()
  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  // For now, list all orders; in future filter by seller
  const orders = (await listOrders().catch(() => null)) || []

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Orders Received</h1>
      <p className="mt-4 text-ui-fg-subtle">Orders that include your products will appear here.</p>
      <div className="mt-6">
        {orders.length === 0 ? <p>No orders yet.</p> : <p>{orders.length} orders</p>}
      </div>
    </div>
  )
}
