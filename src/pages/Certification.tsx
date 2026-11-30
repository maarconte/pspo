import "./Certification.scss";

import { useActionState, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Award, PartyPopper } from "lucide-react";
import { Button, Loader, Select } from "../ui";
import { useModules } from "../features/admin/hooks/useModules";
import {
  confirmCertification,
  getCertificationErrorMessage,
} from "../features/certification/api/certification.api";

type FormState = { status: "idle" | "success" } | { status: "error"; message: string };

/**
 * Public page opened from the "Oui je suis certifié" button of the
 * inactivity email (STU-31): the user picks the module they are certified in.
 * The signed `token` in the URL identifies them, so no sign-in is needed.
 */
export default function Certification() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { modules, isLoading } = useModules();
  const activeModules = modules.filter((m) => m.isActive);
  const [module, setModule] = useState("");

  const [state, submit, isPending] = useActionState<FormState, FormData>(
    async (_previous, formData) => {
      const selected = String(formData.get("module") ?? "");
      if (!token || !selected) return { status: "error", message: "Please select a module." };
      try {
        await confirmCertification(token, selected);
        return { status: "success" };
      } catch (error) {
        return { status: "error", message: getCertificationErrorMessage(error) };
      }
    },
    { status: "idle" },
  );

  if (!token) {
    return (
      <div className="certification container">
        <div className="certification__card">
          <h1>Invalid link</h1>
          <p>This page must be opened from the link in our email.</p>
          <Link to="/">Back to home</Link>
        </div>
      </div>
    );
  }

  if (state.status === "success") {
    return (
      <div className="certification container">
        <div className="certification__card">
          <PartyPopper size={40} className="certification__icon" />
          <h1>Congratulations!</h1>
          <p>
            Your <strong>{module}</strong> certification has been recorded. Thank you for letting us
            know, and good luck for what comes next!
          </p>
          <Link to="/">Back to home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="certification container">
      <form className="certification__card" action={submit}>
        <Award size={40} className="certification__icon" />
        <h1>You are certified!</h1>
        <p>Which certification did you get? Select the module and confirm.</p>

        {isLoading ? (
          <Loader />
        ) : (
          <div className="certification__field">
            <Select
              name="module-select"
              id="certification-module"
              value={module}
              placeholder="Select a module"
              options={activeModules.map((m) => ({ label: m.title, value: m.title }))}
              handleChange={(value) => setModule(String(value))}
            />
            <input type="hidden" name="module" value={module} />
          </div>
        )}

        {state.status === "error" && (
          <p className="certification__error" role="alert">
            {state.message}
          </p>
        )}

        <Button
          label="Confirm"
          buttonType="submit"
          disabled={!module || isPending}
          isLoader={isPending}
        />
      </form>
    </div>
  );
}
