import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
const SELLER_MODULE = "seller"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { email, password } = req.body as any

  const sellerModuleService = req.scope.resolve(SELLER_MODULE)

  try {
    const seller = await sellerModuleService.authenticateByCredentials(email, password)
    if (!seller) return res.status(401).json({ error: "Invalid credentials" })

    res.status(200).json({ id: seller.id, api_key: seller.api_key })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}
