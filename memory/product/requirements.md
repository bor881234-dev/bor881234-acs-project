# Requirements: Parkly

## Round 2 – Mobile app
User: "Continue with building a mobile app". Mirror the existing Parkly web app as an Expo mobile app in /app/mobile/, using the same backend, same Slovenian text, design rules and demo accounts.

Web app (React + FastAPI + MongoDB). The user's full original brief is below verbatim; it is the authoritative spec.

## Core Value
A platform for finding, reserving, and renting private parking spaces, initially focused on Ljubljana, Slovenia, with architecture supporting expansion to other cities. Built for a university course in Electronic and Mobile Business (EMP) to demonstrate a complete digital business process: listings, search, availability management, reservations, and payments. "Build a real, working full-stack application, not just a landing page or a static prototype."

## Personas & Roles
- Drivers: search parking, make reservations, view current and previous reservations, cancel eligible reservations, manage profile.
- Parking owners: add parking spaces, upload photos, set prices and availability, edit or remove listings, view reservations, track earnings from completed bookings.
- One account can both book parking and list its own parking spaces.

## Features
(User's words, sections 2–9)
- Homepage: hero headline "Parkiraj brez skrbi.", subtitle "Poišči in rezerviraj svoje parkirno mesto še pred prihodom.", large location search input, date and time selectors, primary button "Poišči parkirišče", illustration or map-inspired design. Sections: How Parkly works in three steps; featured parking spaces; advantages of booking in advance; section encouraging owners to rent out unused spaces; modern footer.
- Interactive map: Leaflet + OpenStreetMap (no paid key). Centered on Ljubljana; markers with price indicators; clicking marker shows preview; clicking card highlights location on map; search by location/address; filters for price, date, time, parking type; desktop split-screen (results left, map right); mobile map/list toggle. Only show spaces available during the requested booking period.
- Parking details page: name, photos, address and map position, description, hourly price, type (outdoor, covered, garage), available dates and times, optional features (EV charging, security cameras), owner info, booking form. Total price clear before confirming.
- Authentication: registration, login/logout, password reset if supported, user profile, secure password handling, protected pages.
- Reservation flow: find space → select date and start/end time → availability check → total price calculation → review → confirm + simulated payment → saved to DB → booking confirmation. Prevent overlapping confirmed reservations for the same space; validate start/end times; prevent bookings in the past; accurate prices; Europe/Ljubljana timezone; clear confirmation and error messages; users view and manage bookings.
- Payments: simulated payment only, realistic checkout, no real money. Show location, reservation period, hourly rate, total price, payment confirmation. Save booking with appropriate payment status. Keep architecture ready for future Stripe test-mode. Do not request or store real payment card information.
- Owner dashboard: overview of spaces, add new space, edit listings, manage available days and hours, upcoming reservations, completed reservations, estimated earnings. Adding a space: name, address, location on map, description, photos, parking type, hourly price, available times. Uploaded photos stored persistently and accessible after reloads.
- User dashboard "Moje rezervacije": upcoming reservations, booking history, reservation details, payment status, cancel when permitted, get directions to parking location.
- Backend: persistent storage for users, listings, images, availability schedules, reservations, payment records. Users can only modify their own listings and reservations; backend validation; safe conflict checks; auth enforced; no secrets in frontend.

## Critical user flow
A new user can: register → search parking in Ljubljana → view spaces on interactive map → select a space → choose date and time → complete simulated payment → receive confirmed reservation → view it in account. An owner can publish a parking space and receive reservations from other users.

## UI/UX Rules
- Premium, modern, inspired by Airbnb, Bolt, modern parking services. Mobile-first, fully responsive.
- Dark navy #14213D primary; fresh green #22C55E for available spaces and primary actions; light background #F8FAFC.
- Rounded cards, subtle shadows, modern icons, smooth animations, attractive typography, consistent spacing.
- High-quality loading, empty, success, and error states. Should feel like a real startup product.
- All user-facing text in Slovenian. EUR prices, European date format, 24-hour time.
- All buttons/links must work; forms validated; useful notifications; accessible.

## Integrations
- Maps: Leaflet + OpenStreetMap (free).
- Payments: simulated (Stripe-ready architecture for later).
- No IoT sensors, automatic barriers, license plate recognition, or expensive third-party services.

## Edge Cases
- Overlapping reservations, past bookings, invalid start/end times, unauthorized edits.

## Seed Data
- ~10 realistic demonstration listings across Ljubljana (Center, Bežigrad, Vič, Šiška, BTC, Trnovo, Moste), each with sample price, description, image, coordinates, availability schedule. Clearly marked as demonstration listings, not verified real offers.
- Demo account(s) or simple way to test both driver and owner workflows.

## Build order (user's priorities)
Phase 1 foundation (design system, homepage, navigation, responsive, DB, auth) → Phase 2 core (map, listings, search/filters, details, owner listing management) → Phase 3 business process (availability, reservations, simulated payments, confirmations, dashboards) → Phase 4 testing and polish (full journeys, conflicts, auth, mobile, visual). "Do not stop after generating only a design or development plan."
