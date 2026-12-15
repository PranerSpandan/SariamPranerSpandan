import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import MovingIcon from "../Components/MovingIcon";
import "./CampRegistration.css";

const DEFAULT_SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbxLhvWlLFIzzIpvlPQMccP1sNIA-KGkUmBlhqiuofv1EeUqf_D1yBtuiFpYxpjvUwJZDA/exec";

const SCRIPT_URL = (import.meta.env.VITE_SCRIPT_URL || DEFAULT_SCRIPT_URL).trim();
const connected = SCRIPT_URL.startsWith("https://script.google.com/macros/library/d/1IdYo8rjRWPxdeBQnLGmAIkARh28sjCr0qliTkzfW6jxlDOCLybPF20XY/1");

const CLASSES = ["VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-", "Not known"];
const PAYMENT_MODES = [
  "UPI / GPay / PhonePe (to Bank A/C)",
  "Bank Transfer (NEFT / IMPS)",
  "Cash to Organizer"
];

const BANK_DETAILS = {
  bankName: "Punjab National Bank",
  accountName: "Sariam Praner Spandan",
  accountNumber: "1082201700026456",
  ifsc: "PUNB0108220",
  branch: "Panikauri"
};

const COORDINATORS = [
  { name: "Bubun Ghosh", phone: "84366 92246" },
  { name: "Rajesh Barai", phone: "96410 42350" },
  { name: "Shishadry Majumdar", phone: "89670 31645" },
  { name: "Rajbir Singh", phone: "70477 11494" },
  { name: "Payel Roy", phone: "74328 74886" },
  { name: "Hiranmay Barman", phone: "89279 58600" }
];

const initial = {
  studentName: "",
  dob: "",
  studentClass: "",
  school: "",
  gender: "",
  foodPreference: "",
  bloodGroup: "",
  address: "",
  guardianName: "",
  relationship: "",
  guardianMobile: "",
  alternateMobile: "",
  email: "",
  medical: "",
  medicines: "",
  emergencyName: "",
  emergencyMobile: "",
  paymentMode: "UPI / GPay / PhonePe (to Bank A/C)",
  amountPaid: "500",
  transactionId: "",
  consent: false,
  website: ""
};

const consentTextBn =
  "আমি আমার সন্তানকে সারিয়াম প্রাণের স্পন্দন আয়োজিত প্রকৃতি অধ্যয়ন শিবিরে (১১–১৩ জানুয়ারি ২০২৭) অংশগ্রহণের অনুমতি প্রদান করছি। এই শিবিরে প্রকৃতি পর্যবেক্ষণ, বিভিন্ন শিক্ষামূলক ও শারীরিক কার্যকলাপ এবং শিবিরস্থলে দুই রাত্রি যাপনের বিষয়টি সম্পর্কে আমি অবগত। আমি আমার সন্তানকে আয়োজকদের তত্ত্বাবধানে যাতায়াত ও রাত্রিযাপনের অনুমতি দিচ্ছি। শিবির চলাকালীন আয়োজকদের নির্দেশ ও শৃঙ্খলা মেনে চলার বিষয়েও সম্মতি জানাচ্ছি। কোনও জরুরি/আপতকালীন পরিস্থিতিতে প্রয়োজনীয় চিকিৎসার সমস্ত সহযোগিতা করব।";

const consentTextEn =
  "I hereby give permission for my ward to participate in the Nature Study Camp (11–13 January 2027) organized by Sariam Praner Spandan, including outdoor activities, nature study, and 2-night stay at the camp venue under the supervision of the organizers. I confirm that my ward will follow the instructions and discipline of the organizers, and I am willing to co-operate in any medical emergency.";

function localISODate(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function computeAge(dobStr) {
  if (!dobStr) return null;
  const parts = String(dobStr).split("-");
  if (parts.length !== 3) return null;
  const birthYear = Number(parts[0]);
  const birthMonth = Number(parts[1]) - 1;
  const birthDay = Number(parts[2]);
  const now = new Date();
  let age = now.getFullYear() - birthYear;
  const mDiff = now.getMonth() - birthMonth;
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < birthDay)) {
    age -= 1;
  }
  return age >= 0 && age < 100 ? age : null;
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

