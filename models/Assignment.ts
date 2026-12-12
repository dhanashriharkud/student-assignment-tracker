import { Schema, model, models, Types, type Model, type InferSchemaType } from "mongoose";

const assignmentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    subject: { type: String, required: true, trim: true, maxlength: 60 },
    className: { type: String, required: true, trim: true },
    teacherId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    dueDate: { type: Date, required: true },
    totalMarks: { type: Number, required: true, min: 1, max: 1000, validate: Number.isInteger },
  },
  { timestamps: true },
);

assignmentSchema.index({ teacherId: 1, createdAt: -1 });
assignmentSchema.index({ className: 1, dueDate: 1 });

export type IAssignment = InferSchemaType<typeof assignmentSchema>;
const Assignment = (models.Assignment as Model<IAssignment>) || model<IAssignment>("Assignment", assignmentSchema);
export default Assignment;
