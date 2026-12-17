import app from "./app.js";
import dotenv from "dotenv";


dotenv.config();

async function startServer(){
    try {
        const server = app.listen(process.env.PORT, () => {
            console.log(`${process.env.SERVICE_NAME} is running on port http://127.0.0.1:${process.env.PORT}`);
        })
    } catch (error) {
        console.log("Failed to Start Server: ", error);
        process.exit(1);
    }
};

startServer();