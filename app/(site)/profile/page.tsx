import type { Metadata } from "next";
import Link from "next/link";

import { ProfileForm } from "@/components/profile/ProfileForm";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Profile Settings",
  description:
    "Update your CareSync personal information, bio, phone number and avatar image.",
  alternates: { canonical: "/profile" },
  robots: { index: false },
};

/** Authenticated profile settings page. */
export default function ProfilePage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Account"
        title="Profile settings"
        description="Manage your personal information, contact details and profile photo."
      >
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard/patient">Go to dashboard</Link>
        </Button>
      </PageHeader>

      <div className="max-w-3xl">
        <ProfileForm />
      </div>
    </div>
  );
}
