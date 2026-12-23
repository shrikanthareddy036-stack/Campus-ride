import React, { useState } from 'react';
import { BadgeCheck, Bike, GraduationCap, ShieldCheck, Upload } from 'lucide-react';
import { useCampusRide } from '../context/CampusRideContext';
import { DEFAULT_VERIFIED_STUDENT, HERO_BANNER_IMAGE } from '../data/campusData';
import { isValidCollegeEmail } from '../utils/fare';

const BRANCHES = ['CSE', 'ECE', 'EEE', 'Mech', 'Civil', 'IT', 'Arch', 'Biotech'];
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / PhD'];

export const OnboardingPage: React.FC = () => {
  const { completeOnboarding } = useCampusRide();
  const [name, setName] = useState('Aarav Nair');
  const [email, setEmail] = useState('aarav.nair@iitb.ac.in');
  const [branch, setBranch] = useState('CSE');
  const [year, setYear] = useState('3rd Year');
  const [hostel, setHostel] = useState('Hostel Block A');
  const [idCardName, setIdCardName] = useState('student_id_front.jpg');
  const [idCardPreview, setIdCardPreview] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdCardName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdCardPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter your full name as printed on your College ID.');
      return;
    }
    if (!isValidCollegeEmail(email)) {
      setError('Please use a verified college email ending in .ac.in, .edu, or .edu.in');
      return;
    }
    setError('');
    completeOnboarding({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      branch,
      year,
      rollNumber: `23B${Math.floor(100000 + Math.random() * 899999)}`,
      hostel: hostel.trim() || 'Hostel Block A',
      verified: true,
      idCardName,
      idCardPreview,
      verifiedAt: 'Verified Student',
    });
  };

  return (
    <div className="min-h-full bg-[#F6F6F4] dark:bg-[#0D100F] flex flex-col">
      {/* Hero Banner */}
      <div className="relative h-[168px] overflow-hidden shrink-0">
        <img
          src={HERO_BANNER_IMAGE}
          alt="College students riding scooters and cycles on campus"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/15" />
        <div className="absolute bottom-3.5 left-4 right-4 text-white">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-orange-300 mb-0.5">
            <Bike className="w-3.5 h-3.5" />
            By Students · For Students
          </div>
          <h1 className="text-[26px] font-extrabold font-display tracking-tight leading-tight">
            CampusRide
          </h1>
          <p className="text-[11px] text-white/90 mt-0.5 max-w-[300px]">
            Borrow a hostel-mate’s cycle or scooter between lectures. Verified college IDs only.
          </p>
        </div>
      </div>

      {/* Verification Form */}
      <form onSubmit={handleVerify} className="flex-1 px-4 py-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-bold text-zinc-900 dark:text-white leading-tight">
              Verify your student status
            </h2>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Instant badge with your .ac.in or .edu email
            </p>
          </div>
          <span className="w-9 h-9 rounded-xl bg-[#0F9D58]/12 text-[#0F9D58] flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </span>
        </div>

        <label className="block space-y-0.5">
          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">Full name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Aarav Nair"
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
        </label>

        <label className="block space-y-0.5">
          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
            College email (.ac.in / .edu)
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@college.ac.in"
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block space-y-0.5">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">Branch</span>
            <select
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            >
              {BRANCHES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-0.5">
            <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">Year</span>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-0.5">
          <span className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">Hostel / Residence</span>
          <input
            type="text"
            value={hostel}
            onChange={(e) => setHostel(e.target.value)}
            placeholder="Hostel Block A"
            className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#161B19] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5722]"
          />
        </label>

        {/* Simulated ID Upload */}
        <label className="flex items-center gap-3 p-2.5 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#161B19] cursor-pointer hover:border-[#0F9D58] transition-colors">
          {idCardPreview ? (
            <img
              src={idCardPreview}
              alt="Uploaded College ID preview"
              className="w-10 h-9 rounded-lg object-cover shrink-0"
            />
          ) : (
            <span className="w-9 h-9 rounded-lg bg-[#0F9D58]/10 text-[#0F9D58] flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </span>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
              {idCardName ? `ID Attached · ${idCardName}` : 'Upload College ID Card'}
            </p>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
              Tap to replace photo (simulated instant check)
            </p>
          </div>
          <BadgeCheck className="w-4 h-4 text-[#0F9D58] shrink-0" />
          <input type="file" accept="image/*" onChange={handleFileChange} className="sr-only" />
        </label>

        {/* Preview Badge */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0F9D58]/10 text-[#0B7A44] dark:text-emerald-300 text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Instant badge preview
          </span>
          <span>
            {branch} · {year}
          </span>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full h-11 rounded-xl bg-[#FF5722] hover:bg-[#E64A19] text-white text-sm font-bold shadow-md transition-colors"
        >
          Verify &amp; Enter CampusRide
        </button>

        <button
          type="button"
          onClick={() => completeOnboarding(DEFAULT_VERIFIED_STUDENT)}
          className="w-full py-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
        >
          Continue with demo student (Aarav · CSE 3rd Year)
        </button>
      </form>
    </div>
  );
};
