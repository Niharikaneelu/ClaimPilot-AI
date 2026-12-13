import {
  useState,
  useEffect,
} from "react";

import type { ReactNode } from "react";
import type { User, LoginRequest } from "../types/auth";
import { login, getProfile } from "../api/auth";

import { AuthContext } from "./useAuth"

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initialize() {
      try {
        if (sessionStorage.getItem("claimpilot_token")) {
          setUser(await getProfile());
        }
      } catch {
        sessionStorage.removeItem("claimpilot_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    void initialize();
  }, []);

  async function signIn(credentials: LoginRequest) {
    const response = await login(credentials);

    sessionStorage.setItem(
      "claimpilot_token",
      response.access_token
    );

    try {
      const profile = await getProfile();
      setUser(profile);
      return profile;
    } catch (error) {
      sessionStorage.removeItem("claimpilot_token");
      setUser(null);
      throw error;
    }
  }

  function signOut() {
    sessionStorage.removeItem("claimpilot_token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

