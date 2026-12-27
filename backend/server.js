import { Notification } from './models.js';
import avatarCloudinary, { uploadAvatar } from './cloudinary.js';
import { PropertyReview } from './models.js';
import { fileURLToPath } from 'node:url';
import { generateRentReceipt } from './rent-receipt.js';
import { buildRentSchedule } from './rent-schedule.js';
import {
    RentPayment,
    RentPaymentRequest,
    UpiReference
} from './models.js';
import { RentalAgreement } from './models.js';
import { Conversation, ChatMessage } from './models.js';
import { sendStatusEmail } from './notifications.js';
import { CancellationRequest } from './models.js';
import { Payment } from './models.js';
import QRCode from 'qrcode';
import { PaymentSetting } from './models.js';
import {
    generateBookingVoucher,
    generatePaymentReceipt,
    generateRentalAgreement
} from './voucher.js';
import upload from './upload.js';
import cloudinary, { uploadImage } from './cloudinary.js';
import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { User, Pending, Reset, Property, Coupon, Booking, Rental, OwnerApplication, Wishlist, Ticket } from './models.js';
import { search, quote } from './catalog.js';
import {
    otp,
    hashOtp,
    checkOtp,
    sendEmail
} from './notifications.js';
const app = express(), port = Number(process.env.PORT || 5000);
const db = !!process.env.MONGODB_URI;
if (db) { if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw Error('Set JWT_SECRET to at least 32 random characters'); await mongoose.connect(process.env.MONGODB_URI); }
if (!db) {
    throw new Error("MongoDB connection is required.");
}
const proxyHops = Number(
    process.env.TRUST_PROXY_HOPS || 0
);

if (Number.isInteger(proxyHops) && proxyHops > 0) {

    app.set('trust proxy', proxyHops);

}

app.use(

    helmet({
        referrerPolicy: {
            policy: 'strict-origin-when-cross-origin'
        },
        contentSecurityPolicy: {
            directives: {

                imgSrc: [
                    "'self'",
                    'data:',
                    'blob:',
                    'https://res.cloudinary.com',
                    'https://images.unsplash.com',
                    'https://tile.openstreetmap.org',
                    'https://*.tile.openstreetmap.org',
                    'https://*.basemaps.cartocdn.com'
                ]

            }
        }
    }),

    express.json({ limit: '100kb' }),

    cookieParser()

);

app.use('/api', rateLimit({

    windowMs: 60000,

    max: 180

}));
const allowedOrigin = (
    process.env.CLIENT_ORIGIN ||
    process.env.RENDER_EXTERNAL_URL ||
    'http://localhost:5173'
).replace(/\/+$/, '');

app.use('/api', (req, res, next) => {

    if (
        !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
        req.headers.origin &&
        req.headers.origin !== allowedOrigin
    ) {

        return res.status(403).json({
            message: 'Origin not allowed'
        });

    }

    next();
});
const route = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (msg, status = 400) => Object.assign(new Error(msg), { status });
const requireDb = (req, res, next) => db ? next() : next(fail('Browse-only demo mode. Configure MongoDB and restart backend to use accounts and bookings.', 503));
const auth = route(async (req, res, next) => { if (!db) throw fail('Database not configured', 503); let decoded; try { decoded = jwt.verify(req.cookies.stayplex, process.env.JWT_SECRET) } catch { throw fail('Sign in first', 401) } const u = await User.findOne({ id: decoded.sub }); if (!u || u.sessionVersion !== decoded.v) throw fail('Session expired', 401); req.user = u; next() });
const publicUser = u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    roles: u.roles,
    avatar_url: u.avatar_url || null
});
function session(res, u) { res.cookie('stayplex', jwt.sign({ sub: u.id, v: u.sessionVersion }, process.env.JWT_SECRET, { expiresIn: '8h' }), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 8 * 3600 * 1000 }); res.json(publicUser(u)) }
const text = (max = 1000) => z.string().trim().min(1).max(max);
const email = z.string().trim().email().max(254).transform(x => x.toLowerCase());
const phone = z.string().regex(/^\+91[6-9]\d{9}$/);
const password = z.string().min(8).max(72).refine(x => Buffer.byteLength(x) <= 72, 'Password too long');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const id = z.string().uuid();
const int = (min, max) => z.number().int().min(min).max(max);
const parse = (schema, data) => schema.parse(data);
const today = () => new Date().toISOString().slice(0, 10);
const code = prefix => prefix + '-' + randomUUID().slice(0, 8).toUpperCase();
const props = async () => {
    return Property.find({ status: 'approved' })
        .select('-_id -owner_id')
        .lean();
};

const coupons = async () => {
    return Coupon.find({ active: true })
        .select('-_id')
        .lean();
};

