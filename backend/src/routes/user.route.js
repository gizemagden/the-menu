import { Router } from "express";
import {
  createUser,
  loginUser,
  logoutUser,
  getMe,
} from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.route("/me").get(requireAuth, getMe);
router.route("/create").post(createUser);
router.route("/login").post(loginUser);
router.route("/logout").post(logoutUser);

export default router;
