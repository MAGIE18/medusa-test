import { Metadata } from "next"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved wishlist items",
}

export default async function WishlistPage() {
  const customer = await retrieveCustomer().catch(() => null)

  if (!customer) {
    notFound()
  }

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Wishlist</h1>
      <p className="mt-4 text-ui-fg-subtle">Your saved items will appear here.</p>

      <div className="mt-6">
        <LocalizedClientLink href="/store" className="text-indigo-600 font-semibold">Back to Store</LocalizedClientLink>
      </div>
    </div>
  )
}
