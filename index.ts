import http from "http";
import { WebSocketServer } from "ws";
import { Client, GatewayIntentBits } from "discord.js";

const PORT = process.env.PORT || 3000;

let currentStatus = "offline";

const server = http.createServer((req, res) => {
  if (req.url === "/status") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        status: currentStatus,
        updated: Date.now()
      })
    );
    return;
  }

  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("OK - WS bot running");
});

const wss = new WebSocketServer({ server });

function broadcast(data: any) {
  const payload = JSON.stringify(data);

  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}

wss.on("connection", (ws) => {
  console.log("WS client connected");

  ws.send(
    JSON.stringify({
      type: "status",
      status: currentStatus
    })
  );
});

const discord = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMembers
  ]
});

discord.once("clientReady", () => {
  console.log(`Logged in as ${discord.user?.tag}`);
});

discord.on("presenceUpdate", (_, presence) => {
  if (!presence || presence.userId !== process.env.USER_ID) return;

  currentStatus = presence.status;

  console.log("Status:", currentStatus);

  broadcast({
    type: "status",
    status: currentStatus,
    timestamp: Date.now()
  });
});

discord.login(process.env.BOT_TOKEN);

server.listen(PORT, "0.0.0.0", () => {
  console.log("LISTENING on", PORT);
});
