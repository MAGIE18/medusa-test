import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { REVIEW_MODULE } from "../../../modules/reviews"
import ReviewModuleService from "../../../modules/reviews/service"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { product_id, author, rating, title, content } = req.body as any

  const reviewModuleService: ReviewModuleService = req.scope.resolve(
    REVIEW_MODULE
  )

  const review = await reviewModuleService.createReview({
    product_id,
    author,
    rating,
    title,
    content,
  })

  res.status(201).json(review)
}
