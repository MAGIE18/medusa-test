import { HttpTypes } from "@medusajs/types"
import { getProduct3DModelUrl } from "@lib/util/product-3d-model"
import { Container } from "@modules/common/components/ui"
import Image from "next/image"
import Product3DViewer from "@modules/products/components/product-3d-viewer/client"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
}

const ImageGallery = ({ images, product }: ImageGalleryProps & { product?: HttpTypes.StoreProduct }) => {
  const modelPath = product ? getProduct3DModelUrl(product) : null

  return (
    <div className="flex items-start relative">
      <div className="flex flex-col flex-1 small:mx-16 gap-y-4">
        {modelPath ? (
          <Container className="relative mx-auto aspect-square w-full max-w-[620px] overflow-hidden bg-ui-bg-subtle p-0">
            <Product3DViewer src={modelPath} />
          </Container>
        ) : (
          images.map((image, index) => {
            return (
              <Container
                key={image.id}
                className="relative aspect-[29/34] w-full overflow-hidden bg-ui-bg-subtle"
                id={image.id}
              >
                {!!image.url && (
                  <Image
                    src={image.url}
                    priority={index <= 2 ? true : false}
                    className="absolute inset-0 rounded-rounded"
                    alt={`Product image ${index + 1}`}
                    fill
                    sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
                    style={{
                      objectFit: "cover",
                    }}
                  />
                )}
              </Container>
            )
          })
        )}
      </div>
    </div>
  )
}

export default ImageGallery