const prop = async (id) => {
    const p = await Property.findOne({
        id,
        status: 'approved'
    }).lean();

    if (!p) {
        throw fail('Property not found', 404);
    }

    delete p._id;
    delete p.owner_id;

    return p;
};
app.get('/api/health', (req, res) => res.json({ ok: true, mode: db ? 'mongodb' : 'browse-only-demo' }));
app.get('/api/properties/home', route(async (req, res) => res.json(await props())));
app.get('/api/properties/by-ids', route(async (req, res) => res.json((await props()).filter(p => String(req.query.ids || '').split(',').slice(0, 4).includes(p.id)))));
app.get('/api/properties/:id/similar', route(async (req, res) => { const p = await prop(req.params.id); res.json((await props()).filter(x => x.id !== p.id && x.stay_type === p.stay_type).sort((a, b) => Number(b.city === p.city) - Number(a.city === p.city)).slice(0, 3)) }));
// Public property reviews and ratings
app.get('/api/properties/:id/reviews', route(async (req, res) => {

    const propertyId = id.parse(req.params.id);

    if (!db) {
        return res.json({
            average_rating: 0,
            total_reviews: 0,
            reviews: []
        });
    }

    const property = await Property.exists({
        id: propertyId,
        status: 'approved'
    });

    if (!property) {
        throw fail('Property not found', 404);
    }

    const filter = {
        property_id: propertyId,
        status: 'approved'
    };

    const [reviews, stats] = await Promise.all([

        PropertyReview.find(filter)
            .select('rating comment created_at -_id')
            .sort({ created_at: -1 })
            .limit(50)
            .lean(),

        PropertyReview.aggregate([
            { $match: filter },
            {
                $group: {
                    _id: null,
                    average: { $avg: '$rating' },
                    total: { $sum: 1 }
                }
            }
        ])

    ]);

    res.json({
        average_rating: Number(
            (stats[0]?.average || 0).toFixed(1)
        ),
        total_reviews: stats[0]?.total || 0,
        reviews
    });

}));
app.get('/api/properties/:id', route(async (req, res) => res.json(await prop(req.params.id))));
app.get('/api/properties', route(async (req, res) => res.json(search(await props(), req.query))));
app.get('/api/coupons', route(async (req, res) => res.json((await coupons()).filter(c => !c.expires_at || new Date(c.expires_at) > new Date()))));
app.get('/api/auth/me', route(async (req, res) => { if (!db || !req.cookies.stayplex) return res.json(null); try { const d = jwt.verify(req.cookies.stayplex, process.env.JWT_SECRET); const u = await User.findOne({ id: d.sub }); res.json(u && u.sessionVersion === d.v ? publicUser(u) : null) } catch { res.json(null) } }));
app.use('/api/auth', rateLimit({ windowMs: 600000, max: 30 }));
app.post('/api/auth/register', requireDb, route(async (req, res) => {
    const v = parse(z.object({ name: text(80), email, phone: phone.or(z.string().regex(/^[6-9]\d{9}$/).transform(x => '+91' + x)), password }), req.body);
    if (await User.exists({ $or: [{ email: v.email }, { phone: v.phone }] })) throw fail('Account already exists. Sign in or reset password.');
    const old = await Pending.findOne({ email: v.email }); if (old && old.expires > new Date(Date.now() + 4 * 60000)) throw fail('Wait one minute before resending.');
    const value = otp(); const passwordHash = await bcrypt.hash(v.password, 12);
    await Pending.findOneAndUpdate({ email: v.email }, { name: v.name, phone: v.phone, passwordHash, emailHash: hashOtp(v.email, value), attempts: 0, expires: new Date(Date.now() + 5 * 60000) }, { upsert: true });
    await sendEmail(
        v.email,
        'StayPlex verification code',
        'Your StayPlex email code is ' + value +
        '. It expires in 5 minutes.'
    );

    res.json({
        message: 'Verification code sent to your email. Enter it within five minutes.'
    });

}));
app.post('/api/auth/verify', requireDb, route(async (req, res) => {
    const v = parse(
        z.object({
            email,
            emailOtp: z.string().regex(/^\d{6}$/)
        }),
        req.body
    );
    const p = await Pending.findOneAndUpdate({ email: v.email, expires: { $gt: new Date() }, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } }, { new: true });
    if (!p || !checkOtp(v.email, v.emailOtp, p.emailHash)) throw fail('Invalid or expired verification code');

    const u = await User.create({ name: p.name, email: p.email, phone: p.phone, passwordHash: p.passwordHash }); await Pending.deleteOne({ id: p.id }); session(res, u);
}));
app.post('/api/auth/login', requireDb, route(async (req, res) => { const v = parse(z.object({ email, password: z.string().max(72) }), req.body); const u = await User.findOne({ email: v.email }).select('+passwordHash'); if (!u || !await bcrypt.compare(v.password, u.passwordHash)) throw fail('Invalid email or password', 401); session(res, u) }));
app.post('/api/auth/logout', (req, res) => { res.clearCookie('stayplex', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' }); res.json({ ok: true }) });
app.post('/api/auth/forgot', requireDb, route(async (req, res) => { const v = parse(z.object({ email }), req.body); if (await User.exists({ email: v.email })) { const c = otp(); await Reset.findOneAndUpdate({ email: v.email }, { codeHash: hashOtp(v.email, c), attempts: 0, expires: new Date(Date.now() + 5 * 60000) }, { upsert: true }); await sendEmail(v.email, 'StayPlex password reset', 'Reset code: ' + c + ' (5 minutes).') } res.json({ message: 'If the account exists, a reset email was requested.' }) }));
app.post('/api/auth/reset', requireDb, route(async (req, res) => { const v = parse(z.object({ email, password, emailOtp: z.string().regex(/^\d{6}$/) }), req.body); const r = await Reset.findOneAndUpdate({ email: v.email, expires: { $gt: new Date() }, attempts: { $lt: 5 } }, { $inc: { attempts: 1 } }, { new: true }); if (!r || !checkOtp(v.email, v.emailOtp, r.codeHash)) throw fail('Invalid or expired reset code'); const consumed = await Reset.deleteOne({ id: r.id }); if (!consumed.deletedCount) throw fail('Code already used'); await User.updateOne({ email: v.email }, { passwordHash: await bcrypt.hash(v.password, 12), $inc: { sessionVersion: 1 } }); res.json({ ok: true }) }));
const quoteSchema = z.object({ _property_id: id, _check_in: date, _check_out: date, _rooms: int(1, 10), _coupon: z.string().max(30).optional() });
async function makeQuote(v, user) { const p = await prop(v._property_id); const bookings = db ? await Booking.find({ property_id: p.id }).lean() : []; const first = !user || !await Booking.exists({ user_id: user.id, status: { $ne: 'cancelled' } }); return { p, q: quote(p, v, bookings, await coupons(), first) } }
app.post('/api/bookings/quote', route(async (req, res) => { const v = parse(quoteSchema, req.body); res.json((await makeQuote(v)).q) }));
app.use('/api/me', auth);

app.post('/api/me/bookings/:id/payment/submit',
    route(async (req, res) => {

        const bookingId = id.parse(req.params.id);

        const v = parse(z.object({

            utr: z.string().trim().regex(
                /^\d{12}$/,
                'Enter a valid 12-digit UPI reference number'
            )

        }), req.body);

        const dbSession = await mongoose.startSession();

        let result;

        try {

            await dbSession.withTransaction(async () => {

                const rentRequest =
                    await RentPaymentRequest.exists({
                        utr: v.utr
                    }).session(dbSession);

                const recordedRent =
                    await RentPayment.exists({
                        method: 'upi',
                        payment_reference: v.utr
                    }).session(dbSession);

                if (rentRequest || recordedRent) {
                    throw fail(
                        'Transaction reference already used',
                        409
                    );
                }

                const payment =
                    await Payment.findOneAndUpdate(
                        {
                            booking_id: bookingId,
                            user_id: req.user.id,
                            method: 'upi',
                            status: 'awaiting_payment'
                        },
                        {
                            $set: {
                                utr: v.utr,
                                status: 'submitted',
                                submitted_at: new Date()
                            }
                        },
                        {
                            returnDocument: 'after',
                            runValidators: true,
                            session: dbSession
                        }
                    );

                if (!payment) {
                    throw fail(
                        'Payment is not available for submission',
                        409
                    );
                }

                await reserveUpiReference(
                    v.utr,
                    'booking',
                    bookingId,
                    dbSession
                );

                result = {
                    id: payment.id,
                    status: payment.status,
                    message: 'Payment reference submitted for owner verification'
                };

            });

        } finally {

            await dbSession.endSession();

        }

        res.json(result);
    })
);
app.get('/api/me/bookings/:id/payment', route(async (req, res) => {

    const bookingId = id.parse(req.params.id);

    const booking = await Booking.findOne({
        id: bookingId,
        user_id: req.user.id
    }).lean();

    if (!booking) {
        throw fail('Booking not found', 404);
    }

    const payment = await Payment.findOne({
        booking_id: bookingId,
        user_id: req.user.id
    }).lean();

    const property = await Property.findOne({
        id: booking.property_id,
        status: 'approved',
        is_verified: true,
        stay_type: 'short'
    }).lean();

    const cancellation = await CancellationRequest.exists({
        booking_id: bookingId,
        user_id: req.user.id,
        status: {
            $in: [
                'pending',
                'cancelled',
                'refund_pending',
                'refunded'
            ]
        }
    });

    const eligible =
        booking.status === 'confirmed' &&
        booking.check_in >= today() &&
        !!property &&
        !cancellation;

    const settings = eligible && !property.is_demo
        ? await PaymentSetting.findOne({
            property_id: property.id,
            owner_id: property.owner_id,
            status: 'approved'
        }).lean()
        : null;

    const onlineAvailable =
        !!settings &&
        !settings.upi_id.toLowerCase().endsWith('@invalid');

    let qr = null;
    let upiUrl = null;

    if (
        payment?.method === 'upi' &&
        payment.status === 'awaiting_payment' &&
        onlineAvailable &&
        payment.payment_setting_id === settings.id &&
        payment.recipient_upi === settings.upi_id &&
        payment.recipient_name === settings.payee_name &&
        payment.owner_id === property.owner_id
    ) {

        const params = {
            pa: payment.recipient_upi,
            pn: payment.recipient_name,
            am: (payment.amount_paise / 100).toFixed(2),
            cu: 'INR',
            tr: payment.id.replace(/-/g, ''),
            tn: 'StayPlex ' + booking.booking_code
        };

        const query = Object.entries(params)
            .map(([key, value]) =>
                `${key}=${encodeURIComponent(value)}`
            )
            .join('&');

        upiUrl = 'upi://pay?' + query;

        qr = await QRCode.toDataURL(upiUrl, {
            width: 320,
            margin: 2
        });
    }

    res.setHeader('Cache-Control', 'private, no-store');

    res.json({
        online_available: onlineAvailable,
        offline_available: eligible,
        payment: payment ? {
            id: payment.id,
            method: payment.method,
            status: payment.status,
            amount_paise: payment.amount_paise,
            recipient_name: payment.recipient_name,
            utr: payment.utr,
            verification_note: payment.verification_note
        } : null,
        qr,
        upi_url: upiUrl
    });
}));
app.post('/api/me/bookings/:id/payment', route(async (req, res) => {

    const bookingId = id.parse(req.params.id);

    const v = parse(z.object({
        method: z.enum(['upi', 'offline'])
    }), req.body);

    const session = await mongoose.startSession();

    let payment;

    try {

        await session.withTransaction(async () => {

            const booking = await Booking.findOne({
                id: bookingId,
                user_id: req.user.id,
                status: 'confirmed'
            }).session(session);

            if (!booking) {
                throw fail('Confirmed booking not found', 404);
            }

            const existing = await Payment.findOne({
                booking_id: bookingId,
                user_id: req.user.id
            }).session(session);

            if (existing) {

                if (existing.method !== v.method) {
                    throw fail('Payment method already selected', 409);
                }

                payment = existing;
                return;
            }

            if (booking.check_in < today()) {
                throw fail('Booking payment period has expired');
            }

            const property = await Property.findOne({
                id: booking.property_id,
                status: 'approved',
                is_verified: true,
                stay_type: 'short'
            }).session(session);

            if (!property) {
                throw fail('Property is unavailable', 404);
            }

            const amount = Math.round(booking.total * 100);

            if (!Number.isSafeInteger(amount) || amount < 1) {
                throw fail('Invalid payment amount');
            }

            let settings = null;

            if (v.method === 'upi') {

                settings = await PaymentSetting.findOne({
                    property_id: property.id,
                    owner_id: property.owner_id,
                    status: 'approved'
                }).session(session);

                if (
                    !settings ||
                    property.is_demo ||
                    settings.upi_id.toLowerCase().endsWith('@invalid')
                ) {
                    throw fail('Online payment is not available for this property');
                }
            }

            const locked = await Booking.updateOne(
                {
                    id: booking.id,
                    user_id: req.user.id,
                    status: 'confirmed',
                    payment_locked: { $ne: true }
                },
                {
                    $set: { payment_locked: true }
                },
                { session }
            );

            if (!locked.modifiedCount) {
                throw fail('Booking is unavailable for payment', 409);
            }

            const records = await Payment.create([{
                booking_id: booking.id,
                user_id: req.user.id,
                property_id: property.id,
                owner_id: property.owner_id,
                amount_paise: amount,
                currency: 'INR',
                method: v.method,
                status: 'awaiting_payment',
                payment_setting_id: settings?.id,
                recipient_upi: settings?.upi_id,
                recipient_name: settings?.payee_name
            }], { session });

            payment = records[0];

        });

        res.json({
            id: payment.id,
            method: payment.method,
            status: payment.status,
            amount_paise: payment.amount_paise,
            currency: payment.currency
        });

    } finally {
        await session.endSession();
    }
}));
app.get('/api/me/bookings/:id/voucher', route(async (req, res) => {

    // Validate booking ID
    const bookingId = id.parse(req.params.id);

    // Find the logged-in customer's booking
    const booking = await Booking.findOne({
        id: bookingId,
        user_id: req.user.id,
        status: 'confirmed'
    }).lean();

    if (!booking) {
        throw fail('Confirmed booking not found', 404);
    }

    // Find property details
    const property = await Property.findOne({
        id: booking.property_id
    }).lean();

    if (!property) {
        throw fail('Property not found', 404);
    }

    // Generate PDF
    const pdf = await generateBookingVoucher(booking, property);

    // Download PDF
    res.setHeader('Cache-Control', 'private, no-store');
    res.attachment(`StayPlex-${booking.id}.pdf`);
    res.type('application/pdf');

    res.send(pdf);
}));
app.get('/api/me/bookings/:id/receipt',
    route(async (req, res) => {

        const bookingId = id.parse(req.params.id);

        const booking = await Booking.findOne({
            id: bookingId,
            user_id: req.user.id
        }).lean();

        if (!booking) {
            throw fail('Booking not found', 404);
        }

        const payment = await Payment.findOne({
            booking_id: bookingId,
            user_id: req.user.id,
            status: 'paid'
        }).lean();

        if (!payment || !payment.receipt_code || !payment.paid_at) {
            throw fail('Verified payment not found', 404);
        }

        const property = await Property.findOne({
            id: payment.property_id
        }).lean();

        if (!property) {
            throw fail('Property not found', 404);
        }

        const pdf = await generatePaymentReceipt(
            payment,
            booking,
            property
        );

        res.setHeader('Cache-Control', 'private, no-store');

        res.attachment(
            `StayPlex-Receipt-${payment.id}.pdf`
        );

        res.type('application/pdf');

        res.send(pdf);
    })
);
// Get booking cancellation request
app.get('/api/me/bookings/:id/cancellation',
    route(async (req, res) => {

        const bookingId = id.parse(req.params.id);

        const request = await CancellationRequest.findOne({
            booking_id: bookingId,
            user_id: req.user.id
        }).lean();

        res.json(request);
    })
);


// Submit booking cancellation request
app.post('/api/me/bookings/:id/cancellation',
    route(async (req, res) => {

        const bookingId = id.parse(req.params.id);

        const v = parse(z.object({
            reason: text(1000)
        }), req.body);

        const booking = await Booking.findOne({
            id: bookingId,
            user_id: req.user.id,
            status: 'confirmed',
            payment_locked: true,
            check_in: { $gt: today() }
        }).lean();

        if (!booking) {
            throw fail('Booking is not eligible for cancellation', 409);
        }

        const existing = await CancellationRequest.findOne({
            booking_id: bookingId,
            user_id: req.user.id
        }).lean();

        if (existing) {
            throw fail('Cancellation request already submitted', 409);
        }

        const payment = await Payment.findOne({
            booking_id: bookingId,
            user_id: req.user.id
        }).lean();

        if (!payment) {
            throw fail('Payment record not found', 404);
        }

        const request = await CancellationRequest.create({
            booking_id: booking.id,
            user_id: req.user.id,
            property_id: booking.property_id,
            owner_id: payment.owner_id,
            payment_id: payment.id,
            reason: v.reason,
            status: 'pending'
        });

        res.status(201).json(request);
    })
);
// Start a conversation with a property owner
app.post('/api/me/conversations', route(async (req, res) => {

    const v = parse(z.object({
        property_id: id
    }), req.body);

    const property = await Property.findOne({
        id: v.property_id,
        status: 'approved',
        is_verified: true
    }).lean();

    if (!property) {
        throw fail('Property not found', 404);
    }

    if (property.owner_id === req.user.id) {
        throw fail('You cannot start a chat with yourself');
    }

    const owner = await User.exists({
        id: property.owner_id,
        roles: 'owner'
    });

    if (!owner) {
        throw fail('Property owner is unavailable', 404);
    }

    const conversation = await Conversation.findOneAndUpdate(
        {
            property_id: property.id,
            customer_id: req.user.id,
            owner_id: property.owner_id
        },
        {
            $setOnInsert: {
                property_id: property.id,
                customer_id: req.user.id,
                owner_id: property.owner_id,
                last_message_at: new Date()
            }
        },
        {
            upsert: true,
            returnDocument: 'after',
            runValidators: true
        }
    );

    res.json(conversation);
}));


// Get logged-in user's conversations
app.get('/api/me/conversations', route(async (req, res) => {

    const conversations = await Conversation.find({
        $or: [
            { customer_id: req.user.id },
            { owner_id: req.user.id }
        ]
    })
        .sort({ last_message_at: -1 })
        .limit(100)
        .select('-_id')
        .lean();

    const result = await Promise.all(
        conversations.map(async conversation => {

            const otherId =
                conversation.customer_id === req.user.id
                    ? conversation.owner_id
                    : conversation.customer_id;

            const otherUser = await User.findOne({
                id: otherId
            }).select('name -_id').lean();

            const property = await Property.findOne({
                id: conversation.property_id
            }).select('title city -_id').lean();

            return {
                ...conversation,
                other_user: otherUser,
                property
            };
        })
    );

    res.json(result);
}));
// Get messages from a conversation
app.get('/api/me/conversations/:id/messages',
    route(async (req, res) => {

        const conversationId = id.parse(req.params.id);

        const conversation = await Conversation.findOne({
            id: conversationId,
            $or: [
                { customer_id: req.user.id },
                { owner_id: req.user.id }
            ]
        }).lean();

        if (!conversation) {
            throw fail('Conversation not found', 404);
        }

        const messages = await ChatMessage.find({
            conversation_id: conversationId
        })
            .sort({ created_at: -1, _id: -1 })
            .limit(100)
            .select('-_id')
            .lean();

        res.setHeader('Cache-Control', 'private, no-store');

        res.json(messages.reverse());
    })
);


// Send a message
app.post('/api/me/conversations/:id/messages',

    rateLimit({
        windowMs: 60000,
        max: 30
    }),

    route(async (req, res) => {

        const conversationId = id.parse(req.params.id);

        const v = parse(z.object({
            body: text(1000)
        }), req.body);

        const session = await mongoose.startSession();

        let message;

        try {

            await session.withTransaction(async () => {

                const conversation = await Conversation.findOne({
                    id: conversationId,
                    $or: [
                        { customer_id: req.user.id },
                        { owner_id: req.user.id }
                    ]
                }).session(session);

                if (!conversation) {
                    throw fail('Conversation not found', 404);
                }

                const records = await ChatMessage.create([{
                    conversation_id: conversationId,
                    sender_id: req.user.id,
                    body: v.body
                }], { session });

                message = records[0];

                await Conversation.updateOne(
                    { id: conversationId },
                    {
                        $max: {
                            last_message_at: message.created_at
                        }
                    },
                    { session }
                );

            });

            res.status(201).json(message);

        } finally {

            await session.endSession();

        }
    })
);
// Get customer's rental agreement
app.get('/api/me/rentals/:id/agreement',
    route(async (req, res) => {

        const rentalId = id.parse(req.params.id);

        const agreement = await RentalAgreement.findOne({
            rental_id: rentalId,
            customer_id: req.user.id
        }).lean();

        res.setHeader('Cache-Control', 'private, no-store');

        res.json(agreement);
    })
);


// Accept or decline rental agreement draft
app.post('/api/me/rentals/:id/agreement/respond',
    route(async (req, res) => {

        const rentalId = id.parse(req.params.id);

        const v = parse(z.object({

            status: z.enum(['accepted', 'declined']),

            acknowledged: z.boolean().optional()

        }), req.body);

        const rental = await Rental.findOne({
            id: rentalId,
            user_id: req.user.id,
            status: 'approved'
        }).lean();

        if (!rental) {
            throw fail('Approved rental application not found', 404);
        }

        if (v.status === 'accepted' && v.acknowledged !== true) {
            throw fail('Please acknowledge the rental terms');
        }

        const agreement = await RentalAgreement.findOneAndUpdate(
            {
                rental_id: rentalId,
                customer_id: req.user.id,
                status: 'draft'
            },
            {
                $set: {
                    status: v.status,
                    responded_at: new Date()
                }
            },
            {
                returnDocument: 'after'
            }
        );

        if (!agreement) {
            throw fail('Agreement unavailable or already reviewed', 409);
        }

        res.json(agreement);
    })
);

app.get('/api/me/rentals/:id/agreement/pdf',
    route(async (req, res) => {

        const rentalId = id.parse(req.params.id);

        const agreement = await RentalAgreement.findOne({

            rental_id: rentalId,

            status: 'accepted',

            $or: [
                { customer_id: req.user.id },
                { owner_id: req.user.id }
            ]

        }).lean();

        if (!agreement) {
            throw fail('Accepted rental agreement not found', 404);
        }

        const pdf = await generateRentalAgreement(agreement);

        res.setHeader(
            'Cache-Control',
            'private, no-store'
        );

        res.attachment(
            `StayPlex-Rental-Draft-${agreement.id}.pdf`
        );

        res.type('application/pdf');

        res.send(pdf);
    })
);
app.get('/api/me/roles', (req, res) => res.json(req.user.roles.map(role => ({ role }))));
app.get('/api/me/wishlist', route(async (req, res) => res.json(await Wishlist.find({ user_id: req.user.id }).select('property_id -_id').lean())));
app.post('/api/me/wishlist', route(async (req, res) => { const v = parse(z.object({ property_id: id }), req.body); await prop(v.property_id); await Wishlist.updateOne({ user_id: req.user.id, property_id: v.property_id }, { $setOnInsert: { user_id: req.user.id, property_id: v.property_id } }, { upsert: true }); res.json({ ok: true }) }));
app.delete('/api/me/wishlist/:id', route(async (req, res) => { await Wishlist.deleteOne({ user_id: req.user.id, property_id: req.params.id }); res.json({ ok: true }) }));
async function withProperty(rows) { return Promise.all(rows.map(async r => ({ ...r, properties: await Property.findOne({ id: r.property_id }).select('title city -_id').lean() }))) }
app.get('/api/me/bookings', route(async (req, res) => res.json(await withProperty(await Booking.find({ user_id: req.user.id }).sort({ created_at: -1 }).limit(100).lean()))));
app.get('/api/me/rentals', route(async (req, res) => res.json(await withProperty(await Rental.find({ user_id: req.user.id }).sort({ created_at: -1 }).limit(100).lean()))));
app.get('/api/me/tickets', route(async (req, res) => res.json(await Ticket.find({ user_id: req.user.id }).sort({ created_at: -1 }).limit(100).lean())));
app.get('/api/me/owner-application', route(async (req, res) => res.json(await OwnerApplication.findOne({ user_id: req.user.id }).lean())));
app.post('/api/me/bookings', route(async (req, res) => {

    const v = parse(quoteSchema.extend({

        _guests: int(1, 100),
        _guest_name: text(80),
        _guest_phone: phone

    }), req.body);

    const { p, q } = await makeQuote(v, req.user);

    if (!q.available || q.coupon_error ||
        v._guests > p.max_guests * v._rooms) {

        throw fail('Booking request not eligible');
    }

    const b = await Booking.create({

        user_id: req.user.id,
        property_id: p.id,
        booking_code: code('SP'),

        check_in: v._check_in,
        check_out: v._check_out,

        guests: v._guests,
        guest_name: v._guest_name,
        guest_phone: v._guest_phone,

        coupon_code: v._coupon,

        ...q,

        status: 'requested'
    });

    if (p.owner_id) {

        await notifyUser({

            user_id: p.owner_id,
            category: 'booking',

            title: 'New Booking Request',

            message: `You received a new booking request for ${p.title}.`,

            link: '/owner',

            event_key: `booking:requested:${b.id}`
        });
    }

    res.json(b);
}));
app.post('/api/me/bookings/cancel', route(async (req, res) => {

    const v = parse(z.object({
        _booking_id: id
    }), req.body);

    const b = await Booking.findOneAndUpdate(
        {
            id: v._booking_id,
            user_id: req.user.id,

            status: {
                $in: ['requested', 'confirmed']
            },

            check_in: {
                $gt: today()
            },

            payment_locked: {
                $ne: true
            }
        },
        {
            status: 'cancelled'
        },
        {
            new: true
        }
    );

    if (!b) {

        const booking = await Booking.findOne({
            id: v._booking_id,
            user_id: req.user.id
        });

        if (booking?.payment_locked) {
            throw fail(
                'Payment process started. Contact support for cancellation or refund.',
                409
            );
        }

        throw fail('Booking cannot be cancelled', 404);
    }

    res.json(b);
}));
app.post('/api/me/rentals', route(async (req, res) => {

    const v = parse(z.object({

        property_id: id,
        applicant_name: text(80),
        applicant_phone: phone,

        move_in: date,
        duration_months: int(1, 36),
        occupants: int(1, 10),

        occupation: z.string().max(80),
        message: z.string().max(1000),
        visit_date: date.optional()

    }), req.body);

    const p = await prop(v.property_id);

    if (
        p.stay_type !== 'long' ||
        v.move_in < today() ||
        v.occupants > p.max_guests ||
        (v.visit_date && v.visit_date < today())
    ) {
        throw fail('Invalid rental request');
    }

    const r = await Rental.create({

        ...v,

        user_id: req.user.id,
        application_code: code('RNT'),

        monthly_rent: p.price,
        security_deposit: p.security_deposit,
        maintenance: p.maintenance,

        status: 'pending'
    });

    if (p.owner_id) {

        await notifyUser({

            user_id: p.owner_id,
            category: 'rental',

            title: 'New Rental Application',

            message: `You received a rental application for ${p.title}.`,

            link: '/owner',

            event_key: `rental:requested:${r.id}`
        });
    }

    res.json(r);
}));
app.post('/api/me/rentals/withdraw', route(async (req, res) => { const v = parse(z.object({ _application_id: id }), req.body); const r = await Rental.findOneAndUpdate({ id: v._application_id, user_id: req.user.id, status: 'pending' }, { status: 'withdrawn' }, { new: true }); if (!r) throw fail('Application cannot be withdrawn', 404); res.json(r) }));
app.post('/api/me/tickets', route(async (req, res) => { const v = parse(z.object({ category: text(50), priority: z.enum(['low', 'normal', 'medium', 'high', 'urgent']), subject: text(120), message: text(2000) }), req.body); res.json(await Ticket.create({ ...v, user_id: req.user.id, ticket_code: code('TKT'), status: 'open' })) }));
app.post('/api/me/owner-application', route(async (req, res) => { const v = parse(z.object({ full_name: text(80), phone, city: text(80), property_kind: text(80), ownership_details: text(2000) }), req.body); if (await OwnerApplication.exists({ user_id: req.user.id })) throw fail('Application already submitted'); res.json(await OwnerApplication.create({ ...v, user_id: req.user.id, status: 'pending' })) }));
// Admin and owner permissions are checked on the server, not just hidden in the UI.
const role = r => (req, res, next) => req.user.roles.includes(r) ? next() : next(fail('Forbidden', 403));
app.use('/api/admin', auth, role('admin'));
// Get pending payment settings
app.get('/api/admin/payment-settings',
    route(async (req, res) => {

        const settings = await PaymentSetting.find({
            status: 'pending'
        }).limit(200).lean();

        const result = await Promise.all(
            settings.map(async setting => ({
                ...setting,
                property: await Property.findOne({
                    id: setting.property_id
                }).select('title city status -_id').lean()
            }))
        );

        res.json(result);
    })
);


// Approve or reject payment settings
app.post('/api/admin/payment-settings/:id',
    route(async (req, res) => {

        const v = parse(z.object({
            status: z.enum(['approved', 'rejected']),
            admin_note: text(500),
            upi_id: text(100),
            payee_name: text(80),
            verified: z.boolean().optional()
        }), req.body);

        const setting = await PaymentSetting.findOne({
            id: id.parse(req.params.id),
            status: 'pending',
            upi_id: v.upi_id,
            payee_name: v.payee_name
        });

        if (!setting) {
            throw fail('Pending payment settings not found', 404);
        }

        if (v.status === 'approved') {

            if (v.verified !== true) {
                throw fail('Merchant verification required');
            }
            if (setting.upi_id.toLowerCase().endsWith('@invalid')) {
                throw fail('Test UPI IDs cannot be approved for real payments');
            }

            const property = await Property.findOne({
                id: setting.property_id,
                owner_id: setting.owner_id,
                status: 'approved',
                is_verified: true,
                is_demo: { $ne: true }
            });

            if (!property) {
                throw fail('Property is not eligible for payments');
            }
        }

        const updated = await PaymentSetting.findOneAndUpdate(
            {
                id: setting.id,
                status: 'pending',
                upi_id: v.upi_id,
                payee_name: v.payee_name
            },
            {
                status: v.status,
                admin_note: v.admin_note,
                reviewed_by: req.user.id,
                reviewed_at: new Date()
            },
            { new: true }
        );

        if (!updated) {
            throw fail('Payment details changed. Review again.', 409);
        }

        res.json(updated);
    })
);
// Get all coupons
app.get('/api/admin/coupons',
    route(async (req, res) => {

        const coupons = await Coupon.find()
            .select('-_id')
            .sort({ created_at: -1 })
            .limit(200)
            .lean();

        res.json(coupons);
    })
);


// Create a coupon
app.post('/api/admin/coupons',
    route(async (req, res) => {

        const v = parse(z.object({

            code: z.string()
                .trim()
                .toUpperCase()
                .regex(/^[A-Z0-9_-]{3,20}$/),

            description: text(200),

            discount_type: z.enum([
                'percent',
                'flat'
            ]),

            value: int(1, 1000000),

            min_amount: int(1, 10000000),

            max_discount: int(1, 1000000).optional(),

            first_booking_only: z.boolean()
                .default(false),

            expiry_date: z.string()
                .regex(/^\d{4}-\d{2}-\d{2}$/)

        }), req.body);

        if (
            v.discount_type === 'percent' &&
            v.value > 99
        ) {
            throw fail('Percentage discount must be between 1 and 99');
        }

        if (
            v.discount_type === 'flat' &&
            v.value >= v.min_amount
        ) {
            throw fail('Flat discount must be less than minimum booking amount');
        }

        const validationDate = new Date(
            `${v.expiry_date}T00:00:00Z`
        );

        if (
            Number.isNaN(validationDate.getTime()) ||
            validationDate.toISOString().slice(0, 10) !== v.expiry_date
        ) {
            throw fail('Invalid expiry date');
        }

        const expiresAt = new Date(
            `${v.expiry_date}T23:59:59.999+05:30`
        );

        if (expiresAt <= new Date()) {
            throw fail('Expiry date must be in the future');
        }

        if (await Coupon.exists({ code: v.code })) {
            throw fail('Coupon code already exists', 409);
        }

        const coupon = await Coupon.create({

            code: v.code,
            description: v.description,

            discount_type: v.discount_type,
            value: v.value,

            min_amount: v.min_amount,
            max_discount: v.max_discount,

            first_booking_only: v.first_booking_only,

            expires_at: expiresAt,

            active: true
        });

        res.status(201).json(coupon);
    })
);


// Activate or deactivate coupon
app.patch('/api/admin/coupons/:id',
    route(async (req, res) => {

        const couponId = id.parse(req.params.id);

        const v = parse(z.object({
            active: z.boolean()
        }), req.body);

        const coupon = await Coupon.findOneAndUpdate(

            {
                id: couponId,

                ...(v.active
                    ? { expires_at: { $gt: new Date() } }
                    : {})
            },

            {
                $set: {
                    active: v.active
                }
            },

            {
                returnDocument: 'after'
            }
        );

        if (!coupon) {
            throw fail('Coupon not found or expired', 404);
        }

        res.json(coupon);
    })
);
app.get('/api/admin/users',
    route(async (req, res) => {

        const v = parse(z.object({

            search: z.string()
                .trim()
                .max(80)
                .default(''),

            role: z.enum([
                'all',
                'customer',
                'owner',
                'admin'
            ]).default('all'),

            page: z.coerce.number()
                .int()
                .min(1)
                .max(10000)
                .default(1)

        }), req.query);

        const filter = {};

        if (v.role !== 'all') {
            filter.roles = v.role;
        }

        if (v.search) {

            const escaped = v.search.replace(
                /[.*+?^${}()|[\]\\]/g,
                '\\$&'
            );

            filter.$or = [
                {
                    name: {
                        $regex: escaped,
                        $options: 'i'
                    }
                },
                {
                    email: {
                        $regex: escaped,
                        $options: 'i'
                    }
                }
            ];
        }

        const pageSize = 20;

        const [total, users] = await Promise.all([

            User.countDocuments(filter),

            User.find(filter)
                .select('id name email roles created_at -_id')
                .sort({ created_at: -1, id: 1 })
                .skip((v.page - 1) * pageSize)
                .limit(pageSize)
                .lean()
        ]);

        res.json({
            users,
            total,
            page: v.page,
            totalPages: Math.max(
                1,
                Math.ceil(total / pageSize)
            )
        });
    })
);

app.get('/api/admin/overview',
    route(async (req, res) => {

        const [
            users,
            owners,
            properties,
            approvedProperties,
            pendingProperties,
            bookings,
            confirmedBookings,
            pendingBookings,
            rentals,
            acceptedAgreements,
            pendingRefunds,
            openTickets,
            bookingPayments,
            rentPayments
        ] = await Promise.all([

            User.countDocuments(),

            User.countDocuments({
                roles: 'owner'
            }),

            Property.countDocuments(),

            Property.countDocuments({
                status: 'approved'
            }),

            Property.countDocuments({
                status: 'pending'
            }),

            Booking.countDocuments(),

            Booking.countDocuments({
                status: 'confirmed'
            }),

            Booking.countDocuments({
                status: 'requested'
            }),

            Rental.countDocuments(),

            RentalAgreement.countDocuments({
                status: 'accepted'
            }),

            CancellationRequest.countDocuments({
                status: 'refund_pending'
            }),

            Ticket.countDocuments({
                status: 'open'
            }),

            Payment.aggregate([
                {
                    $match: {
                        status: 'paid'
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: {
                            $sum: '$amount_paise'
                        }
                    }
                }
            ]),

            RentPayment.aggregate([
                {
                    $match: {
                        status: 'paid'
                    }
                },
                {
                    $group: {
                        _id: null,
                        total: {
                            $sum: '$amount_paise'
                        }
                    }
                }
            ])
        ]);

        res.json({
            users,
            owners,
            properties,
            approvedProperties,
            pendingProperties,
            bookings,
            confirmedBookings,
            pendingBookings,
            rentals,
            acceptedAgreements,
            pendingRefunds,
            openTickets,

            bookingPaymentPaise:
                bookingPayments[0]?.total || 0,

            rentPaymentPaise:
                rentPayments[0]?.total || 0
        });
    })
);
app.get('/api/admin/applications', route(async (req, res) => res.json(await OwnerApplication.find().sort({ created_at: -1 }).limit(200).lean())));
app.post('/api/admin/applications/:id', route(async (req, res) => {
    const v = parse(z.object({ status: z.enum(['approved', 'rejected']), admin_note: z.string().max(500).optional() }), req.body);
    const a = await OwnerApplication.findOneAndUpdate({ id: req.params.id, status: 'pending' }, v, { new: true });
    if (!a) throw fail('Pending application not found', 404); if (v.status === 'approved') await User.updateOne({ id: a.user_id }, { $addToSet: { roles: 'owner' } }); res.json(a);
}));
app.get('/api/admin/properties', route(async (req, res) => res.json(await Property.find({ status: 'pending' }).limit(200).lean())));
app.post('/api/admin/properties/:id', route(async (req, res) => {
    const v = parse(z.object({ status: z.enum(['approved', 'rejected']) }), req.body);
    const p = await Property.findOneAndUpdate({ id: req.params.id, status: 'pending' }, { status: v.status, is_verified: v.status === 'approved' }, { new: true }); if (!p) throw fail('Pending property not found', 404); res.json(p);
}));
app.get('/api/admin/tickets', route(async (req, res) => res.json(await Ticket.find().sort({ created_at: -1 }).limit(200).lean())));
app.post('/api/admin/tickets/:id', route(async (req, res) => {
    const v = parse(z.object({ status: z.enum(['open', 'resolved']), admin_reply: text(2000) }), req.body);
    const t = await Ticket.findOneAndUpdate({ id: req.params.id }, v, { new: true }); if (!t) throw fail('Ticket not found', 404); res.json(t);
}));
app.use('/api/owner', auth, role('owner'));
// Get owner cancellation requests
app.get('/api/owner/cancellations', route(async (req, res) => {

    const requests = await CancellationRequest.find({
        owner_id: req.user.id
    })
        .sort({ created_at: -1 })
        .limit(100)
        .lean();

    const result = await Promise.all(
        requests.map(async request => ({
            ...request,

            booking: await Booking.findOne({
                id: request.booking_id
            }).select('booking_code guest_name -_id').lean(),

            payment: await Payment.findOne({
                id: request.payment_id
            }).select('method status amount_paise -_id').lean()
        }))
    );

    res.json(result);
}));


// Approve or reject cancellation
app.post('/api/owner/cancellations/:id',
    route(async (req, res) => {

        const requestId = id.parse(req.params.id);

        const v = parse(z.object({
            status: z.enum(['approved', 'rejected']),
            note: text(500),
            settlement_checked: z.boolean().optional()
        }), req.body);

        const session = await mongoose.startSession();

        let result;

        try {

            await session.withTransaction(async () => {

                const request = await CancellationRequest.findOne({
                    id: requestId,
                    owner_id: req.user.id,
                    status: 'pending'
                }).session(session);

                if (!request) {
                    throw fail('Pending cancellation not found', 404);
                }

                const update = {
                    owner_note: v.note,
                    reviewed_by: req.user.id,
                    reviewed_at: new Date()
                };

                if (v.status === 'rejected') {

                    update.status = 'rejected';

                } else {

                    if (v.settlement_checked !== true) {
                        throw fail('Verify actual payment and cancellation terms first');
                    }

                    const payment = await Payment.findOne({
                        id: request.payment_id,
                        booking_id: request.booking_id,
                        owner_id: req.user.id
                    }).session(session);

                    if (!payment) {
                        throw fail('Payment record not found', 404);
                    }

                    if (payment.status === 'submitted') {
                        throw fail('Verify submitted payment before cancellation', 409);
                    }

                    if (!['paid', 'awaiting_payment', 'rejected'].includes(payment.status)) {
                        throw fail('Payment cannot be cancelled', 409);
                    }

                    const paid = payment.status === 'paid';

                    await Payment.updateOne(
                        {
                            id: payment.id,
                            status: payment.status
                        },
                        {
                            $set: {
                                status: paid ? 'refund_pending' : 'cancelled'
                            }
                        },
                        { session }
                    );

                    const booking = await Booking.updateOne(
                        {
                            id: request.booking_id,
                            user_id: request.user_id,
                            status: 'confirmed',
                            payment_locked: true
                        },
                        {
                            $set: {
                                status: 'cancelled'
                            }
                        },
                        { session }
                    );

                    if (!booking.modifiedCount) {
                        throw fail('Booking cannot be cancelled', 409);
                    }

                    update.status = paid
                        ? 'refund_pending'
                        : 'cancelled';

                    update.refund_amount_paise = paid
                        ? payment.amount_paise
                        : 0;
                }

                result = await CancellationRequest.findOneAndUpdate(
                    {
                        id: request.id,
                        status: 'pending',
                        owner_id: req.user.id
                    },
                    {
                        $set: update
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!result) {
                    throw fail('Cancellation already reviewed', 409);
                }

            });

            // Send cancellation status notification
            try {

                const customer = await User.findOne({
                    id: result.user_id
                }).select('email name').lean();

                const booking = await Booking.findOne({
                    id: result.booking_id
                }).select('booking_code').lean();

                if (customer) {

                    const subject = result.status === 'rejected'
                        ? 'Cancellation Request Rejected'
                        : 'Cancellation Approved';

                    const message = [
                        `Hello ${customer.name},`,
                        '',
                        `Booking ID: ${booking?.booking_code || result.booking_id}`,
                        `Cancellation Status: ${result.status.replaceAll('_', ' ')}`,
                        `Refund Amount: INR ${(result.refund_amount_paise / 100).toFixed(2)}`,
                        '',
                        `Owner Note: ${result.owner_note || 'No additional note'}`,
                        '',
                        result.status === 'refund_pending'
                            ? 'Your refund is pending. The property owner will process it.'
                            : 'Visit your StayPlex dashboard for further details.'
                    ].join('\n');

                    await sendStatusEmail(
                        customer.email,
                        subject,
                        message
                    );
                }

            } catch {

                console.error('Cancellation notification failed');

            }

            res.json(result);

        } finally {
            await session.endSession();
        }
    })
);
app.post('/api/owner/cancellations/:id/refund',
    route(async (req, res) => {

        const requestId = id.parse(req.params.id);

        const v = parse(z.object({
            refund_reference: z.string().trim()
                .min(6)
                .max(100)
                .regex(/^[a-zA-Z0-9-]+$/),

            refunded_paise: z.number().int().positive(),

            verified: z.literal(true)

        }), req.body);

        const reference = v.refund_reference.toUpperCase();

        const session = await mongoose.startSession();

        let result;

        try {

            await session.withTransaction(async () => {

                const request = await CancellationRequest.findOne({
                    id: requestId,
                    owner_id: req.user.id,
                    status: 'refund_pending'
                }).session(session);

                if (!request) {
                    throw fail('Pending refund not found', 404);
                }

                const payment = await Payment.findOne({
                    id: request.payment_id,
                    booking_id: request.booking_id,
                    owner_id: req.user.id,
                    status: 'refund_pending'
                }).session(session);

                if (!payment) {
                    throw fail('Payment record not found', 404);
                }

                if (
                    v.refunded_paise !== request.refund_amount_paise ||
                    v.refunded_paise !== payment.amount_paise
                ) {
                    throw fail('Refund amount does not match');
                }

                if (reference === payment.utr) {
                    throw fail('Enter the refund reference, not the original payment reference');
                }

                if (
                    payment.method === 'upi' &&
                    !/^\d{12}$/.test(reference)
                ) {
                    throw fail('Enter a valid 12-digit refund reference');
                }

                const refundedAt = new Date();

                const updated = await Payment.updateOne(
                    {
                        id: payment.id,
                        status: 'refund_pending'
                    },
                    {
                        $set: {
                            status: 'refunded',
                            refund_reference: reference,
                            refunded_at: refundedAt
                        }
                    },
                    { session }
                );

                if (!updated.modifiedCount) {
                    throw fail('Refund already processed', 409);
                }

                result = await CancellationRequest.findOneAndUpdate(
                    {
                        id: request.id,
                        status: 'refund_pending'
                    },
                    {
                        $set: {
                            status: 'refunded',
                            refund_reference: reference,
                            refunded_at: refundedAt
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!result) {
                    throw fail('Refund request already processed', 409);
                }

            });

            // Send refund completion notification
            try {

                const customer = await User.findOne({
                    id: result.user_id
                }).select('email name').lean();

                const booking = await Booking.findOne({
                    id: result.booking_id
                }).select('booking_code').lean();

                if (customer) {

                    const message = [
                        `Hello ${customer.name},`,
                        '',
                        'Your property owner has recorded your refund as completed.',
                        '',
                        `Booking ID: ${booking?.booking_code || result.booking_id}`,
                        `Refund Amount: INR ${(result.refund_amount_paise / 100).toFixed(2)}`,
                        `Refund Reference: ${result.refund_reference}`,
                        'Refund Status: COMPLETED',
                        '',
                        'Please check your receiving account. If you have not received the refund, contact StayPlex support.'
                    ].join('\n');

                    await sendStatusEmail(
                        customer.email,
                        'Refund Completed',
                        message
                    );
                }

            } catch {

                console.error('Refund notification failed');

            }

            res.json(result);

        } finally {
            await session.endSession();
        }
    })
);

// Get owner payment records
app.get('/api/owner/payments', route(async (req, res) => {

    const payments = await Payment.find({
        owner_id: req.user.id
    })
        .sort({ created_at: -1 })
        .limit(100)
        .lean();

    const result = await Promise.all(
        payments.map(async payment => ({

            ...payment,

            property: await Property.findOne({
                id: payment.property_id
            }).select('title city -_id').lean(),

            booking: await Booking.findOne({
                id: payment.booking_id
            }).select('booking_code guest_name -_id').lean()

        }))
    );

    res.json(result);
}));


// Verify or reject a payment
app.post('/api/owner/payments/:id/verify',
    route(async (req, res) => {

        const v = parse(z.object({
            status: z.enum(['paid', 'rejected']),
            note: text(500),
            verified: z.boolean().optional(),
            received_paise: z.number().int().positive().optional()
        }), req.body);

        const payment = await Payment.findOne({
            id: id.parse(req.params.id),
            owner_id: req.user.id
        });

        if (!payment) {
            throw fail('Payment not found', 404);
        }

        const property = await Property.findOne({
            id: payment.property_id,
            owner_id: req.user.id
        });

        if (!property) {
            throw fail('Property ownership could not be verified', 403);
        }

        const booking = await Booking.findOne({
            id: payment.booking_id,
            status: 'confirmed',
            payment_locked: true
        });

        if (!booking) {
            throw fail('Booking is not eligible', 409);
        }

        const expectedStatus = payment.method === 'upi'
            ? 'submitted'
            : 'awaiting_payment';

        if (payment.status !== expectedStatus) {
            throw fail('Payment cannot be reviewed', 409);
        }

        const update = {
            status: v.status,
            verified_by: req.user.id,
            verification_note: v.note
        };

        if (v.status === 'paid') {

            if (v.verified !== true) {
                throw fail('Actual payment verification required');
            }

            if (v.received_paise !== payment.amount_paise) {
                throw fail('Received amount does not match booking amount');
            }

            update.paid_at = new Date();
            update.receipt_code = 'PAY-' + payment.id;

        } else if (payment.method !== 'upi') {
            throw fail('Offline payment cannot be rejected here');
        }

        const updated = await Payment.findOneAndUpdate(
            {
                id: payment.id,
                owner_id: req.user.id,
                status: expectedStatus
            },
            {
                $set: update
            },
            {
                new: true
            }
        );

        if (!updated) {
            throw fail('Payment status has already changed', 409);
        }

        // Send payment status notification
        try {

            const customer = await User.findOne({
                id: updated.user_id
            }).select('email name').lean();

            if (customer) {

                const paid = updated.status === 'paid';

                const subject = paid
                    ? 'Payment Verified Successfully'
                    : 'Payment Verification Rejected';

                const message = [
                    `Hello ${customer.name},`,
                    '',
                    `Property: ${property.title}`,
                    `Booking ID: ${booking.booking_code}`,
                    `Amount: INR ${(updated.amount_paise / 100).toFixed(2)}`,
                    `Payment Status: ${updated.status.toUpperCase()}`,
                    '',
                    paid
                        ? 'Your payment has been verified by the property owner. You can download your PDF payment receipt from your dashboard.'
                        : 'Your payment could not be verified. Please contact support before making another payment.'
                ].join('\n');

                await sendStatusEmail(
                    customer.email,
                    subject,
                    message
                );
            }

        } catch {

            console.error('Payment notification failed');

        }

        res.json(updated);
    })
);
// Get property payment settings
app.get('/api/owner/properties/:id/payment-settings',
    route(async (req, res) => {

        const propertyId = id.parse(req.params.id);

        const property = await Property.findOne({
            id: propertyId,
            owner_id: req.user.id
        });

        if (!property) {
            throw fail('Property not found', 404);
        }

        const settings = await PaymentSetting.findOne({
            property_id: propertyId,
            owner_id: req.user.id
        }).lean();

        res.json(settings);
    })
);


// Save property payment settings
app.put('/api/owner/properties/:id/payment-settings',
    route(async (req, res) => {

        const propertyId = id.parse(req.params.id);

        const v = parse(z.object({

            upi_id: z.string().trim().max(100)
                .regex(
                    /^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/,
                    'Enter a valid UPI ID'
                ),

            payee_name: text(80)

        }), req.body);

        const property = await Property.findOne({
            id: propertyId,
            owner_id: req.user.id,
            status: 'approved'
        });

        if (!property) {
            throw fail('Approved property not found', 404);
        }

        const activePayment = await Payment.exists({
            property_id: propertyId,
            method: 'upi',
            status: {
                $in: [
                    'awaiting_payment',
                    'submitted',
                    'refund_pending'
                ]
            }
        });

        if (activePayment) {
            throw fail(
                'Resolve existing UPI payments before updating payment settings.',
                409
            );
        }

        const settings = await PaymentSetting.findOneAndUpdate(
            {
                property_id: propertyId,
                owner_id: req.user.id
            },
            {
                $set: {
                    upi_id: v.upi_id,
                    payee_name: v.payee_name,
                    status: 'pending'
                },
                $unset: {
                    admin_note: '',
                    reviewed_by: '',
                    reviewed_at: ''
                }
            },
            {
                upsert: true,
                new: true,
                runValidators: true
            }
        );

        res.json(settings);
    })
);

async function buildTenantLedger(agreements) {

    const payments = await RentPayment.find({
        agreement_id: {
            $in: agreements.map(a => a.id)
        },
        status: 'paid'
    }).lean();

    const requests = await RentPaymentRequest.find({
        agreement_id: {
            $in: agreements.map(a => a.id)
        }
    }).lean();

    return agreements.map(a => {

        const schedule = buildRentSchedule(
            a.move_in,
            a.duration_months,
            a.monthly_rent,
            a.maintenance ?? 0
        );

        const start = new Date(
            `${a.move_in}T00:00:00Z`
        );

        const year = start.getUTCFullYear();
        const month =
            start.getUTCMonth() + a.duration_months;

        const lastDay = new Date(
            Date.UTC(year, month + 1, 0)
        ).getUTCDate();

        const endDate = new Date(
            Date.UTC(
                year,
                month,
                Math.min(start.getUTCDate(), lastDay)
            )
        ).toISOString().slice(0, 10);

        const currentDate = today();

        return {
            id: a.id,
            agreement_code: a.agreement_code,
            property_title: a.property_title,
            tenant_name: a.tenant_name,

            move_in: a.move_in,
            end_date: endDate,
            duration_months: a.duration_months,

            monthly_rent: a.monthly_rent,
            maintenance: a.maintenance ?? 0,

            tenancy_status:
                currentDate < a.move_in
                    ? 'upcoming'
                    : currentDate >= endDate
                        ? 'ended'
                        : 'active',

            schedule: schedule.map(period => {

                const payment = payments.find(p =>
                    p.agreement_id === a.id &&
                    p.period_index === period.period_index &&
                    p.owner_id === a.owner_id &&
                    p.user_id === a.customer_id
                );

                const onlineRequest = requests.find(r =>
                    r.agreement_id === a.id &&
                    r.period_index === period.period_index &&
                    r.owner_id === a.owner_id &&
                    r.user_id === a.customer_id
                );

                return {
                    ...period,

                    status: payment
                        ? 'paid'
                        : period.due_date < currentDate
                            ? 'overdue'
                            : period.due_date === currentDate
                                ? 'due'
                                : 'upcoming',

                    receipt_code:
                        payment?.receipt_code || null,

                    paid_at:
                        payment?.paid_at || null,
                    method:
                        payment?.method || null,

                    online_payment: onlineRequest
                        ? {
                            id: onlineRequest.id,
                            status: onlineRequest.status,
                            amount_paise: onlineRequest.amount_paise,
                            recipient_upi: onlineRequest.recipient_upi,
                            recipient_name: onlineRequest.recipient_name,
                            utr: onlineRequest.utr || null,
                            submitted_at: onlineRequest.submitted_at || null,
                            verification_note:
                                onlineRequest.verification_note || null
                        }
                        : null
                };
            })
        };
    });
}

async function notifyRentPayment(payment) {

        await notifyUser({

        user_id: payment.user_id,
        category: 'payment',

        title: 'Rent Payment Verified',

        message: `Your rent payment of ₹${(payment.amount_paise / 100).toFixed(2)} has been verified.`,

        link: '/dashboard?tab=rentals',

        event_key: `rent:paid:${payment.id}`
    });

    try {

        const customer = await User.findOne({
            id: payment.user_id
        }).select('name email').lean();

        if (!customer) return;

        const subject = 'Rent Payment Verified Successfully';

        const message = [
            `Hello ${customer.name},`,

            '',

            'Your monthly rent payment has been verified by the property owner.',

            '',

            `Month: ${payment.period_index + 1}`,

            `Due Date: ${payment.due_date}`,

            `Amount: INR ${(payment.amount_paise / 100).toFixed(2)}`,

            `Payment Method: ${payment.method.toUpperCase()}`,

            `Receipt ID: ${payment.receipt_code}`,

            '',

            'You can download your rent payment receipt from My Rentals in your StayPlex dashboard.'

        ].join('\n');

        await sendStatusEmail(
            customer.email,
            subject,
            message
        );

    } catch {

        console.error('Rent payment notification failed');

    }
}

async function reserveUpiReference(
    utr,
    source,
    sourceId,
    session
) {

    if (!session?.inTransaction()) {
        throw new Error(
            'UPI reference reservation requires a transaction'
        );
    }

    const existing = await UpiReference.findOne({
        utr
    }).session(session).lean();

    if (existing) {

        if (
            existing.source === source &&
            existing.source_id === sourceId
        ) {
            return existing;
        }

        throw fail(
            'UPI transaction reference already used',
            409
        );
    }

    try {

        const [reference] = await UpiReference.create([{

            utr,

            source,

            source_id: sourceId

        }], { session });

        return reference;

    } catch (error) {

        if (error.code === 11000) {
            throw fail(
                'UPI transaction reference already used',
                409
            );
        }

        throw error;
    }
}

async function lockRentAgreement(filter, session) {

    const agreement =
        await RentalAgreement.findOneAndUpdate(
            filter,
            {
                $inc: {
                    rent_payment_revision: 1
                }
            },
            {
                session,
                returnDocument: 'after'
            }
        ).lean();

    if (!agreement) {
        throw fail('Accepted rental agreement not found', 404);
    }

    return agreement;
}
// Generate monthly rent UPI payment QR
app.post('/api/me/tenancies/:id/payments/:period/upi',
    route(async (req, res) => {

        const agreementId = id.parse(req.params.id);

        const periodIndex = int(0, 35).parse(
            Number(req.params.period)
        );

        const session = await mongoose.startSession();

        let result;

        try {

            await session.withTransaction(async () => {

                const agreement = await lockRentAgreement(
                    {
                        id: agreementId,
                        customer_id: req.user.id,
                        status: 'accepted'
                    },
                    session
                );

                const schedule = buildRentSchedule(
                    agreement.move_in,
                    agreement.duration_months,
                    agreement.monthly_rent,
                    agreement.maintenance ?? 0
                );

                const period = schedule.find(
                    p => p.period_index === periodIndex
                );

                if (!period) {
                    throw fail('Invalid rent period', 400);
                }

                const paid = await RentPayment.exists({
                    agreement_id: agreement.id,
                    period_index: periodIndex
                }).session(session);

                if (paid) {
                    throw fail(
                        'Rent already paid for this month', 409
                    );
                }

                const property = await Property.findOne({
                    id: agreement.property_id,
                    owner_id: agreement.owner_id,
                    stay_type: 'long',
                    status: 'approved',
                    is_verified: true
                }).session(session).lean();

                if (!property || property.is_demo) {
                    throw fail(
                        'Online rent payment unavailable', 409
                    );
                }

                const settings = await PaymentSetting.findOne({
                    property_id: property.id,
                    owner_id: agreement.owner_id,
                    status: 'approved'
                }).session(session).lean();

                if (
                    !settings ||
                    !settings.upi_id ||
                    settings.upi_id.toLowerCase().endsWith('@invalid')
                ) {
                    throw fail(
                        'Approved UPI settings not available', 409
                    );
                }

                const request =
                    await RentPaymentRequest.findOneAndUpdate(
                        {
                            agreement_id: agreement.id,
                            period_index: periodIndex
                        },
                        {
                            $setOnInsert: {
                                agreement_id: agreement.id,
                                rental_id: agreement.rental_id,
                                property_id: property.id,
                                owner_id: agreement.owner_id,
                                user_id: agreement.customer_id,

                                period_index: periodIndex,
                                due_date: period.due_date,

                                amount_paise: period.amount_paise,

                                payment_setting_id: settings.id,
                                recipient_upi: settings.upi_id,
                                recipient_name: settings.payee_name,

                                status: 'awaiting_payment'
                            }
                        },
                        {
                            upsert: true,
                            returnDocument: 'after',
                            setDefaultsOnInsert: true,
                            runValidators: true,
                            session
                        }
                    );

                if (
                    request.user_id !== req.user.id ||
                    request.owner_id !== agreement.owner_id ||
                    request.property_id !== property.id ||
                    request.rental_id !== agreement.rental_id ||
                    request.amount_paise !== period.amount_paise ||
                    request.due_date !== period.due_date
                ) {
                    throw fail('Payment details mismatch', 409);
                }

                if (request.status !== 'awaiting_payment') {
                    throw fail(
                        'Payment request already processed or submitted',
                        409
                    );
                }

                if (
                    request.payment_setting_id !== settings.id ||
                    request.recipient_upi !== settings.upi_id ||
                    request.recipient_name !== settings.payee_name
                ) {
                    throw fail(
                        'Payment settings changed. Contact support before paying.',
                        409
                    );
                }

                const params = new URLSearchParams({
                    pa: request.recipient_upi,
                    pn: request.recipient_name,
                    am: (request.amount_paise / 100).toFixed(2),
                    cu: 'INR',
                    tn: `StayPlex Rent ${agreement.agreement_code} Month ${periodIndex + 1}`
                });

                result = {
                    id: request.id,
                    agreement_id: agreement.id,
                    period_index: periodIndex,
                    amount_paise: request.amount_paise,
                    recipient_upi: request.recipient_upi,
                    recipient_name: request.recipient_name,
                    status: request.status,
                    upiUrl: `upi://pay?${params.toString()}`
                };

            });

        } finally {

            await session.endSession();

        }

        result.qr = await QRCode.toDataURL(
            result.upiUrl,
            {
                width: 320,
                margin: 2
            }
        );

        res.setHeader('Cache-Control', 'private, no-store');

        res.json(result);
    })
);

// Submit monthly rent UPI transaction reference
app.post('/api/me/tenancies/:id/payments/:period/submit',
    route(async (req, res) => {

        const agreementId = id.parse(req.params.id);

        const periodIndex = int(0, 35).parse(
            Number(req.params.period)
        );

        const v = parse(z.object({
            utr: z.string()
                .trim()
                .regex(
                    /^\d{12}$/,
                    'Enter a valid 12-digit UPI reference'
                )
        }), req.body);

        const session = await mongoose.startSession();

        let result;

        try {

            await session.withTransaction(async () => {

                const agreement = await lockRentAgreement(
                    {
                        id: agreementId,
                        customer_id: req.user.id,
                        status: 'accepted'
                    },
                    session
                );

                const schedule = buildRentSchedule(
                    agreement.move_in,
                    agreement.duration_months,
                    agreement.monthly_rent,
                    agreement.maintenance ?? 0
                );

                const period = schedule.find(
                    p => p.period_index === periodIndex
                );

                if (!period) {
                    throw fail('Invalid rent period', 400);
                }

                const paid = await RentPayment.exists({
                    agreement_id: agreement.id,
                    period_index: periodIndex
                }).session(session);

                if (paid) {
                    throw fail(
                        'Rent already paid for this month', 409
                    );
                }

                const bookingReference = await Payment.exists({
                    utr: v.utr
                }).session(session);

                const rentReference = await RentPayment.exists({
                    method: 'upi',
                    payment_reference: v.utr
                }).session(session);

                if (bookingReference || rentReference) {
                    throw fail(
                        'Transaction reference already used', 409
                    );
                }

                const request =
                    await RentPaymentRequest.findOneAndUpdate(
                        {
                            agreement_id: agreement.id,
                            rental_id: agreement.rental_id,
                            property_id: agreement.property_id,
                            period_index: periodIndex,
                            amount_paise: period.amount_paise,
                            due_date: period.due_date,
                            user_id: req.user.id,
                            owner_id: agreement.owner_id,
                            status: 'awaiting_payment'
                        },
                        {
                            $set: {
                                utr: v.utr,
                                status: 'submitted',
                                submitted_at: new Date()
                            }
                        },
                        {
                            returnDocument: 'after',
                            runValidators: true,
                            session
                        }
                    );

                await reserveUpiReference(
                    v.utr,
                    'rent_online',
                    request.id,
                    session
                );

                result = {
                    id: request.id,
                    status: request.status,
                    message: 'Rent payment reference submitted for owner verification'
                };

            });

        } finally {

            await session.endSession();

        }

        res.json(result);
    })
);
app.post('/api/owner/tenants/:id/payments/:period/verify',
    route(async (req, res) => {

        const agreementId = id.parse(req.params.id);

        const periodIndex = int(0, 35).parse(
            Number(req.params.period)
        );

        const v = parse(z.object({

            amount_paise: int(1, 2000000000),

            verification_note: text(500),

            verified: z.literal(true)

        }), req.body);

        const session = await mongoose.startSession();

        let recordedPayment;

        try {

            await session.withTransaction(async () => {

                const agreement = await lockRentAgreement(
                    {
                        id: agreementId,
                        owner_id: req.user.id,
                        status: 'accepted'
                    },
                    session
                );

                const request =
                    await RentPaymentRequest.findOne({
                        agreement_id: agreement.id,
                        period_index: periodIndex,
                        owner_id: req.user.id,
                        user_id: agreement.customer_id,
                        status: 'submitted'
                    }).session(session).lean();

                if (!request) {
                    throw fail(
                        'Submitted rent payment not found',
                        404
                    );
                }

                const schedule = buildRentSchedule(
                    agreement.move_in,
                    agreement.duration_months,
                    agreement.monthly_rent,
                    agreement.maintenance ?? 0
                );

                const period = schedule.find(
                    p => p.period_index === periodIndex
                );

                if (
                    !period ||
                    period.amount_paise !== request.amount_paise ||
                    v.amount_paise !== period.amount_paise ||
                    request.property_id !== agreement.property_id ||
                    request.due_date !== period.due_date
                ) {
                    throw fail(
                        'Received amount or rent details do not match',
                        400
                    );
                }

                if (!/^\d{12}$/.test(request.utr || '')) {
                    throw fail('Invalid payment reference', 400);
                }

                const existing = await RentPayment.exists({
                    agreement_id: agreement.id,
                    period_index: periodIndex
                }).session(session);

                if (existing) {
                    throw fail(
                        'Rent already recorded for this month',
                        409
                    );
                }

                const duplicateBooking = await Payment.exists({
                    utr: request.utr
                }).session(session);

                const duplicateRent = await RentPayment.exists({
                    method: 'upi',
                    payment_reference: request.utr
                }).session(session);

                if (duplicateBooking || duplicateRent) {
                    throw fail(
                        'Transaction reference already used',
                        409
                    );
                }

                await reserveUpiReference(
                    request.utr,
                    'rent_online',
                    request.id,
                    session
                );

                const [payment] = await RentPayment.create([{

                    agreement_id: agreement.id,
                    rental_id: agreement.rental_id,
                    property_id: agreement.property_id,

                    owner_id: req.user.id,
                    user_id: agreement.customer_id,

                    period_index: periodIndex,
                    due_date: period.due_date,
                    amount_paise: period.amount_paise,

                    method: 'upi',

                    payment_reference: request.utr,

                    verification_note: v.verification_note,

                    receipt_code: code('RENT'),

                    status: 'paid',

                    paid_at: new Date(),

                    verified_by: req.user.id

                }], { session });

                const updated =
                    await RentPaymentRequest.findOneAndUpdate(
                        {
                            id: request.id,
                            status: 'submitted'
                        },
                        {
                            $set: {
                                status: 'verified',
                                verified_at: new Date(),
                                verified_by: req.user.id,
                                verification_note: v.verification_note,
                                rent_payment_id: payment.id
                            }
                        },
                        {
                            returnDocument: 'after',
                            runValidators: true,
                            session
                        }
                    );

                if (!updated) {
                    throw fail(
                        'Payment request already processed',
                        409
                    );
                }

                recordedPayment = payment;

            });

        } finally {

            await session.endSession();

        }

        await notifyRentPayment(recordedPayment);

        res.status(201).json(recordedPayment);
    })
);

app.post('/api/owner/tenants/:id/payments',
    route(async (req, res) => {

        const agreementId = id.parse(req.params.id);

        const v = parse(z.object({

            period_index: int(0, 35),

            amount_paise: int(1, 2000000000),

            method: z.enum([
                'upi',
                'cash',
                'bank_transfer'
            ]),

            payment_reference: z.string()
                .trim()
                .max(100)
                .optional(),

            verification_note: text(500),

            verified: z.literal(true)

        }), req.body);

        const session = await mongoose.startSession();

        let recordedPayment;

        try {

            await session.withTransaction(async () => {

                const agreement = await lockRentAgreement(
                    {
                        id: agreementId,
                        owner_id: req.user.id,
                        status: 'accepted'
                    },
                    session
                );

                const schedule = buildRentSchedule(
                    agreement.move_in,
                    agreement.duration_months,
                    agreement.monthly_rent,
                    agreement.maintenance ?? 0
                );

                const period = schedule.find(
                    p => p.period_index === v.period_index
                );

                if (!period) {
                    throw fail('Invalid rent period');
                }

                if (v.amount_paise !== period.amount_paise) {
                    throw fail(
                        'Received amount must match rent due'
                    );
                }

                if (
                    v.method === 'upi' &&
                    !/^\d{12}$/.test(v.payment_reference || '')
                ) {
                    throw fail(
                        'Enter a valid 12-digit UPI reference'
                    );
                }

                if (
                    v.method === 'bank_transfer' &&
                    !v.payment_reference
                ) {
                    throw fail(
                        'Bank transaction reference is required'
                    );
                }

                const onlineRequest =
                    await RentPaymentRequest.findOne({
                        agreement_id: agreementId,
                        period_index: v.period_index
                    }).session(session).lean();

                if (
                    onlineRequest &&
                    onlineRequest.status !== 'cancelled'
                ) {
                    throw fail(
                        'Resolve the online payment request before recording manual rent',
                        409
                    );
                }

                if (v.method === 'upi') {

                    const bookingReference = await Payment.exists({
                        utr: v.payment_reference
                    }).session(session);

                    const rentReference = await RentPayment.exists({
                        method: 'upi',
                        payment_reference: v.payment_reference
                    }).session(session);

                    const pendingReference =
                        await RentPaymentRequest.exists({
                            utr: v.payment_reference
                        }).session(session);

                    if (
                        bookingReference ||
                        rentReference ||
                        pendingReference
                    ) {
                        throw fail(
                            'Transaction reference already used',
                            409
                        );
                    }
                }

                const exists = await RentPayment.exists({
                    agreement_id: agreementId,
                    period_index: v.period_index
                }).session(session);

                if (exists) {
                    throw fail(
                        'Rent already recorded for this month',
                        409
                    );
                }
                if (v.method === 'upi') {

                    await reserveUpiReference(
                        v.payment_reference,
                        'rent_manual',
                        `${agreement.id}:${period.period_index}`,
                        session
                    );
                }
                const [payment] = await RentPayment.create([{

                    agreement_id: agreement.id,
                    rental_id: agreement.rental_id,
                    property_id: agreement.property_id,

                    owner_id: req.user.id,
                    user_id: agreement.customer_id,

                    period_index: period.period_index,

                    due_date: period.due_date,

                    amount_paise: period.amount_paise,

                    method: v.method,

                    payment_reference:
                        v.payment_reference || undefined,

                    verification_note: v.verification_note,

                    receipt_code: code('RENT'),

                    status: 'paid',

                    paid_at: new Date(),

                    verified_by: req.user.id

                }], { session });

                recordedPayment = payment;

            });

        } finally {

            await session.endSession();

        }

        await notifyRentPayment(recordedPayment);
        res.status(201).json(recordedPayment);
    })
);
// Resolve an unverified online rent payment request
app.post('/api/owner/tenants/:id/payments/:period/resolve',
    route(async (req, res) => {

        const agreementId = id.parse(req.params.id);

        const periodIndex = int(0, 35).parse(
            Number(req.params.period)
        );

        const v = parse(z.object({

            status: z.enum(['rejected', 'cancelled']),

            verification_note: text(500),

            no_payment_received: z.literal(true)

        }), req.body);

        const session = await mongoose.startSession();

        let result;

        try {

            await session.withTransaction(async () => {

                const agreement = await lockRentAgreement(
                    {
                        id: agreementId,
                        owner_id: req.user.id,
                        status: 'accepted'
                    },
                    session
                );

                const paid = await RentPayment.exists({
                    agreement_id: agreement.id,
                    period_index: periodIndex
                }).session(session);

                if (paid) {
                    throw fail(
                        'Rent payment already verified', 409
                    );
                }

                const allowedStatuses =
                    v.status === 'rejected'
                        ? ['submitted']
                        : ['awaiting_payment', 'rejected'];

                const request =
                    await RentPaymentRequest.findOneAndUpdate(
                        {
                            agreement_id: agreement.id,
                            period_index: periodIndex,
                            owner_id: req.user.id,
                            user_id: agreement.customer_id,
                            status: {
                                $in: allowedStatuses
                            }
                        },
                        {
                            $set: {
                                status: v.status,
                                verification_note: v.verification_note
                            }
                        },
                        {
                            returnDocument: 'after',
                            runValidators: true,
                            session
                        }
                    );

                if (!request) {
                    throw fail(
                        'Payment request cannot be resolved',
                        409
                    );
                }

                result = {
                    id: request.id,
                    status: request.status,
                    message: 'Rent payment request updated'
                };

            });

        } finally {

            await session.endSession();

        }

        res.json(result);
    })
);
app.get('/api/owner/tenants',
    route(async (req, res) => {

        const agreements = await RentalAgreement.find({
            owner_id: req.user.id,
            status: 'accepted'
        }).sort({ created_at: -1 }).limit(200).lean();

        res.json(
            await buildTenantLedger(agreements)
        );
    })
);

app.get('/api/me/tenancies/:id/payments/:period/receipt',
    route(async (req, res) => {

        const agreementId = id.parse(req.params.id);

        const periodIndex = int(0, 35).parse(
            Number(req.params.period)
        );

        const agreement = await RentalAgreement.findOne({

            id: agreementId,

            $or: [
                { customer_id: req.user.id },
                { owner_id: req.user.id }
            ]

        }).lean();

        if (!agreement) {
            throw fail('Rental agreement not found', 404);
        }

        const payment = await RentPayment.findOne({

            agreement_id: agreement.id,
            period_index: periodIndex,

            owner_id: agreement.owner_id,
            user_id: agreement.customer_id,

            status: 'paid'

        }).lean();

        if (!payment || !payment.paid_at) {
            throw fail('Verified rent payment not found', 404);
        }

        const pdf = await generateRentReceipt(
            payment,
            agreement
        );

        res.setHeader(
            'Cache-Control',
            'private, no-store'
        );

        res.attachment(
            `StayPlex-Rent-Receipt-${payment.id}.pdf`
        );

        res.type('application/pdf');

        res.send(pdf);
    })
);

// Customer Rental Management
app.get('/api/me/tenancies',
    route(async (req, res) => {

        const agreements = await RentalAgreement.find({
            customer_id: req.user.id,
            status: 'accepted'
        }).sort({ created_at: -1 }).limit(200).lean();

        res.json(
            await buildTenantLedger(agreements)
        );
    })
);
app.get('/api/owner/properties', route(async (req, res) => res.json(await Property.find({ owner_id: req.user.id }).lean())));
app.post(
    '/api/owner/properties',
    upload.array('images', 6),
    route(async (req, res) => {

        const numericFields = [
            'price', 'security_deposit', 'maintenance',
            'total_units', 'max_guests', 'lat', 'lng'
        ];

        for (const key of numericFields) {
            if (
                typeof req.body[key] === 'string' &&
                req.body[key].trim() !== ''
            ) {
                req.body[key] = Number(req.body[key]);
            }
        }

        const v = parse(z.object({
            title: text(100),
            description: text(2000),
            category: z.enum([
                'hotel', 'resort', 'homestay',
                'guest_house', 'villa', 'service_apartment',
                'pg', 'room', 'shared_room', 'flat',
                'hostel', 'house'
            ]),
            city: text(80),
            state: text(80),
            locality: text(80),
            pincode: z.string().regex(/^\d{6}$/),
            address: text(200),
            price: int(1, 10000000),
            security_deposit: int(0, 10000000),
            maintenance: int(0, 1000000),
            total_units: int(1, 500),
            max_guests: int(1, 50),
            lat: z.number().min(-90).max(90),
            lng: z.number().min(-180).max(180),

            amenities: z.preprocess(
                value => typeof value === 'string'
                    ? value.split(',').map(item => item.trim()).filter(Boolean)
                    : value ?? [],
                z.array(text(40)).max(20)
            )
        }), req.body);

        const short = [
            'hotel', 'resort', 'homestay',
            'guest_house', 'villa', 'service_apartment'
        ].includes(v.category);

        const photos = [];

        try {
            for (const file of req.files || []) {
                const photo = await uploadImage(file.buffer);
                photos.push(photo);
            }

            const property = await Property.create({
                ...v,
                stay_type: short ? 'short' : 'long',
                owner_id: req.user.id,
                status: 'pending',
                is_demo: false,
                is_verified: false,
                is_featured: false,
                images: photos.map(photo => photo.url),
                image_public_ids: photos.map(photo => photo.publicId),

                occupancy: [],
                suited_for: [],
                furnishing: 'unfurnished',
                gender_pref: 'any',
                house_rules: 'Contact owner',
                cancellation_policy: 'Contact owner'
            });

            res.status(201).json(property);

        } catch (error) {
            await Promise.allSettled(
                photos.map(photo =>
                    cloudinary.uploader.destroy(photo.publicId)
                )
            );

            throw fail('Property submission failed. Please try again.', 500);
        }
    })
);
app.patch('/api/owner/properties/:id',
    route(async (req, res) => {

        const propertyId = parse(id, req.params.id);

        const v = parse(z.object({
            title: text(100),
            description: text(2000),
            price: int(1, 10000000),

            amenities: z.array(z.enum([
                'wifi',
                'ac',
                'parking',
                'food',
                'attached_bathroom',
                'kitchen',
                'laundry',
                'gym',
                'pool',
                'pet_friendly',
                'family_friendly',
                'power_backup'
            ])).max(12)

        }), req.body);

        const property = await Property.findOneAndUpdate(
            {
                id: propertyId,
                owner_id: req.user.id
            },
            {
                $set: {
                    ...v,
                    status: 'pending',
                    is_verified: false,
                    is_featured: false
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!property) {
            throw fail('Property not found', 404);
        }

        res.json(property);

    })
);
app.patch('/api/owner/properties/:id/visibility',
    route(async (req, res) => {

        const propertyId = parse(id, req.params.id);

        const { active } = parse(
            z.object({
                active: z.boolean()
            }),
            req.body
        );

        const property = await Property.findOneAndUpdate(
            {
                id: propertyId,
                owner_id: req.user.id,
                status: active
                    ? 'archived'
                    : { $in: ['pending', 'approved', 'rejected'] }
            },
            {
                $set: {
                    status: active ? 'pending' : 'archived',
                    is_verified: false,
                    is_featured: false
                }
            },
            { new: true }
        );

        if (!property) {
            throw fail('Property not found or invalid status', 404);
        }

        res.json(property);

    })
);
app.get('/api/owner/requests', route(async (req, res) => {
    const list = await Property.find({ owner_id: req.user.id }).distinct('id');
    res.json({ bookings: await Booking.find({ property_id: { $in: list } }).limit(200).lean(), rentals: await Rental.find({ property_id: { $in: list } }).limit(200).lean() });
}));
app.patch('/api/owner/bookings/:id',
    route(async (req, res) => {

        const bookingId = parse(id, req.params.id);

        const { status } = parse(
            z.object({
                status: z.enum(['confirmed', 'rejected'])
            }),
            req.body
        );

        const session = await mongoose.startSession();

        let updatedBooking;

        try {
            await session.withTransaction(async () => {

                const booking = await Booking.findOne({
                    id: bookingId,
                    status: 'requested'
                }).session(session);

                if (!booking) {
                    throw fail('Pending booking not found', 404);
                }

                const property = await Property.findOneAndUpdate(
                    {
                        id: booking.property_id,
                        owner_id: req.user.id,
                        stay_type: 'short'
                    },
                    { $inc: { booking_revision: 1 } },
                    { new: true, session }
                );

                if (!property) {
                    throw fail('Access denied', 403);
                }

                if (status === 'confirmed') {

                    if (booking.check_in < today()) {
                        throw fail('Check-in date has passed');
                    }

                    const existing = await Booking.find({
                        property_id: property.id,
                        status: 'confirmed',
                        check_in: { $lt: booking.check_out },
                        check_out: { $gt: booking.check_in }
                    }).session(session).lean();

                    for (
                        let day = new Date(booking.check_in);
                        day < new Date(booking.check_out);
                        day.setUTCDate(day.getUTCDate() + 1)
                    ) {
                        const date = day.toISOString().slice(0, 10);

                        const usedRooms = existing
                            .filter(b =>
                                b.check_in <= date &&
                                b.check_out > date
                            )
                            .reduce((sum, b) => sum + b.rooms, 0);

                        if (
                            usedRooms + booking.rooms >
                            property.total_units
                        ) {
                            throw fail('Not enough rooms available');
                        }
                    }
                }

                updatedBooking = await Booking.findOneAndUpdate(
                    {
                        id: bookingId,
                        status: 'requested'
                    },
                    { $set: { status } },
                    { new: true, session }
                );

                if (!updatedBooking) {
                    throw fail('Booking already processed', 409);
                }
            });
            // Send booking status notification after database transaction
            try {

                const customer = await User.findOne({
                    id: updatedBooking.user_id
                }).select('email name').lean();

                const propertyInfo = await Property.findOne({
                    id: updatedBooking.property_id
                }).select('title').lean();

                if (customer) {

                    const subject = status === 'confirmed'
                        ? 'Booking Confirmed'
                        : 'Booking Request Rejected';

                    const message = [
                        `Hello ${customer.name},`,
                        '',
                        `Your StayPlex booking status is now ${status}.`,
                        '',
                        `Booking ID: ${updatedBooking.booking_code}`,
                        `Property: ${propertyInfo?.title || 'Accommodation'}`,
                        `Check-in: ${updatedBooking.check_in}`,
                        `Check-out: ${updatedBooking.check_out}`,
                        `Total Amount: INR ${updatedBooking.total}`,
                        '',
                        status === 'confirmed'
                            ? 'Visit your dashboard for your booking voucher and payment options. Payment status is separate from booking confirmation.'
                            : 'Please explore other available properties on StayPlex.'
                    ].join('\n');

                    await sendStatusEmail(
                        customer.email,
                        subject,
                        message
                    );
                }

            } catch {

                console.error('Booking notification failed');

            }

            res.json(updatedBooking);

        } finally {
            await session.endSession();
        }
    })
);

// Get existing rental agreement
app.get('/api/owner/rentals/:id/agreement',
    route(async (req, res) => {

        const rentalId = id.parse(req.params.id);

        const agreement = await RentalAgreement.findOne({
            rental_id: rentalId,
            owner_id: req.user.id
        }).lean();

        res.json(agreement);
    })
);


// Create rental agreement draft
app.post('/api/owner/rentals/:id/agreement',
    route(async (req, res) => {

        const rentalId = id.parse(req.params.id);

        const v = parse(z.object({
            terms: text(3000)
        }), req.body);

        const rental = await Rental.findOne({
            id: rentalId,
            status: 'approved'
        }).lean();

        if (!rental) {
            throw fail('Approved rental application not found', 404);
        }

        const property = await Property.findOne({
            id: rental.property_id,
            owner_id: req.user.id,
            stay_type: 'long',
            status: 'approved'
        }).lean();

        if (!property) {
            throw fail('Property not found or access denied', 403);
        }

        const existing = await RentalAgreement.exists({
            rental_id: rentalId
        });

        if (existing) {
            throw fail('Rental agreement already exists', 409);
        }

        const agreement = await RentalAgreement.create({

            rental_id: rental.id,
            property_id: property.id,

            owner_id: req.user.id,
            customer_id: rental.user_id,

            agreement_code: 'AGR-' + randomUUID(),

            owner_name: req.user.name,
            tenant_name: rental.applicant_name,

            property_title: property.title,
            property_address: property.address,

            move_in: rental.move_in,
            duration_months: rental.duration_months,

            monthly_rent: rental.monthly_rent,
            security_deposit: rental.security_deposit,
            maintenance: rental.maintenance,

            terms: v.terms,

            status: 'draft'
        });

        res.status(201).json(agreement);
    })
);
app.post('/api/owner/rentals/:id', route(async (req, res) => {

    const v = parse(z.object({

        status: z.enum(['approved', 'rejected']),

        owner_note: z.string().max(500).optional()

    }), req.body);

    const list = await Property.find({
        owner_id: req.user.id
    }).distinct('id');

    const r = await Rental.findOneAndUpdate(
        {
            id: id.parse(req.params.id),
            property_id: { $in: list },
            status: 'pending'
        },
        v,
        {
            returnDocument: 'after'
        }
    );

    if (!r) {
        throw fail('Pending rental not found', 404);
    }

    // Send rental application notification
    try {

        const customer = await User.findOne({
            id: r.user_id
        }).select('email name').lean();

        const property = await Property.findOne({
            id: r.property_id
        }).select('title').lean();

        if (customer) {

            const message = [
                `Hello ${customer.name},`,
                '',
                `Application ID: ${r.application_code}`,
                `Property: ${property?.title || 'Accommodation'}`,
                `Application Status: ${r.status.toUpperCase()}`,
                `Move-in Date: ${r.move_in}`,
                `Monthly Rent: INR ${r.monthly_rent}`,
                '',
                `Owner Note: ${r.owner_note || 'No additional note'}`,
                '',
                r.status === 'approved'
                    ? 'Please contact the authorized property owner to finalize rental terms.'
                    : 'You can explore other rental properties on StayPlex.'
            ].join('\n');

            await sendStatusEmail(
                customer.email,
                `Rental Application ${r.status === 'approved'
                    ? 'Approved'
                    : 'Rejected'}`,
                message
            );
        }

    } catch {

        console.error('Rental notification failed');

    }

    res.json(r);

}));
// Check whether a customer can review a property
async function getReviewEligibility(propertyId, userId) {

    const property = await Property.findOne({
        id: propertyId,
        status: 'approved',
        is_demo: { $ne: true }
    }).lean();

    if (!property) {
        throw fail('Property not found', 404);
    }

    if (property.owner_id === userId) {
        return {
            eligible: false,
            reason: 'You cannot review your own property'
        };
    }

    const existing = await PropertyReview.findOne({
        property_id: propertyId,
        user_id: userId
    }).select('rating comment status admin_note -_id').lean();

    if (existing) {
        return {
            eligible: false,
            reason: 'You have already reviewed this property',
            review: existing
        };
    }

    if (property.stay_type === 'short') {

        const booking = await Booking.findOne({
            property_id: propertyId,
            user_id: userId,
            status: 'confirmed',
            check_out: { $lt: today() }
        }).lean();

        if (booking) {
            return {
                eligible: true,
                source_type: 'booking',
                source_id: booking.id
            };
        }
    }

    if (property.stay_type === 'long') {

        const agreement = await RentalAgreement.findOne({
            property_id: propertyId,
            owner_id: property.owner_id,
            customer_id: userId,
            status: 'accepted',
            move_in: { $lte: today() }
        }).lean();

        if (agreement) {
            return {
                eligible: true,
                source_type: 'rental',
                source_id: agreement.id
            };
        }
    }

    return {
        eligible: false,
        reason: 'A completed booking or started tenancy is required'
    };
}


// Customer review eligibility API
app.get('/api/me/properties/:id/review',
    route(async (req, res) => {

        const propertyId = id.parse(req.params.id);

        res.json(
            await getReviewEligibility(
                propertyId,
                req.user.id
            )
        );
    })
);


// Submit customer review
app.post('/api/me/properties/:id/review',
    route(async (req, res) => {

        const propertyId = id.parse(req.params.id);

        const v = parse(z.object({
            rating: int(1, 5),
            comment: z.string().trim().min(10).max(1000)
        }), req.body);

        const eligibility = await getReviewEligibility(
            propertyId,
            req.user.id
        );

        if (!eligibility.eligible) {
            throw fail(eligibility.reason, 403);
        }

        const review = await PropertyReview.create({

            property_id: propertyId,
            user_id: req.user.id,

            source_type: eligibility.source_type,
            source_id: eligibility.source_id,

            rating: v.rating,
            comment: v.comment,

            status: 'approved'
        });

        res.status(201).json({
            id: review.id,
            status: review.status,
          message: 'Review published successfully'
        });
    })
);
// Admin: View published reviews
app.get('/api/admin/reviews',
    route(async (req, res) => {

        if (!req.user?.roles?.includes('admin')) {
            throw fail('Forbidden', 403);
        }

        const reviews = await PropertyReview.find({
            status: 'approved'
        })
            .sort({ created_at: -1 })
            .limit(100)
            .lean();

        const properties = await Property.find({
            id: {
                $in: reviews.map(r => r.property_id)
            }
        }).select('id title city').lean();

        res.json(reviews.map(review => ({
            ...review,
            property: properties.find(
                p => p.id === review.property_id
            ) || null
        })));
    })
);


// Admin: Remove inappropriate review
app.post('/api/admin/reviews/:id/remove',
    route(async (req, res) => {

        if (!req.user?.roles?.includes('admin')) {
            throw fail('Forbidden', 403);
        }

        const reviewId = id.parse(req.params.id);

        const v = parse(z.object({
            admin_note: z.string().trim().min(3).max(500)
        }), req.body);

        const review = await PropertyReview.findOneAndUpdate(
            {
                id: reviewId,
                status: 'approved'
            },
            {
                $set: {
                    status: 'rejected',
                    admin_note: v.admin_note,
                    reviewed_by: req.user.id,
                    reviewed_at: new Date()
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!review) {
            throw fail('Review not found or already removed', 409);
        }

        res.json({
            id: review.id,
            message: 'Review removed successfully'
        });
    })
);
app.post('/api/admin/reviews/:id',
    route(async (req, res) => {

        if (!req.user?.roles?.includes('admin')) {
            throw fail('Forbidden', 403);
        }

        const reviewId = id.parse(req.params.id);

        const v = parse(z.object({

            status: z.enum([
                'approved',
                'rejected'
            ]),

            admin_note: z.string()
                .trim()
                .min(3)
                .max(500)

        }), req.body);

        const review = await PropertyReview.findOneAndUpdate(
            {
                id: reviewId,
                status: 'pending'
            },
            {
                $set: {
                    status: v.status,
                    admin_note: v.admin_note,
                    reviewed_by: req.user.id,
                    reviewed_at: new Date()
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!review) {
            throw fail(
                'Review not found or already reviewed',
                409
            );
        }

        res.json({
            id: review.id,
            status: review.status,
            message: 'Review ' + review.status
        });
    })
);
// Update customer profile
app.patch('/api/me/profile',
    route(async (req, res) => {

        const v = parse(z.object({
            name: text(80)
        }).strict(), req.body);

        const user = await User.findOneAndUpdate(
            { id: req.user.id },
            {
                $set: {
                    name: v.name
                }
            },
            {
                returnDocument: 'after',
                runValidators: true
            }
        );

        if (!user) {
            throw fail('User not found', 404);
        }

        res.json(publicUser(user));
    })
);


// Change account password
app.post('/api/me/profile/password',

    rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5
    }),

    route(async (req, res) => {

        const v = parse(z.object({

            current_password: z.string()
                .min(1)
                .max(72)
                .refine(x => Buffer.byteLength(x) <= 72),

            new_password: password

        }).strict(), req.body);

        const user = await User.findOne({
            id: req.user.id
        }).select('+passwordHash');

        if (!user) {
            throw fail('User not found', 404);
        }

        if (!await bcrypt.compare(
            v.current_password,
            user.passwordHash
        )) {
            throw fail('Current password is incorrect', 400);
        }

        if (v.current_password === v.new_password) {
            throw fail('Choose a different password', 400);
        }

        const passwordHash = await bcrypt.hash(
            v.new_password,
            12
        );

        const updated = await User.findOneAndUpdate(
            {
                id: user.id,
                passwordHash: user.passwordHash,
                sessionVersion: req.user.sessionVersion
            },
            {
                $set: { passwordHash },
                $inc: { sessionVersion: 1 }
            },
            {
                returnDocument: 'after'
            }
        );

        if (!updated) {
            throw fail('Session changed. Please sign in again', 409);
        }

        session(res, updated);
    })
);
// Upload or replace account profile photo
app.post('/api/me/profile/avatar',

    rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 10
    }),

    upload.single('avatar'),

    route(async (req, res) => {

        if (!req.file) {
            throw fail('Please select a profile photo', 400);
        }

        const user = await User.findOne({
            id: req.user.id
        });

        if (!user) {
            throw fail('User not found', 404);
        }

        const oldPublicId = user.avatar_public_id;

        const photo = await uploadAvatar(req.file.buffer);

        let updated;

        try {

            updated = await User.findOneAndUpdate(
                {
                    id: user.id,
                    sessionVersion: req.user.sessionVersion,

                    avatar_public_id: oldPublicId
                        ? oldPublicId
                        : { $in: ['', null] }
                },
                {
                    $set: {
                        avatar_url: photo.url,
                        avatar_public_id: photo.publicId
                    }
                },
                {
                    returnDocument: 'after',
                    runValidators: true
                }
            );

            if (!updated) {
                throw fail('Profile changed. Please try again', 409);
            }

        } catch (error) {

            await avatarCloudinary.uploader.destroy(
                photo.publicId
            ).catch(() => {
                console.warn('New profile photo cleanup failed');
            });

            throw error;
        }

        if (oldPublicId && oldPublicId !== photo.publicId) {

            await avatarCloudinary.uploader.destroy(
                oldPublicId,
                { invalidate: true }
            ).catch(() => {
                console.warn('Old profile photo cleanup failed');
            });
        }

        res.json(publicUser(updated));
    })
);
// Create notification without duplicate events
async function createNotification({
    user_id,
    category,
    title,
    message,
    link = '/dashboard',
    event_key
}) {

    try {

        const result = await Notification.updateOne(
            { user_id, event_key },
            {
                $setOnInsert: {
                    user_id,
                    category,
                    title,
                    message,
                    link,
                    event_key,
                    read_at: null
                }
            },
            {
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true
            }
        );

        return result.upsertedCount === 1;

    } catch (error) {

        if (error.code === 11000) {

            if (await Notification.exists({ user_id, event_key })) {
                return false;
            }
        }

        throw error;
    }
}


// Notification delivery must not interrupt booking or payment
async function notifyUser(data) {

    try {
        await createNotification(data);
    } catch {
        console.warn('Notification creation failed');
    }
}


// Get current user's notifications
app.get('/api/me/notifications',
    route(async (req, res) => {

        const filter = {
            user_id: req.user.id
        };

        const [notifications, unread_count] = await Promise.all([

            Notification.find(filter)
                .select('id category title message link read_at created_at -_id')
                .sort({ created_at: -1 })
                .limit(50)
                .lean(),

            Notification.countDocuments({
                ...filter,
                read_at: null
            })

        ]);

        res.json({
            notifications,
            unread_count
        });
    })
);


// Mark all notifications as read
app.patch('/api/me/notifications/read-all',
    route(async (req, res) => {

        await Notification.updateMany(
            {
                user_id: req.user.id,
                read_at: null
            },
            {
                $set: { read_at: new Date() }
            }
        );

        res.json({ success: true });
    })
);


// Mark individual notification as read
app.patch('/api/me/notifications/:id/read',
    route(async (req, res) => {

        const notificationId = id.parse(req.params.id);

        const filter = {
            id: notificationId,
            user_id: req.user.id
        };

        const result = await Notification.updateOne(
            {
                ...filter,
                read_at: null
            },
            {
                $set: { read_at: new Date() }
            }
        );

        if (!result.matchedCount &&
            !await Notification.exists(filter)) {

            throw fail('Notification not found', 404);
        }

        res.json({ success: true });
    })
);

app.use('/api', (req, res) => res.status(404).json({ message: 'API route not found' }));
if (process.env.NODE_ENV === 'production') {

    const frontendDist = fileURLToPath(
        new URL('../frontend/dist/', import.meta.url)
    );

    app.use(express.static(frontendDist));

    app.get(/.*/, (req, res, next) => {

        if (!req.accepts('html')) {
            return next();
        }

        res.sendFile('index.html', {
            root: frontendDist
        });
    });
}
app.use((err, req, res, next) => { if (err instanceof z.ZodError) return res.status(400).json({ message: err.issues.map(x => x.path.join('.') + ': ' + x.message).join('; ') }); if (err.code === 11000) return res.status(409).json({ message: 'Record already exists' }); res.status(err.status || 400).json({ message: err.status || process.env.NODE_ENV !== 'production' ? err.message : 'Request failed' }); });

// Initialize payment and review collections and unique indexes
if (db) {
    await Promise.all([
        UpiReference.init(),
        RentPaymentRequest.init(),
        RentPayment.init(),
        PropertyReview.init(),
Notification.init()
    ]);
}
app.listen(port, () => console.log('StayPlex API http://localhost:' + port + ' (' + (db ? 'MongoDB' : 'browse-only demo') + ')'));
