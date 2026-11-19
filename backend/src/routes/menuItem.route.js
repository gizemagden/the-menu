import { Router } from "express";
import {
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getMenuItems,
} from "../controllers/menuItem.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.route("/create").post(createMenuItem);
router.route("/update/:id").patch(updateMenuItem);
router.route("/delete/:id").delete(deleteMenuItem);
router.route("/getMenuItems").get(getMenuItems);

export default router;
