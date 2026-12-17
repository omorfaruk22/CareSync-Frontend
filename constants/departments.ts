/** Medical departments offered on CareSync (browsable specialty categories). */

export interface DepartmentDef {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  /** Realistic conditions this department commonly treats. */
  conditions: string[];
  accent: string;
}

export const DEPARTMENTS: DepartmentDef[] = [
  {
    slug: "cardiology",
    name: "Cardiology",
    shortName: "Heart",
    description:
      "Diagnosis and treatment of heart conditions by consultant cardiologists.",
    conditions: ["Hypertension", "Arrhythmia", "Heart failure", "Chest pain"],
    accent: "#e11d48",
  },
  {
    slug: "neurology",
    name: "Neurology",
    shortName: "Brain & Nerves",
    description:
      "Specialist care for the brain, spine and nervous system disorders.",
    conditions: ["Migraine", "Epilepsy", "Stroke follow-up", "Neuropathy"],
    accent: "#7c3aed",
  },
  {
    slug: "pediatrics",
    name: "Pediatrics",
    shortName: "Child Care",
    description:
      "Complete healthcare for infants, children and adolescents.",
    conditions: ["Newborn care", "Fever & infections", "Growth monitoring", "Allergies"],
    accent: "#f59e0b",
  },
  {
    slug: "dermatology",
    name: "Dermatology",
    shortName: "Skin",
    description:
      "Expert treatment for skin, hair and nail conditions.",
    conditions: ["Eczema", "Acne", "Psoriasis", "Hair fall"],
    accent: "#0ea5e9",
  },
  {
    slug: "orthopedics",
    name: "Orthopedics",
    shortName: "Bones & Joints",
    description:
      "Care for bones, joints, muscles and sports injuries.",
    conditions: ["Arthritis", "Back pain", "Sports injury", "Fracture care"],
    accent: "#14b8a6",
  },
  {
    slug: "general-medicine",
    name: "General Medicine",
    shortName: "General",
    description:
      "Everyday health concerns, check-ups and chronic disease management.",
    conditions: ["Diabetes", "Fever", "Routine check-up", "Thyroid"],
    accent: "#64748b",
  },
];

export function getDepartment(slug?: string | null) {
  return DEPARTMENTS.find((d) => d.slug === slug);
}
