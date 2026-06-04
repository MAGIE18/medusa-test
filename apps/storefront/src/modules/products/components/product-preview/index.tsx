import { Text, Heading } from "@modules/common/components/ui"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { getProduct3DModelUrl } from "@lib/util/product-3d-model"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"
import Product3DViewer from "../product-3d-viewer/client"

export default async function ProductPreview({
  product,
  isFeatured,
  region: _region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  // const pricedProduct = await listProducts({
  //   regionId: region.id,
  //   queryParams: { id: [product.id!] },
  // }).then(({ response }) => response.products[0])

  // if (!pricedProduct) {
  //   return null
  // }

  const { cheapestPrice } = getProductPrice({
    product,
  })

  const modelPath = getProduct3DModelUrl(product)

  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group">
      <div data-testid="product-wrapper" className="transition-shadow hover:shadow-lg rounded-large overflow-hidden">
        {modelPath ? (
          <Product3DViewer src={modelPath} className="relative w-full overflow-hidden p-2 bg-ui-bg-subtle rounded-large transition-transform duration-200 ease-in-out group-hover:scale-105 group-hover:shadow-lg aspect-[4/5]" />
        ) : (
          <Thumbnail
            thumbnail={product.thumbnail}
            images={product.images}
            size="full"
            isFeatured={isFeatured}
          />
        )}
        <div className="flex flex-col mt-4 gap-2">
          <Heading level="h3" className="txt-compact-medium text-ui-fg-base" data-testid="product-title">
            {product.title}
          </Heading>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-x-2">
              {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
            </div>
          </div>
        </div>
      </div>
    </LocalizedClientLink>
  )
}
