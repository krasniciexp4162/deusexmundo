import mongoose from "mongoose";

const SettingSchema = new mongoose.Schema(
  {
    price: {
      type: Number,
      default: 24.5,
    },
    currency: {
      type: String,
      default: "USD",
    },
    payment: {
      type: String,
      default: "PayPal",
    },
    status: {
      type: String,
      enum: ["activated", "deactivated"],
      default: "activated",
    },
},
  { timestamps: true }
);

const Setting = mongoose.model("Setting", SettingSchema);
export default Setting;
