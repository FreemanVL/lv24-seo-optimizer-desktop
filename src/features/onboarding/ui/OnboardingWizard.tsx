import { observer } from "mobx-react-lite";
import { Link } from "react-router-dom";
import { CopyButton } from "@/entities/config";
import type { AppError } from "@/shared/lib/errors";
import { appErrorText } from "@/shared/lib/errors";
import { useI18n, type MessageKey } from "@/shared/i18n";
import { Button } from "@/shared/ui/Button";
import { Card } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Field } from "@/shared/ui/Field";
import { Input } from "@/shared/ui/Input";
import { Notice } from "@/shared/ui/Notice";
import type { OnboardingStore } from "../model/OnboardingStore";
import "./onboarding.css";

const ACTIVATION_CODES = new Set([
  "WORKSPACE_NOT_ACTIVATED",
  "WORKSPACE_ACTIVATE_FAILED",
  "PATH_NOT_APPROVED",
]);

function errorText(error: AppError, t: (key: MessageKey) => string): string {
  if (error.code === "ONBOARDING_CONFIG_EXISTS") {
    return t("onboarding.exists");
  }
  if (error.code === "PATH_NOT_APPROVED") {
    return t("errors.pathNotApproved");
  }
  if (error.code === "WORKSPACE_NOT_ACTIVATED") {
    return t("onboarding.activateFailed");
  }
  return appErrorText(error);
}

export interface OnboardingWizardProps {
  store: OnboardingStore;
  offline: boolean;
  existingConfigPath: string | null;
  dashboardHref: string;
  onCreated: (configPath: string) => void;
}

