import { model } from "@medusajs/framework/utils"

const Seller = model.define("seller", {
  id: model.id().primaryKey(),
  name: model.text(),
  email: model.text().unique(),
  password_hash: model.text().nullable(),
  api_key: model.text().nullable(),
})

export default Seller