function compressScreenshot(file) {
  return new Promise((resolve, reject) => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      reject(new Error("Please upload a JPG, PNG, or WebP screenshot image."));
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      reject(new Error("Image file is too large (max 15 MB)."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Selected file is not a valid image."));
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = "image/jpeg";
        const dataUrl = canvas.toDataURL(mimeType, 0.82);
        const base64 = dataUrl.split(",")[1] || "";
        const approxBytes = Math.round((base64.length * 3) / 4);
        if (approxBytes > 3.8 * 1024 * 1024) {
          reject(new Error("Compressed screenshot is still too large. Please choose a smaller image."));
          return;
        }
        resolve({
          name: file.name,
          mimeType,
          base64,
          previewUrl: dataUrl,
          sizeKB: Math.max(1, Math.round(approxBytes / 1024))
        });
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function validate(form, screenshot) {
  const required = [
    ["studentName", "Student name"],
    ["dob", "Date of birth"],
    ["studentClass", "Class"],
    ["school", "School"],
    ["foodPreference", "Food preference"],
    ["address", "Residential address"],
    ["guardianName", "Guardian name"],
    ["relationship", "Relationship"],
    ["guardianMobile", "Guardian mobile"],
    ["emergencyName", "Emergency contact name"],
    ["emergencyMobile", "Emergency contact mobile"],
    ["paymentMode", "Payment method"],
    ["amountPaid", "Amount paid"]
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
  if (!["Veg", "Non-Veg"].includes(String(form.foodPreference))) {
    return "Please select a food preference (Veg or Non-Veg).";
  }
  if (Number(form.amountPaid) < 500) {
    return "Minimum advance registration fee is ₹500.";
  }
  if (form.paymentMode !== "Cash to Organizer") {
    if (!String(form.transactionId || "").trim()) {
      return "Enter the Transaction / UTR / UPI reference number for your payment.";
    }
    if (!screenshot || !screenshot.base64) {
      return "Please upload the payment confirmation screenshot.";
    }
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
  const [screenshot, setScreenshot] = useState(null);
  const [fileError, setFileError] = useState("");
  const [copiedKey, setCopiedKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState(null);
  const today = useMemo(() => localISODate(), []);
  const computedAge = useMemo(() => computeAge(form.dob), [form.dob]);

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

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((old) => ({ ...old, [name]: type === "checkbox" ? checked : value }));
  };

  const handleCopy = async (label, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(label);
      window.setTimeout(() => setCopiedKey(""), 2000);
    } catch {
      setCopiedKey("");
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    setFileError("");
    if (!file) {
      setScreenshot(null);
      return;
    }
    try {
      const compressed = await compressScreenshot(file);
      setScreenshot(compressed);
    } catch (err) {
      setScreenshot(null);
      setFileError(err.message || "Could not process screenshot.");
    }
  };

  const clearScreenshot = () => {
    setScreenshot(null);
    setFileError("");
    const inputEl = document.getElementById("camp-screenshot");
    if (inputEl) inputEl.value = "";
  };

  async function submit(e) {
    e.preventDefault();
    setResult(null);
    const error = validate(form, screenshot);
    if (error) {
      setResult({ ok: false, error });
      return;
    }

    const requestId = createRequestId();
    setBusy(true);

    if (!connected) {
      window.setTimeout(() => {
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
        clearScreenshot();
      }, 500);
      return;
    }

    const payload = {
      ...form,
      requestId,
      paymentScreenshot: screenshot
        ? {
            name: screenshot.name,
            mimeType: screenshot.mimeType,
            base64: screenshot.base64
          }
        : null
    };

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 35000);

    try {
      const response = await fetch(SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const rawText = await response.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(
          "The registration sheet endpoint returned an unexpected HTML response. Please ensure the latest Code.gs version is deployed in Google Apps Script."
        );
      }

      if (data.ok) {
        setResult({ ok: true, ...data.result });
        setForm(initial);
        clearScreenshot();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setResult({ ok: false, error: data.error || "Submission failed. Please verify your entries and try again." });
      }
    } catch (err) {
      const message =
        err.name === "AbortError"
          ? "Submission timed out. Please check your internet connection and try again."
          : err.message || "Could not reach the registration server. Please check your connection and try again.";
      setResult({ ok: false, error: message });
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  const closed = status && status.open === false;
  const requiresOnlineProof = form.paymentMode !== "Cash to Organizer";

  return (
    <main className="camp-page">
      <div className="camp-page-header">
        <span className="camp-section-label">Upcoming Camp · Student Onboarding</span>
        <h1 className="camp-page-title">
          Nature Study Camp <span className="text-leaf">2027</span>
        </h1>
        <p className="camp-page-subtitle" lang="bn">
          প্রকৃতিকে জানি, প্রকৃতির সঙ্গে থাকি। প্রকৃতি পর্যবেক্ষণ, শিক্ষামূলক কার্যকলাপ ও দুই রাত্রি যাপনের এক বিশেষ শিবিরে তোমাকে স্বাগত।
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
            <small>CAMP DATES</small>
            <strong>11 – 13 January 2027</strong>
            <span>3 days · 2-night stay at venue</span>
          </div>
          <div className="camp-fact-box">
            <small>VENUE</small>
            <strong>Eco-Tourism Ground / Deoniapara, Bodagaunj, Jalpaiguri</strong>
          </div>
          <div className="camp-fact-box">
            <small>CAMP FEE</small>
            <strong>₹1,500 total</strong>
            <span>₹500 registration fee · ₹1,000 balance</span>
          </div>
        </div>

        <div className="camp-overview-meta">
          <span className="camp-meta-chit">
            One student per form · Classes VI–XII · Upload payment proof below to complete onboarding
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
                Save this registration ID for camp check-in. Please bring a photocopy of the participant&apos;s Aadhaar Card and a passport-size photo when reporting at the camp.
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
                  Participant&apos;s full name <b>*</b>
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
                  Date of birth <b>*</b>{" "}
                  {computedAge !== null && <span className="camp-age-tag">Age: {computedAge} yrs</span>}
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

              <div className="camp-field">
                <label htmlFor="camp-bloodGroup">Blood group (optional)</label>
                <select id="camp-bloodGroup" name="bloodGroup" value={form.bloodGroup} onChange={update}>
                  <option value="">Select blood group</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="camp-field camp-field-full">
                <span className="camp-field-label-text">
                  Food preference <b>*</b>
                </span>
                <div className="camp-radio-group" role="radiogroup" aria-label="Food preference">
                  {["Veg", "Non-Veg"].map((choice) => (
                    <label
                      key={choice}
                      className={`camp-radio-pill ${form.foodPreference === choice ? "active" : ""}`}
                    >
                      <input
                        type="radio"
                        name="foodPreference"
                        value={choice}
                        checked={form.foodPreference === choice}
                        onChange={update}
                        required
                      />
                      <span>{choice === "Veg" ? "Veg (নিরামিষ)" : "Non-Veg (আমিষ)"}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="camp-field camp-field-full">
                <label htmlFor="camp-address">
                  Residential address <b>*</b>
                </label>
                <textarea
                  id="camp-address"
                  name="address"
                  value={form.address}
                  onChange={update}
                  rows={2}
                  maxLength={300}
                  required
                  placeholder="Village / Ward, Post Office, District, PIN Code"
                />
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
              Share what organizers need to keep the student safe during the 2-night camp. Do not enter Aadhaar numbers online — carry an Aadhaar Card photocopy and passport-size photo to the camp venue.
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
                <label htmlFor="camp-medicines">Medicines / dietary or care notes</label>
                <textarea
                  id="camp-medicines"
                  name="medicines"
                  value={form.medicines}
                  onChange={update}
                  rows={3}
                  maxLength={500}
                  placeholder="Any regular medication or special dietary instructions"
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
              <span>Payment Information &amp; Confirmation</span>
            </div>

            <div className="camp-payment-box">
              <div className="camp-payment-header">
                <div>
                  <span className="camp-step-kicker">WHERE TO PAY</span>
                  <h3>Official NGO Bank Account</h3>
                  <p>
                    Transfer the <strong>₹500 registration fee</strong> (or full ₹1,500 camp fee) via UPI Bank Transfer, NEFT, or IMPS to the official Sariam Praner Spandan account below, then upload your payment screenshot.
                  </p>
                </div>
                <div className="camp-fee-badge">
                  <small>REGISTRATION FEE</small>
                  <strong>₹500/-</strong>
                  <span>Total: ₹1,500/-</span>
                </div>
              </div>

              <div className="camp-bank-grid">
                <div className="camp-bank-row">
                  <span>Bank Name</span>
                  <strong>{BANK_DETAILS.bankName}</strong>
                </div>
                <div className="camp-bank-row">
                  <span>Account Name</span>
                  <strong>{BANK_DETAILS.accountName}</strong>
                </div>
                <div className="camp-bank-row">
                  <span>Account Number</span>
                  <div className="camp-copy-wrap">
                    <strong className="camp-mono">{BANK_DETAILS.accountNumber}</strong>
                    <button
                      type="button"
                      className="camp-copy-btn"
                      onClick={() => handleCopy("acc", BANK_DETAILS.accountNumber)}
                    >
                      {copiedKey === "acc" ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <div className="camp-bank-row">
                  <span>IFSC Code</span>
                  <div className="camp-copy-wrap">
                    <strong className="camp-mono">{BANK_DETAILS.ifsc}</strong>
                    <button
                      type="button"
                      className="camp-copy-btn"
                      onClick={() => handleCopy("ifsc", BANK_DETAILS.ifsc)}
                    >
                      {copiedKey === "ifsc" ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <div className="camp-bank-row">
                  <span>Branch</span>
                  <strong>{BANK_DETAILS.branch}</strong>
                </div>
              </div>

              <div className="camp-coordinators">
                <span className="camp-coordinators-title">For UPI / Payment Verification Help:</span>
                <div className="camp-coordinators-list">
                  {COORDINATORS.map((c) => (
                    <a key={c.phone} href={`tel:+91${digits(c.phone)}`} className="camp-coordinator-chip">
                      {c.name}: {c.phone}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="camp-grid">
              <div className="camp-field">
                <label htmlFor="camp-paymentMode">
                  Payment method <b>*</b>
                </label>
                <select
                  id="camp-paymentMode"
                  name="paymentMode"
                  value={form.paymentMode}
                  onChange={update}
                  required
                >
                  {PAYMENT_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="camp-field">
                <label htmlFor="camp-amountPaid">
                  Amount paid (₹) <b>*</b>
                </label>
                <select
                  id="camp-amountPaid"
                  name="amountPaid"
                  value={form.amountPaid}
                  onChange={update}
                  required
                >
                  <option value="500">₹500 (Registration Advance)</option>
                  <option value="1500">₹1,500 (Full Camp Fee)</option>
                </select>
              </div>

              <div className="camp-field camp-field-full">
                <label htmlFor="camp-transactionId">
                  {requiresOnlineProof ? (
                    <>
                      Transaction / UTR / UPI Reference ID <b>*</b>
                    </>
                  ) : (
                    "Organizer name / receipt note (for cash payment)"
                  )}
                </label>
                <input
                  id="camp-transactionId"
                  name="transactionId"
                  value={form.transactionId}
                  onChange={update}
                  required={requiresOnlineProof}
                  maxLength={100}
                  placeholder={
                    requiresOnlineProof
                      ? "e.g., 435120987654 or UPI Ref ID"
                      : "Name of organizer who collected cash"
                  }
                />
              </div>

              <div className="camp-field camp-field-full">
                <label htmlFor="camp-screenshot">
                  Payment confirmation screenshot {requiresOnlineProof ? <b>*</b> : "(optional for cash)"}
                </label>
                <div className="camp-upload-box">
                  <input
                    id="camp-screenshot"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="camp-file-input"
                  />
                  {screenshot ? (
                    <div className="camp-screenshot-preview">
                      <img src={screenshot.previewUrl} alt="Payment confirmation preview" />
                      <div className="camp-screenshot-meta">
                        <strong>{screenshot.name}</strong>
                        <span>Optimized for upload ({screenshot.sizeKB} KB)</span>
                        <button type="button" className="camp-remove-btn" onClick={clearScreenshot}>
                          Remove / Change Screenshot
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="camp-upload-hint">
                      Upload a clear screenshot showing Transaction ID, Amount, and Date (JPG, PNG, or WebP). Large photos are compressed automatically before sending.
                    </p>
                  )}
                  {fileError && <p className="camp-file-error">{fileError}</p>}
                </div>
              </div>
            </div>

            <div className="camp-section-divider">
              <span>Guardian Consent</span>
            </div>

            <div className="camp-consent-box">
              <p lang="bn">{consentTextBn}</p>
              <p className="camp-consent-en">{consentTextEn}</p>
              <label className="camp-check">
                <input
                  type="checkbox"
                  name="consent"
                  checked={form.consent}
                  onChange={update}
                  required
                />
                <span lang="bn">
                  আমি উপরোক্ত শর্তাবলি পড়েছি এবং আমার সন্তানের অংশগ্রহণ ও ২ রাত্রি যাপনের জন্য সম্মতি প্রদান করছি। <b>*</b>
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
                The first 50 complete registrations are marked Confirmed. Places 51–60 are saved for waitlist review. Final confirmation is subject to organizer verification of your payment screenshot.
              </p>
              <button className="btn-primary camp-submit-btn" type="submit" disabled={busy || closed}>
                {busy ? "Uploading & Submitting…" : "Submit Registration"}
              </button>
            </div>

            <p className="camp-privacy">
              Sariam Praner Spandan uses this information only for camp administration, participant safety, and payment verification. Access stays with authorized organizers. Read our{" "}
              <Link to="/privacy">Privacy Policy</Link>.
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
