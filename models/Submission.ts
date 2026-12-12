import { Schema, model, models, Types, type Model, type InferSchemaType } from "mongoose";

const submissionSchema = new Schema(
  {
    assignmentId: { type: Types.ObjectId, ref: "Assignment", required: true },
    studentId: { type: Types.ObjectId, ref: "User", required: true },
    answer: { type: String, required: true, trim: true, minlength: 1, maxlength: 10000 },
    submittedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ["submitted", "graded"] as const, default: "submitted" },
    marksObtained: { type: Number, min: 0 },
    teacherFeedback: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

// One submission per student per assignment.
submissionSchema.index({ assignmentId: 1, studentId: 1 }, { unique: true });
submissionSchema.index({ studentId: 1, submittedAt: -1 });
submissionSchema.index({ assignmentId: 1, status: 1 });

export type ISubmission = InferSchemaType<typeof submissionSchema>;
const Submission = (models.Submission as Model<ISubmission>) || model<ISubmission>("Submission", submissionSchema);
export default Submission;
