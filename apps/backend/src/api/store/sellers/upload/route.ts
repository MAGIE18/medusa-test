import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const auth = req.headers["x-seller-token"] || req.headers["x-seller-api-key"]
  if (!auth) return res.status(401).json({ error: "Missing seller token" })

  const sellerModuleService = req.scope.resolve("seller")
  const seller = await sellerModuleService.findByApiKey(String(auth))
  if (!seller) return res.status(401).json({ error: "Invalid seller token" })

  const file = (req as any).file
  if (!file) {
    return res.status(400).json({ error: "No file uploaded" })
  }

  // Build the static file URL.
  // Medusa runs on localhost:9000 by default in development. We can get it from the host header dynamically.
  const host = req.get("host") || "localhost:9000"
  const protocol = req.protocol || "http"
  const fileUrl = `${protocol}://${host}/static/uploads/${file.filename}`

  res.status(200).json({
    url: fileUrl,
    filename: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
  })
}
