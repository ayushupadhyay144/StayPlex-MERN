# StayPlex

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

Developed by **Ayush Upadhyay**.

---

## Project Objective

StayPlex aims to address real-world accommodation challenges:

- Difficulty finding suitable hotels and rental properties.
- Lack of direct communication between tenants and owners.
- Manual booking and rental management.
- Lack of organized payment records and receipts.
- Difficulty managing monthly rent and rental agreements.
- Lack of reliable accommodation reviews.

---

## Key Features

### Customer Dashboard

- Account registration with email OTP verification
- Secure login and password reset
- Personal profile editing
- Profile photo upload using Cloudinary
- Secure password change with current password verification
- Advanced property search and filters
- Map-based property discovery
- Property comparison and wishlist
- Hotel booking and rental applications
- Direct UPI QR payments
- Monthly rental UPI payments
- UPI transaction reference submission
- Pay at Property option
- Booking cancellation and refund tracking
- Downloadable booking vouchers and payment receipts
- Customer-owner messaging
- Digital rental agreement review and acceptance
- Monthly rent tracking
- Downloadable rent payment receipts
- Property reviews and star ratings
- Support tickets

### Owner Dashboard

- Property registration and listing management
- Multiple property photo uploads
- Property editing, archive and restore
- Booking confirmation and rejection
- Rental application management
- UPI payment settings
- Manual booking payment verification
- Online monthly rent payment verification
- Cash and bank transfer rent payment records
- Cancellation and refund management
- Rental agreement generation
- Tenant management
- Monthly rent schedule generation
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

### Reviews and Ratings

- One-to-five-star property ratings
- Customer review submission
- Eligibility based on confirmed past bookings
  or accepted rental agreements that have started
- Duplicate review prevention
- Property owners cannot review their own listings
- Automatic average rating calculation
- Direct review publishing
- Backend review removal functionality for administrators

### Profile Management

- Personal name editing
- Cloudinary-based profile photo upload
- Profile photo replacement
- Updated account information in the dashboard and header
- Password change with current password verification
- Invalidation of older sessions after password changes
- Protected email address and phone number fields

### Additional Features

- Responsive mobile and desktop interface
- English and Hindi language support
- Light and dark themes
- Rule-based StayPlex Assistant
- Transactional email notifications
- PDF document generation
- Consistent file upload styling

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
| Cloudinary | Property and profile image storage |
| Brevo | Transactional emails and OTP |
| Nodemailer | Alternative email delivery |
| QRCode | UPI QR generation |
| PDFKit | PDF documents and receipts |
| React Query | API data management |
| React Router | Application routing |
| Leaflet | Interactive maps |
| Git & GitHub | Version control |
| Render | Cloud deployment |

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

## Hotel Payment Workflow

1. Customer submits a booking request.
2. Property owner confirms the booking.
3. Customer selects UPI or Pay at Property.
4. A UPI QR code is generated using approved
   payment details and the booking amount.
5. Customer submits the transaction reference.
6. Owner verifies the actual received payment.
7. Customer can download a PDF payment receipt.

---

## Monthly Rental Payment Workflow

1. Customer submits a long-stay rental application.
2. Property owner approves the application.
3. Owner generates a rental agreement.
4. Customer reviews and accepts the agreement.
5. StayPlex automatically generates the monthly rent schedule.
6. Customer selects an unpaid rental period.
7. A UPI QR code is generated using approved payment settings.
8. Customer submits the UPI transaction reference.
9. Owner verifies the received payment.
10. The rental period is marked as paid.
11. Customer can download a PDF rent receipt.

UPI payments are transferred directly to the authorized
recipient using an external UPI application.

Payment verification and refunds require manual action.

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
- Cross-module UPI reference validation
- Database transactions for critical rental payment operations
- Duplicate monthly rent payment prevention
- Unauthorized payment receipt access prevention
- Review eligibility validation
- Duplicate review protection
- Current password verification before password changes
- Session invalidation after password changes
- Notification ownership validation

---

## Local Installation

### Prerequisites

- Node.js
- npm
- Git
- MongoDB Atlas account
- Cloudinary account
- Brevo account

### Clone Repository

```bash
git clone https://github.com/ayushupadhyay144/StayPlex-MERN.git
cd StayPlex-MERN
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a template
and configure your own credentials.

Never commit environment secrets to GitHub.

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

## Testing and Quality Assurance

The project includes automated tests and isolated
integration tests for important business workflows.

### Latest Release Validation

| Test Suite | Passed |
|---|---:|
| Hotel payment and cancellation workflow | 8 |
| Rental and online rent payment workflow | 22 |
| Property reviews and ratings | 8 |
| Profile and notification security checks | 5 |
| **Total** | **43** |

An additional six property catalog and booking calculation
tests passed during earlier development testing.

### Integration Test Commands

Run from the backend directory:

```bash
node payment-flow.test-manual.js
node rent-flow.test-manual.js
```

Use a development database connection with permissions
for isolated temporary test databases.

The integration tests do not transfer real money.

The project has also undergone manual testing of
registration, authentication, property management,
booking, email notifications, UPI payments, messaging,
profile editing, photo uploads and PDF downloads.

The frontend production build has been completed successfully.

---

## Current Development Status

- Rental UPI payments implemented and tested
- Property reviews and ratings implemented
- Profile editing and photo uploads implemented
- Secure password change implemented
- Live deployment available on Render
- Notification backend partially implemented
- Notification bell frontend pending
- Automated rent reminders pending
- Generative AI chatbot pending

---

## Project Scope and Limitations

StayPlex is an educational and portfolio project.

- Only authorized property listings should accept
  real reservations and payments.
- Payment verification and refunds require manual action.
- Rental agreement acceptance is not a certified
  electronic signature service.
- The StayPlex Assistant currently uses rule-based responses.
- Complete live rental payment workflow verification
  remains a release follow-up task.
- Further security, compliance and scalability reviews
  are required before commercial operation.

---

## Future Enhancements

- Complete in-app notification bell
- Automated monthly rent reminders
- Generative AI-powered accommodation assistant
- AI-powered accommodation recommendations
- Payment gateway integration
- Automated payment verification and refunds
- Admin review moderation interface
- Advanced analytics
- Multilingual expansion
- Mobile application

---

## Developer

**Ayush Upadhyay**

BCA Student | Full Stack Developer

Lucknow, Uttar Pradesh, India

GitHub:
https://github.com/ayushupadhyay144

Designed and developed as a full-stack
development and portfolio project.

---

© 2026 StayPlex

Find Your Stay. Anywhere in India.