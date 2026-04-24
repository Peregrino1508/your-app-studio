-- Drop the existing constraint
ALTER TABLE public.channels DROP CONSTRAINT IF EXISTS channels_visibility_check;

-- Add the new constraint with expanded values
ALTER TABLE public.channels ADD CONSTRAINT channels_visibility_check 
CHECK (visibility = ANY (ARRAY['public', 'private', 'both', 'user_specific', 'user_specific_public', 'user_specific_private', 'user_specific_both']));

-- Update RLS policies to handle the new visibility values
-- Users can view public and mixed channels
DROP POLICY IF EXISTS "Users can view public and mixed channels" ON public.channels;
CREATE POLICY "Users can view public and mixed channels" 
ON public.channels 
FOR SELECT 
USING (
  visibility IN ('public', 'both') 
  OR (
    visibility IN ('user_specific_public', 'user_specific_both') 
    AND (
      EXISTS (SELECT 1 FROM user_channels uc WHERE uc.channel_id = channels.id AND uc.user_id = auth.uid())
      OR client_id IN (SELECT id FROM clients WHERE user_id = auth.uid())
      OR (SELECT auth.jwt() ->> 'role') = 'admin'
    )
  )
);

-- Users with private access can view private channels
DROP POLICY IF EXISTS "Users with private access can view private channels" ON public.channels;
CREATE POLICY "Users with private access can view private channels" 
ON public.channels 
FOR SELECT 
USING (
  (
    visibility IN ('private', 'both') 
    AND (
      EXISTS (SELECT 1 FROM user_access_settings uas WHERE uas.user_id = auth.uid() AND uas.access_mode IN ('private_only', 'both'))
      OR EXISTS (SELECT 1 FROM clients c WHERE c.user_id = auth.uid() AND c.access_mode IN ('private_only', 'both'))
      OR (SELECT auth.jwt() ->> 'role') = 'admin'
    )
  )
  OR (
    visibility IN ('user_specific_private', 'user_specific_both', 'user_specific') 
    AND (
      EXISTS (SELECT 1 FROM user_channels uc WHERE uc.channel_id = channels.id AND uc.user_id = auth.uid())
      OR client_id IN (SELECT id FROM clients WHERE user_id = auth.uid())
      OR (SELECT auth.jwt() ->> 'role') = 'admin'
    )
  )
);
