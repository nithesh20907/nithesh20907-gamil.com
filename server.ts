import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Mock Simulation API
  // In a real app, this might run a physics engine or a chemical model
  app.post("/api/simulate", (req, res) => {
    const { parameters, environment } = req.body;
    
    // Simple mock simulation logic: 
    // Let's say we're optimizing a "Yield" based on Temperature and Pressure
    // Yield = -0.1*(T-150)^2 - 0.05*(P-50)^2 + 100 + noise
    const T = parameters.temperature || 0;
    const P = parameters.pressure || 0;
    
    const baseYield = -0.01 * Math.pow(T - 150, 2) - 0.05 * Math.pow(P - 50, 2) + 100;
    const noise = (Math.random() - 0.5) * 5;
    const resultYield = Math.max(0, baseYield + noise);

    // Simulate time passing
    setTimeout(() => {
      res.json({
        success: true,
        data: {
          yield: resultYield,
          timestamp: new Date().toISOString(),
          metrics: {
            stability: Math.random() * 100,
            purity: Math.random() * 100,
          }
        }
      });
    }, 1000); // 1 second simulation time
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
