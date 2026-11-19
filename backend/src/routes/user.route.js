import { Router } from "express";
import { createUser, getMe } from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.route("/me").get(requireAuth, getMe);
router.route("/create").post(createUser);

export default router;
