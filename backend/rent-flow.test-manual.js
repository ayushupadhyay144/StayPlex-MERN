import 'dotenv/config';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';

import {
    User,
    RentalAgreement,
    RentPayment
} from './models.js';

const dbName =
    'stayplex_rent_test_' + randomUUID().replace(/-/g, '').slice(0, 16);

const uri = new URL(process.env.MONGODB_URI);
uri.pathname = '/' + dbName;

const secret = randomUUID() + randomUUID();
const port = 5502;
const base = `http://localhost:${port}`;

let server;

function token(user) {
    return jwt.sign(
        { sub: user.id, v: user.sessionVersion },
        secret,
        { expiresIn: '1h' }
    );
}

function request(path, user, method = 'GET', body) {

    return fetch(base + path, {
        method,
        headers: {
            Cookie: `stayplex=${token(user)}`,
            'Content-Type': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined
    });
}

try {

    await mongoose.connect(uri.toString());

    await Promise.all([
        User.init(),
        RentalAgreement.init(),
        RentPayment.init()
    ]);

    const users = await User.create([
        {
            name: 'TEST Owner',
            email: 'owner@example.invalid',
            phone: '+919000000001',
            passwordHash: 'unused',
            roles: ['customer', 'owner']
        },
        {
            name: 'TEST Tenant',
            email: 'tenant@example.invalid',
            phone: '+919000000002',
            passwordHash: 'unused',
            roles: ['customer']
        },
        {
            name: 'TEST Other User',
            email: 'other@example.invalid',
            phone: '+919000000003',
            passwordHash: 'unused',
            roles: ['customer']
        }
    ]);

    const [owner, customer, other] = users;

    const agreement = await RentalAgreement.create({
        rental_id: randomUUID(),
        property_id: randomUUID(),
        owner_id: owner.id,
        customer_id: customer.id,
        agreement_code: 'TEST-AGREEMENT',
        owner_name: owner.name,
        tenant_name: customer.name,
        property_title: 'TEST ONLY - NO REAL PAYMENT',
        property_address: 'Test Address',
        move_in: '2027-01-31',
        duration_months: 3,
        monthly_rent: 8000,
        security_deposit: 0,
        maintenance: 500,
        terms: 'Automated testing only',
        status: 'accepted'
    });

    server = spawn(
        process.execPath,
        ['server.js'],
        {
            env: {
                ...process.env,
                PORT: String(port),
                MONGODB_URI: uri.toString(),
                JWT_SECRET: secret,
                NODE_ENV: 'development'
            },
            stdio: 'inherit'
        }
    );

    let ready = false;

    for (let i = 0; i < 60; i++) {

        try {

            const response = await fetch(
                base + '/api/health'
            );

            if (response.ok) {
                ready = true;
                break;
            }

        } catch {}

        await new Promise(r => setTimeout(r, 1000));
    }

    assert.ok(ready, 'Test server did not start');

    const ledger = await request(
        '/api/owner/tenants',
        owner
    );

    assert.equal(ledger.status, 200);

    const tenants = await ledger.json();

    assert.equal(tenants[0].schedule.length, 3);

    console.log('PASS: Owner rent schedule');

    const receiptPath =
        `/api/me/tenancies/${agreement.id}/payments/0/receipt`;

    assert.equal(
        (await request(receiptPath, customer)).status,
        404
    );

    console.log('PASS: Unpaid receipt blocked');

    const paymentPath =
        `/api/owner/tenants/${agreement.id}/payments`;

    const payment = {
        period_index: 0,
        amount_paise: 850000,
        method: 'cash',
        verification_note: 'Automated test only',
        verified: true
    };

    assert.equal(
        (await request(paymentPath, other, 'POST', payment)).status,
        403
    );

    console.log('PASS: Unauthorized payment blocked');

    assert.equal(
        (await request(paymentPath, owner, 'POST', {
            ...payment,
            amount_paise: 100
        })).status,
        400
    );

    console.log('PASS: Incorrect amount blocked');

    assert.equal(
        (await request(paymentPath, owner, 'POST', payment)).status,
        201
    );

    console.log('PASS: Rent payment recorded');

    assert.equal(
        (await request(paymentPath, owner, 'POST', payment)).status,
        409
    );

    console.log('PASS: Duplicate rent blocked');

    const customerLedger = await request(
        '/api/me/tenancies',
        customer
    );

    const records = await customerLedger.json();

    assert.equal(
        records[0].schedule[0].status,
        'paid'
    );

    console.log('PASS: Customer paid status');

    for (const user of [customer, owner]) {

        const receipt = await request(receiptPath, user);

        assert.equal(receipt.status, 200);

        const pdf = Buffer.from(
            await receipt.arrayBuffer()
        );

        assert.equal(
            pdf.subarray(0, 4).toString(),
            '%PDF'
        );
    }

    console.log('PASS: Owner and customer PDF receipt');

    assert.equal(
        (await request(receiptPath, other)).status,
        404
    );

    console.log('PASS: Unauthorized receipt blocked');
console.log('All 9 existing rent flow tests passed!');

// New online rent payment tests

const {
    Property,
    PaymentSetting,
    Payment,
    RentPaymentRequest,
    UpiReference
} = await import('./models.js');

assert.equal(mongoose.connection.name, dbName);

await Promise.all([
    Property.init(),
    PaymentSetting.init(),
    Payment.init(),
    RentPaymentRequest.init(),
    UpiReference.init()
]);

await Property.create({
    id: agreement.property_id,
    title: 'TEST ONLY - NO REAL ACCOMMODATION',
    owner_id: owner.id,
    stay_type: 'long',
    category: 'flat',
    city: 'Test City',
    price: 8000,
    status: 'approved',
    is_verified: true,
    is_demo: false
});

await PaymentSetting.create({
    property_id: agreement.property_id,
    owner_id: owner.id,
    upi_id: 'stayplex-test@localtest',
    payee_name: 'TEST Owner',
    status: 'approved'
});

const onlinePath =
    `/api/me/tenancies/${agreement.id}/payments/1`;

const ownerOnlinePath =
    `/api/owner/tenants/${agreement.id}/payments/1`;

// Test 1: Unauthorized QR blocked

assert.equal(
    (await request(
        `${onlinePath}/upi`, other, 'POST', {}
    )).status,
    404
);

console.log('PASS: Unauthorized QR blocked');

// Test 2: QR generation

const qrResponse = await request(
    `${onlinePath}/upi`, customer, 'POST', {}
);

assert.equal(qrResponse.status, 200);

const qrData = await qrResponse.json();

assert.equal(qrData.amount_paise, 850000);

assert.ok(
    qrData.qr.startsWith('data:image/png;base64,')
);

assert.equal(
    new URL(qrData.upiUrl).searchParams.get('am'),
    '8500.00'
);

console.log('PASS: Rent UPI QR generated');

// Test 3: Manual payment bypass blocked

assert.equal(
    (await request(paymentPath, owner, 'POST', {
        ...payment,
        period_index: 1
    })).status,
    409
);

console.log('PASS: Manual payment bypass blocked');

// Test 4: Invalid UTR blocked

assert.equal(
    (await request(
        `${onlinePath}/submit`,
        customer,
        'POST',
        { utr: '123' }
    )).status,
    400
);

console.log('PASS: Invalid rent UTR blocked');

// Test 5: Customer UTR submission

const testUTR = '123456789001';

const submitted = await request(
    `${onlinePath}/submit`,
    customer,
    'POST',
    { utr: testUTR }
);

assert.equal(submitted.status, 200);

assert.equal(
    (await submitted.json()).status,
    'submitted'
);

console.log('PASS: Rent UTR submission');

// Test 6: Shared UPI reference registry

const reserved = await UpiReference.findOne({
    utr: testUTR
}).lean();

assert.equal(reserved.source, 'rent_online');

const testBookingId = randomUUID();

await Payment.collection.insertOne({
    id: randomUUID(),
    booking_id: testBookingId,
    user_id: customer.id,
    owner_id: owner.id,
    property_id: agreement.property_id,
    method: 'upi',
    status: 'awaiting_payment',
    amount_paise: 850000,
    currency: 'INR'
});

const bookingSubmitPath =
    `/api/me/bookings/${testBookingId}/payment/submit`;

assert.equal(
    (await request(
        bookingSubmitPath,
        customer,
        'POST',
        { utr: testUTR }
    )).status,
    409
);

console.log('PASS: Cross-module duplicate UTR blocked');

// Test 7: Incorrect verification amount blocked

const verification = {
    amount_paise: 850000,
    verification_note: 'Automated UPI test only',
    verified: true
};

assert.equal(
    (await request(
        `${ownerOnlinePath}/verify`,
        owner,
        'POST',
        {
            ...verification,
            amount_paise: 100
        }
    )).status,
    400
);

console.log('PASS: Incorrect UPI amount blocked');

// Test 8: Owner payment verification

const verified = await request(
    `${ownerOnlinePath}/verify`,
    owner,
    'POST',
    verification
);

assert.equal(verified.status, 201);

const verifiedData = await verified.json();

assert.equal(verifiedData.status, 'paid');
assert.equal(verifiedData.method, 'upi');
assert.equal(verifiedData.payment_reference, testUTR);

console.log('PASS: Online rent payment verified');

// Test 9: Online rent receipt generated

const onlineReceipt = await request(
    `${onlinePath}/receipt`,
    customer
);

assert.equal(onlineReceipt.status, 200);

const onlinePDF = Buffer.from(
    await onlineReceipt.arrayBuffer()
);

assert.equal(
    onlinePDF.subarray(0, 4).toString(),
    '%PDF'
);

console.log('PASS: Online rent PDF receipt generated');

// Test 10: Already paid month QR blocked

assert.equal(
    (await request(
        `${onlinePath}/upi`,
        customer,
        'POST',
        {}
    )).status,
    409
);

console.log('PASS: Already paid month QR blocked');

const lastMonthPath =
    `/api/me/tenancies/${agreement.id}/payments/2`;

const lastOwnerPath =
    `/api/owner/tenants/${agreement.id}/payments/2`;

assert.equal(
    (await request(lastMonthPath + '/upi', customer, 'POST', {})).status,
    200
);

const raceUTR = '123456789002';

const race = await Promise.all([
    request(lastMonthPath + '/submit', customer, 'POST', {
        utr: raceUTR
    }),
    request(bookingSubmitPath, customer, 'POST', {
        utr: raceUTR
    })
]);

assert.deepEqual(
    race.map(r => r.status).sort((a, b) => a - b),
    [200, 409]
);

console.log('PASS: Concurrent duplicate UTR blocked');

if (race[0].status !== 200) {
    assert.equal(
        (await request(lastMonthPath + '/submit', customer, 'POST', {
            utr: '123456789003'
        })).status,
        200
    );
}

const resolution = {
    verification_note: 'Automated test only - no payment transferred',
    no_payment_received: true
};

assert.equal(
    (await request(lastOwnerPath + '/resolve', owner, 'POST', {
        ...resolution,
        status: 'rejected'
    })).status,
    200
);

assert.equal(
    (await request(paymentPath, owner, 'POST', {
        ...payment,
        period_index: 2
    })).status,
    409
);

console.log('PASS: Rejected payment bypass blocked');

assert.equal(
    (await request(lastOwnerPath + '/resolve', owner, 'POST', {
        ...resolution,
        status: 'cancelled'
    })).status,
    200
);

assert.equal(
    (await request(paymentPath, owner, 'POST', {
        ...payment,
        period_index: 2
    })).status,
    201
);

console.log('PASS: Cancelled request allows manual rent');

console.log('All 22 rent flow tests passed!');
const reviewPath =
    `/api/me/properties/${agreement.property_id}/review`;

const publicReviewPath =
    `/api/properties/${agreement.property_id}/reviews`;

const reviewBody = {
    rating: 5,
    comment: 'Automated review functionality test.'
};

assert.equal(
    (await request(reviewPath, other, 'POST', reviewBody)).status,
    403
);

console.log('PASS: Unauthorized review blocked');

assert.equal(
    (await request(reviewPath, owner, 'POST', reviewBody)).status,
    403
);

console.log('PASS: Own property review blocked');

// Start the tenancy in the temporary test database
await RentalAgreement.updateOne(
    { id: agreement.id },
    {
        $set: {
            move_in: '2025-01-01'
        }
    }
);

assert.equal(
    (await request(reviewPath, customer, 'POST', {
        ...reviewBody,
        rating: 6
    })).status,
    400
);

console.log('PASS: Invalid rating blocked');

const submittedReview = await request(
    reviewPath,
    customer,
    'POST',
    reviewBody
);

assert.equal(submittedReview.status, 201);

const createdReview = await submittedReview.json();

assert.equal(createdReview.status, 'approved');

console.log('PASS: Review published directly');

assert.equal(
    (await request(reviewPath, customer, 'POST', reviewBody)).status,
    403
);

console.log('PASS: Duplicate review blocked');

const publicResponse = await request(
    publicReviewPath,
    customer
);

assert.equal(publicResponse.status, 200);

const summary = await publicResponse.json();

assert.equal(summary.average_rating, 5);
assert.equal(summary.total_reviews, 1);

console.log('PASS: Average rating calculated correctly');

const removePath =
    `/api/admin/reviews/${createdReview.id}/remove`;

assert.equal(
    (await request(removePath, other, 'POST', {
        admin_note: 'Automated removal test'
    })).status,
    403
);

console.log('PASS: Unauthorized review removal blocked');

// Grant admin role only to the temporary test user
await User.updateOne(
    { id: owner.id },
    { $addToSet: { roles: 'admin' } }
);

assert.equal(
    (await request(removePath, owner, 'POST', {
        admin_note: 'Automated removal test'
    })).status,
    200
);

const afterRemoval = await (
    await request(publicReviewPath, customer)
).json();

assert.equal(afterRemoval.total_reviews, 0);

console.log('PASS: Review removal successful');

console.log('All 8 review tests passed!');

const testBcrypt = (
    await import('bcryptjs').catch(() => import('bcrypt'))
).default;

await User.updateOne(
    { id: other.id },
    {
        $set: {
            passwordHash: await testBcrypt.hash('TestOnly123!', 12)
        }
    }
);

assert.equal(
    (await request('/api/me/profile', other, 'PATCH', {
        name: 'TEST User',
        roles: ['admin']
    })).status,
    400
);

console.log('PASS: Unauthorized role change blocked');

assert.equal(
    (await request('/api/me/profile/password', other, 'POST', {
        current_password: 'WrongPassword',
        new_password: 'NewTestOnly456!'
    })).status,
    400
);

console.log('PASS: Incorrect current password blocked');

assert.equal(
    (await request('/api/me/profile/password', other, 'POST', {
        current_password: 'TestOnly123!',
        new_password: 'NewTestOnly456!'
    })).status,
    200
);

const updatedUser = await User.findOne({
    id: other.id
}).select('+passwordHash');

assert.equal(
    await testBcrypt.compare(
        'NewTestOnly456!',
        updatedUser.passwordHash
    ),
    true
);

assert.equal(
    (await request('/api/me/notifications', other)).status,
    401
);

console.log('PASS: Password changed and old session blocked');

const notificationResponse = await request(
    '/api/me/notifications',
    customer
);

assert.equal(notificationResponse.status, 200);

const notificationData = await notificationResponse.json();

assert.ok(notificationData.unread_count > 0);

assert.equal(
    (await request(
        `/api/me/notifications/${notificationData.notifications[0].id}/read`,
        updatedUser,
        'PATCH'
    )).status,
    404
);

console.log('PASS: Notification ownership protected');

assert.equal(
    (await request(
        '/api/me/notifications/read-all',
        customer,
        'PATCH'
    )).status,
    200
);

const readData = await (
    await request('/api/me/notifications', customer)
).json();

assert.equal(readData.unread_count, 0);

console.log('PASS: Mark all notifications as read');

console.log('All 5 profile and notification checks passed!');

} finally {

    if (server) {
        server.kill();

        await new Promise(resolve =>
            setTimeout(resolve, 1000)
        );
    }

    if (
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === dbName
    ) {

        await mongoose.connection.dropDatabase();

        console.log('Temporary test database cleaned up');
    }

    await mongoose.disconnect();
}