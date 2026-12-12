import { Schema, model, models, Types, type Model, type InferSchemaType } from "mongoose";

const classSchema = new Schema(
  {
    className: { type: String, required: true, trim: true, maxlength: 20 },
    section: { type: String, required: true, trim: true, uppercase: true, maxlength: 3 },
    /**
     * Derived "10-A" label. Users and assignments reference a class by this label
     * (their `className` field), so it must be unique: one record per class and section.
     * Update `academicYear` on the record when a new year starts.
     */
    label: { type: String, unique: true },
    classTeacherId: { type: Types.ObjectId, ref: "User" },
    academicYear: { type: String, required: true, match: [/^\d{4}-\d{4}$/, "Use the format 2026-2027"] },
  },
  { timestamps: true },
);

classSchema.pre("validate", function (next) {
  this.label = `${this.className}-${this.section}`;
  next();
});

export type IClass = InferSchemaType<typeof classSchema>;
const ClassModel = (models.Class as Model<IClass>) || model<IClass>("Class", classSchema);
export default ClassModel;
