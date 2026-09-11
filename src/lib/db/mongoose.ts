import mongoose from 'mongoose';

import type { Mongoose } from 'mongoose';

/**
 * Serverless connection cache.
 *
 * Vercel keeps a function instance warm between invocations but re-evaluates
 * module scope on cold start. Caching the connection promise on `globalThis`
 * means a warm instance reuses its socket instead of opening a new one on every
 * request, which is what exhausts an Atlas M0's 500-connection limit.
 */
type ConnectionCache = {
  conn: Mongoose | null;
  promise: Promise<Mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  __ktcMongoose?: ConnectionCache;
};

const cache: ConnectionCache = (globalForMongoose.__ktcMongoose ??= {
  conn: null,
  promise: null,
});

export async function connectToDatabase(): Promise<Mongoose> {
  if (cache.conn) return cache.conn;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.');
  }

  cache.promise ??= mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB ?? 'kavi_thuraiyur_crackers',
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
  });

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // Clear the failed promise so the next request retries rather than
    // permanently caching a rejection.
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}
