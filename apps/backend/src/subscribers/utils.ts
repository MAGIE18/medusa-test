import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

export async function ensureProductPurchasable(productId: string, container: MedusaContainer) {
  try {
    const query = container.resolve("query")
    const link = container.resolve("link") as any
    const pricing = container.resolve("pricing") as any
    const inventory = container.resolve("inventory") as any

    // 1. Resolve product details
    const { data: products } = await query.graph({
      entity: "product",
      fields: [
        "id",
        "status",
        "variants.id",
        "variants.title",
        "variants.sku",
        "variants.manage_inventory",
      ],
      filters: { id: productId },
    })

    const product = products?.[0]
    if (!product) {
      console.log(`[ProductSync] Product ${productId} not found.`)
      return
    }

    // 2. Resolve default sales channel and stock location
    const { data: salesChannels } = await query.graph({
      entity: "sales_channel",
      fields: ["id"],
    })
    const salesChannelId = salesChannels?.[0]?.id

    const { data: stockLocations } = await query.graph({
      entity: "stock_location",
      fields: ["id"],
    })
    const stockLocationId = stockLocations?.[0]?.id

    // 3. Link to default sales channel if not linked
    const { data: activeLinks } = await query.graph({
      entity: "product_sales_channel",
      fields: ["product_id", "sales_channel_id", "deleted_at"],
      filters: { product_id: product.id },
    })
    const hasSalesChannel = activeLinks?.some((l: any) => !l.deleted_at)

    if (!hasSalesChannel && salesChannelId) {
      console.log(`[ProductSync] Linking product ${productId} to sales channel ${salesChannelId}`)
      await link.create({
        [Modules.PRODUCT]: {
          product_id: product.id,
        },
        [Modules.SALES_CHANNEL]: {
          sales_channel_id: salesChannelId,
        },
      })
    }

    // 4. Ensure variants have EUR and USD prices and inventory levels
    if (product.variants && product.variants.length > 0) {
      for (const variant of product.variants) {
        // A. Handle Prices
        const { data: variantPriceSetLinks } = await query.graph({
          entity: "product_variant_price_set",
          fields: ["variant_id", "price_set_id", "deleted_at"],
          filters: { variant_id: variant.id },
        })
        const activePriceSetLink = variantPriceSetLinks?.find((l: any) => !l.deleted_at)
        let priceSetId = activePriceSetLink?.price_set_id

        if (!priceSetId) {
          console.log(`[ProductSync] Creating price set for variant ${variant.id}`)
          const priceSet = await pricing.createPriceSets({})
          priceSetId = priceSet.id
          await link.create({
            [Modules.PRODUCT]: {
              product_variant_id: variant.id,
            },
            [Modules.PRICING]: {
              price_set_id: priceSet.id,
            },
          })
        }

        const { data: prices } = await query.graph({
          entity: "price",
          fields: ["id", "amount", "currency_code"],
          filters: { price_set_id: priceSetId },
        })

        const hasEur = prices.some((p: any) => p.currency_code === "eur")
        const hasUsd = prices.some((p: any) => p.currency_code === "usd")

        let defaultAmount = 10
        if (prices.length > 0) {
          defaultAmount = Number(prices[0].amount) || 10
        }

        const newPrices: any[] = []
        if (!hasEur) {
          newPrices.push({
            price_set_id: priceSetId,
            amount: defaultAmount,
            currency_code: "eur",
          })
        }
        if (!hasUsd) {
          newPrices.push({
            price_set_id: priceSetId,
            amount: defaultAmount,
            currency_code: "usd",
          })
        }

        if (newPrices.length > 0) {
          console.log(`[ProductSync] Creating missing prices for variant ${variant.id}:`, newPrices)
          await pricing.createPrices(newPrices)
        }

        // B. Handle Inventory
        if (variant.manage_inventory) {
          const { data: variantInventoryLinks } = await query.graph({
            entity: "product_variant_inventory_item",
            fields: ["variant_id", "inventory_item_id", "deleted_at"],
            filters: { variant_id: variant.id },
          })
          const activeInventoryLink = variantInventoryLinks?.find((l: any) => !l.deleted_at)
          let inventoryItemId = activeInventoryLink?.inventory_item_id

          if (!inventoryItemId) {
            console.log(`[ProductSync] Creating inventory item for variant ${variant.id}`)
            const inventoryItem = await inventory.createInventoryItems({
              sku: variant.sku || `SKU-${variant.id}`,
            })
            inventoryItemId = inventoryItem.id
            await link.create({
              [Modules.PRODUCT]: {
                product_variant_id: variant.id,
              },
              [Modules.INVENTORY]: {
                inventory_item_id: inventoryItemId,
              },
            })
          }

          if (inventoryItemId && stockLocationId) {
            const levels = await inventory.listInventoryLevels({
              inventory_item_id: [inventoryItemId],
              location_id: [stockLocationId],
            })
            if (levels.length === 0) {
              console.log(`[ProductSync] Creating inventory level at location ${stockLocationId} for item ${inventoryItemId}`)
              await inventory.createInventoryLevels([
                {
                  inventory_item_id: inventoryItemId,
                  location_id: stockLocationId,
                  stocked_quantity: 1000,
                }
              ])
            }
          }
        }
      }
    }
  } catch (err: any) {
    console.error(`[ProductSync] Error syncing product ${productId}:`, err)
  }
}

export async function syncAllProducts(container: MedusaContainer) {
  try {
    const query = container.resolve("query")
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id"],
    })

    console.log(`[ProductSync] Starting full synchronization for ${products.length} products.`)
    for (const product of products) {
      await ensureProductPurchasable(product.id, container)
    }
    console.log("[ProductSync] Full synchronization completed.")
  } catch (err: any) {
    console.error("[ProductSync] Error during full product sync:", err)
  }
}
