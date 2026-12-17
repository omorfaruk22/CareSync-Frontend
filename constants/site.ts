/** Global site configuration, navigation and support placeholders. */

export const SITE = {
  name: "CareSync",
  tagline: "Next-Gen Telehealth & Specialist Care Booking",
  url: "https://caresync-health.vercel.app",
  description:
    "CareSync connects patients with verified medical specialists for guaranteed in-person and online consultations.",
} as const;

export interface NavLink {
  href: string;
  label: string;
}

export const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/find-specialists", label: "Find Specialists" },
  { href: "/departments", label: "Clinics & Departments" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/ai-assistant", label: "AI Health Assistant" },
];

export const FOOTER_QUICK_LINKS: NavLink[] = [
  { href: "/find-specialists", label: "Find Specialists" },
  { href: "/departments", label: "Clinics & Departments" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact & Support" },
  { href: "/ai-assistant", label: "AI Health Assistant" },
];

export const FOOTER_ACCOUNT_LINKS: NavLink[] = [
  { href: "/login", label: "Login" },
  { href: "/register", label: "Register" },
  { href: "/dashboard/patient", label: "Patient Dashboard" },
  { href: "/dashboard/operator", label: "Specialist Dashboard" },
  { href: "/dashboard/admin", label: "Admin Dashboard" },
];

export interface SocialLink {
  label: string;
  href: string;
  /** Inline SVG path for the modern X logo (or other brand marks). */
  icon: "x" | "facebook" | "linkedin" | "youtube";
}

export const SOCIAL_LINKS: SocialLink[] = [
  { label: "X (formerly Twitter)", href: "https://x.com/caresync_health", icon: "x" },
  { label: "Facebook", href: "https://facebook.com/caresync_health", icon: "facebook" },
  { label: "LinkedIn", href: "https://linkedin.com/company/caresync_health", icon: "linkedin" },
  { label: "YouTube", href: "https://youtube.com/@caresync_health", icon: "youtube" },
];

export interface SupportLine {
  label: string;
  value: string;
  hours: string;
  /**
   * These numbers are placeholders until verified contact information is
   * supplied — they must NOT be presented as real emergency lines.
   */
  placeholder: boolean;
}

export const SUPPORT_HOTLINES: SupportLine[] = [
  {
    label: "General support",
    value: "+880-1XXX-XXXXXX",
    hours: "Sat – Thu, 09:00 – 22:00",
    placeholder: true,
  },
  {
    label: "Booking & payments",
    value: "+880-1XXX-XXXXXX",
    hours: "Daily, 10:00 – 20:00",
    placeholder: true,
  },
];

export const EMERGENCY_HELPLINE: SupportLine = {
  label: "Emergency helpline",
  value: "+880-1XXX-XXXXXX",
  hours: "24 / 7",
  placeholder: true,
};

/** Placeholder address used until a verified clinic address is provided. */
export const OFFICE_ADDRESS = {
  line1: "Level 4, Bay's Galleria (placeholder)",
  line2: "Gulshan 1, Dhaka 1212, Bangladesh",
  mapQuery: "Gulshan+1+Dhaka+Bangladesh",
  placeholder: true,
} as const;
