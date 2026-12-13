import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";

import Landing from "./pages/Landing";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

import Dashboard from "./pages/policyholder/Dashboard";
import Policies from "./pages/policyholder/Policies";
import Claims from "./pages/policyholder/Claims";
import NewClaim from "./pages/policyholder/NewClaim";
import ClaimDetails from "./pages/policyholder/ClaimDetails";

import OfficerDashboard from "./pages/officer/Dashboard";
import ClaimQueue from "./pages/officer/ClaimQueue";
import ClaimReview from "./pages/officer/ClaimReview";

import AdminDashboard from "./pages/admin/Dashboard";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute roles={["POLICYHOLDER"]} />}>
            <Route path="/customer" element={<Dashboard />} />
            <Route path="/customer/policies" element={<Policies />} />
            <Route path="/customer/claims" element={<Claims />} />
            <Route path="/customer/new-claim" element={<NewClaim />} />
            <Route path="/customer/claims/:claimId" element={<ClaimDetails />} />
          </Route>

          <Route element={<ProtectedRoute roles={["OFFICER"]} />}>
            <Route path="/officer" element={<OfficerDashboard />} />
            <Route path="/officer/claims" element={<ClaimQueue />} />
            <Route path="/officer/claims/:claimId" element={<ClaimReview />} />
          </Route>

          <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
