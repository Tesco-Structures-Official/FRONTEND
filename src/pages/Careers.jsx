import { useState, useRef } from 'react';
import {
  Building,
  Briefcase,
  MapPin,
  Clock,
  Building2,
  CheckCircle2,
  UserCheck,
  UploadCloud
} from 'lucide-react';
import { WEB3FORMS_KEY_CAREERS, WEB3FORMS_ENDPOINT } from '../web3FormsConfig';
import Seo from '../components/Seo';
import { careersSchemas } from '../seo/schemas';
import jobsData from '../data/cms/jobs.json';
import { saveApplication } from '../adminApi';
import './Careers.css';

// Job openings are managed from the admin panel (src/data/cms/jobs.json).
const JOB_ICONS = { Building, Briefcase, CheckCircle2 };
const jobOpenings = jobsData.map((job) => {
  const Icon = JOB_ICONS[job.icon] || Briefcase;
  return { ...job, icon: <Icon size={20} color={job.iconColor} /> };
});
const DEFAULT_ROLE = jobOpenings.some((j) => j.title === 'Project Manager')
  ? 'Project Manager'
  : (jobOpenings[0]?.title || '');

const Careers = () => {
  const formRef = useRef(null);
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    service: DEFAULT_ROLE,
    location: 'Chennai',
    experience: '',
    message: ''
  });

  const [resume, setResume] = useState(null);
  const RESUME_OK = /\.(pdf|docx?)$/i;

  const handleResume = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && (!RESUME_OK.test(file.name) || file.size > 5 * 1024 * 1024)) {
      e.target.value = '';
      setResume(null);
      setStatus({ state: 'error', message: 'Please choose a PDF, DOC or DOCX resume up to 5 MB.' });
      return;
    }
    setResume(file);
    if (status.state === 'error') setStatus({ state: 'idle', message: '' });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ state: 'sending', message: 'Submitting your application...' });

    try {
      const form = formRef.current;
      // Email to HR through Web3Forms (the resume itself is kept in the admin panel).
      const payload = new FormData(form);
      payload.delete('resume');
      payload.append('access_key', WEB3FORMS_KEY_CAREERS);
      if (resume) payload.append('resume', `${resume.name} — download it from the admin panel (Careers)`);

      const [mail, saved] = await Promise.allSettled([
        fetch(WEB3FORMS_ENDPOINT, { method: 'POST', body: payload }).then((res) => res.json()),
        saveApplication(form),
      ]);
      const mailOk = mail.status === 'fulfilled' && mail.value?.success;
      const savedOk = saved.status === 'fulfilled' && saved.value === true;

      if (mailOk || savedOk) {
        setStatus({ state: 'success', message: 'Thank you! Your application has been submitted successfully.' });
        setFormData({ name: '', phone: '', email: '', service: DEFAULT_ROLE, location: 'Chennai', experience: '', message: '' });
        setResume(null);
        form.reset();
      } else {
        setStatus({ state: 'error', message: 'Sorry, something went wrong. Please try again or email your resume directly.' });
      }
    } catch {
      setStatus({ state: 'error', message: 'Sorry, something went wrong. Please try again or email your resume directly.' });
    }
  };

  const handleApplyClick = (jobTitle) => {
    setFormData(prev => ({ ...prev, service: jobTitle }));
    const formElement = document.getElementById('apply-form-section');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="careers-page-container">
      <Seo
        schemas={careersSchemas}
        title="Construction & Engineering Jobs in Chennai | Tesco Careers"
        description="Now hiring at Tesco Structures, Chennai — structural, site & project engineers, BD and sales roles. Join a PEB and steel building team. Apply online today."
        canonical="https://www.tescostructures.com/careers/"
        ogTitle="Construction & Engineering Jobs in Chennai | Tesco Careers"
        ogUrl="https://www.tescostructures.com/careers/"
        ogImage="https://www.tescostructures.com/images/careers_apply_bottom.png"
        ogDescription="Now hiring at Tesco Structures, Chennai — structural, site & project engineers, BD and sales roles. Join a PEB and steel building team. Apply online today."
        twitterCard="summary"
        twitterTitle="Construction & Engineering Jobs in Chennai | Tesco Careers"
        twitterSite="@https://www.tescostructures.com/careers/"
        twitterDescription="Now hiring at Tesco Structures, Chennai — structural, site & project engineers, BD and sales roles. Join a PEB and steel building team. Apply online today."
        twitterImage="https://www.tescostructures.com/images/careers_apply_bottom.png"
        twitterImageAlt="Construction & Engineering Jobs in Chennai"
      />
      {/* 1. Careers Hero Section */}
      <section className="careers-hero-section">
        <div className="careers-hero-left">
          <h1 className="careers-hero-title">
            Build Your Career<br />With Tesco<br />Structure
          </h1>
          <p className="careers-hero-desc">
            Join a team of visionary engineers and project managers shaping the skylines of tomorrow with structural integrity and sustainable innovation.
          </p>
          <div className="careers-hero-actions">
            <a href="#hiring-section" className="btn-orange">Apply Now</a>
            <a href="#hiring-section" className="btn-outline-dark">Explore Jobs</a>
          </div>
        </div>

        <div className="careers-hero-right-grid">
          {/* Top Left Floating Stats Image */}
          <div className="hero-grid-item item-1">
            <img src="/images/careers_hero_engineer.png" alt="Civil Engineer on Site" />
            <div className="floating-badge badge-top">
              <p>Team Members</p>
            </div>
          </div>

          {/* Top Right Concrete Image */}
          <div className="hero-grid-item item-2">
            <img src="/images/careers_under_construction.png" alt="Building Construction Structure" />
            <div className="floating-badge badge-middle">
              <p>Expert Leads</p>
            </div>
          </div>

          {/* Bottom meeting image spanning */}
          <div className="hero-grid-item item-3">
            <img src="/images/careers_office_meeting.png" alt="Office Project Alignment Meeting" />
            <div className="floating-badge badge-bottom">
              <p>Projects</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Now Hiring Section */}
      <section className="now-hiring-section" id="hiring-section">
        <h2 className="now-hiring-title">Now Hiring</h2>
        
        <div className="jobs-list-grid">
          {jobOpenings.map((job) => (
            <div className="job-card" key={job.id}>
              <div className="job-card-header">
                <div className="job-icon-box">{job.icon}</div>
                <span className={`job-badge-tag tag-${job.category.toLowerCase()}`}>
                  {job.category}
                </span>
              </div>
              <div className="job-meta-row">
                <span className="meta-item"><MapPin size={14} /> {job.location}</span>
                <span className="meta-item"><Clock size={14} /> {job.type}</span>
              </div>

              <p className="job-card-desc">{job.desc}</p>
              
              <button className="job-apply-btn" onClick={() => handleApplyClick(job.title)}>
                Apply Now
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Apply Form Section */}
      <section className="careers-form-section" id="apply-form-section">
        <div className="careers-form-container">
          
          {/* Form Left Info block */}
          <div className="form-info-block">
            <h2 className="form-info-title">Apply for Your Dream Role</h2>
            <p className="form-info-desc">
              Join Tesco Structures and build the future with us. We value precision, safety, and modern efficiency in every brick we lay.
            </p>
            <div className="form-info-img-wrapper">
              <img src="/images/careers_apply_bottom.png" alt="Team Construction Alignment Reviewing Blueprints" />
            </div>
          </div>

          {/* Form Right Application inputs card */}
          <div className="form-inputs-card">
            <form className="careers-blueprint-form" ref={formRef} onSubmit={handleSubmit}>
              <input type="hidden" name="subject" value="New Job Application - Tesco Structures" />
              <input type="hidden" name="from_name" value="Tesco Structures Careers" />
              <input type="checkbox" name="botcheck" style={{ display: 'none' }} tabIndex="-1" autoComplete="off" />

              <div className="form-row">
                <div className="form-group half">
                  <label>FULL NAME</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="John Doe"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className="form-group half">
                  <label>MOBILE NUMBER</label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>EMAIL ADDRESS</label>
                <input
                  type="email"
                  name="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group half select-wrapper">
                  <label>APPLYING ROLE</label>
                  <select
                    name="service"
                    value={formData.service}
                    onChange={handleInputChange}
                    required
                  >
                    {jobOpenings.map(job => (
                      <option key={job.id} value={job.title}>{job.title}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group half select-wrapper">
                  <label>PREFERRED LOCATION</label>
                  <select 
                    name="location" 
                    value={formData.location} 
                    onChange={handleInputChange}
                    required
                  >
                    <option value="Chennai">Chennai</option>
                    <option value="Bangalore">Bangalore</option>
                    <option value="Hyderabad">Hyderabad</option>
                    <option value="Mumbai">Mumbai</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>YEARS OF EXPERIENCE</label>
                <input 
                  type="text" 
                  name="experience"
                  placeholder="e.g. 5" 
                  value={formData.experience}
                  onChange={handleInputChange}
                  required 
                />
              </div>

<div className="form-group">
                <label>COVER MESSAGE / ABOUT YOURSELF</label>
                <textarea 
                  name="message"
                  placeholder="Tell us about your architectural vision..." 
                  rows="3"
                  value={formData.message}
                  onChange={handleInputChange}
                ></textarea>
              </div>

              <div className="form-group">
                <label htmlFor="careers-resume">UPLOAD RESUME (OPTIONAL)</label>
                <div className="file-upload-drag-zone">
                  <input
                    id="careers-resume"
                    type="file"
                    name="resume"
                    className="file-hidden-input"
                    accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleResume}
                  />
                  <UploadCloud size={28} color="var(--primary-green)" aria-hidden="true" />
                  <p>{resume ? resume.name : <>Drag &amp; drop your resume or <strong className="browse-txt">browse</strong></>}</p>
                  <span>{resume ? `${resume.size < 1024 * 1024 ? `${Math.max(1, Math.round(resume.size / 1024))} KB` : `${(resume.size / 1024 / 1024).toFixed(1)} MB`} · click to change` : 'PDF, DOC or DOCX · up to 5 MB'}</span>
                </div>
              </div>

              <button type="submit" className="submit-application-btn" disabled={status.state === 'sending'}>
                {status.state === 'sending' ? 'Submitting...' : 'Submit Application'}
              </button>

              {status.message && (
                <p className={`form-status form-status--${status.state}`}>{status.message}</p>
              )}

            </form>
          </div>

        </div>
      </section>
    </div>
  );
};

export default Careers;
