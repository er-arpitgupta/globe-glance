import { Outlet, ScrollRestoration } from "react-router";
import Footer from "./components/Footer";
import Header from "./components/Header";
import { useI18n } from "./i18n/I18nContext";

export default function App() {
  const { t } = useI18n();
  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t("a11y.skip")}
      </a>
      <Header />
      <main id="main" className="app__main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
