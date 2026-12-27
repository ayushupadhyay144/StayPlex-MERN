import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';
const { Schema } = mongoose;
const base = {
    id: {
        type: String,
        default: () => randomUUID(),
        unique: true
    },
    created_at: {
        type: Date,
        default: Date.now
    }
};
const define = (name, fields, indexes = []) => { const schema = new Schema({ ...base, ...fields }, { versionKey: false }); for (const [key, opts] of indexes) schema.index(key, opts); return mongoose.model(name, schema) };
export const User = define('User', {

    name: String,

    email: {
        type: String,
        unique: true,
        required: true
    },

    phone: {
        type: String,
        unique: true,
        required: true
    },

    passwordHash: {
        type: String,
        required: true,
        select: false
    },

    avatar_url: {
        type: String,
        default: ''
    },

    avatar_public_id: {
        type: String,
        default: ''
    },

    roles: {
        type: [String],
        default: ['customer']
    },

    sessionVersion: {
        type: Number,
        default: 0
    }

});
export const Pending = define('Pending', { name: String, email: { type: String, unique: true }, phone: String, passwordHash: String, emailHash: String, attempts: { type: Number, default: 0 }, expires: { type: Date, expires: 0 } });
export const Reset = define('Reset', { email: { type: String, unique: true }, codeHash: String, attempts: { type: Number, default: 0 }, expires: { type: Date, expires: 0 } });
export const Property = define('Property', {
    title: String, description: String, category: String, stay_type: String, city: String, state: String, locality: String, pincode: String, address: String, lat: Number, lng: Number, price: Number, security_deposit: Number, maintenance: Number, total_units: Number, booking_revision: { type: Number, default: 0 }, max_guests: Number, amenities: [String], gender_pref: String, occupancy: [String], furnishing: String, suited_for: [String], images: [String],
    image_public_ids: [String], house_rules: String, cancellation_policy: String, status: { type: String, default: 'pending' }, is_verified: Boolean, is_featured: Boolean, is_demo: Boolean, owner_id: String
}, [[{ status: 1, city: 1, category: 1 }, {}]]);
export const Coupon = define('Coupon', { code: { type: String, unique: true }, description: String, discount_type: String, value: Number, min_amount: Number, max_discount: Number, first_booking_only: Boolean, expires_at: Date, active: Boolean });
export const Booking = define('Booking', {

    user_id: String,
    property_id: String,
    booking_code: String,
    check_in: String,
    check_out: String,
    nights: Number,
    rooms: Number,
    guests: Number,
    guest_name: String,
    guest_phone: String,
    nightly_price: Number,
    subtotal: Number,
    discount: Number,
    total: Number,
    coupon_code: String,

    payment_locked: {
        type: Boolean,
        default: false
    },

    status: String

}, [[{
    property_id: 1,
    status: 1,
    check_in: 1,
    check_out: 1
}, {}]]);
export const Rental = define('Rental', { user_id: String, property_id: String, application_code: String, applicant_name: String, applicant_phone: String, move_in: String, duration_months: Number, occupants: Number, occupation: String, message: String, visit_date: String, monthly_rent: Number, security_deposit: Number, maintenance: Number, status: String, owner_note: String });
export const OwnerApplication = define('OwnerApplication', { user_id: { type: String, unique: true }, full_name: String, phone: String, city: String, property_kind: String, ownership_details: String, status: String, admin_note: String });
export const Wishlist = define('Wishlist', { user_id: String, property_id: String }, [[{ user_id: 1, property_id: 1 }, { unique: true }]]);
export const Ticket = define('Ticket', { user_id: String, ticket_code: String, category: String, priority: String, subject: String, message: String, status: String, admin_reply: String });
export const PaymentSetting = define('PaymentSetting', {

    property_id: {
        type: String,
        required: true,
        unique: true
    },

    owner_id: {
        type: String,
        required: true
    },

    upi_id: {
        type: String,
        required: true,
        trim: true
    },

    payee_name: {
        type: String,
        required: true,
        trim: true
    },

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },

    admin_note: String,
    reviewed_by: String,
    reviewed_at: Date

});


