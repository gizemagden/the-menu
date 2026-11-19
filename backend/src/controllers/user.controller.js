import { User } from "../models/user.model.js";

const PASSWORD_MIN = 8;
// bcrypt only uses the first 72 bytes of a password.
const PASSWORD_MAX = 72;

const createUser = async (req, res) => {
  try {
    const { username, email, password } = req.body ?? {};

    if (
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Username, email and password are required strings.",
      });
    }

    if (
      password.length < PASSWORD_MIN ||
      password.length > PASSWORD_MAX ||
      Buffer.byteLength(password, "utf8") > PASSWORD_MAX
    ) {
      return res.status(400).json({
        message: `Password must be ${PASSWORD_MIN} to ${PASSWORD_MAX} characters.`,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const isExistingUser = await User.findOne({ email: normalizedEmail });
    if (isExistingUser) {
      return res.status(409).json({ message: "The user already exists." });
    }

    const user = await User.create({
      username,
      email: normalizedEmail,
      password,
    });

    res.status(201).json({
      message: "User is created.",
      user: toPublicUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: "The user already exists." });
    }
    if (error?.name === "ValidationError") {
      return res.status(400).json({ message: "Invalid user data." });
    }
    console.error("createUser failed:", error);
    res.status(500).json({ message: "Internal server error." });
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

export { createUser, getMe, toPublicUser };
