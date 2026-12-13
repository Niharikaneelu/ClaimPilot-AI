import Transfer from "./Transfer"
import {
  BrowserRouter,
  Routes,
  Route,

} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";


import OfficerDashboard from "./pages/officer/Dashboard";
import ClaimQueue from "./pages/officer/ClaimQueue";
import ClaimReview from "./pages/officer/ClaimReview";
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          <Route element={<ProtectedRoute roles={["OFFICER"]} />}>
            <Route path="/officer" element={<OfficerDashboard />} />
            <Route path="/officer/claims" element={<ClaimQueue />} />
            <Route path="/officer/claims/:claimId" element={<ClaimReview />} />
          </Route>
          <Route path="*" element={<Transfer />} />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
