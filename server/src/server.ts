import http from "http";
import mongoose from "mongoose";
import app from "./app";
import { env } from "./config/env";

async function main() {
  await mongoose.connect(env.MONGODB_URI);
  console.log("MongoDB connected");

  const server = http.createServer(app); // http server so Socket.IO can attach later
  server.listen(env.PORT, () => console.log(`API on http://localhost:${env.PORT}`));
}

main().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
