import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

export const redisClient = new Redis(REDIS_URL, { lazyConnect: false });
export const redisSub = new Redis(REDIS_URL, { lazyConnect: false });

redisClient.on("error", (err) => console.error("[Redis] client error:", err.message));
redisSub.on("error", (err) => console.error("[Redis] sub error:", err.message));
