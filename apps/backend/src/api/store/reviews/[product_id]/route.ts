import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { REVIEW_MODULE } from "../../../../modules/reviews"
import ReviewModuleService from "../../../../modules/reviews/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { product_id } = req.params

  const reviewModuleService: ReviewModuleService = req.scope.resolve(
    REVIEW_MODULE
  )

  const reviews = await reviewModuleService.listReviewsByProduct(product_id)

  res.status(200).json(reviews)
}
