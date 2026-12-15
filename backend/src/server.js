import http from "http";
import { getEnv } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { createApp } from "./app.js";
import { logger } from "./utils/logger.js";

let server;

async function start() {
  let env;
  try {
    env = getEnv();
  } catch (err) {
    console.error("\n" + err.message + "\n");
    process.exit(1);
  }

  await connectDB(env.MONGODB_URI);

  const app = createApp({
    clientOrigin: env.CLIENT_ORIGIN,
    serveFrontend: env.SERVE_FRONTEND
  });

  server = http.createServer(app);
  server.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "BridgeX backend listening");
  });
}

async function shutdown(signal) {
  logger.info({ signal }, "Shutting down gracefully");
  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    logger.error({ err }, "Error during shutdown");
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error({ reason }, "Unhandled promise rejection");
  shutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  logger.error({ err }, "Uncaught exception");
  shutdown("uncaughtException");
});

start().catch((err) => {
  logger.error({ err }, "Failed to start BridgeX backend");
  process.exit(1);
});
