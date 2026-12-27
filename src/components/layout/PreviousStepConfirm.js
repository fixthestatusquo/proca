import Alert from "@components/Alert";
import useData from "@hooks/useData";
import Portal from "@material-ui/core/Portal";
import MailIcon from "@material-ui/icons/MailOutline";
import { AlertTitle } from "@material-ui/lab";
import { useTranslation } from "react-i18next";

// A host page can put the entire widget in a stacking context below its header.
const EmailNotice = props => (
  <Portal>
    <Alert autoHideDuration={15000} icon={<MailIcon />} {...props} />
  </Portal>
);

const PreviousStepConfirm = props => {
  const { t, i18n } = useTranslation();
  const [data] = useData();

  const ConfirmTitle = props =>
    i18n.exists("consent.emailSent") && (
      <AlertTitle>{t("consent.emailSent", { email: props.email })}</AlertTitle>
    );

  if (
    props.email?.confirmOptIn &&
    (data.privacy === "opt-in" || data.privacy === "opt-in-both")
  ) {
    return (
      <EmailNotice severity="info">
        <ConfirmTitle email={data.email} />
        {t("consent.confirmOptIn")}
      </EmailNotice>
    );
  }
  if (props.email?.confirmAction && (data.privacy || data.privacy === null)) {
    return (
      <EmailNotice severity="warning">
        <ConfirmTitle email={data.email} />
        {t("consent.confirmAction", { email: data.email })}
      </EmailNotice>
    );
  }
  if (data.privacy) {
    // we saved previously
    return (
      <Alert severity="success">
        {t([
          "campaign:thanksAfterAction",
          "campaign:thanks_after_action",
          "Thank you",
        ])}
      </Alert>
    );
  }
  return null;
};

export default PreviousStepConfirm;
