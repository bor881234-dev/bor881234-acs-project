# Auth testing (Parkly)
- Users: lastnik@parkly.si / Lastnik123! (admin/owner), voznik@parkly.si / Voznik123! (driver)
- mongosh: use test_database; db.users.find({}, {email:1, role:1, password_hash:1}) -> hashes start with $2b$
- Indexes: users.email unique, login_attempts.identifier, password_reset_tokens.expires_at TTL
- curl -c c.txt -X POST $URL/api/auth/login -H 'Content-Type: application/json' -d '{"email":"voznik@parkly.si","password":"Voznik123!"}'; curl -b c.txt $URL/api/auth/me
- 5 failed logins -> 429 lockout 15 min
- forgot-password returns reset_token (simulated email); reset-password {token,password}
