-- SETUP DONASI PERAONE PULE
-- Jalankan SATU KALI di Supabase > SQL Editor.
-- Bukti pembayaran disimpan di bucket PRIVATE; service_role key tidak diperlukan.

CREATE TABLE IF NOT EXISTS public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_name text NOT NULL DEFAULT 'Donatur',
  amount bigint NOT NULL CHECK (amount >= 1000),
  is_anonymous boolean NOT NULL DEFAULT false,
  proof_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','verified','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  verified_by uuid REFERENCES auth.users(id)
);
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "donation public submit" ON public.donations;
CREATE POLICY "donation public submit" ON public.donations
FOR INSERT TO anon, authenticated
WITH CHECK (status = 'pending' AND amount >= 1000 AND length(proof_path) > 0);

DROP POLICY IF EXISTS "donation public verified read" ON public.donations;
CREATE POLICY "donation public verified read" ON public.donations
FOR SELECT TO anon, authenticated
USING (status = 'verified' OR (auth.uid() IS NOT NULL AND public.is_peraone_admin()));

DROP POLICY IF EXISTS "donation officer update" ON public.donations;
CREATE POLICY "donation officer update" ON public.donations
FOR UPDATE TO authenticated
USING (public.is_peraone_admin())
WITH CHECK (public.is_peraone_admin());

-- Bucket bukti pembayaran PRIVATE. Hanya admin/pengurus dapat membaca bukti.
INSERT INTO storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
VALUES ('donasi-bukti','donasi-bukti',false,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public=false,file_size_limit=5242880,allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS "donation proof public upload" ON storage.objects;
CREATE POLICY "donation proof public upload" ON storage.objects
FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'donasi-bukti');

DROP POLICY IF EXISTS "donation proof officer read" ON storage.objects;
CREATE POLICY "donation proof officer read" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'donasi-bukti' AND public.is_peraone_admin());

DROP POLICY IF EXISTS "donation proof officer delete" ON storage.objects;
CREATE POLICY "donation proof officer delete" ON storage.objects
FOR DELETE TO authenticated
USING (bucket_id = 'donasi-bukti' AND public.is_peraone_admin());

GRANT SELECT, INSERT ON public.donations TO anon, authenticated;
GRANT UPDATE ON public.donations TO authenticated;
