import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Button, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"

type SellerInfo = {
  id?: string | null
  name?: string | null
  email?: string | null
}

type SourceInfo = {
  source: "admin" | "seller"
  label: "Admin" | "Seller"
  seller: SellerInfo | null
}

type Product = {
  id: string
}

const SOURCE_HEADER_ID = "product-source-header"
const SOURCE_CELL_CLASS = "product-source-cell"
const PAGE_SIZE = "20"

const sourceBadgeClass = (source: SourceInfo["source"]) =>
  source === "seller"
    ? "bg-ui-tag-blue-bg text-ui-tag-blue-text border-ui-tag-blue-border"
    : "bg-ui-tag-neutral-bg text-ui-tag-neutral-text border-ui-tag-neutral-border"

const ProductSourceColumnWidget = () => {
  const [selectedSeller, setSelectedSeller] = useState<SellerInfo | null>(null)

  useEffect(() => {
    let disposed = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const getProductListParams = () => {
      const current = new URLSearchParams(window.location.search)
      const params = new URLSearchParams({
        limit: current.get("p_limit") ?? current.get("limit") ?? PAGE_SIZE,
        offset: current.get("p_offset") ?? current.get("offset") ?? "0",
        is_giftcard: "false",
        fields: "id",
      })

      const mappedParams = [
        "q",
        "order",
        "status",
        "type_id",
        "tag_id",
        "sales_channel_id",
        "created_at",
        "updated_at",
      ]

      for (const key of mappedParams) {
        const prefixedValue = current.get(`p_${key}`)
        const value = prefixedValue ?? current.get(key)

        if (value) {
          params.set(key, value)
        }
      }

      return params
    }

    const fetchSources = async () => {
      const productRes = await fetch(
        `/admin/products?${getProductListParams().toString()}`
      )

      if (!productRes.ok) {
        return []
      }

      const productJson = (await productRes.json()) as { products?: Product[] }
      const products = productJson.products ?? []

      if (!products.length) {
        return []
      }

      const sourceRes = await fetch(
        `/admin/products/source-info?ids=${products
          .map((product) => product.id)
          .join(",")}`
      )

      if (!sourceRes.ok) {
        return []
      }

      const sourceJson = (await sourceRes.json()) as {
        sources?: Record<string, SourceInfo>
      }

      return products.map((product) => ({
        product,
        source: sourceJson.sources?.[product.id] ?? {
          source: "admin",
          label: "Admin",
          seller: null,
        },
      }))
    }

    const ensureColumn = async () => {
      if (disposed || !window.location.pathname.includes("/products")) {
        return
      }

      const table = document.querySelector("table")
      const headerRow = table?.querySelector("thead tr")
      const bodyRows = Array.from(table?.querySelectorAll("tbody tr") ?? [])

      if (!table || !headerRow || !bodyRows.length) {
        timer = setTimeout(ensureColumn, 300)
        return
      }

      if (!headerRow.querySelector(`#${SOURCE_HEADER_ID}`)) {
        const header = document.createElement("th")
        header.id = SOURCE_HEADER_ID
        header.scope = "col"
        header.className = "h-12 px-6 text-left txt-compact-small-plus"
        header.textContent = "Source"
        headerRow.appendChild(header)
      }

      const sourceRows = await fetchSources()

      if (disposed || !sourceRows.length) {
        return
      }

      bodyRows.forEach((row, index) => {
        const existingCell = row.querySelector<HTMLTableCellElement>(
          `.${SOURCE_CELL_CLASS}`
        )
        const source = sourceRows[index]?.source
        const productId = sourceRows[index]?.product.id

        if (!source) {
          existingCell?.remove()
          return
        }

        const nextCellKey = `${productId}:${source.source}:${source.seller?.id ?? ""}`
        if (existingCell?.dataset.sourceKey === nextCellKey) {
          return
        }

        existingCell?.remove()

        const cell = document.createElement("td")
        cell.className = `${SOURCE_CELL_CLASS} h-12 px-6`
        cell.dataset.sourceKey = nextCellKey

        const badge = document.createElement("button")
        badge.type = "button"
        badge.className = [
          "inline-flex items-center rounded-full border px-2 py-0.5 txt-compact-xsmall-plus",
          sourceBadgeClass(source.source),
          source.source === "seller" ? "cursor-pointer" : "cursor-default",
        ].join(" ")
        badge.textContent = source.label

        badge.addEventListener("click", (event) => {
          event.preventDefault()
          event.stopPropagation()

          if (source.source === "seller") {
            setSelectedSeller(source.seller ?? {})
          }
        })

        cell.appendChild(badge)
        row.appendChild(cell)
      })
    }

    const observer = new MutationObserver(() => {
      if (timer) {
        clearTimeout(timer)
      }

      timer = setTimeout(ensureColumn, 150)
    })

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    })

    ensureColumn()

    return () => {
      disposed = true
      observer.disconnect()

      if (timer) {
        clearTimeout(timer)
      }
    }
  }, [])

  if (!selectedSeller) {
    return null
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="bg-ui-bg-base shadow-elevation-modal w-full max-w-md rounded-lg border">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <Heading level="h2">Seller Details</Heading>
          <Button
            size="small"
            variant="secondary"
            onClick={() => setSelectedSeller(null)}
          >
            Close
          </Button>
        </div>
        <div className="divide-y px-6">
          <SellerDetail label="Name" value={selectedSeller.name} />
          <SellerDetail label="Email" value={selectedSeller.email} />
          <SellerDetail label="Seller ID" value={selectedSeller.id} />
        </div>
      </div>
    </div>
  )
}

const SellerDetail = ({
  label,
  value,
}: {
  label: string
  value?: string | null
}) => {
  return (
    <div className="grid grid-cols-3 gap-4 py-4">
      <Text size="small" weight="plus">
        {label}
      </Text>
      <Text size="small" className="col-span-2 break-words">
        {value || "-"}
      </Text>
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "product.list.after",
})

export default ProductSourceColumnWidget
