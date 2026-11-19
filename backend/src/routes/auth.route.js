import { Router } from "express";
import { login, refresh, logout } from "../controllers/auth.controller.js";

const router = Router();

router.route("/login").post(login);
router.route("/refresh").post(refresh);
router.route("/logout").post(logout);

export default router;
