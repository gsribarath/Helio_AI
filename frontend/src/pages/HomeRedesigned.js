import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { doctorAPI } from '../services/api';
import { 
  FaSearch, 
  FaStar, 
  FaStarHalfAlt, 
  FaRegStar, 
  FaVideo, 
  FaCalendar,
  FaUserMd,
  FaLanguage,
  FaClock,
  FaMicrophone,
  FaTimes,
  FaPhone,
  FaBell,
  FaUser,
  FaRobot,
  FaHeart,
  FaFileUpload,
  FaAmbulance,
  FaTint,
  FaBed,
  FaWalking,
  FaPills,
  FaChartLine,
  FaArrowRight,
  FaCheckCircle,
  FaBrain,
  FaHeartbeat,
  FaShieldAlt,
  FaRunning,
  FaAppleAlt,
  FaLungs,
  FaEye,
  FaWeight,
  FaComment,
  FaChevronRight
} from 'react-icons/fa';

import './HomeDoctors.css';
import './AIHealthDashboard.css';
import TransText from '../components/TransText';


const HomeRedesigned = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [showConsultModal, setShowConsultModal] = useState(false);
  const [selectedDoctorForCall, setSelectedDoctorForCall] = useState(null);
  
  // Enhanced AI Health Score state
  const [healthData, setHealthData] = useState({
    overallScore: 78,
    riskLevel: 'moderate',
    scores: {
      lifestyle: 72,
      cardiovascular: 65,
      diabetes: 82,
      immunity: 75,
      preventive: 80
    },
    insights: [
      {
        type: 'warning',
        category: 'Cardiovascular',
        message: 'Your cardiovascular risk is moderate. We recommend 30 minutes of walking daily.',
        action: 'Start Exercise Plan'
      },
      {
        type: 'success',
        category: 'Diabetes',
        message: 'Your blood sugar levels are well controlled. Great job!',
        action: 'View Trends'
      },
      {
        type: 'info',
        category: 'Sleep',
        message: 'Consider going to bed 30 minutes earlier for optimal rest.',
        action: 'Set Sleep Goal'
      }
    ],
    vitals: {
      bloodPressure: '120/80',
      heartRate: 72,
      bloodSugar: 95,
      bmi: 24.5,
      weight: 70,
      steps: 5234,
      sleep: 7.5,
      water: 6
    },
    trends: {
      scoreChange: +3,
      period: 'vs last month'
    }
  });
  
  // Track which doctors have accepted appointments
  const PATIENT_NAME = user?.name || 'Gurpreet Singh';
  const [acceptedDoctorIds, setAcceptedDoctorIds] = useState(new Set());
  const [upcomingCount, setUpcomingCount] = useState(0);
  const [badgeAnimate, setBadgeAnimate] = useState(false);
  const [upcomingAppointment, setUpcomingAppointment] = useState(null);

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Helper to parse date/time
  const toDate = (dateStr, timeStr) => {
    if (!dateStr) return null;
    const [hhmm, period] = (timeStr || '00:00').split(' ');
    const [hhRaw, mm] = hhmm.split(':');
    let hh = parseInt(hhRaw, 10);
    if (period) {
      const isPM = period.toUpperCase() === 'PM';
      if (isPM && hh < 12) hh += 12;
      if (!isPM && hh === 12) hh = 0;
    }
    return new Date(`${dateStr}T${String(hh).padStart(2,'0')}:${mm || '00'}:00`);
  };

  const computeUpcomingAppointments = useCallback(() => {
    try {
      const raw = localStorage.getItem('helio_appointments');
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) { 
        setUpcomingCount(0);
        setUpcomingAppointment(null);
        return;
      }
      const now = new Date();
      let count = 0;
      let nextAppt = null;
      let closestDiff = Infinity;
      
      for (const a of arr) {
        if (!a || !a.id || !a.date || !a.time) continue;
        if (a.status === 'cancelled' || a.status === 'completed') continue;
        const d = toDate(a.date, a.time);
        if (d && d.getTime() >= now.getTime()) {
          count++;
          const diff = d.getTime() - now.getTime();
          if (diff < closestDiff) {
            closestDiff = diff;
            nextAppt = a;
          }
        }
      }
      setUpcomingCount(count);
      setUpcomingAppointment(nextAppt);
    } catch (e) {
      console.error('Failed to compute upcoming appointments:', e);
      setUpcomingCount(0);
      setUpcomingAppointment(null);
    }
  }, []);

  // Dummy doctors data
  const dummyDoctors = [
    {
      id: '1',
      name: 'Dr. Rajesh Kumar',
      specialty: 'Cardiology',
      qualifications: 'MBBS, MD Cardiology',
      experience_years: 15,
      consultation_fee: 500,
      is_available: true,
      languages: 'English, Hindi, Punjabi',
      rating: 4.8,
      total_consultations: 1200,
      profile_image: null
    },
    {
      id: '2',
      name: 'Dr. Priya Sharma',
      specialty: 'Pediatrics',
      qualifications: 'MBBS, MD Pediatrics',
      experience_years: 10,
      consultation_fee: 400,
      is_available: true,
      languages: 'English, Hindi',
      rating: 4.6,
      total_consultations: 800,
      profile_image: null
    },
    {
      id: '3',
      name: 'Dr. Harpreet Singh',
      specialty: 'General Medicine',
      qualifications: 'MBBS, MD Internal Medicine',
      experience_years: 12,
      consultation_fee: 350,
      is_available: false,
      languages: 'English, Hindi, Punjabi',
      rating: 4.5,
      total_consultations: 950,
      profile_image: null
    },
    {
      id: '4',
      name: 'Dr. Sunita Devi',
      specialty: 'Gynecology',
      qualifications: 'MBBS, MS Gynecology',
      experience_years: 8,
      consultation_fee: 450,
      is_available: true,
      languages: 'English, Hindi, Punjabi',
      rating: 4.7,
      total_consultations: 600,
      profile_image: null
    }
  ];

  useEffect(() => {
    fetchDoctors();
  }, []);

  useEffect(() => {
    computeUpcomingAppointments();
    const onStorage = (e) => {
      if (e.key === 'helio_appointments') computeUpcomingAppointments();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [computeUpcomingAppointments]);

  const prevCountRef = React.useRef(0);
  useEffect(() => {
    if (upcomingCount > 0 && upcomingCount !== prevCountRef.current) {
      setBadgeAnimate(true);
      const to = setTimeout(() => setBadgeAnimate(false), 600);
      return () => clearTimeout(to);
    }
    prevCountRef.current = upcomingCount;
  }, [upcomingCount]);

  const loadAcceptedAppointments = useCallback(() => {
    try {
      const raw = localStorage.getItem('helio_appointments');
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return;
      const accepted = parsed.filter(a => a.patientName === PATIENT_NAME && a.status === 'in_progress');
      const ids = new Set(accepted.map(a => a.doctorId || a.doctor?.id || a.doctorId));
      setAcceptedDoctorIds(ids);
    } catch (e) {
      console.error('Failed to load accepted appointments:', e);
    }
  }, [PATIENT_NAME]);

  useEffect(() => {
    loadAcceptedAppointments();
    const onStorage = (e) => {
      if (e.key === 'helio_appointments') {
        loadAcceptedAppointments();
        checkIncomingCall();
      }
    };
    const onFocus = () => loadAcceptedAppointments();
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadAcceptedAppointments]);

  const handledCallIdsRef = React.useRef(new Set());

  const checkIncomingCall = useCallback(() => {
    try {
      const raw = localStorage.getItem('helio_appointments');
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return;
      const incoming = arr.find(a => a.patientName === PATIENT_NAME && a.callType && a.callSessionId);
      if (incoming && incoming.callSessionId && !handledCallIdsRef.current.has(incoming.callSessionId)) {
        handledCallIdsRef.current.add(incoming.callSessionId);
        const doctorObj = {
          id: incoming.doctorId || '1',
          name: incoming.doctor || 'Doctor',
          specialty: incoming.specialist || 'General Medicine',
          qualifications: 'MBBS',
          languages: 'English, Hindi, Punjabi',
          experience: 12
        };
        const patientObj = { id: incoming.patientId || incoming.id, name: incoming.patientName };
        if (incoming.callType === 'video') {
          navigate('/video-call', { state: { doctor: doctorObj, patient: patientObj, callType:'video', callSessionId: incoming.callSessionId } });
        } else if (incoming.callType === 'audio') {
          navigate('/audio-call', { state: { doctor: doctorObj, patient: patientObj, callType:'audio', callSessionId: incoming.callSessionId } });
        }
      } else if (incoming && !incoming.callSessionId) {
        handledCallIdsRef.current = new Set();
      }
    } catch (e) {
      console.error('Failed to check incoming call:', e);
    }
  }, [navigate, PATIENT_NAME]);

  useEffect(() => { checkIncomingCall(); }, [checkIncomingCall]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setTimeout(() => {
        setDoctors(dummyDoctors);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error fetching doctors:', error);
      setError('Failed to load doctors');
      setDoctors(dummyDoctors);
      setLoading(false);
    }
  };

  const filteredDoctors = doctors.filter(doctor => {
    const matchesSearch = doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doctor.specialty.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSpecialty = !selectedSpecialty || doctor.specialty === selectedSpecialty;
    const matchesAvailability = !availableOnly || doctor.is_available;
    
    return matchesSearch && matchesSpecialty && matchesAvailability;
  });

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    for (let i = 0; i < fullStars; i++) {
      stars.push(<FaStar key={`full-${i}`} className="star" />);
    }
    
    if (hasHalfStar) {
      stars.push(<FaStarHalfAlt key="half" className="star" />);
    }
    
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<FaRegStar key={`empty-${i}`} className="star empty" />);
    }

    return stars;
  };

  const handleConsultNow = (doctorId) => {
    const doctor = filteredDoctors.find(d => d.id === doctorId);
    setSelectedDoctorForCall(doctor);
    setShowConsultModal(true);
  };

  const handleBookAppointment = (doctorId) => {
    const doctor = filteredDoctors.find(d => d.id === doctorId);
    navigate('/appointments', { 
      state: { selectedDoctor: doctor }
    });
  };

  // Get risk badge color
  const getRiskBadgeClass = (level) => {
    switch(level) {
      case 'low': return 'risk-badge-low';
      case 'moderate': return 'risk-badge-moderate';
      case 'high': return 'risk-badge-high';
      default: return 'risk-badge-moderate';
    }
  };

  // Get score color class
  const getScoreColorClass = (score) => {
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'moderate';
    return 'poor';
  };

  return (
    <div className="min-h-screen bg-bg-secondary pb-32">
      {/* Premium Top Greeting Section with Gradient */}
      <div className="ai-greeting-section-premium">
        <div className="greeting-container">
          <div className="greeting-content">
            <div className="greeting-left">
              <h1 className="greeting-title">
                {getGreeting()}, {user?.name || PATIENT_NAME} <span className="wave-emoji">👋</span>
              </h1>
              <p className="greeting-subtitle">
                <FaRobot className="inline mr-2" />
                Your AI Health Companion
              </p>
            </div>
            <div className="greeting-right">
              <button className="icon-btn-modern" onClick={() => navigate('/notifications')}>
                <FaBell />
                <span className="notif-badge">3</span>
              </button>
              <div className="profile-avatar-modern" onClick={() => navigate('/profile')}>
                <FaUser />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Health Score - Hero Section */}
      <div className="ai-health-hero-section">
        <div className="health-hero-card">
          <div className="hero-card-header">
            <div className="hero-card-title">
              <div className="ai-pulse-icon">
                <FaHeart />
              </div>
              <div>
                <h2>AI Health Score</h2>
                <p>Powered by Machine Learning</p>
              </div>
            </div>
            <span className="premium-badge">Premium AI</span>
          </div>

          <div className="hero-card-body">
            {/* Main Score Circle */}
            <div className="score-display-section">
              <div className="main-score-circle">
                <svg className="score-svg" viewBox="0 0 200 200">
                  <defs>
                    <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style={{stopColor: '#667eea', stopOpacity: 1}} />
                      <stop offset="100%" style={{stopColor: '#764ba2', stopOpacity: 1}} />
                    </linearGradient>
                  </defs>
                  <circle className="score-bg-circle" cx="100" cy="100" r="85" />
                  <circle 
                    className={`score-fg-circle ${getScoreColorClass(healthData.overallScore)}`}
                    cx="100" 
                    cy="100" 
                    r="85"
                    strokeDasharray={`${(healthData.overallScore / 100) * 534.07} 534.07`}
                    strokeDashoffset="0"
                  />
                </svg>
                <div className="score-inner-content">
                  <div className="score-main-number">{healthData.overallScore}</div>
                  <div className="score-divider">/</div>
                  <div className="score-max-number">100</div>
                </div>
              </div>

              <div className="score-trend-info">
                <div className={`trend-badge ${healthData.trends.scoreChange >= 0 ? 'positive' : 'negative'}`}>
                  {healthData.trends.scoreChange >= 0 ? '↑' : '↓'} {Math.abs(healthData.trends.scoreChange)} points
                </div>
                <span className="trend-period">{healthData.trends.period}</span>
              </div>
            </div>

            {/* Risk Level and Sub-scores */}
            <div className="score-details-section">
              <div className={`risk-level-badge ${getRiskBadgeClass(healthData.riskLevel)}`}>
                <span className="risk-icon">
                  {healthData.riskLevel === 'low' ? '🟢' : 
                   healthData.riskLevel === 'moderate' ? '🟡' : '🔴'}
                </span>
                <span className="risk-text">
                  {healthData.riskLevel === 'low' ? 'Low Risk' : 
                   healthData.riskLevel === 'moderate' ? 'Moderate Risk' : 'High Risk'}
                </span>
              </div>

              {/* Sub-scores Grid */}
              <div className="sub-scores-grid">
                <div className="sub-score-item">
                  <div className="sub-score-icon lifestyle">
                    <FaAppleAlt />
                  </div>
                  <div className="sub-score-info">
                    <div className="sub-score-label">Lifestyle</div>
                    <div className="sub-score-value">{healthData.scores.lifestyle}/100</div>
                  </div>
                </div>

                <div className="sub-score-item">
                  <div className="sub-score-icon cardio">
                    <FaHeartbeat />
                  </div>
                  <div className="sub-score-info">
                    <div className="sub-score-label">Cardiovascular</div>
                    <div className="sub-score-value">{healthData.scores.cardiovascular}/100</div>
                  </div>
                </div>

                <div className="sub-score-item">
                  <div className="sub-score-icon diabetes">
                    <FaTint />
                  </div>
                  <div className="sub-score-info">
                    <div className="sub-score-label">Diabetes Risk</div>
                    <div className="sub-score-value">{healthData.scores.diabetes}/100</div>
                  </div>
                </div>

                <div className="sub-score-item">
                  <div className="sub-score-icon immunity">
                    <FaShieldAlt />
                  </div>
                  <div className="sub-score-info">
                    <div className="sub-score-label">Immunity</div>
                    <div className="sub-score-value">{healthData.scores.immunity}/100</div>
                  </div>
                </div>

                <div className="sub-score-item">
                  <div className="sub-score-icon preventive">
                    <FaChartLine />
                  </div>
                  <div className="sub-score-info">
                    <div className="sub-score-label">Preventive Index</div>
                    <div className="sub-score-value">{healthData.scores.preventive}/100</div>
                  </div>
                </div>
              </div>

              {/* AI Insight */}
              <div className="ai-insight-box">
                <div className="ai-insight-header">
                  <FaBrain className="insight-brain-icon" />
                  <span>AI Insight</span>
                </div>
                <p className="ai-insight-text">
                  {healthData.insights[0].message}
                </p>
              </div>

              {/* View Report Button */}
              <button className="view-detailed-report-btn" onClick={() => navigate('/health-report')}>
                <FaChartLine />
                View Detailed AI Report
                <FaArrowRight className="btn-arrow" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions Section */}
      <div className="quick-actions-container">
        <h2 className="section-title-modern">Quick Actions</h2>
        <div className="quick-actions-grid-modern">
          <button className="quick-action-card primary-action" onClick={() => navigate('/appointments')}>
            <div className="action-gradient primary-gradient"></div>
            <div className="action-icon">
              <FaCalendar />
            </div>
            <span className="action-label">Book Appointment</span>
          </button>
          
          <button className="quick-action-card success-action" onClick={() => navigate('/upload-report')}>
            <div className="action-gradient success-gradient"></div>
            <div className="action-icon">
              <FaFileUpload />
            </div>
            <span className="action-label">Upload Report</span>
          </button>
          
          <button className="quick-action-card warning-action" onClick={() => {
            const aiDoctor = {
              id: 'ai-assistant',
              name: 'AI Health Assistant',
              specialty: 'General Consultation',
              qualifications: 'AI-Powered',
              languages: 'All Languages',
              experience_years: 0
            };
            navigate('/video-call', { state: { doctor: aiDoctor } });
          }}>
            <div className="action-gradient warning-gradient"></div>
            <div className="action-icon">
              <FaRobot />
            </div>
            <span className="action-label">Talk to AI</span>
          </button>
          
          <button className="quick-action-card danger-action" onClick={() => navigate('/emergency-request')}>
            <div className="action-gradient danger-gradient"></div>
            <div className="action-icon">
              <FaAmbulance />
            </div>
            <span className="action-label">Emergency</span>
          </button>
        </div>
      </div>

      {/* Upcoming Appointment Compact Card */}
      {upcomingAppointment && (
        <div className="upcoming-appointment-modern">
          <div className="appointment-modern-header">
            <h3>Upcoming Appointment</h3>
            <button className="view-all-btn-modern" onClick={() => navigate('/my-appointments')}>
              View All <FaChevronRight />
            </button>
          </div>
          <div className="appointment-modern-card">
            <div className="appointment-doctor-avatar">
              <FaUserMd />
            </div>
            <div className="appointment-details">
              <h4 className="doctor-name-modern">{upcomingAppointment.doctor || 'Doctor'}</h4>
              <p className="appointment-specialty">{upcomingAppointment.specialist || 'General Consultation'}</p>
              <p className="appointment-datetime">
                <FaClock className="inline mr-1" />
                {upcomingAppointment.date} at {upcomingAppointment.time}
              </p>
            </div>
            <div className="appointment-actions">
              {upcomingAppointment.callType && (
                <button 
                  className="join-call-btn-modern"
                  onClick={() => {
                    const doctorObj = {
                      id: upcomingAppointment.doctorId || '1',
                      name: upcomingAppointment.doctor || 'Doctor',
                      specialty: upcomingAppointment.specialist || 'General Medicine'
                    };
                    if (upcomingAppointment.callType === 'video') {
                      navigate('/video-call', { state: { doctor: doctorObj } });
                    } else {
                      navigate('/audio-call', { state: { doctor: doctorObj } });
                    }
                  }}
                >
                  <FaVideo /> Join Now
                </button>
              )}
              <button className="reschedule-btn-modern">Reschedule</button>
            </div>
          </div>
        </div>
      )}

      {/* Smart Health Insights - Horizontal Scroll */}
      <div className="health-insights-container-modern">
        <h2 className="section-title-modern">Today's Health Insights</h2>
        <div className="insights-scroll-container">
          <div className="insight-card-modern water">
            <div className="insight-icon-wrapper">
              <FaTint className="insight-icon-modern" />
            </div>
            <div className="insight-content">
              <div className="insight-label-modern">Water Intake</div>
              <div className="insight-value-modern">{healthData.vitals.water}/8 <span className="value-unit">glasses</span></div>
              <div className="insight-progress-bar">
                <div className="progress-fill water-fill" style={{width: `${(healthData.vitals.water/8)*100}%`}}></div>
              </div>
              <div className="insight-tip">2 more to reach goal</div>
            </div>
          </div>

          <div className="insight-card-modern sleep">
            <div className="insight-icon-wrapper">
              <FaBed className="insight-icon-modern" />
            </div>
            <div className="insight-content">
              <div className="insight-label-modern">Sleep Quality</div>
              <div className="insight-value-modern">{healthData.vitals.sleep}<span className="value-unit">hours</span></div>
              <div className="insight-progress-bar">
                <div className="progress-fill sleep-fill" style={{width: `${(healthData.vitals.sleep/8)*100}%`}}></div>
              </div>
              <div className="insight-tip">Good sleep quality</div>
            </div>
          </div>

          <div className="insight-card-modern steps">
            <div className="insight-icon-wrapper">
              <FaWalking className="insight-icon-modern" />
            </div>
            <div className="insight-content">
              <div className="insight-label-modern">Steps Today</div>
              <div className="insight-value-modern">{healthData.vitals.steps.toLocaleString()}<span className="value-unit">steps</span></div>
              <div className="insight-progress-bar">
                <div className="progress-fill steps-fill" style={{width: `${(healthData.vitals.steps/10000)*100}%`}}></div>
              </div>
              <div className="insight-tip">4,766 more to goal</div>
            </div>
          </div>

          <div className="insight-card-modern medicine">
            <div className="insight-icon-wrapper">
              <FaPills className="insight-icon-modern" />
            </div>
            <div className="insight-content">
              <div className="insight-label-modern">Medicines</div>
              <div className="insight-value-modern">
                <FaCheckCircle style={{color: '#10b981', fontSize: '2rem'}} />
              </div>
              <div className="insight-tip">All taken today</div>
            </div>
          </div>

          <div className="insight-card-modern heart">
            <div className="insight-icon-wrapper">
              <FaHeartbeat className="insight-icon-modern" />
            </div>
            <div className="insight-content">
              <div className="insight-label-modern">Heart Rate</div>
              <div className="insight-value-modern">{healthData.vitals.heartRate}<span className="value-unit">bpm</span></div>
              <div className="insight-tip">Normal range</div>
            </div>
          </div>
        </div>
      </div>

      {/* Find Your Doctor Section - Modernized */}
      <div className="doctor-section-modern">
        <h2 className="section-title-modern">Find Your Doctor</h2>
        
        {/* Modern Search Bar */}
        <div className="search-bar-modern">
          <FaSearch className="search-icon-modern" />
          <input
            type="text"
            className="search-input-modern"
            placeholder="Search doctors by name or specialty..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter Chips */}
        <div className="filter-chips-modern">
          <button 
            className={`filter-chip-modern ${availableOnly ? 'active' : ''}`}
            onClick={() => setAvailableOnly(!availableOnly)}
          >
            <span className="chip-dot"></span>
            Available Now
          </button>
          {['Cardiology', 'Pediatrics', 'General Medicine', 'Gynecology'].map(spec => (
            <button 
              key={spec}
              className={`filter-chip-modern ${selectedSpecialty === spec ? 'active' : ''}`}
              onClick={() => setSelectedSpecialty(selectedSpecialty === spec ? '' : spec)}
            >
              {spec}
            </button>
          ))}
        </div>

        {/* Doctors Grid */}
        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <span>Loading doctors...</span>
          </div>
        ) : (
          <div className="doctors-grid-modern">
            {filteredDoctors.map((doctor) => (
              <div key={doctor.id} className="doctor-card-modern">
                <div className="doctor-card-header">
                  <div className="doctor-avatar-modern">
                    {doctor.profile_image ? (
                      <img src={doctor.profile_image} alt={doctor.name} />
                    ) : (
                      <FaUserMd />
                    )}
                  </div>
                  <div className={`availability-badge ${doctor.is_available ? 'available' : 'unavailable'}`}>
                    <span className="status-dot"></span>
                    {doctor.is_available ? 'Available' : 'Busy'}
                  </div>
                </div>

                <div className="doctor-card-body">
                  <h3 className="doctor-name"><TransText text={doctor.name} /></h3>
                  <p className="doctor-specialty"><TransText text={doctor.specialty} /></p>
                  <p className="doctor-qualifications"><TransText text={doctor.qualifications} /></p>

                  <div className="doctor-meta-info">
                    <div className="meta-item">
                      <FaClock />
                      <span>{doctor.experience_years} years exp</span>
                    </div>
                    <div className="meta-item">
                      <FaLanguage />
                      <span><TransText text={doctor.languages.split(',')[0]} /></span>
                    </div>
                  </div>

                  <div className="doctor-rating">
                    <div className="stars-container">
                      {renderStars(doctor.rating)}
                    </div>
                    <span className="rating-text">{doctor.rating} ({doctor.total_consultations})</span>
                  </div>

                  <div className="doctor-fee">
                    <span className="fee-label">Consultation Fee:</span>
                    <span className="fee-value">FREE</span>
                  </div>
                </div>

                <div className="doctor-card-actions">
                  <button 
                    className={`action-btn-modern video-btn ${!acceptedDoctorIds.has(doctor.id) ? 'disabled' : ''}`}
                    onClick={() => {
                      if (acceptedDoctorIds.has(doctor.id)) {
                        navigate('/video-call', { state: { doctor } });
                      }
                    }}
                    disabled={!acceptedDoctorIds.has(doctor.id)}
                    title={acceptedDoctorIds.has(doctor.id) ? 'Start Video Call' : 'Waiting for doctor acceptance'}
                  >
                    <FaVideo />
                  </button>
                  <button 
                    className={`action-btn-modern audio-btn ${!acceptedDoctorIds.has(doctor.id) ? 'disabled' : ''}`}
                    onClick={() => {
                      if (acceptedDoctorIds.has(doctor.id)) {
                        navigate('/audio-call', { state: { doctor } });
                      }
                    }}
                    disabled={!acceptedDoctorIds.has(doctor.id)}
                    title={acceptedDoctorIds.has(doctor.id) ? 'Start Audio Call' : 'Waiting for doctor acceptance'}
                  >
                    <FaPhone />
                  </button>
                  <button 
                    className="action-btn-modern book-btn"
                    onClick={() => handleBookAppointment(doctor.id)}
                  >
                    <FaCalendar />
                    <span>Book</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredDoctors.length === 0 && !loading && (
          <div className="no-results-modern">
            <FaUserMd className="no-results-icon" />
            <h3>No doctors found</h3>
            <p>Try adjusting your filters</p>
          </div>
        )}
      </div>

      {/* Consultation Type Modal */}
      {showConsultModal && (
        <div className="modal-overlay-modern">
          <div className="modal-content-modern">
            <div className="modal-header-modern">
              <h3>Choose Consultation Type</h3>
              <button onClick={() => setShowConsultModal(false)} className="close-modal-btn">
                <FaTimes />
              </button>
            </div>
            
            {selectedDoctorForCall && (
              <div className="modal-doctor-info">
                <h4>{selectedDoctorForCall.name}</h4>
                <p>{selectedDoctorForCall.specialty}</p>
              </div>
            )}

            <div className="modal-actions">
              <button
                onClick={() => {
                  setShowConsultModal(false);
                  navigate('/video-call', { state: { doctor: selectedDoctorForCall } });
                }}
                className="modal-btn video-modal-btn"
              >
                <FaVideo />
                <span>Video Consultation</span>
              </button>
              
              <button
                onClick={() => {
                  setShowConsultModal(false);
                  navigate('/audio-call', { state: { doctor: selectedDoctorForCall } });
                }}
                className="modal-btn audio-modal-btn"
              >
                <FaMicrophone />
                <span>Audio Consultation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HomeRedesigned;
