# Parkly – PRD

## Original problem statement
Read /app/memory/product/requirements.md and build it. (Parkly: a Slovenian platform for finding, reserving and renting private parking spaces in Ljubljana, built for the EMP university course.)

## User choices
- JWT email/password auth
- Emergent Object Storage for photos
- Password reset is simulated: the reset link is shown in the app

## Architecture
- Backend (FastAPI):
  - `server.py`: listings, search, bookings, owner dashboard, uploads
  - `auth.py`: JWT in httpOnly cookies, refresh, brute-force lockout, reset
  - `models.py`: BaseDocument/PyObjectId models
  - `seed.py`: 10 demo listings, 2 demo users, 3 demo bookings
  - `storage.py`: Emergent object storage
  - `payments.py`: SimulatedPaymentProvider, ready to swap for Stripe
- Frontend (React, react-leaflet + OpenStreetMap, shadcn):
  - Pages: Home, Search (split map), ListingDetail with BookingWidget and CheckoutDialog, BookingConfirmation, MyBookings, OwnerDashboard, ListingEditor, Login, Register, Forgot/Reset password, Profile
- Times are in Europe/Ljubljana and stored as UTC. Price = hours × rate + 1,50 € service fee. Cancellation is allowed up to 1 h before the start.

## Implemented (2026-11-11)
- All phases 1–4 of the requirements, tested end-to-end (iteration_1: backend 28/29 tests, frontend 100%)
- Fixes after testing:
  - Brute-force lockout now reads the IP from X-Forwarded-For
  - Bearer token is accepted when the cookie is stale
  - Owner dashboard N+1 query removed
  - Slovenian plurals corrected
  - Card heights aligned

## Backlog
- P1: Stripe test-mode provider (implement the `payments.py` interface)
- P1: Real email for password reset (Resend/SendGrid)
- P2: DB-level booking conflict guard for multi-worker deployments (currently an in-process lock)
- P2: Blocked dates or exceptions in availability, reviews and ratings, multi-city support, QR entry pass
