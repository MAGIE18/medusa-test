"use client"

import { useState } from "react"
import { Button } from "@modules/common/components/ui"
import { useRouter, useParams } from "next/navigation"

export default function Upload3DForm() {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const params = useParams()
  const countryCode = (params as any).countryCode || "dk"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!file) return

    setLoading(true)
    const fd = new FormData()
    fd.append("file", file)

    const res = await fetch(`/api/seller/upload-3d`, {
      method: "POST",
      body: fd,
    })

    const data = await res.json()
    setLoading(false)

    if (data?.url) {
      // navigate to add-product with model url as param
      router.push(`/${countryCode}/account/seller/add-product?model=${encodeURIComponent(data.url)}`)
    } else {
      alert("Upload failed")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input
        type="file"
        accept=".glb,.gltf"
        onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
      />
      <Button type="submit" isLoading={loading} disabled={!file}>
        Upload 3D Model
      </Button>
    </form>
  )
}
