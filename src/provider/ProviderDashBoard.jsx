import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// ============================
// CONSTANTS AND CONFIGURATIONS
// ============================
const NAV_ITEMS = [
  { key: "postedJobs", label: "Posted Jobs" },
  { key: "postJob", label: "Post Job" },
  { key: "myProfile", label: "My Profile" },
];

const APPLICATION_STATUSES = [
  { value: "PENDING", label: "Pending" },
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "ACCEPTED", label: "Accepted" }
];

// ============================
// UTILITY FUNCTIONS
// ============================
const decodeJWT = (token) => {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload));
  } catch (error) {
    console.error("JWT decode error:", error);
    return {};
  }
};

const formatDate = (dateString) => {
  if (!dateString) return "N/A"; //Date edge case
  try {
    return new Date(dateString).toLocaleDateString();
  } catch (error) {
    console.error("Date format error:", error);
    return "Invalid Date";
  }
};

// ============================
// MAIN COMPONENT
// ============================
const ProviderDashBoard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("postedJobs");
  const [data, setData] = useState([]);
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitMessage, setSubmitMessage] = useState("");
  const [providerProfile, setProviderProfile] = useState(null);
  const [selectedJobApplicants, setSelectedJobApplicants] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [jobToDelete, setJobToDelete] = useState(null);

  // ============================
  // JOB FORM STATE - UPDATED TO MATCH BACKEND MODEL
  // ============================
  const [jobForm, setJobForm] = useState({
    title: "",
    description: "",
    citylocation: "",
    pincode: "",
    salaryMin: "",
    salaryMax: "",
    skillsRequired: "",
    experienceRequired: "",
    work: "",
    openings: "",
    benefits: "",
    expiresAt: "",
    latitude: "",
    longitude: "",
  });

