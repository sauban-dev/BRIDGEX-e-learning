import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import mongoSanitize from "express-mongo-sanitize";
import hpp from "hpp";
import morgan from "morgan";
import apiRoutes from "./routes/index.js";
import { globalLimiter } from "./middleware/rateLimiters.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { logger } from "./utils/logger.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp(options = {}) {
  const app = express();
  const clientOrigin = options.clientOrigin || process.env.CLIENT_ORIGIN || "http://localhost:5173";
  const allowedOrigins = clientOrigin
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: false
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, false);
        }
      },
      credentials: true
    })
  );

  app.use(compression());

  if (process.env.NODE_ENV !== "test") {
    app.use(
      morgan("combined", {
        stream: {
          write(message) {
            logger.info(message.trim());
          }
        }
      })
    );
  }

  // Allow 2 MB specifically for instructor course creation/updates (base64 thumbnail up to 1 MB decoded)
  app.use((req, res, next) => {
    if (
      (req.method === "POST" || req.method === "PUT") &&
      req.path.startsWith("/api/instructor/courses")
    ) {
      return next();
    }
    return express.json({ limit: "100kb" })(req, res, next);
  });

  app.use(express.urlencoded({ extended: false, limit: "100kb" }));
  app.use(mongoSanitize());
  app.use(hpp());

  app.use("/api", globalLimiter, apiRoutes);

  const serveFrontend =
    options.serveFrontend ?? String(process.env.SERVE_FRONTEND).toLowerCase() === "true";

  if (serveFrontend) {
    const distDir = path.resolve(__dirname, "../../../dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
