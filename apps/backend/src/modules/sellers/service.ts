import { MedusaService } from "@medusajs/framework/utils"
import Seller from "./models/seller"
import SellerProduct from "./models/seller_product"
import crypto from "crypto"

class SellerModuleService extends MedusaService({
  Seller,
  SellerProduct,
}) {
  async createSeller(data: { name: string; email: string; password?: string }) {
    const password_hash = data.password
      ? crypto.createHmac("sha256", process.env.JWT_SECRET || "secret").update(data.password).digest("hex")
      : null

    const api_key = crypto.randomBytes(24).toString("hex")

    const sellers = await (this as any).createSellers({
      name: data.name,
      email: data.email,
      password_hash,
      api_key,
    })
    return Array.isArray(sellers) ? sellers[0] : sellers
  }

  async authenticateByCredentials(email: string, password: string) {
    const password_hash = crypto.createHmac("sha256", process.env.JWT_SECRET || "secret").update(password).digest("hex")

    const sellers = await (this as any).listSellers({ email })
    const seller = sellers?.[0]
    if (!seller) return null

    if (seller.password_hash !== password_hash) return null

    return seller
  }

  async findByApiKey(apiKey: string) {
    const sellers = await (this as any).listSellers({ api_key: apiKey })
    return sellers?.[0]
  }

  getSellerOwnershipMetadata(seller: { id: string; name?: string; email?: string }) {
    return {
      source: "seller",
      source_type: "seller",
      seller_id: seller.id,
      seller_name: seller.name,
      seller_email: seller.email,
    }
  }

  async createProductForSeller(scope: any, sellerId: string, payload: any) {
    const query = scope.resolve("query")
    const sellers = await (this as any).listSellers({ id: sellerId })
    const seller = sellers?.[0]
    if (!seller) {
      throw new Error("Seller not found")
    }

    const price = Number(payload.price)
    if (!Number.isFinite(price) || price < 0) {
      throw new Error("A valid product price is required")
    }

    const stock = payload.stock === undefined ? 0 : Number(payload.stock)
    if (!Number.isInteger(stock) || stock < 0) {
      throw new Error("A valid non-negative stock quantity is required")
    }
    
    // 1. Resolve default entities
    const { data: shippingProfiles } = await query.graph({
      entity: "shipping_profile",
      fields: ["id"],
    })
    const shippingProfileId = shippingProfiles?.[0]?.id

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

    // 2. Generate a unique handle from the title to prevent duplicate handle collisions
    const baseHandle = (payload.name || "product")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
    const uniqueHandle = `${baseHandle}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`

    // 3. Build the payload for the workflow
    const productPayload: any = {
      title: payload.name,
      handle: uniqueHandle,
      description: payload.description,
      status: payload.status ?? "published",
      shipping_profile_id: shippingProfileId,
      sales_channels: salesChannelId ? [{ id: salesChannelId }] : undefined,
      images: (payload.images ?? []).map((u: string) => ({ url: u })),
      options: [{ title: "Default Option", values: ["Default"] }],
      variants: [
        {
          title: "Default Variant",
          sku: payload.sku ?? undefined,
          manage_inventory: true,
          options: {
            "Default Option": "Default"
          },
          prices: [
            {
              amount: price,
              currency_code: payload.currency_code ?? "eur"
            },
            {
              amount: price,
              currency_code: (payload.currency_code ?? "eur") === "usd" ? "eur" : "usd"
            }
          ]
        }
      ],
      metadata: {
        ...(payload.metadata ?? {}),
        ...this.getSellerOwnershipMetadata(seller),
      },
    }

    // 4. Run the workflow to create the product
    const createProductsWorkflow = require("@medusajs/medusa/core-flows").createProductsWorkflow
    const { result } = await createProductsWorkflow(scope).run({
      input: {
        products: [productPayload]
      }
    })

    const product = result?.[0]
    if (!product) {
      throw new Error("Failed to create product via workflow")
    }

    // 5. Create inventory level if stock is provided (with safe error handling)
    if (product.variants && product.variants.length > 0 && stockLocationId) {
      try {
        const variant = product.variants[0]
        const createInventoryLevelsWorkflow = require("@medusajs/medusa/core-flows").createInventoryLevelsWorkflow

        // Use query.graph to safely resolve variant → inventory item links
        let inventoryItemId: string | null = null
        try {
          const { data: variantData } = await query.graph({
            entity: "product_variant",
            fields: ["inventory_items.inventory_item_id"],
            filters: { id: variant.id },
          })
          inventoryItemId = variantData?.[0]?.inventory_items?.[0]?.inventory_item_id ?? null
        } catch {
          // Fallback: try legacy link.list approach
          try {
            const link = scope.resolve("link")
            const links = await link.list({
              product_variant_id: [variant.id]
            })
            if (Array.isArray(links) && links.length > 0 && (links[0] as any)?.inventory_item_id) {
              inventoryItemId = (links[0] as any).inventory_item_id
            }
          } catch (linkErr) {
            console.warn("Could not resolve inventory item link for variant", variant.id, linkErr)
          }
        }

        if (inventoryItemId) {
          await createInventoryLevelsWorkflow(scope).run({
            input: {
              inventory_levels: [
                {
                  location_id: stockLocationId,
                  stocked_quantity: stock,
                  inventory_item_id: inventoryItemId,
                }
              ]
            }
          })
        }
      } catch (inventoryErr) {
        console.error("Error creating inventory level (product was still created):", inventoryErr)
      }
    }

    // 6. Record mapping in the seller module
    await (this as any).createSellerProducts({ seller_id: sellerId, product_id: product.id })

    return product
  }

  async getProductSourceInfo(scope: any, productIds: string[]) {
    if (!productIds.length) {
      return {}
    }

    const query = scope.resolve("query")
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
      filters: { id: productIds },
    })

    const sellerIds = Array.from(
      new Set(
        products
          .map((product: any) => product.metadata?.seller_id)
          .filter(Boolean)
      )
    )

    const sellers = sellerIds.length
      ? await (this as any).listSellers({ id: sellerIds })
      : []

    const sellersById = new Map<string, any>(
      sellers.map((seller: any) => [seller.id, seller])
    )

    return Object.fromEntries(
      productIds.map((productId) => {
        const product = products.find((item: any) => item.id === productId)
        const metadata = product?.metadata ?? {}
        const sellerId = metadata.seller_id
        const seller = sellerId ? sellersById.get(sellerId) : null

        if (sellerId || metadata.source === "seller" || metadata.source_type === "seller") {
          return [
            productId,
            {
              source: "seller",
              label: "Seller",
              seller: {
                id: sellerId,
                name: seller?.name ?? metadata.seller_name ?? null,
                email: seller?.email ?? metadata.seller_email ?? null,
              },
            },
          ]
        }

        return [
          productId,
          {
            source: "admin",
            label: "Admin",
            seller: null,
          },
        ]
      })
    )
  }

  async getProductsForSeller(scope: any, sellerId: string) {
    const query = scope.resolve("query")
    
    // Fetch all products to inspect metadata seller_id.
    const { data: allProducts } = await query.graph({
      entity: "product",
      fields: ["id", "title", "handle", "description", "thumbnail", "images.*", "metadata", "variants.*", "variants.prices.*"],
    })

    // Filter products owned by the seller
    const products = allProducts.filter((p: any) => p.metadata?.seller_id === sellerId)

    if (!products.length) return []

    // Resolve inventory levels for the variants
    const variantIds = products.flatMap((p: any) => p.variants?.map((v: any) => v.id) || [])

    if (variantIds.length) {
      try {
        // Try using query.graph to resolve inventory items for variants
        const { data: variantsWithInventory } = await query.graph({
          entity: "product_variant",
          fields: ["id", "inventory_items.inventory_item_id"],
          filters: { id: variantIds },
        })

        const variantToItemMap: Record<string, string> = {}
        const inventoryItemIds: string[] = []

        for (const v of (variantsWithInventory || [])) {
          const invItem = v?.inventory_items?.[0]
          if (invItem?.inventory_item_id) {
            variantToItemMap[v.id] = invItem.inventory_item_id
            inventoryItemIds.push(invItem.inventory_item_id)
          }
        }

        if (inventoryItemIds.length) {
          const inventoryService = scope.resolve("inventory")
          const levels = await inventoryService.listInventoryLevels({
            inventory_item_id: inventoryItemIds
          })

          const qtyMap: Record<string, number> = {}
          for (const lvl of (levels || [])) {
            qtyMap[lvl.inventory_item_id] = (qtyMap[lvl.inventory_item_id] || 0) + lvl.stocked_quantity
          }

          for (const p of products) {
            if (p.variants) {
              for (const v of p.variants) {
                const itemId = variantToItemMap[v.id]
                v.inventory_quantity = itemId ? (qtyMap[itemId] ?? 0) : 0
              }
            }
          }
        }
      } catch (err) {
        console.error("Error fetching inventory levels for seller products:", err)
      }
    }

    return products
  }

  async isProductOwner(scope: any, sellerId: string, productId: string) {
    const query = scope.resolve("query")
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["id", "metadata"],
      filters: { id: productId }
    })
    const product = products?.[0]
    return product?.metadata?.seller_id === sellerId
  }

  async deleteProductForSeller(scope: any, sellerId: string, productId: string) {
    const isOwner = await this.isProductOwner(scope, sellerId, productId)
    if (!isOwner) throw new Error("Not authorized to delete this product")

    const deleteProductsWorkflow = require("@medusajs/medusa/core-flows").deleteProductsWorkflow
    await deleteProductsWorkflow(scope).run({
      input: { ids: [productId] }
    })

    const mapping = await (this as any).listSellerProducts({ seller_id: sellerId, product_id: productId })
    if (mapping.length > 0) {
      await (this as any).deleteSellerProducts([mapping[0].id])
    }
  }
}

export default SellerModuleService
