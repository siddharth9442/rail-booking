import sgMail from "../config/sendgrid.js";
import { InternalServerError } from "./error.js";

const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL;
const SENDGRID_FROM_NAME = process.env.SENDGRID_FROM_NAME;

const sendOtpEmail = async(email, otp) => {
    if(!email) {
        throw new InternalServerError("Could not find Recipient email");
    }

    if(!otp) {
        throw new InternalServerError("OTP is required");
    }

    const message = {
        to: email,
        from: {
            email: SENDGRID_FROM_EMAIL,
            name: SENDGRID_FROM_NAME || "Rail Booking"
        },
        subject: "Rail Booking - Email Verification OTP",
        text: `Your Rail Booking verification OTP is ${otp}. This OTP is valid for 10 minutes. Do not share this OTP with anyone.`,
        html: `
        <!DOCTYPE html>
        <html>
            <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Rail Booking OTP</title>
            </head>

            <body style="margin:0; padding:0; background:#f5f5f5; font-family:Arial,sans-serif;">
            <div style="max-width:600px; margin:40px auto; background:#ffffff; padding:32px;">

                <h2 style="color:#222;">
                Rail Booking
                </h2>

                <p style="color:#555; font-size:16px;">
                Use the OTP below to verify your email address.
                </p>

                <div style="
                margin:24px 0;
                padding:20px;
                background:#f5f5f5;
                text-align:center;
                border-radius:6px;
                ">
                <span style="
                    font-size:32px;
                    font-weight:bold;
                    letter-spacing:8px;
                ">
                    ${otp}
                </span>
                </div>

                <p style="color:#666; font-size:14px;">
                This OTP is valid for 10 minutes.
                </p>

                <p style="color:#666; font-size:14px;">
                Do not share this OTP with anyone.
                </p>

                <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">

                <p style="color:#999; font-size:12px;">
                If you did not request this OTP, you can safely ignore this email.
                </p>

            </div>
            </body>
        </html>
        `,
    };

    try {
        await sgMail.send(message);
    } catch (error) {
        console.error("Failed to send OTP email", {
            error: error?.response?.body || error.message,
        });

        throw new InternalServerError("Failed to send OTP email");
    }
}

const verifyOtpEmail = async(meta) => {
    const message = {
        to: meta.email,
        from: {
            email: SENDGRID_FROM_EMAIL,
            name: SENDGRID_FROM_NAME || "Rail Booking"
        },
        subject: "Rail Booking - Email Verified Successfully",
        text: `Your email address has been successfully verified for your Rail Booking account. Your account is now ready to use.`,
        html: `
        <!DOCTYPE html>
        <html>
            <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Email Verified - Rail Booking</title>
            </head>

            <body style="margin:0; padding:0; background:#f5f5f5; font-family:Arial,sans-serif;">
            <div style="max-width:600px; margin:40px auto; background:#ffffff; padding:32px;">

                <h2 style="color:#222;">
                    Rail Booking
                </h2>

                <p style="color:#555; font-size:16px;">
                    Your email address has been successfully verified.
                </p>

                <div style="
                    margin:24px 0;
                    padding:20px;
                    background:#f5f5f5;
                    text-align:center;
                    border-radius:6px;
                ">
                    <p style="
                        margin:0;
                        font-size:20px;
                        font-weight:bold;
                        color:#222;
                    ">
                        Email Verified Successfully
                    </p>
                </div>

                <p style="color:#666; font-size:14px;">
                    Your Rail Booking account is now ready to use.
                </p>

                <p style="color:#666; font-size:14px;">
                    You can now log in and start booking your train journeys.
                </p>

                <hr style="border:none; border-top:1px solid #eee; margin:24px 0;">

                <p style="color:#999; font-size:12px;">
                    If you did not create this account, please contact our support team.
                </p>

            </div>
            </body>
        </html>
        `,
    };

    try {
        await sgMail.send(message);
    } catch (error) {
        console.error("Failed to send otp verification email", {
            error: error?.response?.body || error.message
        });
        
        throw new InternalServerError("Failed to send otp verification email.")
    }
}

export {
    sendOtpEmail,
    verifyOtpEmail
}