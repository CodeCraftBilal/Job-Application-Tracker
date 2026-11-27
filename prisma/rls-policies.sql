-- JobTrack Supabase Row Level Security (RLS) Defense-in-Depth Policies
-- Run this SQL in your Supabase SQL Editor AFTER running Prisma migrations.
--
-- Why: JobTrack uses NextAuth.js v4 + Prisma on the server (bypassing PostgREST).
-- Enabling RLS without permissive anon/authenticated policies blocks any accidental
-- direct client access through Supabase's public PostgREST Data API while allowing
-- Prisma's privileged server connection (postgres/service role) to operate normally.

ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Account" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VerificationToken" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Folder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "JobApplication" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomField" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CustomFieldValue" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApplicationStatusHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Resume" ENABLE ROW LEVEL SECURITY;

-- Revoke direct table privileges from Supabase public roles (anon & authenticated)
REVOKE ALL ON TABLE "User" FROM anon, authenticated;
REVOKE ALL ON TABLE "Account" FROM anon, authenticated;
REVOKE ALL ON TABLE "Session" FROM anon, authenticated;
REVOKE ALL ON TABLE "VerificationToken" FROM anon, authenticated;
REVOKE ALL ON TABLE "Folder" FROM anon, authenticated;
REVOKE ALL ON TABLE "JobApplication" FROM anon, authenticated;
REVOKE ALL ON TABLE "CustomField" FROM anon, authenticated;
REVOKE ALL ON TABLE "CustomFieldValue" FROM anon, authenticated;
REVOKE ALL ON TABLE "ApplicationStatusHistory" FROM anon, authenticated;
REVOKE ALL ON TABLE "Resume" FROM anon, authenticated;
