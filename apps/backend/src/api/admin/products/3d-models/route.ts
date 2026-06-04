import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import {
  hasSupabaseModelsConfig,
  listModelsBucketGlbFiles,
} from "../../../../lib/supabase-models"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  try {
    const configured = hasSupabaseModelsConfig()
    if (!configured) {
      return res.status(200).json({
        models: [],
        bucket: process.env.SUPABASE_MODELS_BUCKET || "Models",
        configured,
      })
    }

    const models = await listModelsBucketGlbFiles()

    return res.status(200).json({
      models,
      bucket: process.env.SUPABASE_MODELS_BUCKET || "Models",
      configured,
    })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to list 3D models"

    return res.status(500).json({
      error: message,
      models: [],
      bucket: process.env.SUPABASE_MODELS_BUCKET || "Models",
      configured: hasSupabaseModelsConfig(),
    })
  }
}
