import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { generateSplitId } from '../utils/helpers';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync profile data from public.profiles
  const syncProfile = async (currentUser) => {
    if (!currentUser) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        // Profile doesn't exist yet, create it
        const splitId = generateSplitId();
        const fallbackName = currentUser.email ? currentUser.email.split('@')[0] : 'User';
        
        const { data: newProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: currentUser.id,
            full_name: fallbackName,
            split_id: splitId,
          })
          .select()
          .single();

        if (insertError) {
          console.error('Error creating profile:', insertError);
          // If we fail because of RLS or another error, we proceed with basic info
          setProfile({ id: currentUser.id, full_name: fallbackName, split_id: splitId });
        } else {
          setProfile(newProfile);
        }
      } else if (!data.split_id) {
        // Profile exists but doesn't have a split_id (trigger edgecase)
        const splitId = generateSplitId();
        const { data: updatedProfile, error: updateError } = await supabase
          .from('profiles')
          .update({ split_id: splitId })
          .eq('id', currentUser.id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating profile with split ID:', updateError);
          setProfile(data);
        } else {
          setProfile(updatedProfile);
        }
      } else {
        setProfile(data);
      }
    } catch (err) {
      console.error('Error syncing profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      syncProfile(currentUser);
    });

    // Listen to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          await syncProfile(currentUser);
        } else {
          setProfile(null);
          setLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sign up
  const signUp = async (email, password, fullName) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;

    if (data?.user) {
      const splitId = generateSplitId();
      // Try to create the profile right away
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: data.user.id,
          full_name: fullName,
          split_id: splitId,
        });

      if (profileError) {
        console.warn('Profile insert immediately after signup failed (might be created by trigger):', profileError);
      }
    }
    return data;
  };

  // Sign in
  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  };

  // Sign out
  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  const value = {
    user,
    profile,
    loading,
    signUp,
    signIn,
    signOut,
    refreshProfile: () => syncProfile(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
