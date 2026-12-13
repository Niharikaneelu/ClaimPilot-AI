import Transfer from "./Transfer"
import {
  BrowserRouter,
  Routes,
  Route,

} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";


import AdminDashboard from "./pages/admin/Dashboard";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
          <Route path="*" element={<Transfer />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
