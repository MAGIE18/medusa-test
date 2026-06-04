import fs from "fs"
import path from "path"

type ProductWithMetadata = {
  metadata?: Record<string, unknown> | null
  handle?: string | null
  id?: string | null
  title?: string | null
}

const METADATA_KEYS = ["model_3d_url", "3d_model_url"] as const
const LOCAL_BACKEND_UPLOAD_URL =
  /^https?:\/\/(?:localhost|127\.0\.0\.1):9000\/static\/uploads\/([^/?#]+)(?:[?#].*)?$/
const REMOTE_MODEL_URL = /^https?:\/\//i

export function getProduct3DModelUrlFromMetadata(
  metadata?: Record<string, unknown> | null
): string | null {
  if (!metadata || typeof metadata !== "object") {
    return null
  }

  for (const key of METADATA_KEYS) {
    const value = metadata[key]
    if (typeof value === "string" && value.trim()) {
      return value.trim()
    }
  }

  return null
}

export function getProduct3DModelUrl(
  product?: ProductWithMetadata | null
): string | null {
  if (!product) {
    return null
  }

  const metadataUrl = getProduct3DModelUrlFromMetadata(product.metadata)
  if (metadataUrl) {
    return (
      resolveLocalBackendUploadPath(metadataUrl) ??
      resolveRemoteModelProxyPath(metadataUrl) ??
      metadataUrl
    )
  }

  return null
}

export function resolveRemoteModelProxyPath(url: string): string | null {
  if (!REMOTE_MODEL_URL.test(url) || LOCAL_BACKEND_UPLOAD_URL.test(url)) {
    return null
  }

  try {
    const parsed = new URL(url)
    if (!parsed.pathname.toLowerCase().endsWith(".glb")) {
      return null
    }

    return `/api/model-proxy?url=${encodeURIComponent(parsed.toString())}`
  } catch {
    return null
  }
}

export function resolveLocalBackendUploadPath(url: string): string | null {
  const match = url.match(LOCAL_BACKEND_UPLOAD_URL)
  if (!match) {
    return null
  }

  try {
    const fileName = decodeURIComponent(match[1])
    const uploadPath = path.join(
      process.cwd(),
      "../backend/static/uploads",
      fileName
    )

    if (fs.existsSync(uploadPath)) {
      return `/static/uploads/${encodeURIComponent(fileName)}`
    }
  } catch {
    // Keep the original URL if the local upload cannot be resolved.
  }

  return null
}
