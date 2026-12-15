import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { resetEnvCache } from "../src/config/env.js";

let mongod = null;

export async function setupTestDB() {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret-key-at-least-32-chars-long";
  process.env.JWT_EXPIRES_IN = "1d";
  process.env.LOG_LEVEL = "silent";
  resetEnvCache();

  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  process.env.MONGODB_URI = uri;

  await mongoose.connect(uri);
}

export async function clearTestDB() {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function teardownTestDB() {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
    mongod = null;
  }
}
