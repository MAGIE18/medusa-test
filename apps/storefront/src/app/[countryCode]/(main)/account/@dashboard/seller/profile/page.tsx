import { Metadata } from "next"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export const metadata: Metadata = {
  title: "Seller Profile",
}

export default async function SellerProfilePage() {
  const customer = await retrieveCustomer().catch(() => null)
  if (!customer) return notFound()
  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Seller Profile</h1>
      <p className="mt-4 text-ui-fg-subtle">Manage your seller profile and payout details.</p>
      <div className="mt-6">
        <LocalizedClientLink href="/account" className="text-indigo-600 font-semibold">Account Settings</LocalizedClientLink>
      </div>
    </div>
  )
}
