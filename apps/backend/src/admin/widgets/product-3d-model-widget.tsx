import { defineWidgetConfig } from "@medusajs/admin-sdk"
import {
  Button,
  Container,
  Heading,
  Input,
  Label,
  Select,
  Text,
  toast,
} from "@medusajs/ui"
import type { DetailWidgetProps, AdminProduct } from "@medusajs/framework/types"
import { useCallback, useEffect, useState } from "react"
import { useLocation } from "react-router-dom"

type ModelOption = {
  name: string
  url: string
}

const PENDING_MODEL_KEY = "medusa_pending_model_3d_url"
const APPLIED_PREFIX = "medusa_applied_model_3d_"

const Product3DModelWidget = ({ data }: DetailWidgetProps<AdminProduct>) => {
  const location = useLocation()
  const isCreatePage = location.pathname.includes("/products/create")
  const productId = data?.id

  const [modelUrl, setModelUrl] = useState("")
  const [models, setModels] = useState<ModelOption[]>([])
  const [isLoadingModels, setIsLoadingModels] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isConfigured, setIsConfigured] = useState(true)

  const readMetadataUrl = useCallback((metadata?: Record<string, unknown> | null) => {
    if (!metadata) {
      return ""
    }

    const adminUrl = metadata["model_3d_url"]
    if (typeof adminUrl === "string" && adminUrl.trim()) {
      return adminUrl.trim()
    }

    const legacyUrl = metadata["3d_model_url"]
    if (typeof legacyUrl === "string" && legacyUrl.trim()) {
      return legacyUrl.trim()
    }

    return ""
  }, [])

  useEffect(() => {
    setModelUrl(readMetadataUrl(data?.metadata as Record<string, unknown> | null))
  }, [data?.metadata, readMetadataUrl])

  useEffect(() => {
    let disposed = false

    const loadModels = async () => {
      setIsLoadingModels(true)

      try {
        const res = await fetch("/admin/products/3d-models")
        const json = (await res.json()) as {
          models?: ModelOption[]
          configured?: boolean
          error?: string
        }

        if (!disposed) {
          setModels(json.models ?? [])
          setIsConfigured(Boolean(json.configured))
        }
      } catch {
        if (!disposed) {
          setModels([])
          setIsConfigured(false)
        }
      } finally {
        if (!disposed) {
          setIsLoadingModels(false)
        }
      }
    }

    loadModels()

    return () => {
      disposed = true
    }
  }, [])

  const persistModelUrl = useCallback(async (
    id: string,
    url: string,
    existingMetadata?: Record<string, unknown> | null
  ): Promise<boolean> => {
    const trimmed = url.trim()
    const metadata: Record<string, unknown> = {
      ...(existingMetadata ?? {}),
      model_3d_url: trimmed || null,
      "3d_model_url": trimmed || null,
    }

    if (!trimmed) {
      delete metadata.model_3d_url
      delete metadata["3d_model_url"]
    }

    const res = await fetch(`/admin/products/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metadata }),
    })

    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as { message?: string }
      toast.error(json.message || "Failed to save 3D model URL")
      return false
    }

    return true
  }, [])

  useEffect(() => {
    if (!productId || isCreatePage) {
      return
    }

    const pending = sessionStorage.getItem(PENDING_MODEL_KEY)
    if (!pending) {
      return
    }

    const appliedKey = `${APPLIED_PREFIX}${productId}`
    if (sessionStorage.getItem(appliedKey)) {
      return
    }

    const applyPending = async () => {
      const success = await persistModelUrl(
        productId,
        pending,
        data?.metadata as Record<string, unknown> | null
      )
      if (success) {
        sessionStorage.removeItem(PENDING_MODEL_KEY)
        sessionStorage.setItem(appliedKey, "1")
        setModelUrl(pending)
        toast.success("3D model linked to new product")
      }
    }

    applyPending()
  }, [productId, isCreatePage, data?.metadata, persistModelUrl])

  const handleSave = async () => {
    const trimmed = modelUrl.trim()

    if (isCreatePage || !productId) {
      if (trimmed) {
        sessionStorage.setItem(PENDING_MODEL_KEY, trimmed)
        toast.success("3D model will be applied after the product is created")
      } else {
        sessionStorage.removeItem(PENDING_MODEL_KEY)
        toast.success("Pending 3D model cleared")
      }
      return
    }

    setIsSaving(true)
    const success = await persistModelUrl(productId, trimmed, data?.metadata)
    setIsSaving(false)

    if (success) {
      toast.success(trimmed ? "3D model saved" : "3D model removed")
    }
  }

  const handleClear = async () => {
    setModelUrl("")

    if (isCreatePage || !productId) {
      sessionStorage.removeItem(PENDING_MODEL_KEY)
      toast.success("3D model cleared")
      return
    }

    setIsSaving(true)
    const success = await persistModelUrl(productId, "", data?.metadata)
    setIsSaving(false)

    if (success) {
      toast.success("3D model removed")
    }
  }

  useEffect(() => {
    if (!isCreatePage) {
      return
    }

    const pending = sessionStorage.getItem(PENDING_MODEL_KEY)
    if (pending && !modelUrl) {
      setModelUrl(pending)
    }
  }, [isCreatePage, modelUrl])

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">3D Model</Heading>
      </div>
      <div className="flex flex-col gap-4 px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Attach a GLB from the Supabase &quot;Models&quot; bucket. Stored in
          product metadata as <code>model_3d_url</code>.
        </Text>

        {isCreatePage && (
          <Text size="small" className="text-ui-fg-muted">
            On create, save the product after choosing a model. The URL is
            applied automatically when the product opens for editing.
          </Text>
        )}

        {!isConfigured && (
          <Text size="small" className="text-ui-fg-error">
            Bucket browsing needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
            or SUPABASE_ANON_KEY on the backend. You can still paste and save a
            public GLB URL below.
          </Text>
        )}

        <div className="flex flex-col gap-2">
          <Label htmlFor="model-3d-select">Select existing model</Label>
          <Select
            value={models.some((m) => m.url === modelUrl) ? modelUrl : ""}
            onValueChange={(value) => setModelUrl(value)}
            disabled={isLoadingModels || !models.length}
          >
            <Select.Trigger id="model-3d-select">
              <Select.Value
                placeholder={
                  isLoadingModels
                    ? "Loading models..."
                    : models.length
                      ? "Choose a GLB file"
                      : "No models found in bucket"
                }
              />
            </Select.Trigger>
            <Select.Content>
              {models.map((model) => (
                <Select.Item key={model.url} value={model.url}>
                  {model.name}
                </Select.Item>
              ))}
            </Select.Content>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="model-3d-url">Or paste GLB URL</Label>
          <Input
            id="model-3d-url"
            value={modelUrl}
            onChange={(e) => setModelUrl(e.target.value)}
            placeholder="https://....supabase.co/storage/v1/object/public/Models/..."
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="small"
            variant="primary"
            onClick={handleSave}
            isLoading={isSaving}
          >
            {isCreatePage ? "Set for new product" : "Save 3D model"}
          </Button>
          <Button
            size="small"
            variant="secondary"
            onClick={handleClear}
            disabled={isSaving}
          >
            Clear
          </Button>
        </div>

        {modelUrl && (
          <Text size="small" className="break-all text-ui-fg-subtle">
            Current: {modelUrl}
          </Text>
        )}
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: ["product.details.side.after", "product.details.before"],
})

export default Product3DModelWidget
