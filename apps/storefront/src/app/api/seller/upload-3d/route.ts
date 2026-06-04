import fs from "fs/promises"
import path from "path"
import { NextResponse } from "next/server"
import { getAuthHeaders } from "@lib/data/cookies"

export async function POST(request: Request) {
  try {
    const headers = await getAuthHeaders()
    if (!headers || !("authorization" in headers)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file") as File | null

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9-.]/g, "_")}`
    const uploadPath = path.join(process.cwd(), "../backend/static/uploads", filename)

    const arrayBuffer = await file.arrayBuffer()
    await fs.writeFile(uploadPath, new Uint8Array(arrayBuffer))

    const url = `/static/uploads/${encodeURIComponent(filename)}`

    return NextResponse.json({ url })
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
