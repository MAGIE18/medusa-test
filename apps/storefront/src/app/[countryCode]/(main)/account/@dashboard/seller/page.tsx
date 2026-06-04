import { Metadata } from "next"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Seller Dashboard",
  description: "Manage your seller products, orders and settings",
}

export default async function SellerPage() {
  const customer = await retrieveCustomer().catch(() => null)

  if (!customer) return notFound()

  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Seller Dashboard</h1>
      <p className="mt-4 text-ui-fg-subtle">Manage your products, inventory, orders and profile.</p>

      <div className="mt-6 grid grid-cols-1 small:grid-cols-2 gap-4">
        <LocalizedClientLink href="/account/seller/products" className="block p-4 border rounded hover:shadow">Products</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/add-product" className="block p-4 border rounded hover:shadow">Add Product</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/inventory" className="block p-4 border rounded hover:shadow">Inventory</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/orders" className="block p-4 border rounded hover:shadow">Orders Received</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/customers" className="block p-4 border rounded hover:shadow">Customers</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/analytics" className="block p-4 border rounded hover:shadow">Sales Analytics</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/profile" className="block p-4 border rounded hover:shadow">Seller Profile</LocalizedClientLink>
        <LocalizedClientLink href="/account/seller/upload-3d" className="block p-4 border rounded hover:shadow">Upload 3D Model</LocalizedClientLink>
      </div>

      <div className="mt-6">
        <LocalizedClientLink href="/store" className="text-indigo-600 font-semibold">Back to Store</LocalizedClientLink>
      </div>
    </div>
  )
}
