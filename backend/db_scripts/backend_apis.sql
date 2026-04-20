-- ============================================================================
-- BACKEND API IMPLEMENTATION NOTES
-- ============================================================================
-- The following APIs are implemented in backend/src/index.ts
-- These handle registration, login, and profile functionality
-- ============================================================================

-- API Endpoints:
-- -----------
-- POST /api/register
--   - Inserts into Person table: Name, Email, Contact number, PasswordHash
--   - Inserts into Student table: student id (Roll_No), Person_Persson id, Branch, Year, Hostel
--   - Uses transaction with commit/rollback
--   - Returns JWT token + user data
--
-- POST /api/login
--   - Looks up Person by Email
--   - Compares password with bcrypt
--   - Returns JWT token + user data (Name, Email, Roll_No, Branch, Year, Hostel)
--
-- GET /api/profile
--   - Protected route (requires JWT)
--   - JOINs Person + Student tables
--   - Returns: Name, Email, Contact number, Roll_No, Branch, Year, Hostel
--
-- ============================================================================
-- Sample API Calls for Testing
-- ============================================================================

-- Register a new user:
-- POST http://localhost:4000/api/register
-- Content-Type: application/json
-- {
--   "name": "John Doe",
--   "email": "john123@snu.edu.in",
--   "contact": "9876543210",
--   "password": "test123",
--   "rollNumber": "2410110301",
--   "branch": "B.Tech Computer Science",
--   "year": "2nd Year",
--   "hostel": "GH"
-- }

-- Login:
-- POST http://localhost:4000/api/login
-- Content-Type: application/json
-- {
--   "email": "john123@snu.edu.in",
--   "password": "test123"
-- }

-- Get Profile (requires JWT token):
-- GET http://localhost:4000/api/profile
-- Authorization: Bearer <token_from_login>

-- List Auctions:
-- GET http://localhost:4000/api/auctions

-- Get Auction Details:
-- GET http://localhost:4000/api/auctions/<auction_id>

-- Place Bid:
-- POST http://localhost:4000/api/auctions/<auction_id>/bids
-- Content-Type: application/json
-- {
--   "amount": 5000,
--   "personId": 1
-- }
-- ============================================================================