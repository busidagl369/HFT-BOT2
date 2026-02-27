import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { Server } from "socket.io";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });
  const PORT = 3000;

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Simulate Trading System Data for Dashboard
  let predictionId = 1;
  setInterval(() => {
    const timestamp = Date.now();
    
    // Tier 01: Data
    const dataPacket = {
      timestamp,
      symbol: "EURUSD",
      tick: { bid: 1.1000 + Math.random()*0.001, ask: 1.1001 + Math.random()*0.001, last: 1.1000 },
      features: { atr: 0.0015, momentum: Math.random() * 0.001 - 0.0005 }
    };
    io.emit("tier01_data", dataPacket);

    // Tier 02: Prediction
    if (Math.random() > 0.5) {
      const predPacket = {
        prediction_id: `pred_${predictionId++}`,
        timestamp,
        symbol: "EURUSD",
        direction: Math.random() > 0.5 ? "up" : "down",
        probability: 0.6 + Math.random() * 0.3,
        confidence: 0.5 + Math.random() * 0.4,
        regime: ["trending", "pullback", "breakout", "mean-reverting"][Math.floor(Math.random()*4)]
      };
      io.emit("tier02_pred", predPacket);

      // Tier 03: Plan
      if (predPacket.confidence > 0.6) {
        const planPacket = {
          prediction_id: predPacket.prediction_id,
          ladder_direction: predPacket.direction,
          ladder_orders: [
            { price: 1.1000, volume: 0.1, type: "limit" },
            { price: 1.0995, volume: 0.2, type: "limit" },
            { price: 1.0990, volume: 0.3, type: "limit" }
          ],
          regime: predPacket.regime,
          timestamp
        };
        io.emit("tier03_plan", planPacket);
      }
    }

    // Tier 04 & 05: Exec & Exit
    const execPacket = {
      prediction_id: `pred_${Math.max(1, predictionId - 2)}`,
      pnl: (Math.random() * 20) - 5,
      timestamp
    };
    io.emit("tier04_exec", execPacket);
    
    const exitPacket = {
      position_id: execPacket.prediction_id,
      current_profit: execPacket.pnl,
      peak_profit: Math.max(execPacket.pnl, 10),
      exit_triggered: execPacket.pnl < -2
    };
    io.emit("tier05_exit", exitPacket);

  }, 2000);

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
