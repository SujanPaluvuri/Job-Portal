import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

// Simple JWT decode
const decodeJWT = (token) => {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload));
  } catch {
    return {};
  }
};

const SignIn = () => {
  const [tab, setTab] = useState("seeker"); // seeker | provider
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(localStorage.getItem("token") || null);
  const [otpSent, setOtpSent] = useState(false);
  const [showSignup, setShowSignup] = useState(false); // ✅ new state
  const navigate = useNavigate();

  // === Combined Get Token + Send OTP ===
  const handleGetOtp = async () => {
    if (!phone) {
      setMessage("Please enter phone number!");
      return;
    }

    setLoading(true);
    setMessage("");
    setShowSignup(false);

    try {
      const urlToken =
        tab === "seeker"
          ? "http://localhost:8080/jobSeeker/mobileNumber"
          : "http://localhost:8080/jobProvider/mobileNumber";

      const resToken = await fetch(urlToken, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone }),
      });

      // ✅ If account not found, show signup button
      if (resToken.status === 404) {
        setMessage("⚠️ Account not found. Please create one.");
        setShowSignup(true);
        setLoading(false);
        return;
      }

      if (!resToken.ok) throw new Error(`Server responded ${resToken.status}`);

      const dataToken = await resToken.text();
      setToken(dataToken);
      localStorage.setItem("token", dataToken);

      // Step 2: Send OTP
      const decoded = decodeJWT(dataToken);
      const phoneNumberFromToken = decoded.phoneNumber || phone;
      const userId = decoded.userId || null;

      const urlOtp = "http://localhost:8080/getOtp";
      const resOtp = await fetch(urlOtp, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${dataToken}`,
        },
        body: JSON.stringify({ phoneNumber: phoneNumberFromToken, userId }),
      });

      if (!resOtp.ok) throw new Error(`Server responded ${resOtp.status}`);

      setMessage("✅ OTP Sent!");
      setOtpSent(true);
    } catch (err) {
      console.error(err);
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  // === Verify OTP ===
  const handleVerifyOtp = async () => {
    if (!otpSent || !otp) {
      setMessage("Please send OTP and enter it first!");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const decoded = decodeJWT(token);
      const phoneNumberFromToken = decoded.phoneNumber || phone;
      const userId = decoded.userId || null;

      const res = await fetch("http://localhost:8080/verifyOtp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phoneNumber: phoneNumberFromToken, userId, otp }),
      });

      if (!res.ok) throw new Error(`Server responded ${res.status}`);

      const data = await res.text();
      setMessage(data);

      localStorage.setItem("otpVerified", "true");
      localStorage.setItem("role", tab);

      navigate(tab === "seeker" ? "/seeker-dashboard" : "/provider-dashboard");
    } catch (err) {
      console.error(err);
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white text-black p-6">
      <div className="bg-gray-50 border border-gray-200 p-8 rounded-2xl shadow-sm w-full max-w-md">
        <h2 className="text-2xl font-bold mb-6 text-center">Sign In</h2>

        {/* Tabs */}
        <div className="flex bg-gray-200 rounded-xl p-1 mb-6">
          <button
            onClick={() => setTab("seeker")}
            className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all duration-200 ${
              tab === "seeker"
                ? "bg-white text-black shadow-sm"
                : "text-gray-600 hover:text-black"
            }`}
          >
            Job Seeker
          </button>
          <button
            onClick={() => setTab("provider")}
            className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all duration-200 ${
              tab === "provider"
                ? "bg-white text-black shadow-sm"
                : "text-gray-600 hover:text-black"
            }`}
          >
            Job Provider
          </button>
        </div>

        {/* Phone Input */}
        <input
  type="text"
  value={phone}
  onChange={(e) => {
    const value = e.target.value;
    if (/^\d{0,10}$/.test(value)) {   // ✅ allows only 0-10 digits
      setPhone(value);
    }
  }}
  placeholder="Enter 10-digit Mobile number"
  className="border border-gray-300 w-full p-2 mb-4 rounded-md focus:outline-none focus:ring-1 focus:ring-black"
  maxLength={10}
/>


        {/* Get OTP Button */}
        <button
          onClick={handleGetOtp}
          disabled={loading}
          className="w-full bg-black text-white p-2 rounded-md mb-2 hover:bg-gray-800 transition"
        >
          {loading ? "Processing..." : otpSent ? "OTP Sent" : "Get OTP"}
        </button>

        {/* OTP Input & Verify */}
        {otpSent && (
          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter OTP"
              className="border border-gray-300 p-2 rounded-md w-full focus:outline-none focus:ring-1 focus:ring-black"
            />
            <button
              onClick={handleVerifyOtp}
              disabled={loading}
              className="bg-black text-white p-2 rounded-md hover:bg-gray-800 transition"
            >
              {loading ? "Verifying..." : "Verify"}
            </button>
          </div>
        )}

        {/* Status Message */}
        {message && (
          <p className="mt-4 text-center font-medium text-gray-700">{message}</p>
        )}

        {/* ✅ Show Signup Button if account doesn't exist */}
        {showSignup && (
          <button
            onClick={() => navigate("/signup")}
            className="mt-3 w-full bg-green-600 text-white p-2 rounded-md hover:bg-green-700 transition"
          >
            Create Account
          </button>
        )}

        {/* Back Button */}
        <button
          onClick={() => navigate("/")}
          className="mt-6 w-full border border-gray-300 text-gray-700 py-2 rounded-md hover:bg-gray-100 transition"
        >
          ← Back to Landing Page
        </button>

        {/* Optional persistent link */}
        <p className="mt-4 text-center text-sm text-gray-600">
          Don’t have an account?{" "}
          <span
            onClick={() => navigate("/signup")}
            className="text-black font-semibold cursor-pointer hover:underline"
          >
            Sign up
          </span>
        </p>
      </div>
    </div>
  );
};

export default SignIn;
