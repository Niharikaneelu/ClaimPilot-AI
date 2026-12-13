import Transfer from "./Transfer"
import {
  BrowserRouter,
  Routes,
  Route,

} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";

import Dashboard from "./pages/policyholder/Dashboard";
import Policies from "./pages/policyholder/Policies";
import Claims from "./pages/policyholder/Claims";
import NewClaim from "./pages/policyholder/NewClaim";
import ClaimDetails from "./pages/policyholder/ClaimDetails";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          <Route element={<ProtectedRoute roles={["POLICYHOLDER"]} />}>
            <Route path="/customer" element={<Dashboard />} />
            <Route path="/customer/policies" element={<Policies />} />
            <Route path="/customer/claims" element={<Claims />} />
            <Route path="/customer/new-claim" element={<NewClaim />} />
            <Route path="/customer/claims/:claimId" element={<ClaimDetails />} />
          </Route>
          <Route path="*" element={<Transfer />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
