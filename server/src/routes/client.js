import express from "express";
import {
  fetchPlayers,
  fetchTransactions,
  fetchRefunds,
  fetchGeography
} from "../controllers/client_controller.js";

const router = express.Router();

router.get("/players", fetchPlayers);
router.get("/transactions", fetchTransactions);
router.get("/refunds", fetchRefunds);
router.get("/geography", fetchGeography);

export default router;
