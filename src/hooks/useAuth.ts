import { useState, useEffect } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSubadmin, setIsSubadmin] = useState(false);
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mfaEnrolled, setMfaEnrolled] = useState<boolean | null>(null);
  const [mfaVerified, setMfaVerified] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            checkUserStatus(session.user.id);
          }, 0);
        } else {
          setIsAdmin(false);
          setIsSubadmin(false);
          setIsApproved(null);
          setMfaEnrolled(null);
          setMfaVerified(false);
          setIsLoading(false);
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        checkUserStatus(session.user.id);
      } else {
        setIsLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkUserStatus = async (userId: string) => {
    try {
      // Check admin role
      const { data: adminData, error: adminError } = await supabase.rpc("has_role", {
        _user_id: userId,
        _role: "admin"
      });

      if (adminError) {
        console.error("Error checking admin role:", adminError);
        setIsAdmin(false);
      } else {
        const isUserAdmin = adminData === true;
        setIsAdmin(isUserAdmin);
        
        // Admins are always approved
        if (isUserAdmin) {
          setIsApproved(true);
          setIsSubadmin(false);
          // Check MFA status for admins
          await checkMfaStatus();
          setIsLoading(false);
          return;
        }
      }

      // Check subadmin role
      const { data: subData } = await supabase.rpc("has_role", {
        _user_id: userId,
        _role: "subadmin" as any
      });
      setIsSubadmin(subData === true);

      // Non-admins don't need MFA
      setMfaEnrolled(false);
      setMfaVerified(true);

      // Check if user is approved
      const { data: approvedData, error: approvedError } = await supabase.rpc("is_user_approved", {
        p_user_id: userId
      });

      if (approvedError) {
        console.error("Error checking approval status:", approvedError);
        setIsApproved(false);
      } else {
        setIsApproved(approvedData === true);
      }
    } catch (error) {
      console.error("Error checking user status:", error);
      setIsAdmin(false);
      setIsApproved(false);
    } finally {
      setIsLoading(false);
    }
  };

  const checkMfaStatus = async () => {
    try {
      // Check if user has MFA factors enrolled in Supabase Auth
      const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
      
      if (factorsError) {
        console.error("Error listing MFA factors:", factorsError);
        setMfaEnrolled(false);
        setMfaVerified(true);
        return;
      }

      const hasVerifiedFactor = factorsData?.totp?.some(f => f.status === "verified") ?? false;
      setMfaEnrolled(hasVerifiedFactor);

      if (hasVerifiedFactor) {
        // Check current AAL (Authenticator Assurance Level)
        const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        
        if (aalError) {
          console.error("Error getting AAL:", aalError);
          setMfaVerified(false);
        } else {
          // If current AAL is aal2, user has verified MFA this session
          setMfaVerified(aalData?.currentLevel === "aal2");
        }
      } else {
        setMfaVerified(false);
      }
    } catch (error) {
      console.error("Error checking MFA status:", error);
      setMfaEnrolled(false);
      setMfaVerified(true); // Allow access on error to not lock out users
    }
  };

  const refreshMfaStatus = async () => {
    await checkMfaStatus();
  };

  const setMfaAsVerified = () => {
    setMfaVerified(true);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setIsAdmin(false);
    setIsSubadmin(false);
    setIsApproved(null);
    setMfaEnrolled(null);
    setMfaVerified(false);
  };

  return {
    user,
    session,
    isAdmin,
    isSubadmin,
    canManage: isAdmin || isSubadmin,
    isApproved,
    isLoading,
    mfaEnrolled,
    mfaVerified,
    refreshMfaStatus,
    setMfaAsVerified,
    signOut,
  };
};
