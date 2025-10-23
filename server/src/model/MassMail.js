import mongoose from "mongoose";

const MassMailSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: true,
      min: 2,
      max: 100,
    },
    text: String,
  },
  { timestamps: true }
);

const MassMail = mongoose.model("MassMail", MassMailSchema);
export default MassMail;