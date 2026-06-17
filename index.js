"use strict";

const express = require("express");
const path = require("path");

const app = express();
const PORT = 8080;

const INDEX_PATH = path.join(__dirname, "index.html");

/*
 * pendingCommand:
 * { joint_command: number[] }
 * أو
 * { pose_command: object }
 * أو
 * null
 */
let pendingCommand = null;

app.use(express.json());

/* ──────────────────────────────────────────────
 * GET /
 * ────────────────────────────────────────────── */
app.get("/", (req, res) => {
  res.sendFile(INDEX_PATH);
});

/* ──────────────────────────────────────────────
 * POST /ros-data
 * يستقبل بيانات ROS ويرجع أي أمر معلق
 * ────────────────────────────────────────────── */
app.post("/ros-data", (req, res) => {
  const data = req.body;

  console.log("Received data:", data);

  const reply = pendingCommand !== null
    ? { ...pendingCommand }
    : {};

  pendingCommand = null;

  res.json(reply);
});

/* ──────────────────────────────────────────────
 * POST /command
 * يستقبل أوامر من الواجهة
 * ────────────────────────────────────────────── */
app.post("/command", (req, res) => {
  const cmd = req.body;

  if (cmd.type === "joint_command") {

    if (!Array.isArray(cmd.values) || cmd.values.length !== 6) {
      return res.status(400).json({
        error: "joint_command requires 6 floats in 'values'"
      });
    }

    pendingCommand = {
      joint_command: cmd.values.map(Number)
    };

    console.log(
      "[CMD] Stored joint_command:",
      pendingCommand.joint_command
    );

    return res.json({ ok: true });
  }

  if (cmd.type === "pose_command") {

    if (!cmd.data || typeof cmd.data !== "object") {
      return res.status(400).json({
        error: "pose_command requires a 'data' object"
      });
    }

    pendingCommand = {
      pose_command: cmd.data
    };

    console.log(
      "[CMD] Stored pose_command:",
      pendingCommand.pose_command
    );

    return res.json({ ok: true });
  }

  return res.status(400).json({
    error: "unknown command type"
  });
});

/* ──────────────────────────────────────────────
 * 404
 * ────────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).json({
    error: "not found"
  });
});

/* ──────────────────────────────────────────────
 * Start Server
 * ────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log(`
  ══════════════════════════════════════
  ARM BRIDGE SERVER  →  port ${PORT}     
  ══════════════════════════════════════
  GET  /          → index.html        
  POST /ros-data  → ROS2 node bridge  
  POST /command   → browser commands  
`);
});