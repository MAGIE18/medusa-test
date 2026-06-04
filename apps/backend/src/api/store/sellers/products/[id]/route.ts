import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateProductsWorkflow, deleteProductsWorkflow } from "@medusajs/medusa/core-flows"

const SELLER_MODULE = "seller"

export async function PUT(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params
  const auth = req.headers["x-seller-token"] || req.headers["x-seller-api-key"]
  if (!auth) return res.status(401).json({ error: "Missing seller token" })

  const sellerModuleService = req.scope.resolve(SELLER_MODULE)
  const seller = await sellerModuleService.findByApiKey(String(auth))
  if (!seller) return res.status(401).json({ error: "Invalid seller token" })

  const isOwner = await sellerModuleService.isProductOwner(req.scope, seller.id, id)
  if (!isOwner) return res.status(403).json({ error: "Not authorized to edit this product" })

  try {
    const payload = req.body as any
    const query = req.scope.resolve("query")
    const { data: [existingProduct] } = await query.graph({
      entity: "product",
      fields: ["metadata"],
      filters: { id },
    })

    const productUpdatePayload: any = {
      id,
      title: payload.name,
      description: payload.description,
      metadata: {
        ...(existingProduct?.metadata ?? {}),
        ...(payload.metadata ?? {}),
        ...sellerModuleService.getSellerOwnershipMetadata(seller),
      },
    }

    if (payload.images) {
      productUpdatePayload.images = payload.images.map((u: string) => ({ url: u }))
    }

    // Run the standard product update workflow
    const { result } = await updateProductsWorkflow(req.scope).run({
      input: {
        products: [productUpdatePayload]
      }
    })

    // Optionally update variant prices/inventory if provided
    const { data: [product] } = await query.graph({
      entity: "product",
      fields: ["variants.*", "variants.prices.*"],
      filters: { id }
    })

    if (product && product.variants && product.variants.length > 0) {
      const variant = product.variants[0] as any

      // Update Price if present
      if (payload.price !== undefined) {
        const pricingModuleService = req.scope.resolve("pricing") as any
        // If variant has prices, find the correct price to update, or create a new price
        if (variant.prices && variant.prices.length > 0) {
          const priceUpdates = variant.prices.map((p: any) => ({
            id: p.id,
            amount: payload.price
          }))
          await pricingModuleService.updatePrices(priceUpdates)
        } else {
          // If no price list exists, we can use the product workflow or pricing service
          await pricingModuleService.createPriceLists([{
            title: `Default price for variant ${variant.id}`,
            prices: [
              {
                amount: payload.price,
                currency_code: payload.currency_code ?? "eur",
                variant_id: variant.id
              },
              {
                amount: payload.price,
                currency_code: (payload.currency_code ?? "eur") === "usd" ? "eur" : "usd",
                variant_id: variant.id
              }
            ]
          }])
        }
      }

      // Update Inventory if present
      if (payload.stock !== undefined) {
        const inventoryService = req.scope.resolve("inventory") as any
        if (inventoryService) {
          // Find inventory level for this variant and update it
          // In Medusa v2, we map variant to inventory item.
          // Let's resolve the link service to find inventory item linked to variant
          const link = req.scope.resolve("link") as any
          const links = await link.list({
            product_variant_id: [variant.id]
          })
          if (links && links.length > 0 && (links[0] as any).inventory_item_id) {
            const inventoryItemId = (links[0] as any).inventory_item_id
            const levels = await inventoryService.listInventoryLevels({
              inventory_item_id: [inventoryItemId]
            })
            if (levels && levels.length > 0) {
              await inventoryService.updateInventoryLevels([{
                inventory_item_id: inventoryItemId,
                location_id: levels[0].location_id,
                stocked_quantity: payload.stock
              }])
            } else {
              // If level does not exist, find default stock location and create it
              const query = req.scope.resolve("query")
              const { data: stockLocations } = await query.graph({
                entity: "stock_location",
                fields: ["id"],
              })
              const stockLocationId = stockLocations?.[0]?.id
              if (stockLocationId) {
                await inventoryService.createInventoryLevels([{
                  inventory_item_id: inventoryItemId,
                  location_id: stockLocationId,
                  stocked_quantity: payload.stock
                }])
              }
            }
          }
        }
      }
    }

    res.status(200).json(result[0] || product)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}

export async function DELETE(req: MedusaRequest, res: MedusaResponse) {
  const { id } = req.params
  const auth = req.headers["x-seller-token"] || req.headers["x-seller-api-key"]
  if (!auth) return res.status(401).json({ error: "Missing seller token" })

  const sellerModuleService = req.scope.resolve(SELLER_MODULE)
  const seller = await sellerModuleService.findByApiKey(String(auth))
  if (!seller) return res.status(401).json({ error: "Invalid seller token" })

  try {
    await sellerModuleService.deleteProductForSeller(req.scope, seller.id, id)
    res.status(200).json({ success: true })
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
}
