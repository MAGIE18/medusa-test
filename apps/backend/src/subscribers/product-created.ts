import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ensureProductPurchasable } from "./utils"

export default async function productCreatedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  console.log(`[ProductSync] Triggered product.created subscriber for ${data.id}`)
  await ensureProductPurchasable(data.id, container)
}

export const config: SubscriberConfig = {
  event: "product.created",
}
