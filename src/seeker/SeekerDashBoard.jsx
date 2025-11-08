import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

// ============================
// CONSTANTS AND CONFIGURATIONS
// ============================
const sections = [
  { key: "allJobs", label: "All Jobs" },
  { key: "appliedJobs", label: "Applied Jobs" },
  { key: "jobsNearMe", label: "Jobs Near Me" },
  { key: "recommendedJobs", label: "Recommended Jobs" },
  { key: "recommendedNearby", label: "Recommended Nearby" },
  { key: "profile", label: "My Profile" },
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

const formatDateTime = (datetime) => {
  if (!datetime) return "N/A";
  try {
    const date = new Date(datetime);
    return date.toLocaleString();
  } catch (error) {
    console.error("Date format error:", error);
    return "Invalid Date";
  }
};

// ============================
// MAIN COMPONENT
// ============================
const SeekerDashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState({});
  const [seekerId, setSeekerId] = useState(null);
  const [activeSection, setActiveSection] = useState("allJobs");
  const [allJobs, setAllJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [withdrawConfirm, setWithdrawConfirm] = useState({});

  // ============================
  // SEARCH AND FILTER STATES - UPDATED TO MATCH BACKEND
  // ============================
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    citylocation: "", // Changed from location to citylocation
    experienceRequired: "",
    work: "", // Changed from workType to work
    salaryMin: "",
    postedAfter: ""
  });
  const [showFilters, setShowFilters] = useState(false);
  const [filteredJobs, setFilteredJobs] = useState([]);

  // ============================
  // JOB DETAILS MODAL STATE
  // ============================
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobDetails, setJobDetails] = useState(null);
  const [loadingJobDetails, setLoadingJobDetails] = useState(false);

  // ============================
  // LOCATION AND RECOMMENDATION STATES
  // ============================
  const [userLocation, setUserLocation] = useState(null);
  const [locationError, setLocationError] = useState("");
  const [radius, setRadius] = useState(10);
  const [nearbyJobs, setNearbyJobs] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [recommendedNearbyJobs, setRecommendedNearbyJobs] = useState([]);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  const baseUrl = "http://localhost:8080/api";
  const token = localStorage.getItem("token");

  // ============================
  // AUTHENTICATION FUNCTIONS
  // ============================
  const authFetch = async (url, options = {}) => {
    if (!token) {
      navigate("/signin");
      return null;
    }
    
    try {
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      };

      const res = await fetch(url, { ...options, headers });
      
      if (res.status === 401) {
        localStorage.clear();
        navigate("/signin");
        return null;
      }
      return res;
    } catch (error) {
      console.error("Auth fetch error:", error);
      throw error;
    }
  };

  const authFetchJSON = async (url, options = {}) => {
    try {
      const res = await authFetch(url, options);
      if (!res) return null;
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      return res.json();
    } catch (error) {
      console.error("Auth fetch JSON error:", error);
      throw error;
    }
  };

  // ============================
  // USER AUTHENTICATION SETUP
  // ============================
  useEffect(() => {
    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      const decoded = decodeJWT(token);
      if (!decoded || !decoded.userId) {
        localStorage.clear();
        navigate("/signin");
        return;
      }
      
      const now = Math.floor(Date.now() / 1000);
      if (decoded.exp && decoded.exp < now) {
        localStorage.clear();
        navigate("/signin");
        return;
      }
      
      setUser({ 
        userId: decoded.userId, 
        phoneNumber: decoded.phoneNumber, 
        role: decoded.role 
      });
      setSeekerId(decoded.userId);
    } catch (error) {
      console.error("Authentication setup error:", error);
      localStorage.clear();
      navigate("/signin");
    }
  }, [navigate, token]);

  // ============================
  // USER LOCATION FETCHING
  // ============================
  const getUserLocation = () => {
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
        setUserLocation(location);
        setLoadingLocation(false);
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
  // NEARBY JOBS FETCHING
  // ============================
  const fetchNearbyJobs = async () => {
    if (!userLocation) {
      setLocationError("Location not available");
      return;
    }

    setLoading(true);
    try {
      const requestBody = {
        radiusKm: radius,
        lat: userLocation.latitude,
        lon: userLocation.longitude
      };

      console.log("Fetching nearby jobs with:", requestBody);

      const data = await authFetchJSON(`${baseUrl}/nearby`, {
        method: "POST",
        body: JSON.stringify(requestBody),
      });

      console.log("Nearby jobs response:", data);
      setNearbyJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching nearby jobs:", err);
      setNearbyJobs([]);
      setLocationError(`Failed to load nearby jobs: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // ============================
  // RECOMMENDED JOBS FETCHING
  // ============================
  const fetchRecommendedJobs = async () => {
    if (!seekerId) return;

    setLoadingRecommendations(true);
    try {
      const data = await authFetchJSON(`${baseUrl}/recommend/${seekerId}`);
      setRecommendedJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching recommended jobs:", err);
      setRecommendedJobs([]);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // ============================
  // RECOMMENDED NEARBY JOBS FETCHING
  // ============================
  const fetchRecommendedNearbyJobs = async () => {
    if (!seekerId || !userLocation) return;

    setLoadingRecommendations(true);
    try {
      const recommended = await authFetchJSON(`${baseUrl}/recommend/${seekerId}`);
      if (!Array.isArray(recommended)) {
        setRecommendedNearbyJobs([]);
        return;
      }

      const requestBody = {
        radiusKm: radius,
        lat: userLocation.latitude,
        lon: userLocation.longitude
      };

      const nearby = await authFetchJSON(`${baseUrl}/nearby`, {
        method: "POST",
        body: JSON.stringify(requestBody),
      });

      const nearbyJobIds = new Set(
        Array.isArray(nearby) ? nearby.map(job => job.jobId) : []
      );

      const recommendedNearby = recommended.filter(job => 
        job && job.jobId && nearbyJobIds.has(job.jobId)
      );

      setRecommendedNearbyJobs(recommendedNearby);
    } catch (err) {
      console.error("Error fetching recommended nearby jobs:", err);
      setRecommendedNearbyJobs([]);
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // ============================
  // DATA FETCHING EFFECTS
  // ============================
  useEffect(() => {
    if (!seekerId) return;

    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const [jobsData, appliedData] = await Promise.all([
          authFetchJSON(`${baseUrl}/jobs/allJobs`),
          authFetchJSON(`${baseUrl}/applications/myApplications/${seekerId}`),
        ]);
        
        setAllJobs(Array.isArray(jobsData) ? jobsData : []);
        setFilteredJobs(Array.isArray(jobsData) ? jobsData : []);
        setAppliedJobs(Array.isArray(appliedData) ? appliedData : []);
      } catch (err) {
        console.error("Initial data fetch error:", err);
        setAllJobs([]);
        setFilteredJobs([]);
        setAppliedJobs([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [seekerId]);

  useEffect(() => {
    if (!seekerId) return;
    
    const fetchProfile = async () => {
      try {
        const data = await authFetchJSON(`${baseUrl}/jobSeekers/allJobSeekers/${seekerId}`);
        setProfile(data);
        if (data && data.name) {
          setUser(prev => ({ ...prev, name: data.name }));
        }
      } catch (err) {
        console.error("Profile fetch error:", err);
      }
    };
    
    fetchProfile();
  }, [seekerId]);

  // ============================
  // SECTION-SPECIFIC DATA FETCHING
  // ============================
  useEffect(() => {
    if (!seekerId) return;

    switch (activeSection) {
      case "jobsNearMe":
        if (!userLocation) {
          getUserLocation();
        } else {
          fetchNearbyJobs();
        }
        break;
      case "recommendedJobs":
        fetchRecommendedJobs();
        break;
      case "recommendedNearby":
        if (!userLocation) {
          getUserLocation();
        } else {
          fetchRecommendedNearbyJobs();
        }
        break;
      default:
        break;
    }
  }, [activeSection, userLocation, seekerId, radius]);

  // ============================
  // EVENT HANDLERS
  // ============================
  const handleLogout = () => {
    try {
      localStorage.clear();
      navigate("/signin");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const fetchJobDetails = async (jobId) => {
    setLoadingJobDetails(true);
    try {
      const data = await authFetchJSON(`${baseUrl}/jobs/allJobs/${jobId}`);
      setJobDetails(data);
    } catch (err) {
      console.error("Error fetching job details:", err);
      setJobDetails(null);
    } finally {
      setLoadingJobDetails(false);
    }
  };

  const handleMoreInfo = async (job) => {
    setSelectedJob(job);
    await fetchJobDetails(job.jobId);
  };

  const closeJobDetails = () => {
    setSelectedJob(null);
    setJobDetails(null);
  };

  // ============================
  // SEARCH FUNCTION - UPDATED TO MATCH BACKEND
  // ============================
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setFilteredJobs(allJobs);
      return;
    }

    setLoading(true);
    try {
      const data = await authFetchJSON(`${baseUrl}/jobs/search?query=${encodeURIComponent(searchQuery)}`);
      console.log("Search results:", data);
      setFilteredJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Search error:", err);
      setFilteredJobs([]);
    } finally {
      setLoading(false);
    }
  };

  // ============================
  // FILTER FUNCTION - UPDATED TO MATCH BACKEND PARAMETERS
  // ============================
  const handleFilter = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      
      // Only add parameters that have values
      if (filters.citylocation) params.append('citylocation', filters.citylocation);
      if (filters.experienceRequired) params.append('experienceRequired', filters.experienceRequired);
      if (filters.work) params.append('work', filters.work);
      if (filters.salaryMin) params.append('salaryMin', filters.salaryMin);
      if (filters.postedAfter) params.append('postedAfter', filters.postedAfter);

      const queryString = params.toString();
      const url = `${baseUrl}/jobs/filter${queryString ? `?${queryString}` : ''}`;
      
      console.log("Filter URL:", url);
      const data = await authFetchJSON(url);
      console.log("Filter results:", data);
      
      setFilteredJobs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Filter error:", err);
      setFilteredJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setFilters({
      citylocation: "",
      experienceRequired: "",
      work: "",
      salaryMin: "",
      postedAfter: ""
    });
    setFilteredJobs(allJobs);
  };

  const handleApply = async (jobId) => {
    if (!seekerId) return;
    setLoading(true);
    try {
      const payload = { 
        job: { jobId }, 
        seeker: { seekerId }, 
        status: "Pending" 
      };
      const appliedJob = await authFetchJSON(`${baseUrl}/applications/apply`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setAppliedJobs((prev) => [...prev, appliedJob]);
    } catch (err) {
      console.error("Apply error:", err);
      alert("Failed to apply for job");
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async (applicationId) => {
    setLoading(true);
    try {
      await authFetch(`${baseUrl}/applications/${applicationId}`, { 
        method: "DELETE" 
      });
      setAppliedJobs((prev) => prev.filter((app) => app.applicationId !== applicationId));
      setWithdrawConfirm({ ...withdrawConfirm, [applicationId]: false });
    } catch (err) {
      console.error("Withdraw error:", err);
      alert("Failed to withdraw application");
    } finally {
      setLoading(false);
    }
  };

  // ============================
  // RENDER FUNCTIONS - LOCATION COMPONENTS
  // ============================
  const renderLocationSection = () => (
    <div className="mb-6 bg-gray-50 p-4 rounded-lg border border-gray-300">
      <h3 className="text-lg font-semibold text-gray-800 mb-3">Location Settings</h3>
      
      {loadingLocation && (
        <p className="text-gray-600">Getting your location...</p>
      )}
      
      {locationError && (
        <div className="text-gray-700 mb-3">
          <p>{locationError}</p>
          <button
            onClick={getUserLocation}
            className="mt-2 px-4 py-2 bg-black text-white rounded hover:bg-gray-800 transition"
          >
            Try Again
          </button>
        </div>
      )}
      
      {userLocation && (
        <div className="text-gray-700 mb-3">
          <p>Location found: {userLocation.latitude.toFixed(4)}, {userLocation.longitude.toFixed(4)}</p>
        </div>
      )}
      
      <div className="flex items-center gap-4">
        <label className="text-gray-700 font-medium">
          Search Radius:
          <select
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="ml-2 px-3 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-black focus:border-transparent"
          >
            <option value={5}>5 km</option>
            <option value={10}>10 km</option>
            <option value={25}>25 km</option>
            <option value={50}>50 km</option>
            <option value={100}>100 km</option>
          </select>
        </label>
        
        {!userLocation && !loadingLocation && (
          <button
            onClick={getUserLocation}
            className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800 transition"
          >
            Get My Location
          </button>
        )}
      </div>
    </div>
  );

  // ============================
  // RENDER FUNCTIONS - SEARCH AND FILTER - UPDATED
  // ============================
  const renderSearchAndFilter = () => (
    <div className="mb-6 space-y-4">
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Search jobs by title, description, location, skills, work type..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black focus:border-transparent"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setFilteredJobs(allJobs);
              }}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
        <button
          onClick={handleSearch}
          className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition"
        >
          Search
        </button>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
        >
          {showFilters ? "Hide Filters" : "Show Filters"}
        </button>
      </div>

      {showFilters && (
        <div className="bg-white p-6 rounded-lg shadow-md border border-gray-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City Location</label>
              <input
                type="text"
                placeholder="City name"
                value={filters.citylocation}
                onChange={(e) => setFilters({ ...filters, citylocation: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Experience (years)</label>
              <input
                type="number"
                placeholder="Minimum experience"
                min="0"
                value={filters.experienceRequired}
                onChange={(e) => setFilters({ ...filters, experienceRequired: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Work Type</label>
              <select
                value={filters.work}
                onChange={(e) => setFilters({ ...filters, work: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
              >
                <option value="">Any Type</option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Salary (₹)</label>
              <input
                type="number"
                placeholder="Minimum salary"
                min="0"
                step="1000"
                value={filters.salaryMin}
                onChange={(e) => setFilters({ ...filters, salaryMin: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Posted After</label>
              <input
                type="date"
                value={filters.postedAfter}
                onChange={(e) => setFilters({ ...filters, postedAfter: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-black focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleFilter}
              className="px-6 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition"
            >
              Apply Filters
            </button>
            <button
              onClick={handleResetFilters}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              Reset Filters
            </button>
            <button
              onClick={() => {
                handleResetFilters();
                setFilteredJobs(allJobs);
              }}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              Show All Jobs
            </button>
          </div>
        </div>
      )}

      {!loading && (
        <div className="text-sm text-gray-600">
          Showing {filteredJobs.length} of {allJobs.length} jobs
          {searchQuery && ` for "${searchQuery}"`}
        </div>
      )}
    </div>
  );

  // ============================
  // RENDER FUNCTIONS - JOB CARDS
  // ============================
  const renderJobCard = (job, showApplyButton = true) => {
    const alreadyApplied = appliedJobs.some((app) => app.job?.jobId === job.jobId);
    
    return (
      <div key={job.jobId} className="bg-white shadow-md rounded-lg p-6 hover:shadow-lg transition flex flex-col border border-gray-300">
        <h3 className="text-xl font-bold mb-2 text-gray-800">{job.title}</h3>
        <p className="text-gray-600 mb-2">{job.provider?.name}</p>
        <p className="text-sm mb-1 text-gray-700"><strong>Skills:</strong> {job.skillsRequired}</p>
        <p className="text-sm mb-1 text-gray-700"><strong>Location:</strong> {job.citylocation || job.location || "N/A"}</p>
        <p className="text-sm mb-1 text-gray-700"><strong>Work Type:</strong> {job.work || job.workType || "N/A"}</p>
        <p className="text-sm mb-3 text-gray-700"><strong>Salary:</strong> {job.salaryMin} - {job.salaryMax} {job.salaryType}</p>
        <p className="text-sm mb-2 text-gray-700"><strong>Experience:</strong> {job.experienceRequired || 0} years</p>
        
        <div className="mt-auto space-y-2">
          <button
            onClick={() => handleMoreInfo(job)}
            className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 transition"
          >
            More Info
          </button>
          {showApplyButton && (
            <button
              onClick={() => handleApply(job.jobId)}
              disabled={alreadyApplied}
              className={`w-full px-4 py-2 rounded ${
                alreadyApplied 
                  ? "bg-gray-400 text-gray-200 cursor-not-allowed" 
                  : "bg-black text-white hover:bg-gray-800"
              }`}
            >
              {alreadyApplied ? "Applied" : "Apply"}
            </button>
          )}
        </div>
      </div>
    );
  };

  // ============================
  // RENDER FUNCTIONS - MAIN SECTIONS
  // ============================
  const renderAllJobsSection = () => (
    <div>
      {renderSearchAndFilter()}
      {loading && <p className="text-center py-4 text-gray-600">Loading jobs...</p>}
      {!loading && filteredJobs.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No jobs found. Try adjusting your search or filters.
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJobs.map(job => renderJobCard(job))}
      </div>
    </div>
  );

  const renderAppliedJobsSection = () => (
    <div>
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Applied Jobs</h2>
      {appliedJobs.length === 0 ? (
        <p className="text-gray-500">No applied jobs yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {appliedJobs.map((app) => (
            <div key={app.applicationId} className="bg-white shadow-md rounded-lg p-6 hover:shadow-lg transition border border-gray-300">
              <h3 className="text-xl font-bold text-gray-800">{app.job?.title}</h3>
              <p className="text-gray-600">{app.job?.provider?.name}</p>
              <p className="text-sm mb-1 text-gray-700"><strong>Skills:</strong> {app.job?.skillsRequired}</p>
              <p className="text-sm mb-1 text-gray-700"><strong>Location:</strong> {app.job?.citylocation || app.job?.location || "N/A"}</p>
              <p className="text-sm mb-1 text-gray-700"><strong>Work Type:</strong> {app.job?.work || app.job?.workType || "N/A"}</p>
              <p className="text-sm mb-1 text-gray-700"><strong>Salary:</strong> {app.job?.salaryMin} - {app.job?.salaryMax} {app.job?.salaryType}</p>
              <p className="text-sm mb-1 text-gray-700"><strong>Status:</strong> {app.status}</p>
              <p className="text-xs text-gray-500 mb-1">Applied At: {formatDateTime(app.appliedAt)}</p>
              {app.shortlistedAt && <p className="text-xs text-gray-600 mb-1">Shortlisted At: {formatDateTime(app.shortlistedAt)}</p>}
              {app.hiredAt && <p className="text-xs text-gray-700 mb-1">Hired At: {formatDateTime(app.hiredAt)}</p>}
              {app.rejectedAt && <p className="text-xs text-gray-600 mb-1">Rejected At: {formatDateTime(app.rejectedAt)}</p>}

              {app.status === "Pending" && (
                <>
                  {!withdrawConfirm[app.applicationId] ? (
                    <button
                      onClick={() => setWithdrawConfirm({ ...withdrawConfirm, [app.applicationId]: true })}
                      className="mt-1 bg-gray-800 text-white px-4 py-2 rounded transition hover:bg-gray-900"
                    >
                      Withdraw
                    </button>
                  ) : (
                    <div className="mt-1 flex gap-2">
                      <button
                        onClick={() => handleWithdraw(app.applicationId)}
                        className="bg-black text-white px-4 py-2 rounded transition hover:bg-gray-800"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setWithdrawConfirm({ ...withdrawConfirm, [app.applicationId]: false })}
                        className="bg-gray-400 text-black px-4 py-2 rounded hover:bg-gray-500 transition"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderJobsNearMeSection = () => (
    <div>
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Jobs Near Me</h2>
      {renderLocationSection()}
      
      {loading ? (
        <p className="text-center py-4 text-gray-600">Loading nearby jobs...</p>
      ) : nearbyJobs.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          {userLocation 
            ? `No jobs found within ${radius} km of your location.`
            : "Enable location services to see jobs near you."
          }
        </div>
      ) : (
        <>
          <p className="text-gray-600 mb-4">
            Found {nearbyJobs.length} jobs within {radius} km of your location
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {nearbyJobs.map(job => renderJobCard(job))}
          </div>
        </>
      )}
    </div>
  );

  const renderRecommendedJobsSection = () => (
    <div>
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Recommended Jobs</h2>
      {loadingRecommendations ? (
        <p className="text-center py-4 text-gray-600">Loading recommendations...</p>
      ) : recommendedJobs.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No job recommendations available. Update your profile with skills and experience to get better recommendations.
        </div>
      ) : (
        <>
          <p className="text-gray-600 mb-4">
            Found {recommendedJobs.length} jobs matching your profile
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendedJobs.map(job => renderJobCard(job))}
          </div>
        </>
      )}
    </div>
  );

  const renderRecommendedNearbySection = () => (
    <div>
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Recommended Nearby</h2>
      {renderLocationSection()}
      
      {loadingRecommendations ? (
        <p className="text-center py-4 text-gray-600">Loading recommendations...</p>
      ) : recommendedNearbyJobs.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          {userLocation 
            ? `No recommended jobs found within ${radius} km of your location.`
            : "Enable location services to see recommended nearby jobs."
          }
        </div>
      ) : (
        <>
          <p className="text-gray-600 mb-4">
            Found {recommendedNearbyJobs.length} recommended jobs within {radius} km
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendedNearbyJobs.map(job => renderJobCard(job))}
          </div>
        </>
      )}
    </div>
  );

  const renderProfileSection = () => (
  <div>
    <h2 className="text-2xl font-bold mb-6 text-gray-800">My Profile</h2>

    {!profile ? (
      <p className="text-gray-600">Loading...</p>
    ) : (
      <div className="bg-white p-8 rounded-lg shadow-md border border-gray-300">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-10 text-gray-700">
          
          <div>
            <p className="font-semibold">Name:</p>
            <p>{profile.name || "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Phone Number:</p>
            <p>{profile.phoneNumber || "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Email:</p>
            <p>{profile.email || "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Aadhaar Number:</p>
            <p>{profile.aadhaarNumber || "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Date of Birth:</p>
            <p>{profile.dateOfBirth || "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Gender:</p>
            <p>{profile.gender || "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Experience (Years):</p>
            <p>{profile.experienceYears ?? "N/A"}</p>
          </div>

          <div>
            <p className="font-semibold">Pincode:</p>
            <p>{profile.pincode || "N/A"}</p>
          </div>

          <div className="md:col-span-2">
            <p className="font-semibold">Address:</p>
            <p className="whitespace-pre-line">{profile.address || "N/A"}</p>
          </div>

          <div className="md:col-span-2">
            <p className="font-semibold">Skills:</p>
            <p>{profile.skills || "N/A"}</p>
          </div>

          <div className="md:col-span-2">
            <p className="font-semibold">Bio:</p>
            <p className="whitespace-pre-line">{profile.bio || "N/A"}</p>
          </div>

          <div className="md:col-span-2">
            <p className="font-semibold">Profile Photo Url:</p>
            <p>{profile.profilePhotoUrl || "N/A"}</p>
          </div>

        </div>
      </div>
    )}
  </div>
);


  // ============================
  // RENDER FUNCTIONS - JOB DETAILS MODAL
  // ============================
  const JobDetailsModal = () => {
    if (!selectedJob) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-gray-300">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-800">{selectedJob.title}</h2>
                <p className="text-xl text-gray-600 mt-2">{jobDetails?.provider?.name}</p>
              </div>
              <button
                onClick={closeJobDetails}
                className="text-gray-500 hover:text-gray-700 text-2xl bg-gray-100 hover:bg-gray-200 rounded-full w-10 h-10 flex items-center justify-center border border-gray-300"
              >
                &times;
              </button>
            </div>

            {loadingJobDetails ? (
              <div className="text-center py-8 text-gray-600">Loading job details...</div>
            ) : jobDetails ? (
              <div className="space-y-6">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">Company Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="mb-2 text-gray-700"><strong>Company Name:</strong> {jobDetails.provider?.name}</p>
                      <p className="mb-2 text-gray-700"><strong>Email:</strong> {jobDetails.provider?.email}</p>
                      <p className="text-gray-700"><strong>Phone:</strong> {jobDetails.provider?.phoneNumber || "Not provided"}</p>
                    </div>
                    <div>
                      <p className="mb-2 text-gray-700"><strong>Location:</strong> {jobDetails.citylocation || jobDetails.location || "N/A"}</p>
                      <p className="text-gray-700"><strong>Work Type:</strong> {jobDetails.work || jobDetails.workType || "Not specified"}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">Job Information</h4>
                      <div className="space-y-2 text-gray-700">
                        <p><strong>Experience Required:</strong> {jobDetails.experienceRequired || "0"} years</p>
                        <p><strong>Openings:</strong> {jobDetails.openings || "Not specified"}</p>
                        {jobDetails.expiresAt && (
                          <p><strong>Application Deadline:</strong> {formatDateTime(jobDetails.expiresAt)}</p>
                        )}
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">Salary & Benefits</h4>
                      <div className="space-y-2">
                        <p className="text-lg font-semibold text-gray-800">
                          {jobDetails.salaryMin} - {jobDetails.salaryMax} {jobDetails.salaryType}
                        </p>
                        {jobDetails.benefits && (
                          <div>
                            <p className="text-gray-700"><strong>Benefits:</strong></p>
                            <p className="text-gray-600 mt-1">{jobDetails.benefits}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
                      <h4 className="font-semibold text-gray-800 mb-3 text-lg">Skills Required</h4>
                      <p className="text-gray-700">{jobDetails.skillsRequired}</p>
                    </div>

                    {jobDetails.requirements && (
                      <div className="bg-gray-50 p-4 rounded-lg border border-gray-300">
                        <h4 className="font-semibold text-gray-800 mb-3 text-lg">Requirements</h4>
                        <p className="text-gray-600 whitespace-pre-line">{jobDetails.requirements}</p>
                      </div>
                    )}
                  </div>
                </div>

                {jobDetails.description && (
                  <div className="bg-white p-4 rounded-lg border border-gray-300">
                    <h4 className="font-semibold text-gray-800 mb-3 text-lg">Job Description</h4>
                    <p className="text-gray-600 whitespace-pre-line leading-relaxed">{jobDetails.description}</p>
                  </div>
                )}

                <div className="bg-gray-100 p-4 rounded-lg border border-gray-300">
                  <h4 className="font-semibold text-gray-800 mb-3 text-lg">Additional Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700">
                    <p><strong>Posted Date:</strong> {formatDateTime(jobDetails.postedAt || jobDetails.createdAt)}</p>
                    {jobDetails.updatedAt && (
                      <p><strong>Last Updated:</strong> {formatDateTime(jobDetails.updatedAt)}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                Unable to load job details. Please try again.
              </div>
            )}

            <div className="mt-8 flex justify-end space-x-4">
              <button
                onClick={closeJobDetails}
                className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
              >
                Close
              </button>
              {appliedJobs.some((app) => app.job?.jobId === selectedJob.jobId) ? (
                <button
                  disabled
                  className="px-6 py-3 bg-gray-400 text-gray-200 rounded-lg cursor-not-allowed font-semibold"
                >
                  Already Applied
                </button>
              ) : (
                <button
                  onClick={() => {
                    handleApply(selectedJob.jobId);
                    closeJobDetails();
                  }}
                  className="px-6 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition font-semibold"
                >
                  Apply Now
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ============================
  // RENDER FUNCTIONS - MAIN SECTION ROUTER
  // ============================
  const renderSection = () => {
    switch (activeSection) {
      case "allJobs":
        return renderAllJobsSection();
      case "appliedJobs":
        return renderAppliedJobsSection();
      case "jobsNearMe":
        return renderJobsNearMeSection();
      case "recommendedJobs":
        return renderRecommendedJobsSection();
      case "recommendedNearby":
        return renderRecommendedNearbySection();
      case "profile":
        return renderProfileSection();
      default:
        return <div className="text-gray-600">Select a section</div>;
    }
  };

  // ============================
  // RENDER FUNCTIONS - SIDEBAR
  // ============================
  const renderSidebar = () => (
    <aside className="w-64 bg-black text-white flex flex-col py-8 px-6 shadow-lg sticky top-0 h-screen">
      <div className="mb-8 text-3xl font-extrabold tracking-wide text-center">Jobs Portal</div>
      <nav className="flex-1 mb-8">
        {sections.map((section) => (
          <button
            key={section.key}
            onClick={() => setActiveSection(section.key)}
            className={`w-full text-left px-4 py-3 rounded-lg mb-2 font-semibold transition-colors duration-150 ${
              activeSection === section.key 
                ? "bg-white text-black border-l-4 border-black" 
                : "bg-black text-white hover:bg-gray-800"
            }`}
          >
            {section.label}
          </button>
        ))}
      </nav>
      <button 
        onClick={handleLogout} 
        className="w-full bg-white text-black px-4 py-3 rounded-lg font-bold shadow hover:bg-gray-200 transition"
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
      <div>
        {user.name && (
          <p className="text-lg text-gray-600 mt-1">Welcome back, {user.name}</p>
        )}
      </div>
      <div className="flex flex-col items-end">
        {user.name && <span className="font-bold text-lg text-gray-800">{user.name}</span>}
        <span className="text-sm text-gray-500">{user.role?.toUpperCase() || "SEEKER"}</span>
      </div>
    </header>
  );

  // ============================
  // MAIN COMPONENT RENDER
  // ============================
  return (
    <div className="flex min-h-screen bg-gray-100">
      {renderSidebar()}
      <div className="flex-1 flex flex-col">
        {renderHeader()}
        <main className="p-10">
          {renderSection()}
        </main>
      </div>
      <JobDetailsModal />
    </div>
  );
};

export default SeekerDashboard;