import { Client, GatewayIntentBits } from "discord.js";
import { WebSocketServer } from "ws";

const PORT = process.env.PORT || 3000;

let currentStatus = "offline";

const wss = new WebSocketServer({
  port: PORT as number | undefined
});

function broadcast(data: any) {
  const payload = JSON.stringify(data);

  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}

wss.on("connection", (ws) => {
  console.log("WebSocket connected");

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
    GatewayIntentBits.GuildPresences
  ]
});

discord.once("clientReady", () => {
  console.log(`Logged in as ${discord.user?.tag}`);
});

discord.on("presenceUpdate", (_, presence) => {
  if (presence.userId !== process.env.USER_ID) return;

  currentStatus = presence.status;

  console.log("Status:", currentStatus);

  broadcast({
    type: "status",
    status: currentStatus,
    timestamp: Date.now()
  });
});

discord.login(process.env.BOT_TOKEN);

console.log(`WebSocket server listening on ${PORT}`);