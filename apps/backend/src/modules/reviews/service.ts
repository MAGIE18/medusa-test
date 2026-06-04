import { MedusaService } from "@medusajs/framework/utils"
import Review from "./models/review"

class ReviewModuleService extends MedusaService({
  Review,
}) {
  async createReview(data: {
    product_id: string
    author: string
    rating: number
    title: string
    content: string
  }) {
    return await (this as any).Review.create({
      data: {
        product_id: data.product_id,
        author: data.author,
        rating: data.rating,
        title: data.title,
        content: data.content,
        approved: false,
      },
    })
  }

  async listReviewsByProduct(productId: string, approvedOnly = true) {
    return await (this as any).Review.findMany({
      where: {
        product_id: productId,
        approved: approvedOnly ? true : undefined,
      },
      orderBy: {
        created_at: "desc",
      },
    })
  }

  async listPendingReviews() {
    return await (this as any).Review.findMany({
      where: {
        approved: false,
      },
      orderBy: {
        created_at: "desc",
      },
    })
  }

  async approveReview(reviewId: string) {
    return await (this as any).Review.update({
      where: {
        id: reviewId,
      },
      data: {
        approved: true,
      },
    })
  }
}

export default ReviewModuleService
