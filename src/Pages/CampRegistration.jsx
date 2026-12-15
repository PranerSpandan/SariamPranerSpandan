import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MovingIcon from "../Components/MovingIcon";
import "./CampRegistration.css";

const DEFAULT_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxLhvWlLFIzzIpvlPQMccP1sNIA-KGkUmBlhqiuofv1EeUqf_D1yBtuiFpYxpjvUwJZDA/exec";

const SCRIPT_URL = (import.meta.env.VITE_SCRIPT_URL || DEFAULT_SCRIPT_URL).trim();
const connected = SCRIPT_URL.startsWith("https://script.google.com/");

const CLASSES = ["VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const initial = {
  studentName: "",
  dob: "",
  studentClass: "",
  school: "",
  gender: "",
  guardianName: "",
  relationship: "",
  guardianMobile: "",
  alternateMobile: "",
  email: "",
  medical: "",
  medicines: "",
  emergencyName: "",
  emergencyMobile: "",
  consent: false,
  website: ""
};

const consentText =
  "আমি/আমরা অভিভাবক হিসেবে আমার/আমাদের সন্তানকে Sariam Praner Spandan আয়োজিত Nature Study Camp 2027-এ অংশগ্রহণের অনুমতি দিচ্ছি। প্রদত্ত তথ্য যথাসম্ভব সঠিক। সন্তানের প্রয়োজনীয় স্বাস্থ্যসংক্রান্ত তথ্য আয়োজকদের জানিয়েছি। শিবিরের নিয়মাবলি মেনে চলতে সম্মত আছি এবং জরুরি প্রয়োজনে প্রদত্ত নম্বরে যোগাযোগ করা যাবে।";

function localISODate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function createRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function validate(form) {
  const required = [
    ["studentName", "Student name"],
    ["dob", "Date of birth"],
    ["studentClass", "Class"],
    ["school", "School"],
    ["guardianName", "Guardian name"],
    ["relationship", "Relationship"],
    ["guardianMobile", "Guardian mobile"],
    ["emergencyName", "Emergency contact name"],
    ["emergencyMobile", "Emergency contact mobile"]
  ];
  for (const [key, label] of required) {
    if (!String(form[key] || "").trim()) return `${label} is required.`;
  }
  if (!/^[6-9]\d{9}$/.test(digits(form.guardianMobile))) {
    return "Enter a valid 10-digit Indian guardian mobile number.";
  }
  if (!/^[6-9]\d{9}$/.test(digits(form.emergencyMobile))) {
    return "Enter a valid 10-digit Indian emergency contact number.";
  }
  if (form.alternateMobile && !/^[6-9]\d{9}$/.test(digits(form.alternateMobile))) {
    return "Enter a valid 10-digit alternate mobile number.";
  }
  if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email))) {
    return "Enter a valid email address.";
  }
  if (!CLASSES.includes(String(form.studentClass))) {
    return "The camp is open to students of Classes VI to XII.";
  }
  if (form.consent !== true) return "Guardian consent is required.";
  if (String(form.website || "").trim()) return "Invalid submission.";
  if (String(form.dob) >= localISODate()) return "Enter a valid date of birth.";
  return "";
}

function previewId() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `SPS-NS-${stamp}-000`;
}

