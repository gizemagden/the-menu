import dotenv from "dotenv";
import connectDB from "./config/database.js";
import app from "./app.js";
import { getAuthConfig } from "./config/auth.js";
import { parseTrustProxy } from "./config/proxy.js";

dotenv.config({
  path: "./.env",
});

const startServer = async () => {
  getAuthConfig(); // outside try: a bad auth config must stop boot
  // Read here, not in createApp: the default app is built at import time,
  // before dotenv.config() has run.
  const trustProxyHops = parseTrustProxy(process.env.TRUST_PROXY);
  if (trustProxyHops !== undefined) app.set("trust proxy", trustProxyHops);
  try {
    await connectDB();
    app.on("error", (error) => {
      console.log("error", error);
      throw error;
    });

    app.listen(process.env.PORT || 8000, () => {
      console.log("Server is running on port:", process.env.PORT || 8000);
    });
  } catch (error) {
    console.log("MongoDB connection failed.");
  }
};

startServer();
