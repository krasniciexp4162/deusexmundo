import express from "express";
import {
  login,
  register,
} from "../controllers/auth_controller.js";
import { loginMiddleware, recordFailedAttempt } from "../middleware/loginMiddleware.js";

const router = express.Router();

router.post("/login", loginMiddleware, login);
router.post("/register", register);

export default router;