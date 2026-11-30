import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

export interface SelectAnswerTypeProps {
  value: string;
  onChange: (e: any) => void;
  field: {
    name: string;
    value: string;
    onChange: (e: any) => void;
    onBlur: (e: any) => void;
  };
  id: string;
  className?: string;
  label?: string;
  /** Overrides the answer-type icon, to reuse the radio for other choices. */
  icon?: ReactNode;
}

export interface AnswerTypeOption {
  value: string;
  label: string;
  icon: LucideIcon;
}
