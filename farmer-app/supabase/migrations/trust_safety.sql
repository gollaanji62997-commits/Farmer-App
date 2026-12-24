-- Trust & Safety migration

-- Farmer verification flag
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN NOT NULL DEFAULT false;

-- Disputes / complaints table
CREATE TABLE IF NOT EXISTS disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id TEXT,
  raised_by_name TEXT,
  role TEXT,
  issue_type TEXT,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Input store approval status
ALTER TABLE inputs_catalog
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'pending';

-- Preserve existing input items as approved
UPDATE inputs_catalog
SET approval_status = 'approved'
WHERE approval_status IS NULL OR approval_status = 'pending';
