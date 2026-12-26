import asyncHandler from "../utils/asyncHandler.js";
import { BadRequestError } from "../utils/error.js";
import authService from '../services/auth.service.js';

const sendOtp = asyncHandler(async(req, res) => {
    const { firstName, lastName, email, password, confirmPassword } = req.body;

    if(!firstName || !lastName || !email || !password || !confirmPassword) {
        throw new BadRequestError("All fields are mandatory.");
    }

    if(password !== confirmPassword) {
        throw new BadRequestError("Password mismatch");
    }

    // send otp logic
    const { otpSessionId } = await authService.sendOtp(firstName, lastName, email, password);

    return res.cookie("otp_sessionId", otpSessionId, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: process.env.OTP_TTL * 1000
    }).status(200).json({
        success: 200,
        message: "OTP sent successfully."
    });

});

const verifyOtp = asyncHandler(async(req, res) => {
    const { otp } = req.body;
    const otpSessionId = req.cookies.otp_sessionId;

    if(!otp || !otpSessionId) {
        throw new BadRequestError("OTP or OTPSession is missing");
    }

    const user = await authService.verifyOTP(otp, otpSessionId);

    return res.status(201).json({
        success: true,
        message: "User account created successfully",
        data: user
    });
})

export {
    sendOtp,
    verifyOtp
};