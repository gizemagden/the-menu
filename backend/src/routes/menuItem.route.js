import { Router } from "express";
import {
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  getMenuItems,
} from "../controllers/menuItem.controller.js";

const router = Router();

router.route("/create").post(createMenuItem);
router.route("/update/:id").patch(updateMenuItem);
router.route("/delete/:id").delete(deleteMenuItem);
router.route("/getMenuItems").get(getMenuItems);

export default router;
