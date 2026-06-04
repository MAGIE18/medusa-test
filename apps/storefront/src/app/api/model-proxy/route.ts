import { NextRequest, NextResponse } from "next/server"

const MODEL_CONTENT_TYPE = "model/gltf-binary"

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url")

  if (!url) {
    return NextResponse.json({ message: "Missing model URL" }, { status: 400 })
  }

  let modelUrl: URL

  try {
    modelUrl = new URL(url)
  } catch {
    return NextResponse.json({ message: "Invalid model URL" }, { status: 400 })
  }

  if (!["http:", "https:"].includes(modelUrl.protocol)) {
    return NextResponse.json(
      { message: "Unsupported model URL protocol" },
      { status: 400 }
    )
  }

  if (!modelUrl.pathname.toLowerCase().endsWith(".glb")) {
    return NextResponse.json(
      { message: "Only GLB models can be proxied" },
      { status: 400 }
    )
  }

  try {
    const response = await fetch(modelUrl, {
      cache: "force-cache",
      next: { revalidate: 3600 },
    })

    if (!response.ok || !response.body) {
      return new NextResponse(null, { status: response.status || 502 })
    }

    return new NextResponse(response.body, {
      headers: {
        "Cache-Control": "public, max-age=3600",
        "Content-Type": response.headers.get("content-type") || MODEL_CONTENT_TYPE,
      },
    })
  } catch {
    return new NextResponse(null, { status: 502 })
  }
}
