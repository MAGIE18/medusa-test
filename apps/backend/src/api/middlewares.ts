import { defineMiddlewares, type MedusaNextFunction, type MedusaRequest, type MedusaResponse } from "@medusajs/framework/http"
import multer from "multer"
import fs from "fs"
import path from "path"

// Ensure static/uploads directory exists
const uploadDir = path.join(process.cwd(), "static/uploads")
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
    cb(null, uniqueSuffix + path.extname(file.originalname))
  }
})

const upload = multer({ storage })

// Manual CORS middleware for seller routes that use custom headers
// This ensures the browser preflight (OPTIONS) succeeds for x-seller-token
function sellerCors(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  const allowedOrigins = (process.env.STORE_CORS || "http://localhost:8000")
    .split(",")
    .map((s) => s.trim())
  
  const origin = req.headers.origin
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin)
  } else if (allowedOrigins.length > 0) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigins[0])
  }

  res.setHeader("Access-Control-Allow-Credentials", "true")
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  )
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, x-publishable-api-key, x-seller-token, x-seller-api-key"
  )

  // Handle preflight
  if (req.method === "OPTIONS") {
    res.status(204).end()
    return
  }

  next()
}

export default defineMiddlewares({
  routes: [
    {
      method: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      matcher: "/store/sellers/*",
      middlewares: [sellerCors],
    },
    {
      method: ["POST"],
      matcher: "/store/sellers/upload",
      middlewares: [
        upload.single("file")
      ]
    }
  ]
})