export default function CampRegistration() {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState(null);
  const iframeRef = useRef(null);
  const requestRef = useRef(null);
  const timeoutRef = useRef(null);
  const today = useMemo(() => localISODate(), []);

  useEffect(() => {
    if (!connected) return undefined;
    const callback = "spsStatus" + Math.random().toString(36).slice(2);
    const script = document.createElement("script");
    window[callback] = (data) => setStatus(data);
    script.src = `${SCRIPT_URL}?callback=${callback}`;
    script.onerror = () => setStatus({ open: true, unavailable: true });
    document.body.appendChild(script);
    return () => {
      delete window[callback];
      script.remove();
    };
  }, []);

  useEffect(() => {
    function onMessage(event) {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || data.requestId !== requestRef.current) return;
      requestRef.current = null;
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      setBusy(false);
      setResult(data.ok ? { ok: true, ...data.result } : { ok: false, error: data.error });
      if (data.ok) {
        setForm(initial);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((old) => ({ ...old, [name]: type === "checkbox" ? checked : value }));
  };

  function submit(e) {
    e.preventDefault();
    setResult(null);
    const error = validate(form);
    if (error) {
      setResult({ ok: false, error });
      return;
    }

    const requestId = createRequestId();
    requestRef.current = requestId;
    setBusy(true);

    if (!connected) {
      timeoutRef.current = window.setTimeout(() => {
        if (requestRef.current !== requestId) return;
        requestRef.current = null;
        setBusy(false);
        setResult({
          ok: true,
          preview: true,
          registrationId: previewId(),
          status: "Confirmed",
          message:
            "This is a local preview. The registration was not saved. Connect the Google Apps Script URL before collecting real entries."
        });
        setForm(initial);
      }, 500);
      return;
    }

    // Hidden form + iframe avoids browser CORS restrictions on Apps Script redirects.
    const formEl = document.createElement("form");
    formEl.method = "POST";
    formEl.action = SCRIPT_URL;
    formEl.target = "sps-registration-response";
    formEl.style.display = "none";
    const input = document.createElement("input");
    input.name = "payload";
    input.value = JSON.stringify({ ...form, requestId });
    formEl.appendChild(input);
    document.body.appendChild(formEl);
    formEl.submit();
    formEl.remove();

    timeoutRef.current = window.setTimeout(() => {
      if (requestRef.current === requestId) {
        requestRef.current = null;
        setBusy(false);
        setResult({
          ok: false,
          error:
            "We could not confirm the submission. Please check your network and try again. If you receive a registration ID, do not submit again."
        });
      }
    }, 25000);
  }

  const closed = status && status.open === false;

  return (
    <main className="camp-page">
      <div className="camp-page-header">
        <span className="camp-section-label">Upcoming Camp · Student Onboarding</span>
        <h1 className="camp-page-title">
          Nature Study Camp <span className="text-leaf">2027</span>
        </h1>
        <p className="camp-page-subtitle" lang="bn">
          প্রকৃতিকে জানি, প্রকৃতির সঙ্গে থাকি। প্রকৃতি পর্যবেক্ষণ ও পরিবেশ সচেতনতার এক বিশেষ শিবিরে তোমাকে স্বাগত।
        </p>
      </div>

      <div className="camp-overview-card">
        <div className="camp-overview-blob" aria-hidden="true" />
        <div className="camp-overview-top">
          <div>
            <span className="camp-overview-kicker">SARIAM PRANER SPANDAN · JALPAIGURI</span>
            <h2 className="camp-overview-heading">Camp Overview &amp; Admission Guidelines</h2>
          </div>
          <span className="camp-deadline-pill">Closes: 31 December 2026</span>
        </div>

        <div className="camp-facts-grid">
          <div className="camp-fact-box">
            <small>DATE</small>
            <strong>12 January 2027</strong>
            <span>Single-day field immersion</span>
          </div>
          <div className="camp-fact-box">
            <small>VENUE</small>
            <strong>Eco-Tourism Ground / Deoniapara, Bodagaunj, Jalpaiguri</strong>
          </div>
          <div className="camp-fact-box">
            <small>CAMP FEE</small>
            <strong>₹1,500 total</strong>
            <span>₹500 advance · ₹1,000 balance</span>
          </div>
        </div>

        <div className="camp-overview-meta">
          <span className="camp-meta-chit">
            One student per form · Classes VI–XII · Submitting this form does not mean the fee is paid
          </span>
          {status && !status.unavailable && (
            <span className="camp-capacity-pill">
              {status.confirmed} confirmed · initial target {status.softTarget} · max {status.maxCapacity}
            </span>
          )}
        </div>
      </div>

      {!connected && (
        <p className="camp-preview-banner">
          Preview mode. Entries stay on this computer until the Google registration sheet is connected.
        </p>
      )}

      <div className="camp-form-wrapper">
        {result?.ok ? (
          <div className="camp-result" role="status">
            <div className="camp-result-icon">
              <MovingIcon name="check" size={38} color="white" strokeWidth={3} />
            </div>
            <h2>{result.preview ? "Preview Received" : "Registration Received!"}</h2>
            <p className="camp-result-lead">
              {result.preview ? "Sample registration ID" : "Your registration ID is"}
            </p>
            <strong className="camp-regid">{result.registrationId}</strong>
            {result.status && <div className="camp-status-badge">{result.status}</div>}
            <p className="camp-result-msg">{result.message}</p>
            {!result.preview && (
              <p className="camp-result-note">
                Save this registration ID. The organizers will contact the guardian about the ₹500 advance and further instructions. A place is confirmed only after they verify the payment.
              </p>
            )}
            <div className="camp-result-actions">
              <button
                className="camp-btn-secondary"
                type="button"
                onClick={() => setResult(null)}
              >
                Register Another Student
              </button>
              <Link to="/contact" className="camp-btn-link">
                Need Help? Contact Organizers →
              </Link>
            </div>
          </div>
        ) : (
          <form className="camp-form" onSubmit={submit} noValidate>
            <div className="camp-form-heading">
              <div>
                <span className="camp-step-kicker">ADMISSION SLIP</span>
                <h2>Student Information</h2>
              </div>
              <span className="camp-required">* Required fields</span>
            </div>

            <div className="camp-grid">
              <div className="camp-field">
                <label htmlFor="camp-studentName">
                  Student&apos;s full name <b>*</b>
                </label>
                <input
                  id="camp-studentName"
                  name="studentName"
                  value={form.studentName}
                  onChange={update}
                  required
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Enter student full name"
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-dob">
                  Date of birth <b>*</b>
                </label>
                <input
                  id="camp-dob"
                  type="date"
                  name="dob"
                  value={form.dob}
                  onChange={update}
                  required
                  max={today}
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-studentClass">
                  Current class <b>*</b>
                </label>
                <select
                  id="camp-studentClass"
                  name="studentClass"
                  value={form.studentClass}
                  onChange={update}
                  required
                >
                  <option value="">Select class</option>
                  {CLASSES.map((x) => (
                    <option key={x} value={x}>
                      Class {x}
                    </option>
                  ))}
                </select>
              </div>

              <div className="camp-field">
                <label htmlFor="camp-school">
                  School name <b>*</b>
                </label>
                <input
                  id="camp-school"
                  name="school"
                  value={form.school}
                  onChange={update}
                  required
                  maxLength={140}
                  placeholder="Enter school name"
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-gender">Gender (optional)</label>
                <select id="camp-gender" name="gender" value={form.gender} onChange={update}>
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="camp-section-divider">
              <span>Parent / Guardian Details</span>
            </div>

            <div className="camp-grid">
              <div className="camp-field">
                <label htmlFor="camp-guardianName">
                  Guardian&apos;s full name <b>*</b>
                </label>
                <input
                  id="camp-guardianName"
                  name="guardianName"
                  value={form.guardianName}
                  onChange={update}
                  required
                  maxLength={100}
                  autoComplete="name"
                  placeholder="Enter guardian full name"
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-relationship">
                  Relationship with student <b>*</b>
                </label>
                <select
                  id="camp-relationship"
                  name="relationship"
                  value={form.relationship}
                  onChange={update}
                  required
                >
                  <option value="">Select relationship</option>
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Guardian">Guardian</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="camp-field">
                <label htmlFor="camp-guardianMobile">
                  Guardian mobile number <b>*</b>
                </label>
                <input
                  id="camp-guardianMobile"
                  type="tel"
                  inputMode="numeric"
                  name="guardianMobile"
                  value={form.guardianMobile}
                  onChange={update}
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  required
                  autoComplete="tel"
                  placeholder="10-digit mobile number"
                />
                <small>10-digit Indian mobile number</small>
              </div>

              <div className="camp-field">
                <label htmlFor="camp-alternateMobile">Alternate mobile number</label>
                <input
                  id="camp-alternateMobile"
                  type="tel"
                  inputMode="numeric"
                  name="alternateMobile"
                  value={form.alternateMobile}
                  onChange={update}
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  autoComplete="tel"
                  placeholder="Optional 10-digit number"
                />
              </div>

              <div className="camp-field camp-field-full">
                <label htmlFor="camp-email">Email address (optional)</label>
                <input
                  id="camp-email"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={update}
                  autoComplete="email"
                  placeholder="guardian@example.com"
                />
              </div>
            </div>

            <div className="camp-section-divider">
              <span>Health &amp; Emergency Information</span>
            </div>
            <p className="camp-note">
              Share only what the organizers need to keep this student safe during the camp. Do not enter Aadhaar or identity-document numbers.
            </p>

            <div className="camp-grid">
              <div className="camp-field">
                <label htmlFor="camp-medical">Medical conditions / allergies</label>
                <textarea
                  id="camp-medical"
                  name="medical"
                  value={form.medical}
                  onChange={update}
                  rows={3}
                  maxLength={500}
                  placeholder="Write None if not applicable"
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-medicines">Medicines / other important notes</label>
                <textarea
                  id="camp-medicines"
                  name="medicines"
                  value={form.medicines}
                  onChange={update}
                  rows={3}
                  maxLength={500}
                  placeholder="Any regular medication or dietary/care notes"
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-emergencyName">
                  Emergency contact person&apos;s name <b>*</b>
                </label>
                <input
                  id="camp-emergencyName"
                  name="emergencyName"
                  value={form.emergencyName}
                  onChange={update}
                  required
                  maxLength={100}
                  placeholder="Name of emergency contact"
                />
              </div>

              <div className="camp-field">
                <label htmlFor="camp-emergencyMobile">
                  Emergency contact mobile <b>*</b>
                </label>
                <input
                  id="camp-emergencyMobile"
                  type="tel"
                  inputMode="numeric"
                  name="emergencyMobile"
                  value={form.emergencyMobile}
                  onChange={update}
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  required
                  placeholder="10-digit emergency number"
                />
              </div>
            </div>

            <div className="camp-section-divider">
              <span>Guardian Consent</span>
            </div>

            <div className="camp-consent-box">
              <p lang="bn">{consentText}</p>
              <label className="camp-check">
                <input
                  type="checkbox"
                  name="consent"
                  checked={form.consent}
                  onChange={update}
                  required
                />
                <span lang="bn">
                  আমি উপরোক্ত শর্তাবলি পড়েছি এবং সম্মতি প্রদান করছি। <b>*</b>
                </span>
              </label>
            </div>

            <div className="camp-honeypot" aria-hidden="true">
              <label>
                Website
                <input
                  name="website"
                  value={form.website}
                  onChange={update}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </label>
            </div>

            {result && !result.ok && (
              <div className="camp-alert" role="alert">
                {result.error}
              </div>
            )}
            {closed && (
              <div className="camp-alert" role="status">
                Online registration is currently closed or full. Please contact the organizers.
              </div>
            )}

            <div className="camp-submit-row">
              <p>
                The first 50 complete registrations are marked Confirmed. Places 51–60 are saved for waitlist review. Payment is recorded separately by the organizers.
              </p>
              <button className="btn-primary camp-submit-btn" type="submit" disabled={busy || closed}>
                {busy ? "Submitting…" : "Submit Registration"}
              </button>
            </div>

            <p className="camp-privacy">
              Sariam Praner Spandan uses this information only for camp administration, participant safety, and necessary contact. Access stays with authorized organizers. Read our{" "}
              <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </form>
        )}
      </div>

      <iframe
        title="Registration response"
        name="sps-registration-response"
        ref={iframeRef}
        className="camp-hidden-frame"
      />
    </main>
  );
}
