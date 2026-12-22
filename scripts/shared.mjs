import { createHmac, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, networkInterfaces } from "node:os";
import { join } from "node:path";
import { createServer as http } from "node:http";
import { createServer as https } from "node:https";
import { execFileSync } from "node:child_process";
import next from "next";

const base = process.env.MLK_DATA_DIR || join(homedir(), ".mylawkaki-paired");
mkdirSync(base, { recursive: true, mode: 0o700 });
const key = join(base, "secret");
if (!existsSync(key))
  writeFileSync(key, randomBytes(32).toString("hex"), {
    mode: 0o600,
    flag: "wx",
  });
process.env.MLK_PAIR_SECRET = readFileSync(key, "utf8").trim();
process.env.MLK_PAIR_DB = join(base, "demo.sqlite");
const port = Number(process.env.PORT || 3100);
const lan = process.argv.includes("--lan");
const host = lan
  ? process.env.MLK_HOST ||
    Object.values(networkInterfaces())
      .flat()
      .find(
        (n) =>
          n.family === "IPv4" &&
          !n.internal &&
          /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address),
      )?.address
  : "127.0.0.1";
if (!host || !/^\d+\.\d+\.\d+\.\d+$/.test(host))
  throw Error("Set MLK_HOST to this computer's private IPv4 address.");
const app = next({ dev: false, hostname: host, port });
await app.prepare();
const handler = app.getRequestHandler();
function tls() {
  const cert = process.env.MLK_CERT || join(base, "lan-" + host + ".crt");
  const key = process.env.MLK_KEY || join(base, "lan-" + host + ".key");
  if (!process.env.MLK_CERT && !process.env.MLK_KEY && !existsSync(cert)) {
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        key,
        "-out",
        cert,
        "-days",
        "90",
        "-subj",
        "/CN=" + host,
        "-addext",
        "subjectAltName=IP:" + host,
      ],
      { stdio: "ignore" },
    );
  }
  return { cert: readFileSync(cert), key: readFileSync(key) };
}
const server = lan ? https(tls(), handler) : http(handler);
server.listen(port, host, () => {
  console.log(
    "Paired demo. Synthetic records only. Keep each invitation private.",
  );
  for (const role of ["user", "l1", "l2", "l3", "l4", "l5", "admin"]) {
    const token = createHmac("sha256", process.env.MLK_PAIR_SECRET)
      .update(role)
      .digest("hex");
    console.log(
      role,
      (lan ? "https" : "http") + "://" + host + ":" + port + "/#pair=" + token,
    );
  }
});
