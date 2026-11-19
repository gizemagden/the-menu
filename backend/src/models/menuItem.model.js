import mongoose, { Schema } from "mongoose";

const menuItemSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      minLength: 3,
      maxLength: 500,
    },
    description: {
      type: String,
      required: true,
      minLength: 6,
      maxLength: 500,
    },
    type: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    price: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.owner;
        delete ret.__v;
        return ret;
      },
    },
  },
);

menuItemSchema.index({ owner: 1, name: 1, type: 1 }, { unique: true });

export const MenuItem = mongoose.model("MenuItem", menuItemSchema);
