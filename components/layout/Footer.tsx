import { HeartPulse, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/shared/Logo";
import {
  EMERGENCY_HELPLINE,
  FOOTER_ACCOUNT_LINKS,
  FOOTER_QUICK_LINKS,
  OFFICE_ADDRESS,
  SITE,
  SOCIAL_LINKS,
  SUPPORT_HOTLINES,
  type SocialLink,
} from "@/constants/site";

const SOCIAL_PATHS: Record<SocialLink["icon"], string> = {
  x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  facebook:
    "M22.675 0h-21.35C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z",
  linkedin:
    "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z",
  youtube:
    "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
};

function SocialIcon({ icon }: { icon: SocialLink["icon"] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d={SOCIAL_PATHS[icon]} />
    </svg>
  );
}

/** Site footer: brand, quick links, contact and health disclaimer. */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t bg-card">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div className="space-y-4">
          <Link href="/" aria-label="CareSync home" className="inline-block">
            <Logo />
          </Link>
          <p className="max-w-xs text-sm text-muted-foreground">
            {SITE.description}
          </p>
          <div className="flex items-center gap-2">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.icon}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                className="flex h-9 w-9 items-center justify-center rounded-full border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <SocialIcon icon={social.icon} />
              </a>
            ))}
          </div>
        </div>

        {/* Quick links */}
        <nav aria-label="Footer quick links" className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide uppercase">
            Quick Links
          </h3>
          <ul className="space-y-2 text-sm">
            {FOOTER_QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Account */}
        <nav aria-label="Footer account links" className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide uppercase">
            Account
          </h3>
          <ul className="space-y-2 text-sm">
            {FOOTER_ACCOUNT_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Contact + disclaimer */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold tracking-wide uppercase">
            Contact
          </h3>
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Support: {SUPPORT_HOTLINES[0].value}
                <span className="ml-1 text-xs">(placeholder)</span>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <HeartPulse className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <span>
                Emergency: {EMERGENCY_HELPLINE.value}
                <span className="ml-1 text-xs">(placeholder)</span>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>support@caresync.example</span>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                {OFFICE_ADDRESS.line1}, {OFFICE_ADDRESS.line2}
              </span>
            </li>
          </ul>

          <div className="rounded-lg border border-info/30 bg-info/5 p-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-info">Health disclaimer:</span>{" "}
              CareSync provides general health information and AI-assisted
              triage. It does not replace professional medical advice,
              diagnosis or emergency care. In an emergency, contact your local
              emergency services immediately.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-5 text-center text-sm text-muted-foreground sm:flex-row sm:text-left">
          <p>
            © {year} {SITE.name}. All rights reserved.
          </p>
          <p className="text-xs">
            {SITE.tagline} · v1.0
          </p>
        </div>
      </div>
    </footer>
  );
}
