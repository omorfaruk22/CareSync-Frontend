import type { Metadata } from "next";
import {
  Clock,
  HeartPulse,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
} from "lucide-react";

import { ContactForm } from "@/components/contact/ContactForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  EMERGENCY_HELPLINE,
  OFFICE_ADDRESS,
  SUPPORT_HOTLINES,
} from "@/constants/site";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Reach the CareSync support team — contact form, support hotlines, emergency helpline information and office location.",
  alternates: { canonical: "/contact" },
};

/** Contact & support page with ticket form, hotlines and map. */
export default function ContactPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Contact & support"
        title="We're here to help"
        description="Send us a message and our team will respond by email, or reach us through the support lines below."
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* Form */}
        <section aria-labelledby="contact-form-heading" className="rounded-xl border bg-card p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-primary" />
            <h2 id="contact-form-heading" className="text-base font-semibold">
              Send a message / open a support ticket
            </h2>
          </div>
          <ContactForm />
        </section>

        {/* Contact info */}
        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Phone className="h-4 w-4 text-primary" />
                Support hotlines
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {SUPPORT_HOTLINES.map((line) => (
                <div key={line.label} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{line.label}</p>
                    <p className="text-sm text-muted-foreground">{line.value}</p>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground/80">
                      <Clock className="h-3 w-3" />
                      {line.hours}
                    </p>
                  </div>
                  {line.placeholder && (
                    <Badge variant="warning" className="shrink-0">
                      Placeholder
                    </Badge>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-destructive/40">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-destructive">
                <HeartPulse className="h-4 w-4" />
                Emergency helpline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-lg font-bold">{EMERGENCY_HELPLINE.value}</p>
                  <p className="text-xs text-muted-foreground">
                    Available {EMERGENCY_HELPLINE.hours}
                  </p>
                </div>
                <Badge variant="warning">Placeholder</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                This number is a configurable placeholder until verified
                contact information is supplied. If you are experiencing a
                medical emergency, contact your local emergency services now.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Mail className="h-4 w-4 text-primary" />
                Email
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">support@caresync.example</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Typical response time: within one business day.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Map + address */}
      <section aria-labelledby="map-heading" className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <h2 id="map-heading" className="flex items-center gap-2 text-base font-semibold">
            <MapPin className="h-5 w-5 text-primary" />
            Visit our office
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {OFFICE_ADDRESS.line1}
            <br />
            {OFFICE_ADDRESS.line2}
          </p>
          <Badge variant="warning" className="mt-3">
            Placeholder address
          </Badge>
          <p className="mt-4 text-xs text-muted-foreground">
            Support hours: Saturday – Thursday, 09:00 – 22:00 (BST). Walk-in
            visits require an appointment.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <iframe
            title="CareSync office location map"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=90.3980%2C23.7820%2C90.4240%2C23.8030&layer=mapnik&marker=23.7925%2C90.4108`}
            className="h-72 w-full border-0 lg:h-full lg:min-h-72"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
