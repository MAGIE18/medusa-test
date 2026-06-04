import fs from "fs/promises"
import path from "path"
import { NextRequest, NextResponse } from "next/server"

const CONTENT_TYPES: Record<string, string> = {
  ".glb": "model/gltf-binary",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filePath, safeFilename } = await resolveUploadPath(params)

  try {
    const file = await fs.readFile(filePath)

    return new NextResponse(new Uint8Array(file), {
      headers: getUploadHeaders(safeFilename),
    })
  } catch {
    return new NextResponse(null, { status: 404 })
  }
}

export async function HEAD(
  _request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filePath, safeFilename } = await resolveUploadPath(params)

  try {
    await fs.access(filePath)

    return new NextResponse(null, {
      headers: getUploadHeaders(safeFilename),
    })
  } catch {
    return new NextResponse(null, { status: 404 })
  }
}

async function resolveUploadPath(params: Promise<{ filename: string }>) {
  const { filename } = await params
  const safeFilename = path.basename(filename)

  return {
    safeFilename,
    filePath: path.join(
      process.cwd(),
      "../backend/static/uploads",
      safeFilename
    ),
  }
}

function getUploadHeaders(filename: string) {
  const extension = path.extname(filename).toLowerCase()

  return {
    "Cache-Control": "public, max-age=31536000, immutable",
    "Content-Type": CONTENT_TYPES[extension] ?? "application/octet-stream",
  }
}
