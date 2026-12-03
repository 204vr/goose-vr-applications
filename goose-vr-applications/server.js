const express = require("express");
const { Pool } = require("pg");
const path = require("path");

const app = express();
app.use(express.json({ limit: "30kb" }));
app.use(express.static(path.join(__dirname, "public")));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
});

const adminPassword = process.env.ADMIN_PASSWORD;

async function initialise() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is missing. Add a Render PostgreSQL database and set DATABASE_URL.");
    return;
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS applications (
      id SERIAL PRIMARY KEY,
      type VARCHAR(30) NOT NULL,
      username VARCHAR(60) NOT NULL,
      age VARCHAR(10) NOT NULL,
      contact VARCHAR(120) NOT NULL,
      experience TEXT NOT NULL,
      links TEXT DEFAULT '',
      answers TEXT NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  console.log("Database ready.");
}

app.post("/api/applications", async (req, res) => {
  try {
    const { type, username, age, contact, experience, links, answers } = req.body || {};
    if (!["Staff", "Content Creator"].includes(type) ||
        !username || !age || !contact || !experience || !answers) {
      return res.status(400).json({ error: "Please complete all required fields." });
    }
    if (String(username).length > 60 || String(contact).length > 120 ||
        String(experience).length > 3000 || String(answers).length > 5000 ||
        String(links || "").length > 1000) {
      return res.status(400).json({ error: "One or more answers are too long." });
    }
    const result = await pool.query(
      `INSERT INTO applications (type, username, age, contact, experience, links, answers)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [type, String(username).trim(), String(age).trim(), String(contact).trim(),
       String(experience).trim(), String(links || "").trim(), String(answers).trim()]
    );
    res.json({ success: true, id: result.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not submit your application. Please try again later." });
  }
});

function requireAdmin(req, res, next) {
  if (!adminPassword) return res.status(503).json({ error: "ADMIN_PASSWORD has not been configured." });
  if (req.get("x-admin-password") !== adminPassword) {
    return res.status(401).json({ error: "Incorrect admin password." });
  }
  next();
}

app.get("/api/admin/applications", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM applications ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load applications." });
  }
});

app.patch("/api/admin/applications/:id", requireAdmin, async (req, res) => {
  const { status } = req.body || {};
  if (!["Pending", "Approved", "Rejected"].includes(status)) {
    return res.status(400).json({ error: "Invalid status." });
  }
  try {
    await pool.query("UPDATE applications SET status=$1 WHERE id=$2", [status, req.params.id]);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update application." });
  }
});

const port = process.env.PORT || 3000;
initialise().catch(err => console.error("Database setup failed:", err));
app.listen(port, () => console.log(`Goose VR applications running on port ${port}`));
