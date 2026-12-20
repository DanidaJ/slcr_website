import { MongoClient, type Db } from "mongodb";
import * as tls from "node:tls";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB ?? "slcr";

if (!uri) {
  throw new Error(
    "Missing MONGODB_URI environment variable. Add it to .env.local.",
  );
}

declare global {
  var _slcrMongoConnection: Promise<MongoClient> | undefined;
}

// Windows development machines may trust a local CA that Node doesn't bundle.
// Only augment this MongoDB connection; keep certificate and hostname checks on.
async function windowsRoots(): Promise<string[]> {
  const { getCACertificates } = tls as typeof tls & {
    getCACertificates?: (type: "system") => string[];
  };
  if (getCACertificates) return getCACertificates("system");

  // Node <22.15 doesn't expose the system store. Read public roots only.
  const { stdout } = await promisify(execFile)(
    `${process.env.SystemRoot}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`,
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "Get-ChildItem Cert:\\CurrentUser\\Root | ForEach-Object { [Convert]::ToBase64String($_.RawData) }",
    ],
    { timeout: 10000, maxBuffer: 4 * 1024 * 1024, windowsHide: true },
  );
  return stdout
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(
      (cert) =>
        `-----BEGIN CERTIFICATE-----\n${cert}\n-----END CERTIFICATE-----`,
    );
}

async function connect(connectionString: string) {
  const client = new MongoClient(connectionString);
  if (
    process.env.NODE_ENV !== "development" ||
    process.platform !== "win32" ||
    !client.options.tls ||
    client.options.tlsCAFile ||
    process.env.NODE_EXTRA_CA_CERTS
  ) {
    return client.connect();
  }
  const roots = await windowsRoots().catch(() => []);
  if (!roots.length) return client.connect();
  return new MongoClient(connectionString, {
    ca: [...tls.rootCertificates, ...roots],
  }).connect();
}

export async function getDb(): Promise<Db> {
  // Don't cache a failed connection forever: Retry must be able to reconnect.
  globalThis._slcrMongoConnection ??= connect(uri!).catch((error) => {
    globalThis._slcrMongoConnection = undefined;
    throw error;
  });
  const client = await globalThis._slcrMongoConnection;
  return client.db(dbName);
}
