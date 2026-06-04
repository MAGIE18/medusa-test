"use client"

import React from "react"
import dynamic from "next/dynamic"

const Product3DViewer = dynamic(() => import("./index"), { ssr: false })

export default function Client3DViewer({ src, className }: { src: string; className?: string }) {
  return <Product3DViewer src={src} className={className} />
}
