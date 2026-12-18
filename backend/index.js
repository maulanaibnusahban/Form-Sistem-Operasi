import express from "express";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import fs from "fs";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import { initDatabase, pool } from "./db.js";
import healthRouter from "./routes/health.js";
import respondenRouter from "./routes/responden.js";
import { createAdminRouter } from "./routes/admin/index.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = "127.0.0.1"; // Hanya menerima koneksi dari dalam server (akses publik lewat Nginx)
const isDev = process.env.NODE_ENV !== "production";

app.set("trust proxy", 1);

// 1. Keamanan Header HTTP dengan Helmet
app.use(
  helmet({
    contentSecurityPolicy: false, // Memudahkan loading font dan aset Vite pada dev/prod lokal
  }),
);

// 2. CORS: Hanya aktif di development (di production di-serve dari domain yang sama lewat Nginx)
if (isDev) {
  const publicCors = cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    methods: ["GET", "POST"],
    credentials: true,
  });
  app.use("/api/health", publicCors);
  app.use("/api/responden", publicCors);
}

app.use("/api/admin", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// 3. Parser JSON dengan batasan payload 10 KB
app.use(express.json({ limit: "10kb" }));

// Middleware penanganan JSON malformed / rusak (400 Bad Request)
// Harus diletakkan SETELAH express.json()
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Format payload JSON tidak valid atau rusak.",
    });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Payload melebihi batas 10 KB." });
  }
  next(err);
});

// 4. Rate Limiting khusus endpoint pendaftaran responden (100 req / 5 menit per IP)
const respondenLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Terlalu banyak permintaan pendaftaran dari IP ini. Silakan coba lagi dalam 5 menit.",
  },
});

// 5. Routing API
app.use("/api/health", healthRouter);
app.use("/api/responden", respondenLimiter, respondenRouter);
const admin = createAdminRouter();
app.use("/api/admin", admin.router);
export const closeAdminSessions = admin.close;

// 6. Production Static Files & SPA Fallback
const frontendDistPath = path.resolve(__dirname, "../frontend/dist");

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));

  // Fallback route non-API ke index.html
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(path.join(frontendDistPath, "index.html"));
  });
}

// Handler 404 untuk endpoint API yang tidak dikenali
app.use("/api/*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint API tidak ditemukan.",
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error("[UNHANDLED SERVER ERROR]:", err.code || err.name);
  res.status(500).json({
    success: false,
    message: "Terjadi kesalahan internal pada server.",
  });
});

// Inisialisasi Database dan Jalankan Server
export async function startServer() {
  await initDatabase();
  return app.listen(PORT, HOST, () => {
    console.log(`[BACKEND] Server berjalan di http://${HOST}:${PORT}`);
  });
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const server = await startServer();
  const shutdown = () => {
    server.close(async () => {
      await closeAdminSessions();
      await pool.end();
    });
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
