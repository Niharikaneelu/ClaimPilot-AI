import {createContext,useContext} from "react"
import type { User, LoginRequest } from "../types/auth";
interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (credentials: LoginRequest) => Promise<User>;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
