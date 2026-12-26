import PDFDocument from 'pdfkit';

export function generateBookingVoucher(booking, property) {
    return new Promise((resolve, reject) => {

        const doc = new PDFDocument({
            size: 'A4',
            margin: 50
        });

        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // StayPlex Branding
        doc.fillColor('#0f766e')
            .fontSize(32)
            .text('StayPlex');

        doc.fillColor('#64748b')
            .fontSize(11)
            .text('Find Your Stay. Anywhere in India.');

        doc.moveDown(2);

        // Voucher Heading
        doc.fillColor('#111827')
            .fontSize(22)
            .text('Booking Confirmation');

        doc.moveDown();

        // Booking Status
        doc.fillColor('#16a34a')
            .fontSize(14)
            .text('Status: CONFIRMED');

        doc.moveDown();

        // Booking Details
        doc.fillColor('#111827').fontSize(12);

        doc.text(`Booking ID: ${booking.booking_code}`);
        doc.text(`Guest Name: ${booking.guest_name}`);
        doc.text(`Phone: ${booking.guest_phone}`);

        doc.moveDown();

        // Property Details
        doc.fontSize(16).text('Property Details');
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Property: ${property.title}`);
        doc.text(`Address: ${property.address}`);
        doc.text(`City: ${property.city}`);
        doc.text(`State: ${property.state}`);

        doc.moveDown();

        // Reservation Details
        doc.fontSize(16).text('Reservation Details');
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Check-in: ${booking.check_in}`);
        doc.text(`Check-out: ${booking.check_out}`);
        doc.text(`Nights: ${booking.nights}`);
        doc.text(`Rooms: ${booking.rooms}`);
        doc.text(`Guests: ${booking.guests}`);

        doc.moveDown();

        // Price Details
        doc.fontSize(16).text('Price Details');
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Price per night: INR ${booking.nightly_price}`);
        doc.text(`Subtotal: INR ${booking.subtotal}`);
        doc.text(`Discount: INR ${booking.discount || 0}`);

        doc.moveDown();

        doc.fillColor('#0f766e')
            .fontSize(18)
            .text(`Total Amount: INR ${booking.total}`);

        doc.moveDown(2);

        doc.fillColor('#64748b')
            .fontSize(10)
            .text(
                'This is a booking confirmation voucher, not a payment receipt or tax invoice.'
            );

        doc.moveDown();

        doc.text('Thank you for choosing StayPlex!');
        doc.text('Founded and developed by Ayush Upadhyay');

        doc.end();
    });
}

export function generatePaymentReceipt(payment, booking, property) {

    return new Promise((resolve, reject) => {

        const doc = new PDFDocument({
            size: 'A4',
            margin: 50
        });

        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Branding
        doc.fillColor('#0f766e')
            .fontSize(32)
            .text('StayPlex');

        doc.fillColor('#64748b')
            .fontSize(11)
            .text('Find Your Stay. Anywhere in India.');

        doc.moveDown(2);

        doc.fillColor('#111827')
            .fontSize(24)
            .text('Payment Receipt');

        doc.moveDown();

        doc.fillColor('#16a34a')
            .fontSize(16)
            .text('PAYMENT VERIFIED');

        doc.moveDown();

        doc.fillColor('#111827').fontSize(12);

        doc.text(`Receipt ID: ${payment.receipt_code}`);
        doc.text(`Booking ID: ${booking.booking_code}`);
        doc.text(`Customer: ${booking.guest_name}`);
        doc.text(`Property: ${property.title}`);
        doc.text(`Address: ${property.address}`);

        doc.moveDown();

        doc.text(`Check-in: ${booking.check_in}`);
        doc.text(`Check-out: ${booking.check_out}`);

        doc.moveDown();

        doc.fontSize(16).text('Payment Information');

        doc.moveDown(0.5);

        doc.fontSize(12);

        doc.text(
            `Method: ${payment.method === 'upi'
                ? 'UPI Payment'
                : 'Pay at Property'}`
        );

        if (payment.recipient_name) {
            doc.text(`Receiver: ${payment.recipient_name}`);
        }

        if (payment.utr) {
            doc.text(`UPI Reference: ${payment.utr}`);
        }

        doc.text(
            `Payment verified on: ${new Date(payment.paid_at)
                .toLocaleDateString('en-IN', {
                    timeZone: 'Asia/Kolkata'
                })}`
        );

        doc.moveDown();

        doc.fillColor('#0f766e')
            .fontSize(22)
            .text(
                `Amount Paid: INR ${(payment.amount_paise / 100).toFixed(2)}`
            );

        doc.moveDown(2);

        doc.fillColor('#64748b')
            .fontSize(10)
            .text(
                'Payment receipt based on verification by the property owner. This is not a bank-generated receipt or GST tax invoice.'
            );

        doc.moveDown();

        doc.text('Thank you for choosing StayPlex!');
        doc.text('Founded and developed by Ayush Upadhyay');

        doc.end();
    });
}

export function generateRentalAgreement(agreement) {

    return new Promise((resolve, reject) => {

        const doc = new PDFDocument({
            size: 'A4',
            margin: 50
        });

        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Branding
        doc.fillColor('#0f766e')
            .fontSize(32)
            .text('StayPlex');

        doc.fillColor('#64748b')
            .fontSize(11)
            .text('Find Your Stay. Anywhere in India.');

        doc.moveDown(2);

        doc.fillColor('#111827')
            .fontSize(22)
            .text('Rental Agreement Draft');

        doc.fontSize(11)
            .text('Proposed Rental Terms - Not a Signed Lease');

        doc.moveDown();

        doc.fontSize(12)
            .text(`Agreement ID: ${agreement.agreement_code}`);

        doc.text(`Status: ${agreement.status.toUpperCase()}`);

        doc.moveDown();

        doc.fontSize(16).text('Parties');
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Owner: ${agreement.owner_name}`);
        doc.text(`Tenant: ${agreement.tenant_name}`);

        doc.moveDown();

        doc.fontSize(16).text('Property Details');
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Property: ${agreement.property_title}`);
        doc.text(`Address: ${agreement.property_address}`);

        doc.moveDown();

        doc.fontSize(16).text('Rental Information');
        doc.moveDown(0.5);

        doc.fontSize(12);
        doc.text(`Move-in Date: ${agreement.move_in}`);
        doc.text(`Duration: ${agreement.duration_months} months`);
        doc.text(`Monthly Rent: INR ${agreement.monthly_rent}`);
        doc.text(`Security Deposit: INR ${agreement.security_deposit}`);
        doc.text(`Maintenance: INR ${agreement.maintenance}`);

        doc.moveDown();

        doc.fontSize(16).text('Proposed Rental Terms');
        doc.moveDown(0.5);

        doc.fontSize(12).text(agreement.terms);

        doc.moveDown();

        if (agreement.responded_at) {

            doc.fontSize(12).text(
                'Customer response recorded on: ' +
                new Date(agreement.responded_at)
                    .toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata'
                    })
            );
        }

        doc.moveDown();

        doc.fillColor('#64748b')
            .fontSize(10)
            .text(
                'This document records proposed rental terms and the customer response in StayPlex. It is not an executed lease or a verified electronic signature. Formal signing and applicable legal requirements must be completed separately.'
            );

        doc.moveDown();

        doc.text('Founded and developed by Ayush Upadhyay');

        doc.end();
    });
}