export const OnboardingWizard = observer(function OnboardingWizard({
  store,
  offline,
  existingConfigPath,
  dashboardHref,
  onCreated,
}: OnboardingWizardProps) {
  const { t } = useI18n();
  const paths = store.paths;
  const siteError = store.siteTouched && store.siteErrorKey
    ? t(store.siteErrorKey)
    : undefined;
  const command = `lv24-seo init --property ${
    store.siteUrl.trim() || "https://example.com"
  } --data-dir ./data`;

  const submit = async () => {
    const created = await store.create();
    if (created) {
      onCreated(created);
    }
  };
  const useExisting = async () => {
    const opened = await store.useExisting();
    if (opened) {
      onCreated(opened);
    }
  };
  const chooseExisting = async () => {
    const opened = await store.chooseExistingConfig();
    if (opened) {
      onCreated(opened);
    }
  };

  const error = store.error;
  const activationError = error ? ACTIVATION_CODES.has(error.code) : false;
  const folderDone = Boolean(store.directory);
  const siteDone =
    folderDone && store.siteUrl.trim() !== "" && store.siteErrorKey === null;
  const reviewDone = store.canCreate || store.done;
  const activeStep = !folderDone ? 1 : !siteDone ? 2 : 3;
  const progressSteps = [
    { id: 1, labelKey: "onboarding.progress.folder" as const, done: folderDone },
    { id: 2, labelKey: "onboarding.progress.site" as const, done: siteDone },
    { id: 3, labelKey: "onboarding.progress.review" as const, done: reviewDone },
  ];

  return (
    <section className="page onboarding-page" data-testid="onboarding-page-root">
      <header className="page-header onboarding-header">
        <div>
          <p className="eyebrow">{t("onboarding.eyebrow")}</p>
          <h1>{t("onboarding.title")}</h1>
          <p className="muted">{t("onboarding.subtitle")}</p>
        </div>
        <div className="page-actions">
          <Button
            variant="secondary"
            loading={store.choosing}
            disabled={store.creating}
            onClick={() => void chooseExisting()}
          >
            {t("onboarding.openExisting")}
          </Button>
          <Link className="btn btn-secondary" to={dashboardHref}>
            {t("onboarding.openDashboard")}
          </Link>
        </div>
      </header>

      {offline ? (
        <Notice variant="info">
          <strong>{t("onboarding.offlineTitle")}</strong>
          <span>{t("onboarding.offlineHint")}</span>
        </Notice>
      ) : null}

      {existingConfigPath ? (
        <Notice variant="info">
          <strong>{t("onboarding.existingTitle")}</strong>
          <span>{t("onboarding.existingHint")}</span>
          <code className="callback">{existingConfigPath}</code>
        </Notice>
      ) : null}

      <ol
        className="onboarding-progress"
        aria-label={t("onboarding.progress.label")}
      >
        {progressSteps.map((step) => (
          <li
            key={step.id}
            className={`step onboarding-progress-step${
              step.done ? " step-complete" : ""
            }${activeStep === step.id ? " active" : ""}${
              !step.done && activeStep !== step.id ? " step-upcoming" : ""
            }`}
            aria-current={activeStep === step.id ? "step" : undefined}
          >
            <span aria-hidden="true">{step.done ? "✓" : step.id}</span>
            {t(step.labelKey)}
          </li>
        ))}
      </ol>

      <div className="onboarding-layout">
        <form
          className="onboarding-steps"
          data-testid="onboarding-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <Card className="onboarding-step-card">
            <div className="card-header">
              <div>
                <h2>{t("onboarding.step.directory")}</h2>
                <p className="muted small">
                  {t("onboarding.step.directoryHint")}
                </p>
              </div>
              <Button
                variant="secondary"
                loading={store.choosing}
                disabled={store.creating}
                data-testid="onboarding-choose-directory"
                onClick={() => void store.chooseDirectory()}
              >
                {store.directory
                  ? t("onboarding.changeDirectory")
                  : t("onboarding.chooseDirectory")}
              </Button>
            </div>
            {store.directory ? (
              <code className="callback onboarding-path">
                {store.directory}
              </code>
            ) : (
              <EmptyState title={t("onboarding.noDirectory")} />
            )}
          </Card>

          <Card className="onboarding-step-card">
            <h2>{t("onboarding.step.site")}</h2>
            <p className="muted small">{t("onboarding.step.siteHint")}</p>
            <Field
              id="onboarding-site"
              label={t("onboarding.siteLabel")}
              hint={t("onboarding.siteHint")}
              required
              error={siteError}
            >
              <Input
                id="onboarding-site"
                type="text"
                inputMode="url"
                autoComplete="off"
                placeholder={t("onboarding.sitePlaceholder")}
                value={store.siteUrl}
                aria-invalid={Boolean(siteError)}
                aria-describedby={
                  siteError
                    ? "onboarding-site-hint onboarding-site-error"
                    : "onboarding-site-hint"
                }
                data-testid="onboarding-site-input"
                onChange={(event) => store.setSiteUrl(event.target.value)}
                onBlur={() => store.markSiteTouched()}
              />
            </Field>
          </Card>

          <Card className="onboarding-step-card">
            <h2>{t("onboarding.step.summary")}</h2>
            {paths ? (
              <dl className="onboarding-summary">
                <dt>{t("onboarding.configPath")}</dt>
                <dd>
                  <code>{paths.configPath}</code>
                </dd>
                <dt>{t("onboarding.dataDir")}</dt>
                <dd>
                  <code>{paths.dataDir}</code>
                </dd>
              </dl>
            ) : (
              <p className="muted small">{t("onboarding.noDirectory")}</p>
            )}
          </Card>

          {error ? (
            <Notice
              variant="error"
              action={
                <div className="form-actions">
                  {store.exists || store.result ? (
                    <Button
                      variant="secondary"
                      onClick={() => void useExisting()}
                    >
                      {t("onboarding.useExisting")}
                    </Button>
                  ) : null}
                  {error.code === "PATH_NOT_APPROVED" ? (
                    <Button
                      variant="secondary"
                      onClick={() => void chooseExisting()}
                    >
                      {t("onboarding.chooseCreated")}
                    </Button>
                  ) : null}
                  {!store.exists &&
                  error.code !== "PATH_NOT_APPROVED" &&
                  !store.result ? (
                    <Button
                      variant="secondary"
                      loading={store.creating}
                      disabled={!store.canCreate || offline}
                      onClick={() => void submit()}
                    >
                      {t("common.retry")}
                    </Button>
                  ) : null}
                </div>
              }
            >
              <strong>
                {activationError
                  ? t("onboarding.activateFailed")
                  : t("onboarding.createFailed")}
              </strong>
              <span>{errorText(error, t)}</span>
            </Notice>
          ) : null}

          <div className="form-actions onboarding-submit">
            <Button
              type="submit"
              variant="primary"
              loading={store.creating}
              disabled={!store.canCreate || offline || Boolean(store.result)}
              data-testid="onboarding-create-submit"
            >
              {store.creating
                ? t("onboarding.creating")
                : t("onboarding.create")}
            </Button>
          </div>
        </form>

        <aside className="onboarding-aside">
          <Card className="onboarding-cli-card" data-testid="onboarding-cli-card">
            <h2>{t("onboarding.cliTitle")}</h2>
            <p className="muted small">{t("onboarding.cliHint")}</p>
            <code className="callback">{command}</code>
            <div className="form-actions">
              <CopyButton
                value={command}
                label={t("common.copy")}
                copiedLabel={t("common.copied")}
              />
            </div>
          </Card>
        </aside>
      </div>
    </section>
  );
});
