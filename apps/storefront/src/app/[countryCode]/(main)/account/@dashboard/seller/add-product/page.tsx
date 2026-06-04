import { Metadata } from "next"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

export const metadata: Metadata = {
  title: "Add Product",
}

export default async function AddProductPage() {
  const customer = await retrieveCustomer().catch(() => null)
  if (!customer) return notFound()
  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Add Product</h1>
      <p className="mt-4 text-ui-fg-subtle">Upload new products here. Support for 3D models is available in the Upload 3D section.</p>

      <div className="mt-6">
        <LocalizedClientLink href="/account/seller/upload-3d" className="text-indigo-600 font-semibold">Upload 3D Model</LocalizedClientLink>
      </div>
    </div>
  )
}
