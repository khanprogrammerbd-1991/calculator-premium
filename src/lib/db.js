import { MongoClient } from "mongodb";

const rawUri = (process.env.MONGODB_URI || "").trim().replace(/^["']|["']$/g, "");

if (!rawUri || (!rawUri.startsWith("mongodb://") && !rawUri.startsWith("mongodb+srv://"))) {
  throw new Error(
    "Invalid or empty MONGODB_URI in .env.local. It must start with mongodb:// or mongodb+srv://"
  );
}

let client;
let clientPromise;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClient) {
    global._mongoClient = new MongoClient(rawUri);
    global._mongoClientPromise = global._mongoClient.connect();
  }
  client = global._mongoClient;
  clientPromise = global._mongoClientPromise;
} else {
  client = new MongoClient(rawUri);
  clientPromise = client.connect();
}

export { client };
export const db = client.db("jbc_calculator");

export async function getDb() {
  const connectedClient = await clientPromise;
  return connectedClient.db("jbc_calculator");
}

export default clientPromise;