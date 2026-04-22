DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'facility_category') THEN
    CREATE TYPE facility_category AS ENUM ('football', 'cricket', 'padel');
  END IF;
END
$$;

CREATE TABLE facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  category facility_category NOT NULL,
  city VARCHAR(100) NOT NULL,
  address TEXT,
  rate_per_hour NUMERIC(10, 2) NOT NULL,
  operating_days TEXT[] NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
