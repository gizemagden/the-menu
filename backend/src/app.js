import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import swaggerUiDist from "swagger-ui-dist";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getAuthConfig } from "./config/auth.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import menuItemRouter from "./routes/menuItem.route.js";

// Resolve the current directory (ES modules)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Backend root: backend/
const backendDir = path.resolve(__dirname, "..");

const AUTH_RATE_LIMIT_MAX = 10;
const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

// Swagger UI's page uses an inline bootstrap script, so the docs paths get a
// CSP that allows inline script/style. API routes keep helmet's default CSP.
const docsHelmet = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      fontSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
    },
  },
});
const defaultHelmet = helmet();
const isDocsPath = (p) =>
  p === "/openapi.yaml" || p === "/api-docs" || p.startsWith("/api-docs/");

// CORS origins are read per request: dotenv.config() runs after imports, and
// tests set env vars after importing this module.
const corsOrigin = (origin, callback) => {
  if (!origin) return callback(null, true); // curl, same-origin
  try {
    callback(null, getAuthConfig().allowedOrigins.includes(origin));
  } catch {
    callback(null, false);
  }
};

const createApp = ({ authRateLimitMax = AUTH_RATE_LIMIT_MAX } = {}) => {
  const app = express();

  app.use((req, res, next) =>
    (isDocsPath(req.path) ? docsHelmet : defaultHelmet)(req, res, next),
  );

  app.use(cors({ origin: corsOrigin, credentials: true }));

  app.use(express.json());
  app.use(cookieParser());

  // Created per app so state never leaks between instances (tests).
  // Keyed by client IP. Behind a reverse proxy, app.set("trust proxy", ...)
  // must be configured, otherwise all clients share the proxy's IP.
  const authLimiter = rateLimit({
    windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
    limit: authRateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later." },
  });
  app.post(["/api/v1/auth/login", "/api/v1/auth/refresh"], authLimiter);

  // API routes
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", userRouter);
  app.use("/api/v1/menuItems", menuItemRouter);

  // Serve the OpenAPI YAML file from the backend root
  app.get("/openapi.yaml", (req, res) => {
    res.sendFile(path.join(backendDir, "openapi.yaml"));
  });

  // Serve custom Swagger UI HTML page
  app.get(["/api-docs", "/api-docs/"], (req, res) => {
    res.sendFile(path.join(backendDir, "swagger.html"));
  });

  // Serve Swagger UI's CSS, JavaScript, and other static assets
  app.use("/api-docs", express.static(swaggerUiDist.getAbsoluteFSPath()));

  return app;
};

export { createApp };
export default createApp();
