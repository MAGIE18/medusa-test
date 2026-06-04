import { Metadata } from "next"
import { retrieveCustomer } from "@lib/data/customer"
import { notFound } from "next/navigation"
import Upload3DForm from "@modules/seller/components/upload-3d-form"

export const metadata: Metadata = {
  title: "Upload 3D Model",
}

export default async function Upload3DPage() {
  const customer = await retrieveCustomer().catch(() => null)
  if (!customer) return notFound()
  const role = (customer?.metadata as any)?.role
  if (role !== "seller") return notFound()

  return (
    <div className="py-8">
      <h1 className="text-2xl-semi">Upload 3D Model</h1>
      <p className="mt-4 text-ui-fg-subtle">Upload GLB/GLTF models for 3D product previews.</p>
      <div className="mt-6">
        <Upload3DForm />
      </div>
    </div>
  )
}
