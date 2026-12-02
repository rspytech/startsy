// URLs under /health: a simple "are you alive?" check used to keep the Render server awake.

import express from "express";
import mongoose from "mongoose";
import { pingHealth } from "../controllers/health/pingHealth.js"; // Assuming the controller is in controllers folder

const router = express.Router();

// Define the ping route
router.get("/pingHealth", pingHealth);

// GET /health: answers without touching the database (cheap wake-up check for the website).
router.get("/", (req, res) => res.json({ status: "ok" }));
// GET /health/db: also checks the database answers.
router.get("/db", async (req, res) => {
    try {
        await mongoose.connection.db.admin().ping();
        res.json({ status: "ok", db: "ok" });
    } catch {
        res.status(503).json({ status: "error", db: "unreachable" });
    }
});

export default router;
