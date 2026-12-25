import { app } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { expireStaleRequests } from "./modules/hospital-routing/hospital-routing.service.js";

const server = app.listen(env.PORT, () => {
  console.log(`Nabd+ API listening on http://localhost:${env.PORT}`);
});


setInterval(() => {
  expireStaleRequests().catch((e) => console.error("expireStaleRequests failed", e));
}, 15_000);

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);