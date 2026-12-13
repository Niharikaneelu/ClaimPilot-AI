import Transfer from "./Transfer"
import {
  BrowserRouter,
  Routes,
  Route,

} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";


import Landing from "./pages/Landing";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

<Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<Transfer />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
