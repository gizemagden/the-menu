import { MenuItem } from "../models/menuItem.model.js";

const createMenuItem = async (req, res) => {
  try {
    const { name, description, type, price } = req.body;

    if (!name || !description || !type || !price) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    const menuItem = await MenuItem.create({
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
    res.status(500).json({ message: "Internal server error!!" });
  }
};

const updateMenuItem = async (req, res) => {
  try {
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({
        message: "No data provided for update",
      });
    }

    const menuItem = await MenuItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    if (!menuItem)
      return res.status(404).json({
        message: "Post not found",
      });

    res.status(200).json({
      message: "Menu item Updated Successfully",
      menuItem,
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal Server error",
      error,
    });
  }
};

const deleteMenuItem = async (req, res) => {
  try {
    const deletedItem = await MenuItem.findByIdAndDelete(req.params.id);
    if (deletedItem) {
      return res.status(200).json({
        message: "Menu item successfully deleted.",
      });
    }

    return res.status(404).json({
      message: "Menu item is not found.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error.",
      error,
    });
  }
};

const getMenuItems = async (_req, res) => {
  try {
    const menuItems = await MenuItem.find();
    res.status(200).json(menuItems);
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
      error,
    });
  }
};

// might add bulk create or update

export { createMenuItem, deleteMenuItem, updateMenuItem, getMenuItems };
