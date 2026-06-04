import { model } from "@medusajs/framework/utils"

const SellerProduct = model.define("seller_product", {
  id: model.id().primaryKey(),
  seller_id: model.text(),
  product_id: model.text(),
})

export default SellerProduct
