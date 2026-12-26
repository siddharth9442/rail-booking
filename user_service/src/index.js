import 'dotenv/config.js'
import app from "./app.js";
import { connectRedis } from './config/redis.js';
import connectDatabase from './config/database.js';

async function startServer(){
    try {
        await connectDatabase();
        await connectRedis();
        
        app.listen(process.env.PORT, () => {
            console.log(`${process.env.SERVICE_NAME} is running on port http://localhost:${process.env.PORT}`);
        })
    } catch (error) {
        console.log("Failed to Start Server: ", error);
        process.exit(1);
    }
};

startServer();