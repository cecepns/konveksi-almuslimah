-- Migration 003: Add for_catalog and for_order flags to materials table
USE konveksi_almuslimah;

ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS for_catalog TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS for_order TINYINT(1) NOT NULL DEFAULT 1;
