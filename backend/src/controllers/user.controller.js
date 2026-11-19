import { User } from "../models/user.model.js";

const createUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    // add password character (min-max) length checks!!
    // also check if there is another check that needs to be added.

    const isExistingUser = await User.findOne({ email: email.toLowerCase() });
    if (isExistingUser) {
      return res.status(409).json({ message: "The user already exists." });
    }

    const user = await User.create({
      username,
      email: email.toLowerCase(),
      password,
      loggedIn: false,
    });
    console.log("Creating user.1..", user);

    res.status(201).json({
      message: "User is created.",
      user: { id: user._id, email: user.email, username: user.username },
    });
  } catch (error) {
    console.log("error", error);
    res.status(500).json({ message: "Internal server error!!" });
  }
};

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      email: email.toLowerCase(),
    });

    if (!user) {
      return res.status(400).json({
        message: "User not found",
      });
    }

    const doPasswordsMatch = await user.comparePassword(password);
    if (!doPasswordsMatch)
      return res.status(400).json({
        message: "Invalid credentials.",
      });

    res.status(200).json({
      message: "Login is successfull",
      user: {
        id: user._id,
        email: user.email,
        username: user.username,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

const logoutUser = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({
      email,
    });
    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    res.status(200).json({
      message: "Logout is successfull.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error.",
    });
  }
};

const toPublicUser = (user) => ({
  id: String(user._id),
  email: user.email,
  username: user.username,
});

const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(401).json({ message: "Authentication required." });
    }
    res.status(200).json({ user: toPublicUser(user) });
  } catch (error) {
    res.status(500).json({ message: "Internal server error." });
  }
};

export { createUser, loginUser, logoutUser, getMe, toPublicUser };
