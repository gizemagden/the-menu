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

const LOGIN_RATE_LIMIT_MAX = 10; // failed attempts only
const REFRESH_RATE_LIMIT_MAX = 100;
const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const TOO_MANY_REQUESTS = { message: "Too many requests, please try again later." };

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

const authLimiter = (limit, extra = {}) =>
  rateLimit({
    windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: TOO_MANY_REQUESTS,
    ...extra,
  });

// Last middleware: answers JSON instead of Express's HTML error page (which
// includes a stack trace outside production).
const jsonErrorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err?.status ?? err?.statusCode;
  if (Number.isInteger(status) && status >= 400 && status < 500) {
    const message =
      status === 400
        ? "Malformed request body."
        : status === 413
          ? "Request body is too large."
          : err.expose && typeof err.message === "string"
            ? err.message
            : "Request failed.";
    return res.status(status).json({ message });
  }
  console.error("unhandled error:", err);
  return res.status(500).json({ message: "Internal server error." });
};

const createApp = ({
  loginRateLimitMax = LOGIN_RATE_LIMIT_MAX,
  refreshRateLimitMax = REFRESH_RATE_LIMIT_MAX,
} = {}) => {
  const app = express();

  app.use((req, res, next) =>
    (isDocsPath(req.path) ? docsHelmet : defaultHelmet)(req, res, next),
  );

  app.use(cors({ origin: corsOrigin, credentials: true }));

  app.use(express.json());
  app.use(cookieParser());

  // Created per app so state never leaks between instances (tests). Separate
  // counters: login counts only failed attempts (brute force), refresh runs on
  // every page load/new tab so it gets a much higher budget. /auth/logout is
  // not limited. Keyed by client IP: behind a reverse proxy set TRUST_PROXY to
  // the hop count (applied in src/index.js), otherwise all clients share the
  // proxy's IP and one counter.
  app.post(
    "/api/v1/auth/login",
    authLimiter(loginRateLimitMax, { skipSuccessfulRequests: true }),
  );
  app.post("/api/v1/auth/refresh", authLimiter(refreshRateLimitMax));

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

  app.use(jsonErrorHandler);

  return app;
};

export { createApp };
export default createApp();
