import mongoose from "mongoose";

const CaptchaSchema = new mongoose.Schema(
  {
    text: String,
},
  { timestamps: true }
);

const Captcha = mongoose.model("Captcha", CaptchaSchema);
export default Captcha;
