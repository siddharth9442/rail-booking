import { sendOtpEmail, verifyOtpEmail } from "../utils/email.js";
import { BadRequestError, ConflictError } from "../utils/error.js";
import { generateAndStoreOtp, verifyOtp } from "../utils/otp.js";
import bcrypt from 'bcrypt';
import db from "../prisma/db.js";


const sendOtp = async(firstName, lastName, email, password) => {
    const existingUser = await db.orm.public.User.where({ email }).first({});

    if(existingUser) {
        throw new ConflictError("User already exists.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const meta = { firstName, lastName, email, hashedPassword };

    const { otp, otpSessionId } = await generateAndStoreOtp(meta);
    await sendOtpEmail(email, otp);

    return { otpSessionId };
}

const verifyOTP = async(otp, otpSessionId) => {
    const meta = await verifyOtp(otp, otpSessionId);

    if(meta == null) {
        throw new BadRequestError("Invalid or expired OTP", "OTP_INVALID");
    }

    const user = await db.orm.public.User.create({
        firstName: meta.firstName,
        lastName: meta.lastName,
        email: meta.email,
        password: meta.hashedPassword,
        emailVerified: true
    });

    await verifyOtpEmail(meta);

    // never expose the password hash to the client
    const { password, ...safeUser } = user;

    return safeUser;
}

const authService = {
    sendOtp,
    verifyOTP
}

export default authService;