import {
  Check,
  Clock,
  Ellipsis,
  EllipsisVertical,
  Menu,
  MonitorDown,
  Share,
  SquarePlus,
  type LucideIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { ModalPanel } from "@/shared/ui/modal-panel";
import type { InstallDevice, InstallGuide } from "../model/install-guide";
import styles from "./install.module.css";

/** Tags the step texts use to draw the exact button they talk about. */
const BUTTON_ICONS: Record<string, LucideIcon> = {
  share: Share,
  add: SquarePlus,
  more: Ellipsis,
  dots: EllipsisVertical,
  menu: Menu,
  install: MonitorDown,
};

const MAX_STEPS = 3;

/** Which store the "why no real app yet" note talks about. */
const STORE_NOTE = {
  iphone: "ios",
  ipad: "ios",
  android: "android",
  mac: "other",
  computer: "other",
} as const satisfies Record<InstallDevice, string>;

/**
 * The browser has no install dialog we can open, so walk them through the
 * one it does have — only the steps for this device and browser.
 */
export function InstallHelpDialog({
  device,
  guide,
  onClose,
}: {
  device: InstallDevice;
  guide: InstallGuide;
  onClose: () => void;
}) {
  const t = useTranslations("Install");
  // Step counts differ per guide, so the keys are built and checked at runtime.
  type StepKey = Parameters<typeof t.rich>[0];
  const steps = Array.from(
    { length: MAX_STEPS },
    (_, index) => `steps.${guide}.${index + 1}` as StepKey,
  ).filter((key) => t.has(key));

  const tags = Object.fromEntries(
    Object.entries(BUTTON_ICONS).map(([tag, Icon]) => [
      tag,
      () => (
        <span className={styles.buttonChip} aria-hidden="true">
          <Icon size={15} strokeWidth={2.5} />
        </span>
      ),
    ]),
  );

  return (
    <ModalPanel
      title={t(`title.${device}`)}
      titleId="install-help-title"
      closeLabel={t("close")}
      submitLabel={t("done")}
      submitIcon={<Check size={18} />}
      status=""
      onClose={onClose}
      onSubmit={onClose}
    >
      <ol className={styles.steps}>
        {steps.map((key, index) => (
          <li key={key}>
            <span className={styles.stepNumber} aria-hidden="true">
              {index + 1}
            </span>
            <span>
              {t.rich(key, {
                ...tags,
                b: (chunks) => <strong>{chunks}</strong>,
              })}
            </span>
          </li>
        ))}
      </ol>
      <p className={styles.storeNote}>
        <Clock size={16} aria-hidden="true" />
        <span>{t(`storeNote.${STORE_NOTE[device]}`)}</span>
      </p>
    </ModalPanel>
  );
}
