import 'dotenv/config';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';

import {
    User,
    Property,
    Booking,
    Payment,
    CancellationRequest
} from './models.js';

// Create a separate temporary test database
const dbName = 'stayplex_test_' +
    randomUUID().replaceAll('-', '').slice(0, 16);

const uri = new URL(process.env.MONGODB_URI);
uri.pathname = '/' + dbName;

const secret = randomUUID() + randomUUID();
const port = 5501;
const base = `http://localhost:${port}/api`;

let server;

async function request(path, user, method = 'GET', body) {

    const token = jwt.sign({
        sub: user.id,
        v: user.sessionVersion
    }, secret);

    return fetch(base + path, {
        method,
        headers: {
            Cookie: `stayplex=${token}`,
            'Content-Type': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined
    });
}

async function jsonRequest(path, user, method, body) {

    const response = await request(path, user, method, body);

    const data = await response.json();

    assert.ok(response.ok, JSON.stringify(data));

    return data;
}

function futureDate(days) {

    const date = new Date();

    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
}

async function run() {

    await mongoose.connect(uri.href);

    assert.equal(mongoose.connection.name, dbName);

    await Promise.all([
        User.init(),
        Property.init(),
        Booking.init(),
        Payment.init(),
        CancellationRequest.init()
    ]);

    // Test accounts
    const customer = await User.create({
        name: 'Test Customer',
        email: 'customer@example.invalid',
        phone: '+919000000001',
        passwordHash: 'test-not-used',
        roles: ['customer']
    });

    const owner = await User.create({
        name: 'Test Owner',
        email: 'owner@example.invalid',
        phone: '+919000000002',
        passwordHash: 'test-not-used',
        roles: ['owner']
    });

    // Test property
    const property = await Property.create({
        title: 'LOCAL TEST - NO REAL PAYMENT',
        category: 'hotel',
        stay_type: 'short',
        city: 'Test City',
        state: 'Test State',
        address: 'Test Address',
        price: 100,
        total_units: 5,
        max_guests: 2,
        status: 'approved',
        is_verified: true,
        is_demo: true,
        owner_id: owner.id
    });

    // Test booking
    const booking = await Booking.create({
        user_id: customer.id,
        property_id: property.id,
        booking_code: 'TEST-BOOKING',
        guest_name: customer.name,
        guest_phone: customer.phone,
        check_in: futureDate(3),
        check_out: futureDate(4),
        nights: 1,
        rooms: 1,
        guests: 1,
        nightly_price: 100,
        subtotal: 100,
        discount: 0,
        total: 100,
        status: 'confirmed'
    });

    // Start isolated backend server
    server = spawn(process.execPath, ['server.js'], {
        env: {
            ...process.env,
            PORT: String(port),
            MONGODB_URI: uri.href,
            JWT_SECRET: secret,
            NODE_ENV: 'development'
        },
        stdio: 'inherit'
    });

    let ready = false;

    for (let i = 0; i < 30; i++) {

        try {

            const response = await fetch(base + '/health');

            if (response.ok) {
                ready = true;
                break;
            }

        } catch {}

        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    assert.ok(ready, 'Test server failed to start');

    const paymentPath = `/me/bookings/${booking.id}/payment`;
    const receiptPath = `/me/bookings/${booking.id}/receipt`;
    const cancelPath = `/me/bookings/${booking.id}/cancellation`;

    // Test 1: Create offline payment
    const payment = await jsonRequest(
        paymentPath,
        customer,
        'POST',
        { method: 'offline' }
    );

    assert.equal(payment.status, 'awaiting_payment');
    assert.equal(payment.amount_paise, 10000);

    console.log('PASS: Payment created');

    // Test 2: Unpaid receipt must be blocked
    const unpaidReceipt = await request(receiptPath, customer);

    assert.equal(unpaidReceipt.status, 404);

    console.log('PASS: Unpaid receipt blocked');

    // Test 3: Simulated payment verification
    const verified = await jsonRequest(
        `/owner/payments/${payment.id}/verify`,
        owner,
        'POST',
        {
            status: 'paid',
            note: 'TEST ONLY - simulated payment',
            verified: true,
            received_paise: 10000
        }
    );

    assert.equal(verified.status, 'paid');

    console.log('PASS: Payment verification');

    // Test 4: Download PDF receipt
    const receipt = await request(
        receiptPath,
        customer
    );

    assert.equal(receipt.status, 200);

    const pdf = Buffer.from(await receipt.arrayBuffer());

    assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');

    console.log('PASS: PDF receipt generation');

    // Test 5: Cancellation request
    const cancellation = await jsonRequest(
        cancelPath,
        customer,
        'POST',
        { reason: 'Automated test cancellation' }
    );

    assert.equal(cancellation.status, 'pending');

    console.log('PASS: Cancellation requested');

    // Test 6: Approve cancellation
    const approved = await jsonRequest(
        `/owner/cancellations/${cancellation.id}`,
        owner,
        'POST',
        {
            status: 'approved',
            note: 'TEST ONLY - cancellation approved',
            settlement_checked: true
        }
    );

    assert.equal(approved.status, 'refund_pending');
    assert.equal(approved.refund_amount_paise, 10000);

    console.log('PASS: Refund pending');

    // Test 7: Simulated refund completion
    const refundPath =
        `/owner/cancellations/${cancellation.id}/refund`;

    const refundBody = {
        refund_reference: 'TEST-REFUND-001',
        refunded_paise: 10000,
        verified: true
    };

    const refunded = await jsonRequest(
        refundPath,
        owner,
        'POST',
        refundBody
    );

    assert.equal(refunded.status, 'refunded');

    console.log('PASS: Refund completed');

    // Test 8: Duplicate refund blocked
    const duplicate = await request(
        refundPath,
        owner,
        'POST',
        refundBody
    );

    assert.equal(duplicate.status, 404);

    console.log('PASS: Duplicate refund blocked');

    console.log('\nAll 8 payment flow tests passed!');
}

try {

    await run();

} catch (error) {

    console.error('TEST FAILED:', error.message);
    process.exitCode = 1;

} finally {

    if (server) {
        server.kill();
    }

    // Delete only the temporary database created for testing
    if (
        mongoose.connection.readyState === 1 &&
        mongoose.connection.name === dbName &&
        dbName.startsWith('stayplex_test_')
    ) {
        await mongoose.connection.dropDatabase();
        console.log('Temporary test database cleaned up');
    }

    await mongoose.disconnect();
}