-- Security Hardening Migration (2026-12-29)
-- Fixes Supabase Security Advisor findings on sds-tamhar-cms (nkoxqnqclwbaiexfgthl):
-- 1. Enable RLS + policies on public.contact_info and public.ppdb_settings
-- 2. Remove overly permissive anon policies on student/financial/grade tables
--    (keeps "Allow anon read subjects" as non-PII curriculum data used by teacher_subjects)
-- 3. Convert SECURITY DEFINER views to security_invoker = true
-- 4. Pin search_path on functions and restrict SECURITY DEFINER RPC execution
-- 5. Harden handle_new_user() to never trust user-editable raw_user_meta_data->>'role'
-- 6. Replace deprecated auth.role() = 'authenticated' policies on teachers* tables
-- 7. Add explicit WITH CHECK to school_profiles UPDATE policy

-- ============================================
-- 1. Enable RLS on contact_info & ppdb_settings
-- ============================================
ALTER TABLE public.contact_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ppdb_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read contact info" ON public.contact_info;
CREATE POLICY "Public can read contact info"
  ON public.contact_info FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage contact info" ON public.contact_info;
CREATE POLICY "Authenticated users can manage contact info"
  ON public.contact_info FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Public can read ppdb settings" ON public.ppdb_settings;
CREATE POLICY "Public can read ppdb settings"
  ON public.ppdb_settings FOR SELECT
  TO anon
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can manage ppdb settings" ON public.ppdb_settings;
CREATE POLICY "Authenticated users can manage ppdb settings"
  ON public.ppdb_settings FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- 2. Remove dangerous anon policies on PII/financial tables
-- ============================================
DROP POLICY IF EXISTS "Anon users can manage invoices" ON public.invoices;
DROP POLICY IF EXISTS "Allow anon read students" ON public.students;
DROP POLICY IF EXISTS "Allow public read students" ON public.students;
DROP POLICY IF EXISTS "Allow anon read report_cards" ON public.report_cards;
DROP POLICY IF EXISTS "Allow anon read report_card_grades" ON public.report_card_grades;
DROP POLICY IF EXISTS "Allow anon read academic_grades" ON public.academic_grades;
DROP POLICY IF EXISTS "Allow anon read attendance_logs" ON public.attendance_logs;

-- ============================================
-- 3. Switch views to security_invoker = true (Postgres 15+)
-- ============================================
ALTER VIEW public.class_overview SET (security_invoker = true);
ALTER VIEW public.class_rankings SET (security_invoker = true);
ALTER VIEW public.student_summary SET (security_invoker = true);

-- ============================================
-- 4. Pin search_path & harden functions
-- ============================================
ALTER FUNCTION public.get_current_user_role() SET search_path = public;
ALTER FUNCTION public.update_profiles_updated_at() SET search_path = public;
ALTER FUNCTION public.update_school_profiles_updated_at() SET search_path = public;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Always default to least-privileged role; role elevation happens only via server-side service_role
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'viewer'::public.user_role
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    updated_at = now();

  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_current_user_role() FROM PUBLIC, anon;

-- ============================================
-- 5. Replace deprecated auth.role() policies on teachers* tables
-- ============================================
DROP POLICY IF EXISTS "Admins can manage teachers" ON public.teachers;
CREATE POLICY "Admins can manage teachers"
  ON public.teachers FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage teacher subjects" ON public.teacher_subjects;
CREATE POLICY "Admins can manage teacher subjects"
  ON public.teacher_subjects FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage teacher classrooms" ON public.teacher_classrooms;
CREATE POLICY "Admins can manage teacher classrooms"
  ON public.teacher_classrooms FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage teacher expertise" ON public.teacher_expertise;
CREATE POLICY "Admins can manage teacher expertise"
  ON public.teacher_expertise FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- 6. Add explicit WITH CHECK to school_profiles UPDATE policy
-- ============================================
DROP POLICY IF EXISTS "Admins can update school_profiles" ON public.school_profiles;
CREATE POLICY "Admins can update school_profiles"
  ON public.school_profiles FOR UPDATE
  TO authenticated
  USING (public.get_current_user_role() IN ('super_admin', 'admin'))
  WITH CHECK (public.get_current_user_role() IN ('super_admin', 'admin'));
