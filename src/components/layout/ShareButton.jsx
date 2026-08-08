import { useState } from "react";
import { useTranslation } from "react-i18next";

import "../../styles/share.css";

export default function ShareButton({
  title = "Natalya Hrebionka — Visual Arts",
  className = "",
  url,
}) {
  const [status, setStatus] = useState("");
  const { t } = useTranslation();

  async function share() {
    const shareUrl = url ?? window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      setStatus(t("common.linkCopied"));
      window.setTimeout(() => setStatus(""), 2200);
    } catch (error) {
      if (error?.name !== "AbortError") {
        setStatus(t("common.linkCopied"));
        window.setTimeout(() => setStatus(""), 2200);
      }
    }
  }

  return (
    <div className={`share-control ${className}`}>
      <button
        type="button"
        className="share-control__button"
        onClick={share}
        aria-label={t("common.share")}
        title={t("common.share")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="18" cy="5" r="2.25" />
          <circle cx="6" cy="12" r="2.25" />
          <circle cx="18" cy="19" r="2.25" />
          <path d="m8 11 7.6-4.7M8 13l7.6 4.7" />
        </svg>
      </button>
      {status && <span className="share-control__status">{status}</span>}
    </div>
  );
}
