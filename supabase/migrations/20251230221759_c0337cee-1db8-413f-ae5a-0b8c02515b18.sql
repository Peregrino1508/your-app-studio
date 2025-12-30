-- Fix the user record with proper default values
UPDATE auth.users 
SET 
  email_change = '',
  email_change_token_new = '',
  email_change_token_current = '',
  phone = '',
  phone_change = '',
  phone_change_token = '',
  reauthentication_token = ''
WHERE email = 'osprepara2@gmail.com';