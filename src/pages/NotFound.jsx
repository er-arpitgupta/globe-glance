import { Link, isRouteErrorResponse, useRouteError } from "react-router";
import StatusMessage from "../components/StatusMessage";
import { CompassIcon } from "../components/Icons";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useI18n } from "../i18n/I18nContext";

export default function NotFound() {
  const { t } = useI18n();
  useDocumentTitle(t("notFound.title"));
  return (
    <div className="container page">
      <StatusMessage
        icon={<CompassIcon size={28} />}
        title={t("notFound.title")}
        action={
          <Link to="/" className="button">
            {t("notFound.back")}
          </Link>
        }
      >
        {t("notFound.text")}
      </StatusMessage>
    </div>
  );
}

export function RouteError() {
  const error = useRouteError();
  const { t } = useI18n();
  useDocumentTitle(t("crash.title"));
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;

  return (
    <div className="container page">
      <StatusMessage
        icon={<CompassIcon size={28} />}
        title={t("crash.title")}
        action={
          <Link to="/" className="button" reloadDocument>
            {t("crash.reload")}
          </Link>
        }
      >
        {t("crash.text")}
      </StatusMessage>
    </div>
  );
}
