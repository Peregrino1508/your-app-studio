import { useState, useEffect } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isApproved, setIsApproved] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
          setIsApproved(null);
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
        setIsAdmin(adminData === true);
        
        // Admins are always approved
        if (adminData === true) {
          setIsApproved(true);
          setIsLoading(false);
          return;
        }
      }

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

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setIsAdmin(false);
    setIsApproved(null);
  };

  return {
    user,
    session,
    isAdmin,
    isApproved,
    isLoading,
    signOut,
  };
};
