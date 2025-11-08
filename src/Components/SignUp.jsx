import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SignUp({ onClose, switchToSignIn }) {
  const [tab, setTab] = useState('seeker');
  const [formData, setFormData] = useState({
    // Common fields
    name: '',
    phoneNumber: '',
    aadhaarNumber: '',
    email: '',
    password: '',
    address: '',
    pincode: '',
    
    // Job Seeker specific
    experienceYears: '',
    skills: '',
    languages: '',
    dateOfBirth: '',
    gender: '',
    bio: '',
    
    // Job Provider specific
    organizationName: '',
    businessType: '',
    gstNumber: ''
  });
  
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [tempToken, setTempToken] = useState(''); // Store token after signup, before OTP verification
  const navigate = useNavigate();

  useEffect(() => {
    resetForm();
  }, [tab]);

  const resetForm = () => {
    setFormData({
      name: '',
      phoneNumber: '',
      aadhaarNumber: '',
      email: '',
      password: '',
      address: '',
      pincode: '',
      experienceYears: '',
      skills: '',
      languages: '',
      dateOfBirth: '',
      gender: '',
      bio: '',
      organizationName: '',
      businessType: '',
      gstNumber: ''
    });
    setOtp('');
    setMessage('');
    setIsOtpSent(false);
    setLoading(false);
    setStep(1);
    setTempToken('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'phoneNumber' || name === 'aadhaarNumber' || name === 'experienceYears') {
      setFormData(prev => ({
        ...prev,
        [name]: value.replace(/\D/g, '')
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const validateBasicInfo = () => {
    // Common validations
    if (!formData.name.trim()) {
      setMessage('Please enter your full name');
      return false;
    }
    if (!/^[0-9]{10}$/.test(formData.phoneNumber)) {
      setMessage('Please enter a valid 10-digit phone number');
      return false;
    }
    if (!/^[0-9]{12}$/.test(formData.aadhaarNumber)) {
      setMessage('Please enter a valid 12-digit Aadhaar number');
      return false;
    }
    if (!formData.email || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      setMessage('Please enter a valid email address');
      return false;
    }
    if (!formData.password || formData.password.length < 6) {
      setMessage('Password must be at least 6 characters long');
      return false;
    }
    if (!formData.address.trim()) {
      setMessage('Please enter your address');
      return false;
    }
    if (!formData.pincode || !/^[0-9]{6}$/.test(formData.pincode)) {
      setMessage('Please enter a valid 6-digit pincode');
      return false;
    }

    // Job Seeker specific validations
    if (tab === 'seeker') {
      if (!formData.experienceYears) {
        setMessage('Please enter your experience in years');
        return false;
      }
      if (!formData.skills?.trim()) {
        setMessage('Please enter your skills');
        return false;
      }
    }

    // Job Provider specific validations
    if (tab === 'provider') {
      if (!formData.organizationName?.trim()) {
        setMessage('Please enter your organization name');
        return false;
      }
      if (!formData.businessType?.trim()) {
        setMessage('Please enter your business type');
        return false;
      }
    }

    return true;
  };

  // Step 1: Create account and get token
  const handleSendOTP = async () => {
    if (!validateBasicInfo()) return;
    setLoading(true);
    setMessage('');

    try {
      // Prepare data for API call
      const signupData = {
        name: formData.name,
        aadhaarNumber: formData.aadhaarNumber,
        phoneNumber: formData.phoneNumber,
        email: formData.email,
        password: formData.password,
        address: formData.address,
        pincode: formData.pincode
      };

      // Add type-specific fields
      if (tab === 'seeker') {
        signupData.experienceYears = parseInt(formData.experienceYears);
        signupData.skills = formData.skills;
        signupData.languages = formData.languages;
        signupData.dateOfBirth = formData.dateOfBirth;
        signupData.gender = formData.gender;
        signupData.bio = formData.bio;
      } else {
        signupData.organizationName = formData.organizationName;
        signupData.businessType = formData.businessType;
        signupData.gstNumber = formData.gstNumber;
      }

      // Call the appropriate signup endpoint
      const endpoint = tab === 'seeker' ? '/addNewJobSeeker' : '/addNewProvider';
      
      const response = await fetch(`http://localhost:8080${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(signupData)
      });

      if (!response.ok) {
        throw new Error(' Account exists already');
      }

      const result = await response.text(); // or response.json() if your backend returns JSON
      
      // Store the token temporarily (assuming your backend returns a token)
      setTempToken(result);
      localStorage.setItem("token", result); // Adjust this based on your actual response structure
      
      // Now request OTP
      const otpResponse = await fetch('http://localhost:8080/getOtp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${result}`,
        },
        body: JSON.stringify({
          phoneNumber: formData.phoneNumber
        })
      });

      if (!otpResponse.ok) {
        throw new Error('Failed to send OTP');
      }

      setIsOtpSent(true);
      setStep(2);
      setMessage('OTP sent successfully to your phone');
    } catch (err) {
      setMessage(err?.message || 'Failed to create account or send OTP');
      setIsOtpSent(false);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP and complete registration
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!/^[0-9]{6}$/.test(otp)) {
      setMessage('Please enter a valid 6-digit OTP');
      return;
    }
    setLoading(true);
    setMessage('');

    try {
      // Verify OTP
      const verifyResponse = await fetch('http://localhost:8080/verifyOtp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tempToken}`,
        },
        body: JSON.stringify({
          phoneNumber: formData.phoneNumber,
          otp: otp
        })
      });

      if (!verifyResponse.ok) {
        throw new Error('OTP verification failed');
      }

      const isVerified = await verifyResponse.json();
      
      if (!isVerified) {
        throw new Error('Invalid OTP');
      }

      // Store the final token in localStorage
      localStorage.setItem('authToken', tempToken);
      localStorage.setItem('userType', tab);
      localStorage.setItem('userPhone', formData.phoneNumber);

      setMessage('Account created successfully!');
      
      setTimeout(() => {
        // Navigate to appropriate dashboard
        if (tab === 'seeker') {
          navigate('/seeker-dashboard');
        } else {
          navigate('/provider-dashboard');
        }
        
        // Close modal if exists
        onClose && onClose();
      }, 1500);
      
    } catch (err) {
      setMessage(err?.message || 'Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const goBackToForm = () => {
    setStep(1);
    setIsOtpSent(false);
    setOtp('');
    setMessage('');
  };

  // Rest of your JSX remains the same...
  return (
    <div className="w-full max-w-4xl mx-auto bg-white rounded-xl shadow p-8 overflow-auto" style={{maxHeight: '98vh'}}>
      {/* Header */}
      <div className="text-center mb-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Create Account</h2>
        <p className="text-gray-600 text-xs">Join as a {tab === 'seeker' ? 'Job Seeker' : 'Job Provider'}</p>
      </div>

      {/* Tabs */}
      <div className="flex bg-gray-100 rounded-xl p-1 mb-4">
        <button
          onClick={() => setTab('seeker')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all duration-200 ${
            tab === 'seeker' 
              ? 'bg-white text-gray-900 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
         Job Seeker
        </button>
        <button
          onClick={() => setTab('provider')}
          className={`flex-1 py-3 px-4 rounded-lg text-sm font-semibold transition-all duration-200 ${
            tab === 'provider' 
              ? 'bg-white text-gray-900 shadow-sm' 
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Job Provider
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {step === 1 ? (
          <div className="space-y-3">
            {/* Progress Indicator */}
            <div className="flex items-center justify-center mb-1">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold">
                  1
                </div>
                <div className="w-16 h-1 bg-gray-900 mx-2"></div>
                <div className="w-8 h-8 rounded-full bg-gray-300 text-gray-600 flex items-center justify-center text-sm font-semibold">
                  2
                </div>
              </div>
            </div>
            <p className="text-center text-xs text-gray-600 mb-2">Step 1: Basic Information</p>

            {/* Common Fields Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <div className="space-y-2">
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Full Name *</span>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    placeholder="Enter your full name"
                    required
                  />
                </label>

                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Phone Number *</span>
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleInputChange}
                    maxLength={10}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    placeholder="10-digit number"
                    required
                  />
                </label>

                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Aadhaar Number *</span>
                  <input
                    type="text"
                    name="aadhaarNumber"
                    value={formData.aadhaarNumber}
                    onChange={handleInputChange}
                    maxLength={12}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    placeholder="12-digit number"
                    required
                  />
                </label>

                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Email Address *</span>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    placeholder="your@email.com"
                    required
                  />
                </label>
              </div>

              <div className="space-y-2">
                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Password *</span>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    minLength={6}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    placeholder="At least 6 characters"
                    required
                  />
                </label>

                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Address *</span>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200 resize-none"
                    placeholder="Enter your complete address"
                    required
                  />
                </label>

                <label className="block">
                  <span className="block text-sm font-medium text-gray-700 mb-2">Pincode *</span>
                  <input
                    type="text"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleInputChange}
                    maxLength={6}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    placeholder="6-digit pincode"
                    required
                  />
                </label>
              </div>
            </div>

            {/* Type Specific Fields */}
            <div className="border-t border-gray-200 pt-2">
              <h3 className="text-base font-semibold text-gray-900 mb-2">
                {tab === 'seeker' ? 'Professional Details' : 'Business Details'}
              </h3>
              
              {tab === 'seeker' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Experience (Years) *</span>
                    <input
                      type="text"
                      name="experienceYears"
                      value={formData.experienceYears}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                      placeholder="Years of experience"
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Skills *</span>
                    <input
                      type="text"
                      name="skills"
                      value={formData.skills}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                      placeholder="e.g., Carpentry, Plumbing, Electrician"
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Languages</span>
                    <input
                      type="text"
                      name="languages"
                      value={formData.languages}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                      placeholder="e.g., Hindi, English, Tamil"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Date of Birth</span>
                    <input
                      type="date"
                      name="dateOfBirth"
                      value={formData.dateOfBirth}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                    />
                  </label>

                  <label className="block md:col-span-2">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Bio</span>
                    <textarea
                      name="bio"
                      value={formData.bio}
                      onChange={handleInputChange}
                      rows={2}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200 resize-none"
                      placeholder="Tell us about yourself and your professional background..."
                    />
                  </label>

                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Gender</span>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200 bg-white"
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Organization Name *</span>
                    <input
                      type="text"
                      name="organizationName"
                      value={formData.organizationName}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                      placeholder="Enter organization name"
                      required
                    />
                  </label>

                  <label className="block">
                    <span className="block text-sm font-medium text-gray-700 mb-2">Business Type *</span>
                    <input
                      type="text"
                      name="businessType"
                      value={formData.businessType}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                      placeholder="e.g., Construction, Retail, Manufacturing"
                      required
                    />
                  </label>

                  <label className="block md:col-span-2">
                    <span className="block text-sm font-medium text-gray-700 mb-2">GST Number</span>
                    <input
                      type="text"
                      name="gstNumber"
                      value={formData.gstNumber}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200"
                      placeholder="Enter GST number (optional)"
                    />
                  </label>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleSendOTP}
              disabled={loading}
              className="w-full bg-gray-900 hover:bg-gray-800 text-white py-2 rounded-lg font-semibold text-base transition-all duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed shadow"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending OTP...
                </span>
              ) : (
                'Send OTP & Continue'
              )}
            </button>
          </div>
        ) : (
          /* OTP Verification Step */
          <div className="text-center space-y-3">
            {/* Progress Indicator */}
            <div className="flex items-center justify-center mb-1">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-gray-300 text-gray-600 flex items-center justify-center text-sm font-semibold">
                  1
                </div>
                <div className="w-16 h-1 bg-gray-900 mx-2"></div>
                <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-semibold">
                  2
                </div>
              </div>
            </div>
            <p className="text-center text-xs text-gray-600 mb-2">Step 2: Verify Phone</p>

            <div className="bg-gray-50 rounded-xl p-3 border border-gray-200">
              <div className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
              
              <h3 className="text-base font-semibold text-gray-900 mb-1">Verify Your Phone</h3>
              <p className="text-gray-600 mb-1">
                We've sent a 6-digit OTP to 
                <span className="font-semibold text-gray-900"> +91 {formData.phoneNumber}</span>
              </p>
              <p className="text-xs text-gray-500 mb-2">Enter the code below to verify your account</p>

              <label className="block max-w-xs mx-auto">
                <span className="sr-only">Enter OTP</span>
                <input 
                  type="text" 
                  inputMode="numeric" 
                  value={otp} 
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} 
                  maxLength={6} 
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all duration-200 text-center text-lg font-semibold tracking-widest" 
                  placeholder="000000" 
                  required 
                  autoFocus 
                />
              </label>

              <div className="flex gap-2 mt-2 max-w-xs mx-auto">
                <button 
                  type="button" 
                  onClick={goBackToForm} 
                  disabled={loading} 
                  className="flex-1 py-2 rounded-lg font-semibold border border-gray-300 text-gray-700 hover:bg-gray-50 transition-all duration-200"
                >
                  Back
                </button>
                <button 
                  type="submit" 
                  disabled={loading || otp.length !== 6} 
                  className="flex-1 bg-gray-900 hover:bg-gray-800 text-white py-2 rounded-lg font-semibold transition-all duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Verifying...
                    </span>
                  ) : (
                    'Verify & Create Account'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {message && (
          <div className={`p-2 rounded border-l-4 ${message.toLowerCase().includes('success') ? 'bg-green-50 border-green-500 text-green-700' : 'bg-red-50 border-red-500 text-red-700'}`}>
            <div className="flex items-center">
              {message.toLowerCase().includes('success') ? (
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
              <p className="text-xs font-medium">{message}</p>
            </div>
          </div>
        )}
      </form>

      <div className="mt-4 pt-2 border-t border-gray-200">
        <p className="text-center text-gray-600 text-xs">
          Already have an account?{' '}
          <button 
            type="button" 
            className="text-gray-900 font-semibold hover:text-gray-700 transition-colors duration-200 underline cursor-pointer" 
            onClick={() => navigate('/signin')}
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
}