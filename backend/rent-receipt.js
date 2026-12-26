import PDFDocument from 'pdfkit';

export function generateRentReceipt(payment, agreement) {

    return new Promise((resolve, reject) => {

        const doc = new PDFDocument({
            size: 'A4',
            margin: 50
        });

        const chunks = [];

        doc.on('data', chunk => chunks.push(chunk));

        doc.on('end', () => {
            resolve(Buffer.concat(chunks));
        });

        doc.on('error', reject);

        doc
            .fontSize(28)
            .fillColor('#0f766e')
            .text('StayPlex');

        doc
            .fontSize(10)
            .fillColor('#64748b')
            .text('Find Your Stay. Anywhere in India.');

        doc.moveDown(2);

        doc
            .fontSize(22)
            .fillColor('#111827')
            .text('Monthly Rent Receipt');

        doc.moveDown();

        doc
            .fontSize(13)
            .fillColor('#15803d')
            .text('PAYMENT VERIFIED');

        doc.moveDown();

        doc.fontSize(11).fillColor('#111827');

        doc.text(`Receipt ID: ${payment.receipt_code}`);

        doc.text(`Agreement ID: ${agreement.agreement_code}`);

        doc.text(`Tenant: ${agreement.tenant_name}`);

        doc.text(`Owner: ${agreement.owner_name}`);

        doc.text(`Property: ${agreement.property_title}`);

        doc.text(`Address: ${agreement.property_address}`);

        doc.moveDown();

        doc.text(`Rental Month: ${payment.period_index + 1}`);

        doc.text(`Rent Due Date: ${payment.due_date}`);

        doc.text(`Payment Method: ${payment.method.toUpperCase()}`);

        doc.text(
            `Payment Verified On: ${
                new Date(payment.paid_at)
                    .toLocaleDateString('en-IN', {
                        timeZone: 'Asia/Kolkata'
                    })
            }`
        );

        if (payment.payment_reference) {
            doc.text(
                `Transaction Reference: ${payment.payment_reference}`
            );
        }

        doc.moveDown(2);

        doc.fontSize(13);

        doc.text(
            `Monthly Rent: INR ${agreement.monthly_rent.toFixed(2)}`
        );

        doc.text(
            `Maintenance: INR ${(agreement.maintenance ?? 0).toFixed(2)}`
        );

        doc.moveDown();

        doc
            .fontSize(20)
            .fillColor('#0f766e')
            .text(
                `Total Paid: INR ${(payment.amount_paise / 100).toFixed(2)}`
            );

        doc.moveDown(2);

        doc
            .fontSize(10)
            .fillColor('#64748b')
            .text(
                'This receipt records rent payment verified by the property owner. It is not a bank-generated receipt or GST tax invoice.'
            );

        doc.moveDown(2);

        doc.text('Thank you for choosing StayPlex!');
        doc.text('Founded and developed by Ayush Upadhyay');

        doc.end();
    });
}