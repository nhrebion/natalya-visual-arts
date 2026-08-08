import { useSiteSettings } from "../../data/siteSettings";

export default function Footer() {
  const settings = useSiteSettings();

  return (
    <footer>
      © {settings.identity.author}
    </footer>
  );
}
