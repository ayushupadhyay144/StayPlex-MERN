# StayPlex 🏡

### Find Your Stay. Anywhere in India.

## Live Website

[Visit StayPlex](https://stayplex-mern.onrender.com)

Hosted on Render with MongoDB Atlas, Cloudinary and Brevo.
The free hosting instance may take a minute to wake up.

StayPlex is a full-stack accommodation booking and rental
management platform built using the MERN stack.

It connects customers and property owners through a unified
platform for discovering, booking, listing and managing
hotels, PGs, hostels, rooms, flats and apartments.

Developed by Ayush Upadhyay.

---

## Project Objective

StayPlex aims to address real-world accommodation challenges:

- Difficulty finding suitable hotels and rental properties.
- Lack of direct communication between tenants and owners.
- Manual booking and rental management.
- Lack of organized payment records and receipts.
- Difficulty managing monthly rent and rental agreements.

---

## Key Features

### Customer Dashboard

- Account registration with real email OTP verification
- Secure login and password reset
- Advanced property search and filters
- Map-based property discovery
- Property comparison and wishlist
- Hotel booking and rental applications
- Direct UPI QR payments
- Pay at Property option
- Booking cancellation and refund tracking
- Downloadable booking vouchers and payment receipts
- Customer-owner messaging
- Digital rental agreement review and acceptance
- Monthly rent tracking
- Support tickets

### Owner Dashboard

- Property registration and listing management
- Multiple property photo uploads
- Property editing, archive and restore
- Booking confirmation and rejection
- Rental application management
- UPI payment settings
- Manual payment verification
- Cancellation and refund management
- Rental agreement generation
- Tenant management
- Monthly rent collection records
- Downloadable rent receipts
- Customer communication

### Admin Dashboard

- Role-based administrative access
- Platform overview and statistics
- User management and search
- Owner application approval
- Property listing moderation
- UPI payment settings approval
- Coupon and offer management
- Customer support ticket management

### Additional Features

- Responsive mobile and desktop interface
- English and Hindi language support
- Light and dark themes
- Rule-based StayPlex Assistant
- Automated transactional email notifications
- PDF document generation

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Vite | Frontend build tooling |
| Tailwind CSS | Responsive UI |
| JavaScript | Application logic |
| Node.js | Backend runtime |
| Express.js | REST APIs |
| MongoDB Atlas | Cloud database |
| Mongoose | Database modeling |
| JWT | Authentication |
| Bcrypt.js | Password hashing |
| Zod | Input validation |
| Cloudinary | Property image storage |
| Brevo | Transactional emails and OTP |
| Nodemailer | Alternative email delivery |
| QRCode | UPI QR generation |
| PDFKit | PDF documents and receipts |
| React Query | API data management |
| React Router | Application routing |
| Leaflet | Interactive maps |
| Git & GitHub | Version control |

---

## System Architecture

```text
React Frontend
      |
      v
Express REST API
      |
      +---- MongoDB Atlas
      |
      +---- Cloudinary
      |
      +---- Brevo Email API
      |
      +---- UPI QR Generator
      |
      +---- PDF Document Generator
```

---

## Payment Workflow

1. Customer submits a booking request.
2. Property owner confirms the booking.
3. Customer selects UPI or Pay at Property.
4. For UPI, a QR code is generated using approved
   payment details and the booking amount.
5. Customer submits the transaction reference.
6. Owner verifies the actual received payment.
7. Customer can download a PDF payment receipt.

UPI payments are transferred directly to the authorized
recipient. Payment verification and refunds are manual.

StayPlex does not currently use a payment gateway or
automated bank transaction verification.

---

## Security Features

- JWT-based authentication
- HTTP-only authentication cookies
- Password hashing
- Role-based access control
- Email OTP verification
- API rate limiting
- Helmet security middleware
- Server-side input validation
- Request origin validation
- Environment-based secret management
- Property ownership authorization
- Duplicate payment reference protection

---

## Local Installation

### Prerequisites

- Node.js
- npm
- Git
- MongoDB Atlas account
- Cloudinary account
- Brevo account

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a template
and configure your own credentials.

Start the backend:

```bash
npm run dev
```

Backend URL:

http://localhost:5000

### Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

---

## Production Build

```bash
cd frontend
npm run build
```

---

## Testing

The project includes automated and isolated integration
tests for important business workflows.

| Test Suite | Passed |
|---|---|
| Property catalog and booking calculations | 6 |
| Payment and cancellation workflow | 8 |
| Tenant rent management workflow | 9 |
| Total | 23 |

The project has also undergone manual testing of
registration, authentication, property management,
booking, email notifications, UPI payments,
messaging and PDF downloads.

---

## Project Scope and Limitations

StayPlex is an educational and portfolio project.

- Only authorized property listings should accept
  real reservations and payments.
- Payment verification and refunds require manual action.
- Rental agreement acceptance is not a certified
  electronic signature service.
- The StayPlex Assistant uses rule-based responses.
- Further security, compliance and scalability reviews
  are required before commercial operation.

---

## Future Enhancements

- Payment gateway integration
- Automated payment verification and refunds
- Advanced analytics
- AI-powered accommodation recommendations
- Property reviews and ratings
- Multilingual expansion
- Mobile application

---

## Developer

**Ayush Upadhyay**

BCA Student | Full Stack Developer

Lucknow, Uttar Pradesh, India

Designed and developed as a real-world full-stack
development and portfolio project.

---

© 2026 StayPlex

Find Your Stay. Anywhere in India.