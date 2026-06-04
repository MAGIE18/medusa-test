import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { Button, Heading, Text } from "@medusajs/ui"
import { useEffect, useState } from "react"

type Customer = { id: string }

const HEADER_ID = "customer-role-header"
const CELL_CLASS = "customer-role-cell"

const badgeClass = (role?: string) =>
  role === "seller"
    ? "bg-ui-tag-blue-bg text-ui-tag-blue-text border-ui-tag-blue-border"
    : "bg-ui-tag-neutral-bg text-ui-tag-neutral-text border-ui-tag-neutral-border"

const CustomerRoleColumnWidget = () => {
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null)

  useEffect(() => {
    let disposed = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const getListParams = () => {
      const current = new URLSearchParams(window.location.search)
      const params = new URLSearchParams({
        limit: current.get("p_limit") ?? current.get("limit") ?? "20",
        offset: current.get("p_offset") ?? current.get("offset") ?? "0",
        fields: "id",
      })

      const mapped = ["q", "order", "status", "created_at", "updated_at"]
      for (const key of mapped) {
        const pref = current.get(`p_${key}`)
        const value = pref ?? current.get(key)
        if (value) params.set(key, value)
      }

      return params
    }

    const fetchRoles = async () => {
      const res = await fetch(`/admin/customers?${getListParams().toString()}`)
      if (!res.ok) return []
      const json = (await res.json()) as { customers?: Customer[] }
      const customers = json.customers ?? []
      if (!customers.length) return []

      // fetch customer details to read metadata.role
      const roles = await Promise.all(
        customers.map(async (c) => {
          const r = await fetch(`/admin/customers/${c.id}`)
          if (!r.ok) return { id: c.id, role: null }
          const detail = await r.json()
          return { id: c.id, role: (detail.customer?.metadata as any)?.role ?? null }
        })
      )

      return customers.map((c, i) => ({ id: c.id, role: roles[i]?.role }))
    }

    const ensureColumn = async () => {
      if (disposed || !window.location.pathname.includes("/customers")) return

      const table = document.querySelector("table")
      const headerRow = table?.querySelector("thead tr")
      const bodyRows = Array.from(table?.querySelectorAll("tbody tr") ?? [])

      if (!table || !headerRow || !bodyRows.length) {
        timer = setTimeout(ensureColumn, 300)
        return
      }

      if (!headerRow.querySelector(`#${HEADER_ID}`)) {
        const header = document.createElement("th")
        header.id = HEADER_ID
        header.scope = "col"
        header.className = "h-12 px-6 text-left txt-compact-small-plus"
        header.textContent = "Role"
        headerRow.appendChild(header)
      }

      const roles = await fetchRoles()
      if (disposed || !roles.length) return

      bodyRows.forEach((row, index) => {
        const existing = row.querySelector<HTMLTableCellElement>(`.${CELL_CLASS}`)
        const roleInfo = roles[index]
        if (!roleInfo) {
          existing?.remove()
          return
        }

        const nextKey = `${roleInfo.id}:${roleInfo.role ?? "guest"}`
        if (existing?.dataset.roleKey === nextKey) return

        existing?.remove()

        const cell = document.createElement("td")
        cell.className = `${CELL_CLASS} h-12 px-6`
        cell.dataset.roleKey = nextKey

        const badge = document.createElement("button")
        badge.type = "button"
        badge.className = [
          "inline-flex items-center rounded-full border px-2 py-0.5 txt-compact-xsmall-plus",
          badgeClass(roleInfo.role),
          "cursor-default",
        ].join(" ")
        badge.textContent = roleInfo.role === "seller" ? "Seller" : roleInfo.role === "buyer" ? "Buyer" : "Guest"

        cell.appendChild(badge)
        row.appendChild(cell)
      })
    }

    const observer = new MutationObserver(() => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(ensureColumn, 150)
    })

    observer.observe(document.body, { childList: true, subtree: true })
    ensureColumn()

    return () => {
      disposed = true
      observer.disconnect()
      if (timer) clearTimeout(timer)
    }
  }, [])

  return null
}

export const config = defineWidgetConfig({ zone: "customer.list.after" })

export default CustomerRoleColumnWidget
