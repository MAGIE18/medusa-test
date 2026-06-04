import { model } from "@medusajs/framework/utils"

const Review = model.define("review", {
  id: model.id().primaryKey(),
  product_id: model.text(),
  author: model.text(),
  rating: model.number(),
  title: model.text(),
  content: model.text(),
  approved: model.boolean().default(false),
})

export default Review
