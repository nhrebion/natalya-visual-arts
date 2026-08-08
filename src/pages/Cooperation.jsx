import { useState } from "react";
import { useTranslation } from "react-i18next";
import ShareButton from "../components/layout/ShareButton";

import "../styles/cooperation.css";

export default function Cooperation() {
  const { t } = useTranslation();
  const directions = t("cooperation.directions", { returnObjects: true });
  const leadParagraphs = t("cooperation.lead", { returnObjects: true });
  const [formStatus, setFormStatus] = useState("idle");

  async function handleSubmit(event) {
    event.preventDefault();

    if (import.meta.env.DEV) {
      setFormStatus("preview");
      return;
    }

    setFormStatus("sending");

    try {
      const formData = new FormData(event.currentTarget);

      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(formData).toString(),
      });

      if (!response.ok) {
        throw new Error("Message delivery failed");
      }

      event.currentTarget.reset();
      setFormStatus("success");
    } catch (error) {
      console.error("Не удалось отправить сообщение:", error);
      setFormStatus("error");
    }
  }

  return (
    <main className="cooperation-page">
      <section className="cooperation-page__intro">
        <ShareButton className="cooperation-page__share" title="Natalya Hrebionka — Visual Arts" />
        <div className="cooperation-page__lead">
          {Array.isArray(leadParagraphs) &&
            leadParagraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
        </div>
      </section>

      <section
        className="cooperation-page__directions"
        aria-label={t("cooperation.directionsLabel")}
      >
        {Array.isArray(directions) &&
          directions.map((direction) => (
            <article className="cooperation-page__direction" key={direction.title}>
              <h2>{direction.title}</h2>
              <p>{direction.description}</p>
            </article>
          ))}
      </section>

      <section className="cooperation-page__contact">
        <div>
          <p className="cooperation-page__eyebrow">
            {t("cooperation.contactEyebrow")}
          </p>
          <h2>{t("cooperation.contactTitle")}</h2>
          <p>{t("cooperation.contactText")}</p>
        </div>

        <form
          className="cooperation-page__form"
          name="cooperation"
          method="POST"
          data-netlify="true"
          data-netlify-honeypot="bot-field"
          onSubmit={handleSubmit}
        >
          <input type="hidden" name="form-name" value="cooperation" />

          <p className="cooperation-page__honeypot" aria-hidden="true">
            <label>
              Do not fill this field
              <input name="bot-field" tabIndex="-1" autoComplete="off" />
            </label>
          </p>

          <label>
            <span>{t("cooperation.form.name")}</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              required
            />
          </label>

          <label>
            <span>{t("cooperation.form.email")}</span>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
            />
          </label>

          <label className="cooperation-page__message-field">
            <span>{t("cooperation.form.message")}</span>
            <textarea name="message" rows="5" required />
          </label>

          <div className="cooperation-page__form-footer">
            <button type="submit" disabled={formStatus === "sending"}>
              {formStatus === "sending"
                ? t("cooperation.form.sending")
                : t("cooperation.form.submit")}
              <span aria-hidden="true">↗</span>
            </button>

            {formStatus !== "idle" && formStatus !== "sending" && (
              <p className={`cooperation-page__form-status is-${formStatus}`}>
                {t(`cooperation.form.${formStatus}`)}
              </p>
            )}
          </div>
        </form>
      </section>
    </main>
  );
}
