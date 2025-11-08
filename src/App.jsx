import { Routes, Route, Navigate } from "react-router-dom";
import SignIn from "./Components/SignIn";
import ProviderDashBoard from "./provider/ProviderDashBoard";
import SeekerDashBoard from "./seeker/SeekerDashBoard";
import Sample from "./Components/Sample";
import SignUp from "./Components/SignUp";
function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/provider-dashboard" element={<ProviderDashBoard />} />
      <Route path="/seeker-dashboard" element={<SeekerDashBoard />} />

      {/* Redirect unknown routes to sign in */}
      <Route path="*" element={<Sample />} />
    </Routes>
  );
}

export default App;
