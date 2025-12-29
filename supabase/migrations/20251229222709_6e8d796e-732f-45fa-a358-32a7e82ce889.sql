-- Drop the overly permissive SELECT policy
DROP POLICY IF EXISTS "Anyone can view subscriptions" ON public.channel_subscriptions;

-- Create policy so users can only view their own subscriptions
CREATE POLICY "Users can view their own subscriptions"
ON public.channel_subscriptions
FOR SELECT
USING (auth.uid() = user_id);

-- Create policy so admins can view all subscriptions
CREATE POLICY "Admins can view all subscriptions"
ON public.channel_subscriptions
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));