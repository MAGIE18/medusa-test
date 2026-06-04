import { MedusaContainer } from "@medusajs/framework/types"
import { syncAllProducts } from "../subscribers/utils"

export default async function syncProductsJob(container: MedusaContainer) {
  console.log("[ProductSync] Starting periodic product synchronization job...")
  await syncAllProducts(container)
}

export const config = {
  name: "sync-all-products",
  schedule: "*/5 * * * *", // Every 5 minutes
}
