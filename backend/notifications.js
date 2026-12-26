import nodemailer from 'nodemailer';
import {createHmac,randomInt,timingSafeEqual} from 'node:crypto';
export const otp=()=>String(randomInt(100000,1000000));
export const hashOtp=(email,code)=>createHmac('sha256',process.env.JWT_SECRET).update(email+':'+code).digest('hex');
export const checkOtp=(email,code,hash)=>typeof hash==='string'&&hash.length===64&&timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(hashOtp(email,code),'hex'));
export async function sendEmail(email, subject, text) {

    const provider = process.env.EMAIL_PROVIDER || 'smtp';

    // Brevo Email API
    if (provider === 'brevo') {

        const {
            BREVO_API_KEY,
            BREVO_SENDER_EMAIL,
            BREVO_SENDER_NAME
        } = process.env;

        if (!BREVO_API_KEY || !BREVO_SENDER_EMAIL) {
            throw Error('Brevo email service is not configured.');
        }

        const response = await fetch(
            'https://api.brevo.com/v3/smtp/email',
            {
                method: 'POST',

                headers: {
                    'accept': 'application/json',
                    'api-key': BREVO_API_KEY,
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({

                    sender: {
                        name: BREVO_SENDER_NAME || 'StayPlex',
                        email: BREVO_SENDER_EMAIL
                    },

                    to: [
                        { email }
                    ],

                    subject,
                    textContent: text

                }),

                signal: AbortSignal.timeout(15000)
            }
        );

        if (!response.ok) {

            console.error(
                'Brevo email request failed:',
                response.status
            );

            throw Error('Unable to send email. Please try again.');
        }

        return;
    }

    // Existing Gmail SMTP service
    if (provider !== 'smtp') {
        throw Error('Unsupported email provider.');
    }

    const {
        SMTP_HOST,
        SMTP_PORT,
        SMTP_USER,
        SMTP_PASS,
        SMTP_FROM
    } = process.env;

    if (
        !SMTP_HOST ||
        !SMTP_USER ||
        !SMTP_PASS ||
        !SMTP_FROM
    ) {
        throw Error('SMTP email service is not configured.');
    }

    const transport = nodemailer.createTransport({

        host: SMTP_HOST,

        port: Number(SMTP_PORT || 587),

        secure: Number(SMTP_PORT || 587) === 465,

        auth: {
            user: SMTP_USER,
            pass: SMTP_PASS
        }
    });

    await transport.sendMail({
        from: SMTP_FROM,
        to: email,
        subject,
        text
    });
}
async function twilio(path,fields){
 const {TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:token,TWILIO_VERIFY_SERVICE_SID:service}=process.env;
 if(!sid||!token||!service)throw Error('SMS OTP service is not configured. Set Twilio Verify variables.');
 const response=await fetch('https://verify.twilio.com/v2/Services/'+service+'/'+path,{method:'POST',headers:{Authorization:'Basic '+Buffer.from(sid+':'+token).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(fields),signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('SMS verification provider rejected the request. Check credentials and phone eligibility.');
 return response.json();
}
export async function sendSmsOtp(phone){await twilio('Verifications',{To:phone,Channel:'sms'})}
export async function verifySmsOtp(phone,code){return (await twilio('VerificationCheck',{To:phone,Code:code})).status==='approved'}

export async function sendStatusEmail(to, subject, message) {

    // Skip automated test accounts
    if (!to || to.toLowerCase().endsWith('.invalid')) {
        return false;
    }

    try {

        await sendEmail(
            to,
            `StayPlex | ${subject}`,
            message +
            '\n\nThank you for choosing StayPlex.\n' +
            'Find Your Stay. Anywhere in India.'
        );

        console.log('StayPlex notification email sent');

        return true;

    } catch {

        console.error('StayPlex notification email failed');

        return false;
    }
}