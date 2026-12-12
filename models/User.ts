import { Schema, model, models, type Model, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email address"],
    },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["admin", "teacher", "student"] as const, required: true },
    className: {
      type: String,
      trim: true,
      required: function (this: { role?: string }) {
        return this.role === "student";
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ className: 1 });

export type IUser = InferSchemaType<typeof userSchema>;
const User = (models.User as Model<IUser>) || model<IUser>("User", userSchema);
export default User;

export function publicUser<T extends { password?: unknown }>(doc: T) {
  const { password: _omit, ...rest } = doc;
  return rest;
}
