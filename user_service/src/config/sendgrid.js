import sgMail from '@sendgrid/mail';
import { InternalServerError } from '../utils/error.js';

const apiKey = process.env.SENDGRID_API_KEY;

if(!apiKey) {
    throw new InternalServerError("Could not find SENDGRID_API_KEY");
}

sgMail.setApiKey(apiKey);

export default sgMail;