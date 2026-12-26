import db from "../prisma/db.js";

const connectDatabase = async () => {
    try {
        await db.connect();
        console.log("Database is connected!");
    } catch (error) {
        console.error("Database connection failed: ", error);
        throw error;
    }
}

export default connectDatabase;