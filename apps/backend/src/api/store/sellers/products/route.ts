import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
const SELLER_MODULE = "seller"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const auth = req.headers["x-seller-token"] || req.headers["x-seller-api-key"]
  if (!auth) return res.status(401).json({ error: "Missing seller token" })

  const sellerModuleService = req.scope.resolve(SELLER_MODULE)
  const seller = await sellerModuleService.findByApiKey(String(auth))
  if (!seller) return res.status(401).json({ error: "Invalid seller token" })

  try {
    const products = await sellerModuleService.getProductsForSeller(req.scope, seller.id)
    res.status(200).json({ products })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const auth = req.headers["x-seller-token"] || req.headers["x-seller-api-key"]
  if (!auth) return res.status(401).json({ error: "Missing seller token" })

  const sellerModuleService = req.scope.resolve(SELLER_MODULE)

  const seller = await sellerModuleService.findByApiKey(String(auth))
  if (!seller) return res.status(401).json({ error: "Invalid seller token" })

  try {
    const product = await sellerModuleService.createProductForSeller(req.scope, seller.id, req.body)
    res.status(201).json(product)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}
