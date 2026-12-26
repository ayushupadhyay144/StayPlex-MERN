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

    console.log('All 9 rent flow tests passed!');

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