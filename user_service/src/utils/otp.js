import redisClient from "../config/redis.js";
import { TooManyRequestsError } from "./error.js";
import otpGenerator from 'otp-generator';
import crypto from 'crypto';

const RATE_MAX = process.env.OTP_RATE_MAX_PER_HOUR;
const HMAC_SECRETE = process.env.HMAC_SECRETE;
const OTP_TTL = process.env.OTP_TTL || 300;
const MAX_ATTEMPTS = process.env.OTP_MAX_VERIFY_ATTEMPTS || 5;

function hmacFor(email, otp) {
    return crypto.createHmac('sha256', HMAC_SECRETE).update(email + ":" + otp).digest('hex');
}

const generateAndStoreOtp = async(meta) => {
    // otp reshare count
    const rateKey = `otp:rate${meta.email}`;
    const sentCount = parseInt(await redisClient.get(rateKey) || '0', 10);

    // check share attempts
    if(sentCount >= RATE_MAX) {
        throw new TooManyRequestsError(
            "Too many OTP requests. Try again later.",
            "OTP_RATE_LIMIT"
        );
    }

    // generate otp and otpSessionId
    const otp = otpGenerator.generate(6, {
        upperCaseAlphabets: false,
        lowerCaseAlphabets: false,
        specialChars: false
    });

    const otpSessionId = crypto.randomUUID();
    const hash = hmacFor(meta.email, otp);

    await redisClient.set(`otp:session:${otpSessionId}`, JSON.stringify({
        hashedOtp: hash,
        meta
    }), { EX: OTP_TTL });

    // increase share count and add expiry to that count key
    await redisClient.incr(rateKey);
    await redisClient.expire(rateKey, 3600);

    return { otp, otpSessionId };
}

const verifyOtp = async(otp, otpSessionId) => {
    const sessionKey = `otp:session:${otpSessionId}`;
    const rawData = await redisClient.get(sessionKey);
    console.log("rawData: ", rawData);
    
    if(!rawData) return null;
    
    const { hashedOtp: storedOtp, meta } = JSON.parse(rawData);

    const attemptsKey = `otp:attempts:${meta.email}`; 
    const attempts = parseInt(await redisClient.get(attemptsKey) || '0', 10);

    if(attempts >= MAX_ATTEMPTS) {
        throw new TooManyRequestsError("Too many attempts to verify otp.");
    }

    const hashedOtp = hmacFor(meta.email, otp);

    console.log("hashedOtp: ", hashedOtp);
    console.log("storedOtp: ", storedOtp);
    

    if(crypto.timingSafeEqual(
        Buffer.from(hashedOtp, 'hex'),
        Buffer.from(storedOtp, 'hex')
    )) {
        await redisClient.del(sessionKey, attemptsKey);
        await redisClient.del(`otp:rate${meta.email}`);
        return meta;
    } else {
        console.log("otp miss matched");
        await redisClient.incr(attemptsKey);
        await redisClient.expire(attemptsKey, OTP_TTL);
        return null;
    }

}

export {
    generateAndStoreOtp,
    verifyOtp
}