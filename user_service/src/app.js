import express from "express";
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import reqLogger from "./middlewares/req.middleware.js";
import errorMiddleware from "./middlewares/error.middleware.js";
import authRoutes from './routes/auth.route.js';

// create app
const app = express();

app.use(helmet());
app.use(cookieParser());
app.use(express.json());
app.use(reqLogger);


// routes
app.use('/api/v1/auth', authRoutes);


app.get('/', (req, res) => {
    res.send("Hello travellers");
});

app.get('/health', (req, res) => {
    res.status(200).json({
        message: "ok"
    })
});

app.use(errorMiddleware);


export default app;