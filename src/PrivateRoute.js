import React from "react";
import { Navigate } from "react-router-dom";

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  const verifyOTP = localStorage.getItem("verifyOTP") === "true";

  // If no token, redirect to sign-in
  if (!token) {
    return React.createElement(Navigate, { to: "/signin", replace: true });
  }

  // If OTP not verified, redirect to OTP verification page
  if (!verifyOTP) {
    return React.createElement(Navigate, { to: "/verify-otp", replace: true });
  }

  // If token exists and OTP verified, render children
  return children;
};

export default PrivateRoute;
