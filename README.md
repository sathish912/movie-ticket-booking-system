# Movie Ticket Booking System (BookMyShow Clone)

Full stack web app with:
- User dashboard (browse movies, book seats, booking history)
- Admin dashboard (manage movies/theaters/screens/shows, view bookings/users/stats)
- JWT auth with role-based route protection
- Seat conflict protection (prevents double booking)
- QR-like ticket code generation for each booking

## Tech Stack

- Frontend: React, React Router, Axios, Bootstrap
- Backend: FastAPI, SQLAlchemy
- Database: MySQL

## Project Structure

- `backend/` FastAPI server
- `frontend/` React app

## Backend Setup

1. Create MySQL database:
   - `CREATE DATABASE msdb;`

2. Configure environment variables (PowerShell example):
   - `$env:DATABASE_URL="mysql+pymysql://root:mysql%402026@localhost:3306/msdb"`
   - `$env:SECRET_KEY="your-very-strong-secret"`

3. Install dependencies and run:
   - `cd backend`
   - `python -m venv .venv`
   - `.venv\Scripts\activate`
   - `pip install -r requirements.txt`
   - `uvicorn app.main:app --reload`

Backend runs at `http://127.0.0.1:8000`

## Frontend Setup

1. Install dependencies:
   - `cd frontend`
   - `npm install`

2. Start development server:
   - `npm run dev`

Frontend runs at `http://127.0.0.1:5173`

## API Endpoints

### Auth
- `POST /register`
- `POST /login`

### Movies
- `GET /movies`
- `GET /movies/{id}`
- `POST /movies` (Admin)
- `PUT /movies/{id}` (Admin)
- `DELETE /movies/{id}` (Admin)

### Shows
- `POST /shows` (Admin)
- `GET /shows`
- `GET /shows/{id}/seats`

### Theaters / Screens
- `POST /admin/theaters` (Admin)
- `POST /admin/screens` (Admin)

### Bookings
- `POST /bookings` (User)
- `GET /bookings` (User history)

### Admin
- `GET /admin/bookings`
- `GET /admin/users`
- `GET /admin/stats`

## Role Behavior

- Register using an email ending with `@admin.com` to create an admin user.
- Other registrations become normal users.

## Assignment Features Covered

- Authentication & Authorization
- Protected Routes
- User Dashboard
- Admin Dashboard
- Booking System with seat locking/conflict handling
- Search / Filter / Sort
- Validation and error handling
- Basic responsive UI

## Optional Features Included

- Basic seat layout
- Ticket code generation (QR-ready token string)

## Notes

- To use real QR images, integrate `qrcode` library and store generated image URL/path.
- For real-time movie reminders, integrate WebSockets or polling + notification service.
