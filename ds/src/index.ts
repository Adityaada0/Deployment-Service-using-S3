import { createClient, commandOptions } from "redis";
import "dotenv/config";
import { copyFinalDist, downloadS3Folder } from "./aws";
import { buildProject } from "./utils";
import express from "express";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const port = Number(process.env.PORT || 4000);

// WebSocket Broadcast Function
const broadcast = (message: string) => {
  wss.clients.forEach((client: WebSocket) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
};

// Redis Clients
const subscriber = createClient();
subscriber.connect();

const publisher = createClient();
publisher.connect();

async function main() {
  while (true) {
    const res = await subscriber.brPop(
      commandOptions({ isolated: true }),
      "build-queue",
      0
    );

    // @ts-ignore
    const id: string = res.element;

    try {
      broadcast(`[${new Date().toLocaleTimeString()}] Processing build for ID: ${id}`);
      await downloadS3Folder(`output/${id}`);
      broadcast(`[${new Date().toLocaleTimeString()}] Downloaded S3 folder for ID: ${id}`);

      await buildProject(id, broadcast); // Pass broadcast for real-time logging
      broadcast(`[${new Date().toLocaleTimeString()}] Build completed for ID: ${id}`);

      copyFinalDist(id);
      broadcast(`[${new Date().toLocaleTimeString()}] Final distribution copied for ID: ${id}`);

      await publisher.hSet("status", id, "deployed");
      broadcast(`[${new Date().toLocaleTimeString()}] Status updated to "deployed" for ID: ${id}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      await publisher.hSet("status", id, "failed");
      broadcast(`[${new Date().toLocaleTimeString()}] Error processing ID ${id}: ${errorMessage}`);
    }
  }
}

// Start the WebSocket server
server.listen(port, () => {
  console.log(`Build server with WebSocket listening on port ${port}`);
});

main();

