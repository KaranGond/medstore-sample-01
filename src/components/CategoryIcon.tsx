import React from "react";
import {
  Activity,
  Droplets,
  HeartPulse,
  Pill,
  ShieldPlus,
  Sparkles,
  Stethoscope,
  Thermometer,
  Wind,
} from "lucide-react";

const MAP = {
  Pill,
  Thermometer,
  Sparkles,
  HeartPulse,
  Droplets,
  Wind,
  Stethoscope,
  Activity,
  ShieldPlus,
};

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const Icon = MAP[name as keyof typeof MAP] || Pill;
  return <Icon className={className} />;
}
