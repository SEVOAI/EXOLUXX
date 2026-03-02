import express from "express";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("exolux.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT,
    avatar TEXT,
    content TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    url TEXT,
    thumbnail TEXT,
    views INTEGER DEFAULT 0,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT,
    target_id TEXT,
    status TEXT DEFAULT 'pending',
    response TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS netra_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    national_id TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS stats (
    key TEXT PRIMARY KEY,
    value INTEGER
  );

  INSERT OR IGNORE INTO stats (key, value) VALUES ('total_views', 0);
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  app.get("/api/messages", (req, res) => {
    const messages = db.prepare("SELECT * FROM messages ORDER BY timestamp DESC LIMIT 50").all();
    res.json(messages.reverse());
  });

  app.get("/api/videos", (req, res) => {
    const videos = db.prepare("SELECT * FROM videos ORDER BY timestamp DESC").all();
    res.json(videos);
  });

  app.post("/api/videos", (req, res) => {
    const { title, url, thumbnail } = req.body;
    db.prepare("INSERT INTO videos (title, url, thumbnail) VALUES (?, ?, ?)").run(title, url, thumbnail);
    res.json({ success: true });
  });

  app.delete("/api/videos/:id", (req, res) => {
    db.prepare("DELETE FROM videos WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.post("/api/videos/:id/view", (req, res) => {
    db.prepare("UPDATE videos SET views = views + 1 WHERE id = ?").run(req.params.id);
    db.prepare("UPDATE stats SET value = value + 1 WHERE key = 'total_views'").run();
    res.json({ success: true });
  });

  app.post("/api/requests", (req, res) => {
    const { type, target_id } = req.body;
    const result = db.prepare("INSERT INTO requests (type, target_id) VALUES (?, ?)").run(type, target_id);
    res.json({ id: result.lastInsertRowid });
  });

  app.get("/api/requests/:id", (req, res) => {
    const request = db.prepare("SELECT * FROM requests WHERE id = ?").get(req.params.id);
    res.json(request);
  });

  app.get("/api/admin/requests", (req, res) => {
    const requests = db.prepare("SELECT * FROM requests ORDER BY timestamp DESC").all();
    res.json(requests);
  });

  app.post("/api/admin/requests/:id/respond", (req, res) => {
    const { response } = req.body;
    db.prepare("UPDATE requests SET response = ?, status = 'accepted' WHERE id = ?").run(response, req.params.id);
    res.json({ success: true });
  });

  app.post("/api/netra", (req, res) => {
    const { national_id } = req.body;
    db.prepare("INSERT INTO netra_logs (national_id) VALUES (?)").run(national_id);
    res.json({ success: true });
  });

  app.get("/api/admin/netra-logs", (req, res) => {
    const logs = db.prepare("SELECT * FROM netra_logs ORDER BY timestamp DESC").all();
    res.json(logs);
  });

  app.get("/api/admin/stats", (req, res) => {
    const totalViews = db.prepare("SELECT value FROM stats WHERE key = 'total_views'").get();
    const onlineCount = Array.from(wss.clients).length;
    res.json({ totalViews: totalViews?.value || 0, onlineCount });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // WebSocket Server
  const wss = new WebSocketServer({ server });

  wss.on("connection", (ws) => {
    console.log("New client connected");

    ws.on("message", (data) => {
      const message = JSON.parse(data.toString());
      
      if (message.type === "chat") {
        const { username, avatar, content } = message.payload;
        const stmt = db.prepare("INSERT INTO messages (username, avatar, content) VALUES (?, ?, ?)");
        const result = stmt.run(username, avatar, content);
        
        const broadcastMsg = JSON.stringify({
          type: "chat",
          payload: { id: result.lastInsertRowid, username, avatar, content, timestamp: new Date().toISOString() }
        });

        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(broadcastMsg);
          }
        });
      }
    });

    ws.on("close", () => {
      console.log("Client disconnected");
    });
  });
}

startServer();
