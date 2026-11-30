import { useState } from "react";
import { FileDown } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "../../../../ui";
import { Button_Style } from "../../../../ui/Button/Button.types";
import { trackEvent } from "../../../../lib/analytics";
import { downloadQuizPdf, type QuizPdfData } from "../../utils/quizPdf";

interface ExportPdfButtonProps {
  /** Where the export comes from, for analytics. */
  source: "quiz_results" | "quiz_review" | "profile_table";
  fileName: string;
  /** Quiz content, built on click only. */
  getData: () => QuizPdfData;
  /** Small icon-only button (table cell); the label becomes its accessible name. */
  iconOnly?: boolean;
  label?: string;
}

/** Downloads the finished quiz (score + questions with corrections) as a PDF file. */
export default function ExportPdfButton({
  source,
  fileName,
  getData,
  iconOnly = false,
  label = "Export PDF",
}: ExportPdfButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleExport = async () => {
    setIsGenerating(true);
    try {
      await downloadQuizPdf(getData(), fileName);
      trackEvent("quiz_pdf_exported", { source });
    } catch (error) {
      console.error("PDF export failed:", error);
      toast.error("Failed to export the PDF");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      label={iconOnly ? undefined : label}
      title={iconOnly ? label : undefined}
      aria-label={iconOnly ? label : undefined}
      isIconButton={iconOnly}
      size={iconOnly ? "sm" : undefined}
      icon={<FileDown size={iconOnly ? 18 : 16} />}
      style={iconOnly ? Button_Style.TONAL : Button_Style.OUTLINED}
      onClick={handleExport}
      disabled={isGenerating}
      isLoader={isGenerating}
    />
  );
}
