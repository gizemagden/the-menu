import mongoose from "mongoose";
import { verifyAccessToken } from "../utils/jwt.js";
import { User } from "../models/user.model.js";

const OBJECT_ID_RE = /^[0-9a-fA-F]{24}$/;

const unauthorized = (res) =>
  res.status(401).json({ message: "Authentication required." });

export const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (typeof header !== "string") return unauthorized(res);

    const match = /^Bearer +(\S+)$/i.exec(header.trim());
    if (!match) return unauthorized(res);

    let payload;
    try {
      payload = await verifyAccessToken(match[1]);
    } catch {
      return unauthorized(res);
    }

    const sub = payload?.sub;
    if (
      typeof sub !== "string" ||
      sub === "" ||
      !OBJECT_ID_RE.test(sub) ||
      !mongoose.isValidObjectId(sub)
    ) {
      return unauthorized(res);
    }

    const exists = await User.exists({ _id: sub });
    if (!exists) return unauthorized(res);

    req.userId = sub;
    next();
  } catch (error) {
    return res.status(500).json({ message: "Internal server error." });
  }
};
