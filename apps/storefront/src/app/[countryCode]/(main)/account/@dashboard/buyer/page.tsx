import { Metadata } from "next"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Buyer Dashboard",
  description: "Overview and tools for buyer accounts",
}

export default async function BuyerDashboardPage() {
  const customer = await retrieveCustomer().catch(() => null)

  if (!customer) {
    notFound()
  }

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Buyer Dashboard</h1>
      <p className="mt-4 text-ui-fg-subtle">Manage your orders, wishlist, addresses and profile.</p>

      <div className="mt-6 grid grid-cols-1 small:grid-cols-2 gap-4">
        <LocalizedClientLink href="/account/orders" className="block p-4 border rounded hover:shadow">
          Orders
        </LocalizedClientLink>
        <LocalizedClientLink href="/account/wishlist" className="block p-4 border rounded hover:shadow">
          Wishlist
        </LocalizedClientLink>
        <LocalizedClientLink href="/account/addresses" className="block p-4 border rounded hover:shadow">
          Addresses
        </LocalizedClientLink>
        <LocalizedClientLink href="/account/profile" className="block p-4 border rounded hover:shadow">
          Profile Settings
        </LocalizedClientLink>
      </div>

      <div className="mt-6">
        <LocalizedClientLink href="/store" className="text-indigo-600 font-semibold">Back to Store</LocalizedClientLink>
      </div>
    </div>
  )
}
