import { Metadata } from "next"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"
import ProductPreview from "@modules/products/components/product-preview"
import { listProducts } from "@lib/data/products"

export const metadata: Metadata = {
  title: "Seller Products",
}

export default async function SellerProducts() {
  const customer = await retrieveCustomer().catch(() => null)
  if (!customer) return notFound()
  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  // Fetch a larger set then filter by seller metadata keys we may use
  const {
    response: { products },
  } = await listProducts({ countryCode: "dk", pageParam: 1, queryParams: { limit: 100 } })

  const sellerId = customer.id

  const owned = (products ?? []).filter((p: any) => {
    const md = (p as any)?.metadata ?? {}
    return (
      md?.seller_id === sellerId ||
      md?.owner_id === sellerId ||
      md?.seller === sellerId ||
      (md?.seller && typeof md.seller === "object" && md.seller.id === sellerId)
    )
  })

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Products</h1>
      <div className="mt-6 grid grid-cols-2 small:grid-cols-3 gap-6">
        {owned.map((p) => (
          <div key={p.id} className="p-2 border rounded">
            <ProductPreview product={p} region={{ id: "", name: "" } as any} />
          </div>
        ))}
      </div>
    </div>
  )
}