// ============================
// AUTHENTICATION AND USER SETUP
// ============================
useEffect(() => {
  const token = localStorage.getItem("token");
  if (!token) {
    navigate("/signin");
    return;
  }

  try {
    const decoded = decodeJWT(token);
    console.log("Decoded JWT:", decoded);
    const now = Math.floor(Date.now() / 1000);

    if (decoded.exp && decoded.exp < now) {
      localStorage.clear();
      navigate("/signin");
      return;
    }

    // ✅ Set basic user data first
    setUser({
      providerId: decoded.userId,
      phoneNumber: decoded.phoneNumber,
      role: decoded.role,
      token,
      name: "", // temp empty, will update after API call
    });

    // ✅ Fetch provider details to get actual name
    fetch(`http://localhost:8080/api/jobProviders/allProviders/${decoded.userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })
      .then((res) => res.json())
      .then((provider) => {
        console.log("Provider Details:", provider);
        setUser((prev) => ({
          ...prev,
          name: provider.name || provider.providerName || provider.companyName || "Unknown",
        }));
      })
      .catch((err) => {
        console.error("Failed to load provider name:", err);
      });

  } catch (error) {
    console.error("Authentication error:", error);
    localStorage.clear();
    navigate("/signin");
  }
}, [navigate]);


  // ============================
  // LOCATION FUNCTIONS
  // ============================
  const getCurrentLocation = () => {
    setLoadingLocation(true);
    setLocationError("");
    
    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by this browser.");
      setLoadingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        };
        
        setJobForm(prev => ({
          ...prev,
          latitude: location.latitude.toString(),
          longitude: location.longitude.toString()
        }));
        
        setLoadingLocation(false);
        setSubmitMessage("✅ Location added successfully!");
      },
      (error) => {
        console.error("Error getting location:", error);
        setLocationError("Unable to retrieve your location. Please enable location services.");
        setLoadingLocation(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  // ============================
  // LOGOUT HANDLER
  // ============================
  const handleLogout = () => {
    try {
      localStorage.clear();
      navigate("/signin");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // ============================
  // API FETCH FUNCTIONS
  // ============================
  const fetchWithJWT = async (endpoint, setFn = setData) => {
    if (!user?.token) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${user.token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.status === 401) {
        localStorage.clear();
        navigate("/signin");
        return;
      }

      if (!res.ok) throw new Error(`Network error: ${res.status}`);
      const json = await res.json();
      setFn(json);
    } catch (err) {
      console.error("Fetch error:", err);
      setError("Failed to fetch data");
      setFn([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchJobApplicants = async (jobId) => {
    if (!user?.token) return;
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/applications/applicationBasedOnJobid/${jobId}`, {
        headers: {
          Authorization: `Bearer ${user.token}`, 
        },
      });
      if (!res.ok) throw new Error("Failed to fetch applicants");
      const applicants = await res.json();
      setSelectedJobApplicants({ jobId, applicants });
    } catch (err) {
      console.error("Error fetching applicants:", err);
      setError("Failed to fetch applicants");
    } finally {
      setLoading(false);
    }
  };

 const handleDeleteJob = async (jobId) => {
  try {
    const res = await fetch(`http://localhost:8080/api/jobs/deleteJob/${jobId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${user.token}`,
        "Content-Type": "application/json",
      },
    });

    const message = await res.text();

    if (!res.ok) throw new Error(message);

    setSubmitMessage("✅ Job deleted successfully");

    // Refresh posted jobs list
    fetchWithJWT(`http://localhost:8080/api/jobs/allJobsByProvider/${user.providerId}`);
  } catch (err) {
    console.error("Delete Job Error:", err);
    setSubmitMessage("❌ Failed to delete job");
  }
};



  // ============================
  // APPLICATION STATUS UPDATE - FIXED TO MATCH BACKEND
  // ============================
  const handleStatusUpdate = async (applicationId, newStatus) => {
    if (!user?.token) return;
    
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:8080/api/applications/updateApplicationStatus`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${user.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ApplicationId: applicationId.toString(),
            status: newStatus
          }),
        }
      );

      if (!res.ok) throw new Error("Failed to update application status");
      
      // Refresh the applicants list after status update
      if (selectedJobApplicants) {
        await fetchJobApplicants(selectedJobApplicants.jobId);
      }
      
      setSubmitMessage(`✅ Application status updated to ${newStatus}`);
    } catch (err) {
      console.error("Status update error:", err);
      setSubmitMessage("❌ Failed to update application status");
    } finally {
      setLoading(false);
    }
  };

  // ============================
  // DATA FETCHING BASED ON TAB
  // ============================
  useEffect(() => {
    if (!user?.providerId || !user?.token) return;

    let endpoint = "";
    try {
      switch (activeTab) {
        case "postedJobs":
          endpoint = `http://localhost:8080/api/jobs/allJobsByProvider/${user.providerId}`;
          fetchWithJWT(endpoint);
          break;
        case "myProfile":
          endpoint = `http://localhost:8080/api/jobProviders/allProviders/${user.providerId}`;
          fetchWithJWT(endpoint, setProviderProfile);
          break;
        default:
          break;
      }
    } catch (error) {
      console.error("Data fetching error:", error);
      setError("Failed to load data");
    }
  }, [activeTab, user, navigate]);

  // ============================
  // FORM HANDLERS
  // ============================
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setJobForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleJobSubmit = async (e) => {
    e.preventDefault();
    if (!user?.providerId || !user?.token) return;
    // ✅ Salary validation added here
  if (Number(jobForm.salaryMin) >= Number(jobForm.salaryMax)) {
    setSubmitMessage("❌ Minimum salary must be less than maximum salary");
    return;
  }

    const endpoint = `http://localhost:8080/api/jobs/addJob/${user.providerId}`;

    try {
      // Prepare data according to backend model
      const jobData = {
        ...jobForm,
        salaryMin: jobForm.salaryMin ? parseFloat(jobForm.salaryMin) : null,
        salaryMax: jobForm.salaryMax ? parseFloat(jobForm.salaryMax) : null,
        experienceRequired: jobForm.experienceRequired ? parseInt(jobForm.experienceRequired) : null,
        openings: jobForm.openings ? parseInt(jobForm.openings) : null,
        latitude: jobForm.latitude ? parseFloat(jobForm.latitude) : null,
        longitude: jobForm.longitude ? parseFloat(jobForm.longitude) : null,
        postedAt: new Date().toISOString().split('T')[0],
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${user.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(jobData),
      });

      const responseText = await res.text();
      console.log("Response:", responseText);

      if (!res.ok)
        throw new Error(`Failed to post job: ${res.status} - ${responseText}`);

      setSubmitMessage("✅ Job posted successfully!");
      // Reset form with updated fields
      setJobForm({
        title: "",
        description: "",
        citylocation: "",
        pincode: "",
        salaryMin: "",
        salaryMax: "",
        skillsRequired: "",
        experienceRequired: "",
        work: "",
        openings: "",
        benefits: "",
        expiresAt: "",
        latitude: "",
        longitude: "",
      });
      setLocationError("");

      fetchWithJWT(
        `http://localhost:8080/api/jobs/allJobsByProvider/${user.providerId}`
      );
    } catch (err) {
      console.error("Job Post Error:", err);
      setSubmitMessage("❌ Failed to post job. Check console for details.");
    }
  };

  // ============================
  // RENDER FUNCTIONS - SIDEBAR
  // ============================
  const renderSidebar = () => (
    <aside className="w-64 bg-black text-white flex flex-col py-8 px-6 sticky top-0 h-screen">
      <div className="mb-8 text-2xl font-extrabold tracking-wide text-center">
        Jobs Portal
      </div>

      <nav className="flex-1 mb-8">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            onClick={() => {
              setActiveTab(item.key);
              setSubmitMessage("");
              setSelectedJobApplicants(null);
            }}
            className={`w-full text-left px-4 py-3 rounded-lg mb-2 font-semibold transition-colors duration-150 ${
              activeTab === item.key
                ? "bg-white text-black shadow border-l-4 border-black"
                : "bg-black text-white hover:bg-gray-800"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <button
        onClick={handleLogout}
        className="mt-auto w-full bg-white text-black px-4 py-3 rounded-lg font-bold shadow hover:bg-gray-200 transition"
      >
        Logout
      </button>
    </aside>
  );

  // ============================
  // RENDER FUNCTIONS - HEADER
  // ============================
  const renderHeader = () => (
    <header className="flex items-center justify-between px-10 py-6 border-b border-gray-300 bg-white shadow-sm">
      <h1 className="text-3xl font-extrabold tracking-wide text-gray-800">Dashboard</h1>
      <div className="flex flex-col items-end">
        <span className="font-bold text-gray-800">
          {user.name || "N/A"} 
        </span>
        <span className="text-xs text-gray-500">
          {user.role?.toUpperCase() || "PROVIDER"}
        </span>
      </div>
    </header>
  );

  // ============================
  // RENDER FUNCTIONS - APPLICANTS LIST
  // ============================
  const renderApplicantsList = () => (
    <div>
      <button
        onClick={() => setSelectedJobApplicants(null)}
        className="mb-4 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition"
      >
        ← Back to Jobs
      </button>
      <h3 className="text-xl font-bold mb-4 text-gray-800">Applicants for Job</h3>
      {selectedJobApplicants.applicants.length > 0 ? (
        <div className="grid gap-4">
          {selectedJobApplicants.applicants.map((applicant, idx) => (
            <div
              key={idx}
              className="p-6 bg-white shadow rounded-lg border border-gray-300 hover:shadow-lg transition"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-bold text-lg text-gray-800">
                    {applicant.seeker?.name || "N/A"}
                  </h4>
                  <p className="text-gray-600">{applicant.seeker?.email || "N/A"}</p>
                  <p className="text-gray-500 text-sm">
                    Phone: {applicant.seeker?.phoneNumber || "N/A"}
                  </p>
                  <p className="text-sm mt-2 text-gray-700">
                    <strong>Aadhaar:</strong> {applicant.seeker?.aadhaarNumber || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-700">
                    <strong>Applied At:</strong> {formatDate(applicant.appliedAt)}
                  </p>
                  <div className="flex items-center gap-2 mb-2">
                    <strong className="text-sm text-gray-700">Status:</strong>
                    <select
                      value={applicant.status || "PENDING"}
                      onChange={(e) => handleStatusUpdate(applicant.applicationId, e.target.value)}
                      className="text-sm border border-gray-300 rounded px-2 py-1 focus:ring-2 focus:ring-black focus:border-transparent"
                    >
                      {APPLICATION_STATUSES.map(status => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {applicant.seeker?.skills && (
                    <p className="text-sm text-gray-700">
                      <strong>Skills:</strong> {applicant.seeker.skills}
                    </p>
                  )}
                  {applicant.seeker?.experience && (
                    <p className="text-sm text-gray-700">
                      <strong>Experience:</strong> {applicant.seeker.experience} years
                    </p>
                  )}
                </div>
              </div>
              
              <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  {applicant.seeker?.education && (
                    <p className="text-gray-700"><strong>Education:</strong> {applicant.seeker.education}</p>
                  )}
                  {applicant.seeker?.address && (
                    <p className="text-gray-700"><strong>Address:</strong> {applicant.seeker.address}</p>
                  )}
                </div>
                <div>
                  {applicant.seeker?.city && (
                    <p className="text-gray-700"><strong>City:</strong> {applicant.seeker.city}</p>
                  )}
                  {applicant.seeker?.state && (
                    <p className="text-gray-700"><strong>State:</strong> {applicant.seeker.state}</p>
                  )}
                </div>
              </div>

              {/* Status Timeline */}
              <div className="mt-4 pt-4 border-t border-gray-300">
                <p className="text-sm font-semibold mb-2 text-gray-700">Application Timeline:</p>
                <div className="flex flex-wrap gap-4 text-xs">
                  {applicant.appliedAt && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-300">
                      Applied: {formatDate(applicant.appliedAt)}
                    </span>
                  )}
                  {applicant.shortlistedAt && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-300">
                      Shortlisted: {formatDate(applicant.shortlistedAt)}
                    </span>
                  )}
                  {applicant.hiredAt && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-300">
                      Hired: {formatDate(applicant.hiredAt)}
                    </span>
                  )}
                  {applicant.rejectedAt && (
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded border border-gray-300">
                      Rejected: {formatDate(applicant.rejectedAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500">No applicants for this job yet.</p>
      )}
    </div>
  );

// ============================
// RENDER FUNCTIONS - JOBS LIST
// ============================
const renderJobsList = () => (
  <>
    {data.length > 0 ? (
      <div className="grid gap-6">
        {data.map((job, idx) => (
          <div
            key={idx}
            className="p-6 bg-white shadow rounded-lg border border-gray-300 hover:shadow-lg transition"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-bold text-xl text-gray-800">{job.title}</h3>
                <p className="text-gray-600">{job.companyName || job.provider?.name || "N/A"}</p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => fetchJobApplicants(job.jobId)}
                  className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 transition"
                >
                  View Applicants
                </button>

                <button
                  onClick={() => setJobToDelete(job.jobId)}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <p className="text-sm text-gray-700"><strong>Location:</strong> {job.citylocation || "N/A"}</p>
                <p className="text-sm text-gray-700"><strong>Pincode:</strong> {job.pincode || "N/A"}</p>
                <p className="text-sm text-gray-700"><strong>Work Type:</strong> {job.work || "N/A"}</p>
              </div>

              <div>
                <p className={`text-sm ${job.salaryMin < job.salaryMax ? "text-gray-700" : "text-red-600 font-semibold"}`}>
                  <strong>Salary:</strong>{" "}
                  {job.salaryMin < job.salaryMax
                    ? `${job.salaryMin} - ${job.salaryMax}`
                    : "Invalid Range"}
                </p>

                <p className="text-sm text-gray-700"><strong>Experience:</strong> {job.experienceRequired} years</p>
                <p className="text-sm text-gray-700"><strong>Openings:</strong> {job.openings || "N/A"}</p>
              </div>

              <div>
                <p className="text-sm text-gray-700"><strong>Posted:</strong> {formatDate(job.postedAt)}</p>
                <p className="text-sm text-gray-700"><strong>Expires:</strong> {formatDate(job.expiresAt)}</p>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-sm text-gray-700"><strong>Skills Required:</strong> {job.skillsRequired}</p>
            </div>

            {job.description && (
              <div className="mb-4">
                <p className="text-sm text-gray-700"><strong>Description:</strong></p>
                <p className="text-gray-600 text-sm mt-1">{job.description}</p>
              </div>
            )}

            {job.benefits && (
              <div>
                <p className="text-sm text-gray-700"><strong>Benefits:</strong></p>
                <p className="text-gray-600 text-sm mt-1">{job.benefits}</p>
              </div>
            )}

            {/* ✅ Inline Delete Confirmation */}
            {jobToDelete === job.jobId && (
              <div className="mt-4 p-4 border border-red-400 bg-red-50 rounded">
                <p className="text-sm font-semibold text-red-700 mb-3">
                  ⚠️ Are you sure you want to delete this job?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setJobToDelete(null)}
                    className="px-4 py-2 bg-gray-300 text-gray-800 rounded hover:bg-gray-400 transition"
                  >
                    Cancel
                  </button>

                  <button
                    onClick={() => {
                      handleDeleteJob(job.jobId);
                      setJobToDelete(null);
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    ) : (
      <p className="text-gray-500">No jobs posted yet.</p>
    )}
  </>
);




  // ============================
  // RENDER FUNCTIONS - POSTED JOBS SECTION
  // ============================
  const renderPostedJobsSection = () => (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Posted Jobs</h2>
      
      {selectedJobApplicants ? (
        renderApplicantsList()
      ) : (
        renderJobsList()
      )}
    </div>
  );

  // ============================
  // RENDER FUNCTIONS - LOCATION SECTION
  // ============================
  const renderLocationSection = () => (
    <div className="md:col-span-2 bg-gray-50 p-4 rounded-lg border border-gray-300">
      <h4 className="font-semibold block mb-3 text-gray-800">Location Coordinates</h4>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Latitude
          </label>
          <input
            type="number"
            step="any"
            name="latitude"
            value={jobForm.latitude}
            onChange={handleInputChange}
            className="w-full border border-gray-300 px-3 py-2 rounded focus:ring-2 focus:ring-black focus:border-transparent"
            placeholder="e.g., 19.0760"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Longitude
          </label>
          <input
            type="number"
            step="any"
            name="longitude"
            value={jobForm.longitude}
            onChange={handleInputChange}
            className="w-full border border-gray-300 px-3 py-2 rounded focus:ring-2 focus:ring-black focus:border-transparent"
            placeholder="e.g., 72.8777"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={getCurrentLocation}
          disabled={loadingLocation}
          className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {loadingLocation ? "Getting Location..." : "📍 Add Your Current Location"}
        </button>
        
        {locationError && (
          <p className="text-sm text-gray-600">{locationError}</p>
        )}
        
        {jobForm.latitude && jobForm.longitude && (
          <p className="text-sm text-gray-600">
            Location set: {parseFloat(jobForm.latitude).toFixed(4)}, {parseFloat(jobForm.longitude).toFixed(4)}
          </p>
        )}
      </div>
      <p className="text-xs text-gray-500 mt-2">
        Optional: Add coordinates for better job location accuracy. Click the button to automatically get your current location.
      </p>
    </div>
  );

  // ============================
  // RENDER FUNCTIONS - POST JOB SECTION
  // ============================
  const renderPostJobSection = () => (
    <div>
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Post a Job</h2>
      {submitMessage && (
        <p className={`mb-4 text-lg ${submitMessage.includes("✅") ? "text-gray-700" : "text-gray-600"}`}>
          {submitMessage}
        </p>
      )}
      <form
        onSubmit={handleJobSubmit}
        className="bg-white p-8 rounded-lg shadow space-y-6 max-w-4xl border border-gray-300"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Title */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Job Title <span className="text-gray-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              value={jobForm.title}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., Plumber"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Example: Plumber, Cashier</p>
          </div>

          {/* City Location */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              City Location <span className="text-gray-500">*</span>
            </label>
            <input
              type="text"
              name="citylocation"
              value={jobForm.citylocation}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., Mumbai, Delhi"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Enter the city where job is located</p>
          </div>

          {/* Pincode */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Pincode
            </label>
            <input
              type="text"
              name="pincode"
              value={jobForm.pincode}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., 400001"
            />
            <p className="text-xs text-gray-500 mt-1">6-digit area pincode</p>
          </div>

          {/* Work Type */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Work Type <span className="text-gray-500">*</span>
            </label>
            <select
              name="work"
              value={jobForm.work}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              required
            >
              <option value="">Select Work Type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Internship">Internship</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">Select employment type</p>
          </div>

          {/* Salary Range */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Minimum Salary (₹) <span className="text-gray-500">*</span>
            </label>
            <input
              type="number"
              name="salaryMin"
              value={jobForm.salaryMin}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., 30000"
              min="0"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Monthly salary in INR</p>
          </div>

          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Maximum Salary (₹) <span className="text-gray-500">*</span>
            </label>
            <input
              type="number"
              name="salaryMax"
              value={jobForm.salaryMax}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., 60000"
              min="0"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Monthly salary in INR</p>
          </div>

          {/* Experience */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Experience Required (years) <span className="text-gray-500">*</span>
            </label>
            <input
              type="number"
              name="experienceRequired"
              value={jobForm.experienceRequired}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., 2"
              min="0"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Minimum years of experience required</p>
          </div>

          {/* Openings */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Number of Openings <span className="text-gray-500">*</span>
            </label>
            <input
              type="number"
              name="openings"
              value={jobForm.openings}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., 5"
              min="1"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Number of vacancies available</p>
          </div>

          {/* Skills Required */}
          <div className="md:col-span-2">
            <label className="font-semibold block mb-2 text-gray-700">
              Skills Required <span className="text-gray-500">*</span>
            </label>
            <input
              type="text"
              name="skillsRequired"
              value={jobForm.skillsRequired}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              placeholder="e.g., Plumbing, Customer Service"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Separate skills with commas</p>
          </div>

          {/* Description */}
          <div className="md:col-span-2">
            <label className="font-semibold block mb-2 text-gray-700">
              Job Description <span className="text-gray-500">*</span>
            </label>
            <textarea
              name="description"
              value={jobForm.description}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              rows={4}
              placeholder="Describe the job responsibilities, requirements, and what you're looking for in a candidate..."
              required
            />
            <p className="text-xs text-gray-500 mt-1">Detailed description of job role and responsibilities</p>
          </div>

          {/* Benefits */}
          <div className="md:col-span-2">
            <label className="font-semibold block mb-2 text-gray-700">
              Benefits & Perks
            </label>
            <textarea
              name="benefits"
              value={jobForm.benefits}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              rows={3}
              placeholder="e.g., Health insurance, Flexible hours, Work from home, Paid time off..."
            />
            <p className="text-xs text-gray-500 mt-1">List the benefits and perks offered</p>
          </div>

          {/* Expiry Date */}
          <div>
            <label className="font-semibold block mb-2 text-gray-700">
              Application Deadline <span className="text-gray-500">*</span>
            </label>
            <input
              type="date"
              name="expiresAt"
              value={jobForm.expiresAt}
              onChange={handleInputChange}
              className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Last date to apply for this job</p>
          </div>

          {/* Location Section */}
          {renderLocationSection()}
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
          <span className="text-gray-500">*</span>
          <span>Indicates required fields</span>
        </div>

        <button
          type="submit"
          className="bg-black text-white px-8 py-4 rounded-lg font-bold hover:bg-gray-800 transition text-lg"
        >
          Post Job
        </button>
      </form>
    </div>
  );

  // ============================
  // RENDER FUNCTIONS - PROFILE SECTION
  // ============================
  const renderProfileSection = () => (
    <div className="bg-white p-8 rounded-lg shadow max-w-4xl border border-gray-300">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">My Profile</h2>
      {providerProfile ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(providerProfile).map(([key, value]) => (
            <div key={key} className="border-b border-gray-300 pb-3">
              <strong className="capitalize text-gray-700">
                {key.replace(/([A-Z])/g, ' $1').trim()}:
              </strong>
              <p className="text-gray-600 mt-1">
                {value ? (key.includes("At") || key.includes("Date") ? formatDate(value) : value.toString()) : "N/A"}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-gray-500">Loading profile...</p>
      )}
    </div>
  );

  // ============================
  // RENDER FUNCTIONS - MAIN CONTENT
  // ============================
  const renderMainContent = () => {
    if (loading) return <p className="text-gray-500">Loading...</p>;
    if (error) return <p className="text-gray-600">{error}</p>;

    switch (activeTab) {
      case "postedJobs":
        return renderPostedJobsSection();
      case "postJob":
        return renderPostJobSection();
      case "myProfile":
        return renderProfileSection();
      default:
        return null;
    }
  };

  // ============================
  // MAIN COMPONENT RENDER
  // ============================
  return (
    <div className="flex min-h-screen bg-gray-100">
      {renderSidebar()}
      
      <div className="flex-1 flex flex-col">
        {renderHeader()}
        
        <main className="p-8 bg-gray-50 flex-1 overflow-y-auto">
          {renderMainContent()}
        </main>
      </div>
    </div>
  );
};

export default ProviderDashBoard;