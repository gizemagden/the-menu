import express from "express";
import cors from "cors";
import userRouter from "./routes/user.route.js";
import menuItemRouter from "./routes/menuItem.route.js";

const app = express(); // create an express app

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  }),
);
app.use(express.json());

// routes declaration
app.use("/api/v1/users", userRouter);
app.use("/api/v1/menuItems", menuItemRouter);

// example route: // http://localhost:4000/api/v1/users/create
export default app;
