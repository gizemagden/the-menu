import mongoose from "mongoose";
import { MenuItem } from "../models/menuItem.model.js";

const DUPLICATE_MESSAGE =
  "An item with this name already exists in this category.";
const ALLOWED_FIELDS = ["name", "description", "type", "price"];

const isValidId = (id) =>
  typeof id === "string" &&
  /^[0-9a-fA-F]{24}$/.test(id) &&
  mongoose.isValidObjectId(id);

const handleError = (res, error) => {
  if (error?.code === 11000) {
    return res.status(409).json({ message: DUPLICATE_MESSAGE });
  }
  if (error instanceof mongoose.Error.ValidationError) {
    const first = Object.values(error.errors)[0];
    return res
      .status(400)
      .json({ message: first?.message ?? "Validation failed." });
  }
  // e.g. an object or array sent for a string field on update.
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      message: error.path ? `Invalid value for ${error.path}.` : "Invalid value.",
    });
  }
  console.error(error);
  return res.status(500).json({ message: "Internal server error." });
};

const createMenuItem = async (req, res) => {
  try {
    const { name, description, type, price } = req.body ?? {};

    if (!name || !description || !type || !price) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    const menuItem = await MenuItem.create({
      owner: req.userId,
      name,
      description,
      type,
      price,
    });

    res.status(201).json({
      message: "Menu item is created.",
      menuItem,
    });
  } catch (error) {
    handleError(res, error);
  }
};

const updateMenuItem = async (req, res) => {
  try {
    const body = req.body ?? {};
    const update = {};
    for (const key of ALLOWED_FIELDS) {
      if (body[key] !== undefined) update[key] = body[key];
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({
        message: "No data provided for update",
      });
    }

    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Menu item is not found." });
    }

    const menuItem = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, owner: req.userId },
      { $set: update },
      { returnDocument: "after", runValidators: true },
    );

    if (!menuItem) {
      return res.status(404).json({ message: "Menu item is not found." });
    }

    res.status(200).json({
      message: "Menu item Updated Successfully",
      menuItem,
    });
  } catch (error) {
    handleError(res, error);
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(404).json({ message: "Menu item is not found." });
    }

    const deletedItem = await MenuItem.findOneAndDelete({
      _id: req.params.id,
      owner: req.userId,
    });
    if (!deletedItem) {
      return res.status(404).json({ message: "Menu item is not found." });
    }

    return res.status(200).json({
      message: "Menu item successfully deleted.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

const getMenuItems = async (req, res) => {
  try {
    const menuItems = await MenuItem.find({ owner: req.userId });
    res.status(200).json(menuItems);
  } catch (error) {
    handleError(res, error);
  }
};

export { createMenuItem, deleteMenuItem, updateMenuItem, getMenuItems };