export const Payment = define('Payment', {

    booking_id: {
        type: String,
        required: true,
        unique: true
    },

    user_id: {
        type: String,
        required: true
    },

    property_id: {
        type: String,
        required: true
    },

    owner_id: {
        type: String,
        required: true
    },

    amount_paise: {
        type: Number,
        required: true,
        min: 1,
        validate: Number.isSafeInteger
    },

    currency: {
        type: String,
        default: 'INR'
    },

    method: {
        type: String,
        enum: ['upi', 'offline'],
        required: true
    },

    status: {
        type: String,
        enum: [
            'awaiting_payment',
            'submitted',
            'paid',
            'rejected',
            'cancelled',
            'refund_pending',
            'refunded'
        ],
        default: 'awaiting_payment'
    },

    payment_setting_id: String,
    recipient_upi: String,
    recipient_name: String,

    utr: {
        type: String,
        unique: true,
        sparse: true
    },

    receipt_code: String,
    submitted_at: Date,
    paid_at: Date,
    verified_by: String,
    verification_note: String,
    refund_reference: String,
    refunded_at: Date

});
export const CancellationRequest = define('CancellationRequest', {

    booking_id: {
        type: String,
        required: true,
        unique: true
    },

    user_id: {
        type: String,
        required: true
    },

    property_id: {
        type: String,
        required: true
    },

    owner_id: {
        type: String,
        required: true
    },

    payment_id: String,

    reason: {
        type: String,
        required: true,
        maxlength: 1000
    },

    status: {
        type: String,
        enum: [
            'pending',
            'rejected',
            'cancelled',
            'refund_pending',
            'refunded'
        ],
        default: 'pending'
    },

    refund_amount_paise: {
        type: Number,
        default: 0,
        min: 0,
        validate: Number.isSafeInteger
    },

    refund_reference: {
    type: String,
    trim: true,
    unique: true,
    sparse: true
},

    owner_note: String,

    reviewed_by: String,

    reviewed_at: Date,

    refunded_at: Date

});

export const Conversation = define('Conversation', {

    property_id: {
        type: String,
        required: true
    },

    customer_id: {
        type: String,
        required: true
    },

    owner_id: {
        type: String,
        required: true
    },

    last_message_at: {
        type: Date,
        default: Date.now
    }

}, [[{
    property_id: 1,
    customer_id: 1,
    owner_id: 1
}, {
    unique: true
}]]);


export const ChatMessage = define('ChatMessage', {

    conversation_id: {
        type: String,
        required: true
    },

    sender_id: {
        type: String,
        required: true
    },

    body: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },

    read_at: Date

}, [[{
    conversation_id: 1,
    created_at: -1
}, {}]]);

export const RentalAgreement = define('RentalAgreement', {

    rental_id: {
        type: String,
        required: true,
        unique: true
    },

    property_id: String,
    owner_id: String,
    customer_id: String,

    agreement_code: {
        type: String,
        required: true,
        unique: true
    },

    owner_name: String,
    tenant_name: String,

    property_title: String,
    property_address: String,

    move_in: String,
    duration_months: Number,

    monthly_rent: Number,
    security_deposit: Number,
    maintenance: Number,

    terms: {
        type: String,
        required: true,
        maxlength: 3000
    },

    status: {
        type: String,
        enum: ['draft', 'accepted', 'declined', 'withdrawn'],
        default: 'draft'
    },

   rent_payment_revision: {
    type: Number,
    default: 0
},

responded_at: Date

});

