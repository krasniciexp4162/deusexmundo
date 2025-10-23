import mongoose from "mongoose";

const UserMessageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      min: 2,
      max: 100,
    },
    email: {
      type: String,
      required: true,
      max: 100,
    },
    phone: {
      type: String,
      required: true,
      min: 2,
      max: 100,
    },
    message: String,
  },
  { timestamps: true }
);

const UserMessage = mongoose.model("UserMessage", UserMessageSchema);
export default UserMessage;