import express from "express";
import {
  orders,
  capture,
  fetch_status,
  update_trans_status
} from "../controllers/payment_controller.js";

const router = express.Router();

router.post("/orders", orders);
router.post("/orders/:orderID/capture", capture);
router.post("/status", fetch_status);

router.get("/updateTransStatus", update_trans_status);

export default router;
