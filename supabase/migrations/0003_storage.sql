-- BriefReady Private Storage Bucket & Access Policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'project-files',
  'project-files',
  FALSE,
  10485760,
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "project_files_select_authorized" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'project-files'
    AND EXISTS (
      SELECT 1 FROM public.resources r
      WHERE r.storage_path = storage.objects.name
        AND (
          public.is_project_staff(r.project_id)
          OR (
            public.get_project_role(r.project_id) = 'client'
            AND r.shared_with_client = TRUE
          )
        )
    )
  );

CREATE POLICY "project_files_insert_staff" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'project-files'
    AND auth.uid() IS NOT NULL
  );

CREATE POLICY "project_files_delete_editor" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'project-files'
    AND EXISTS (
      SELECT 1 FROM public.resources r
      WHERE r.storage_path = storage.objects.name
        AND public.is_project_editor(r.project_id)
    )
  );
