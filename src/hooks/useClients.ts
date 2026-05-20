import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Client {
  id: string;
  user_id: string;
  name: string;
  email: string;
  created_at: string;
  created_by: string | null;
  access_mode: 'both' | 'private_only' | 'public_only' | 'specific_only';
}

export const useClients = () => {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchClients = async () => {
    try {
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setClients((data || []) as Client[]);
    } catch (error) {
      console.error("Error fetching clients:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const createClient = async (name: string, email: string, password: string) => {
    try {
      // Call the edge function to create client (uses admin API)
      const { data, error } = await supabase.functions.invoke('create-client', {
        body: { name, email, password },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      if (data.client) {
        setClients((prev) => [data.client as Client, ...prev]);
      }
      
      return { 
        success: true, 
        client: data.client,
      };
    } catch (error: any) {
      console.error("Error creating client:", error);
      return { success: false, error: error.message };
    }
  };

  const deleteClient = async (clientId: string) => {
    try {
      // Call the edge function to delete client (uses admin API to also delete auth user)
      const { data, error } = await supabase.functions.invoke('delete-client', {
        body: { clientId },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      setClients((prev) => prev.filter((c) => c.id !== clientId));
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting client:", error);
      return { success: false, error: error.message };
    }
  };

  return {
    clients,
    isLoading,
    createClient,
    deleteClient,
    refetch: fetchClients,
  };
};

export const useCurrentClient = () => {
  const [currentClient, setCurrentClient] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkIfClient = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setCurrentClient(null);
          setIsLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("clients")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (error) throw error;
        setCurrentClient(data as Client | null);
      } catch (error) {
        console.error("Error checking client status:", error);
        setCurrentClient(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkIfClient();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      checkIfClient();
    });

    const clientChannel = supabase
      .channel('current-client-access')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clients' },
        () => checkIfClient()
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
      supabase.removeChannel(clientChannel);
    };
  }, []);

  return { currentClient, isLoading };
};
