/**
 * Homepage content. Platform statistics are clearly marked as demo figures
 * until real backend analytics are available (see assignment requirement).
 */

export interface TrustMetric {
  value: string;
  label: string;
  hint: string;
  demo: true;
}

export const TRUST_METRICS: TrustMetric[] = [
  {
    value: "10,000+",
    label: "Consultations delivered",
    hint: "Demo figure — live stats pending backend analytics",
    demo: true,
  },
  {
    value: "98.4%",
    label: "Patient satisfaction",
    hint: "Demo figure — live stats pending backend analytics",
    demo: true,
  },
  {
    value: "500+",
    label: "Verified specialists",
    hint: "Demo figure — live stats pending backend analytics",
    demo: true,
  },
  {
    value: "40+",
    label: "Partner clinics & labs",
    hint: "Demo figure — live stats pending backend analytics",
    demo: true,
  },
];

export interface WorkflowStep {
  step: number;
  title: string;
  description: string;
  icon: "search" | "calendar" | "payment" | "stethoscope";
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: 1,
    title: "Find Doctor",
    description:
      "Search verified specialists by department, city, condition or consultation fee.",
    icon: "search",
  },
  {
    step: 2,
    title: "Pick Slot",
    description:
      "Choose a guaranteed in-person or online slot that fits your schedule.",
    icon: "calendar",
  },
  {
    step: 3,
    title: "Instant Payment",
    description:
      "Pay securely through SSLCommerz or Stripe with instant verification.",
    icon: "payment",
  },
  {
    step: 4,
    title: "Get Consultation",
    description:
      "Attend your consultation and receive digital prescriptions and notes.",
    icon: "stethoscope",
  },
];

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  rating: number;
  comment: string;
}

/** Realistic sample feedback — clearly sample content, not live platform data. */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: "t1",
    name: "Nusrat Jahan",
    role: "Patient, Dhaka",
    rating: 5,
    comment:
      "I booked a cardiologist slot in under two minutes. The confirmation came instantly and the doctor joined the video call right on time.",
  },
  {
    id: "t2",
    name: "Tanvir Ahmed",
    role: "Patient, Chattogram",
    rating: 5,
    comment:
      "The AI Health Assistant suggested a dermatologist based on my symptoms and the booking was smooth. Saved me a trip to the clinic queue.",
  },
  {
    id: "t3",
    name: "Farhana Karim",
    role: "Parent, Sylhet",
    rating: 4.5,
    comment:
      "Our pediatrician's schedule is always visible, so I never have to call the reception. Payment receipts download instantly.",
  },
  {
    id: "t4",
    name: "Rezaul Hoque",
    role: "Patient, Khulna",
    rating: 5,
    comment:
      "Clear pricing before booking, no hidden charges. The consultation notes were available in my dashboard right after the visit.",
  },
];