export const RentPayment = define('RentPayment', {

    agreement_id: {
        type: String,
        required: true
    },

    rental_id: {
        type: String,
        required: true
    },

    property_id: {
        type: String,
        required: true
    },

    owner_id: {
        type: String,
        required: true
    },

    user_id: {
        type: String,
        required: true
    },

    period_index: {
        type: Number,
        required: true,
        min: 0,
        max: 35,
        validate: Number.isInteger
    },

    due_date: {
        type: String,
        required: true
    },

    amount_paise: {
        type: Number,
        required: true,
        min: 1,
        validate: Number.isSafeInteger
    },

    method: {
        type: String,
        enum: ['upi', 'cash', 'bank_transfer'],
        required: true
    },

    payment_reference: String,

    receipt_code: {
        type: String,
        required: true,
        unique: true
    },

    status: {
        type: String,
        enum: ['paid'],
        default: 'paid'
    },

    verification_note: String,

    paid_at: Date,

    verified_by: String

}, [
    [
        { agreement_id: 1, period_index: 1 },
        { unique: true }
    ]
]);

export const RentPaymentRequest = define('RentPaymentRequest', {

    agreement_id: {
        type: String,
        required: true
    },

    rental_id: {
        type: String,
        required: true
    },

    property_id: {
        type: String,
        required: true
    },

    owner_id: {
        type: String,
        required: true
    },

    user_id: {
        type: String,
        required: true
    },

    period_index: {
        type: Number,
        required: true,
        min: 0,
        max: 35,
        validate: Number.isInteger
    },

    due_date: {
        type: String,
        required: true
    },

    amount_paise: {
        type: Number,
        required: true,
        min: 1,
        max: 2000000000,
        validate: Number.isSafeInteger
    },

    currency: {
        type: String,
        default: 'INR'
    },

    payment_setting_id: {
        type: String,
        required: true
    },

    recipient_upi: {
        type: String,
        required: true
    },

    recipient_name: {
        type: String,
        required: true
    },

    utr: {
        type: String,
        unique: true,
        sparse: true,
        match: /^\d{12}$/
    },

    status: {
        type: String,
        enum: [
            'awaiting_payment',
            'submitted',
            'verified',
            'rejected',
            'cancelled'
        ],
        default: 'awaiting_payment'
    },

    submitted_at: Date,

    verified_at: Date,

    verified_by: String,

    verification_note: {
        type: String,
        maxlength: 500
    },

    rent_payment_id: String

}, [
    [
        { agreement_id: 1, period_index: 1 },
        { unique: true }
    ],
    [
        { owner_id: 1, status: 1 },
        {}
    ]
]);

export const UpiReference = define('UpiReference', {

    utr: {
        type: String,
        required: true,
        unique: true,
        match: /^\d{12}$/
    },

    source: {
        type: String,
        enum: [
            'booking',
            'rent_online',
            'rent_manual'
        ],
        required: true
    },

    source_id: {
        type: String,
        required: true
    }

});

export const PropertyReview = define('PropertyReview', {

    property_id: {
        type: String,
        required: true
    },

    user_id: {
        type: String,
        required: true
    },

    source_type: {
        type: String,
        enum: ['booking', 'rental'],
        required: true
    },

    source_id: {
        type: String,
        required: true
    },

    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
        validate: Number.isInteger
    },

    comment: {
        type: String,
        required: true,
        trim: true,
        minlength: 10,
        maxlength: 1000
    },

    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },

    admin_note: String,

    reviewed_by: String,

    reviewed_at: Date

}, [
    [
        { property_id: 1, user_id: 1 },
        { unique: true }
    ],
    [
        { property_id: 1, status: 1 },
        {}
    ]
]);

export const Notification = define('Notification', {

    user_id: {
        type: String,
        required: true
    },

    category: {
        type: String,
        enum: [
            'booking',
            'payment',
            'rental',
            'message',
            'rent_reminder'
        ],
        required: true
    },

    title: {
        type: String,
        required: true,
        maxlength: 120
    },

    message: {
        type: String,
        required: true,
        maxlength: 500
    },

    link: {
        type: String,
        default: '/dashboard'
    },

    event_key: {
        type: String,
        required: true
    },

    read_at: {
        type: Date,
        default: null
    }

}, [
    [
        { user_id: 1, created_at: -1 },
        {}
    ],
    [
        { user_id: 1, read_at: 1 },
        {}
    ],
    [
        { user_id: 1, event_key: 1 },
        { unique: true }
    ]
]);