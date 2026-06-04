import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

const SELLER_MODULE = "seller"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const ids = String(req.query.ids ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)

  if (!ids.length) {
    return res.status(200).json({ sources: {} })
  }

  const sellerModuleService = req.scope.resolve(SELLER_MODULE)
  const sources = await sellerModuleService.getProductSourceInfo(req.scope, ids)

  return res.status(200).json({ sources })
}
