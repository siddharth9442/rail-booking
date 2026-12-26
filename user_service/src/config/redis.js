import { createClient } from 'redis';

const redisClient = createClient({
    url: process.env.REDIS_DATABASE_URL
});

redisClient.on("error", (error) => {
    console.log("Redis Client Error: ", error);
});

redisClient.on("connect", () => {
    console.log("Redis Connecting.");
});

redisClient.on("ready", () => {
    console.log("Redis connected.");
})

redisClient.on("reconnecting", () => {
    console.log("Redis reconnecting.");
});

export const connectRedis = async () => {
    if (!redisClient.isOpen) {
        await redisClient.connect();
    }
};

export default redisClient;