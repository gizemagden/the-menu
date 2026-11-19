import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import swaggerUiDist from "swagger-ui-dist";
import path from "node:path";
import { fileURLToPath } from "node:url";

import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import menuItemRouter from "./routes/menuItem.route.js";

const app = express();

// Resolve the current directory (ES modules)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Backend root: backend/
const backendDir = path.resolve(__dirname, "..");

// Middleware
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  }),
);

app.use(express.json());
app.use(cookieParser());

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

export default app;
