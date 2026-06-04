import { createClient, type SupabaseClient } from "@supabase/supabase-js"

export type Model3DFile = {
  name: string
  url: string
  size?: number
}

const MODELS_BUCKET = process.env.SUPABASE_MODELS_BUCKET || "Models"
const MAX_LIST_DEPTH = 5

export function getSupabaseProjectUrl(): string | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_PROJECT_URL
  )?.trim()

  return url ? url.replace(/\/$/, "") : null
}

function getSupabaseKey(): string | null {
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )?.trim()

  return key || null
}

export function hasSupabaseModelsConfig(): boolean {
  return Boolean(getSupabaseProjectUrl() && getSupabaseKey())
}

export function getModelPublicUrl(fileName: string): string | null {
  const baseUrl = getSupabaseProjectUrl()
  if (!baseUrl || !fileName) {
    return null
  }

  const encodedPath = fileName
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")

  return `${baseUrl}/storage/v1/object/public/${MODELS_BUCKET}/${encodedPath}`
}

function getSupabaseClient(): SupabaseClient | null {
  const url = getSupabaseProjectUrl()
  const key = getSupabaseKey()

  if (!url || !key) {
    return null
  }

  return createClient(url, key)
}

export async function listModelsBucketGlbFiles(): Promise<Model3DFile[]> {
  const client = getSupabaseClient()
  if (!client) {
    return []
  }

  return listGlbFilesInPrefix(client, "")
}

async function listGlbFilesInPrefix(
  client: SupabaseClient,
  prefix: string,
  depth = 0
): Promise<Model3DFile[]> {
  const { data, error } = await client.storage.from(MODELS_BUCKET).list(prefix, {
    limit: 1000,
    sortBy: { column: "name", order: "asc" },
  })

  if (error) {
    throw error
  }

  const models: Model3DFile[] = []

  for (const item of data ?? []) {
    if (!item.name) {
      continue
    }

    const objectPath = prefix ? `${prefix}/${item.name}` : item.name

    if (!item.name.toLowerCase().endsWith(".glb")) {
      if (depth < MAX_LIST_DEPTH && !item.id) {
        const nestedModels = await listGlbFilesInPrefix(
          client,
          objectPath,
          depth + 1
        )
        models.push(...nestedModels)
      }

      continue
    }

    const url = getModelPublicUrl(objectPath)
    if (!url) {
      continue
    }

    const size = item.metadata?.size
    models.push({
      name: objectPath,
      url,
      ...(typeof size === "number" ? { size } : {}),
    })
  }

  return models
}
