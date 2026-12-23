-- A identidade do rate limit pode incluir um prefixo de contexto (ex.: conta:<hash>).
ALTER TABLE cinema_admin_login_rate_limits ALTER COLUMN ip_hash TYPE TEXT;
