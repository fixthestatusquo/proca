import ConfirmProcessing from "@components/consent/ConfirmProcessing";
import ConsentProcessing from "@components/consent/Processing";
import { useCampaignConfig } from "@hooks/useConfig";
import {
  Button,
  Collapse,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Grid,
  Radio,
  RadioGroup,
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { Alert, AlertTitle } from "@material-ui/lab";
import { useState } from "react";
import { Trans, useTranslation } from "react-i18next";

const useStyles = makeStyles(theme => ({
  label: {
    "& span": {
      color: theme.palette.text.primary,
      marginBottom: theme.spacing(0),
      lineHeight: "1.1em!important",
    },
  },
}));

const RadioConsent = props => {
  const classes = useStyles();
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const config = useCampaignConfig();
  const {
    formState: { errors },
    register,
  } = props.form;
  const splitConsent =
    config.component?.consent?.split &&
    config.lead?.name &&
    config.lead.name !== config.org?.name;
  const consentId = config.actionpage
    ? `privacy-consent-${config.actionpage}`
    : "privacy-consent";
  const consentIntro =
    config.component?.consent?.intro === false || props.intro === false
      ? null
      : t("consent.intro", {
          name: config.organisation,
          campaign: config.campaign.title,
        });

  const optin = () => {
    setValue("opt-in");
    props.form.setValue("privacy", "opt-in");
  };

  const handleChange = event => {
    setValue(event.target.value);
  };

  const confirmOptOut = !(config.component.consent?.confirm === false); // by default we ask for confirmation

  return (
    <>
      <Grid item xs={12}>
        <FormControl component="fieldset" error={!!errors?.privacy}>
          {consentIntro && (
            <FormLabel
              component="legend"
              id={`${consentId}-label`}
              required
              error={typeof errors.privacy === "object"}
            >
              {consentIntro}
            </FormLabel>
          )}
          <RadioGroup
            aria-label={consentIntro ? undefined : "privacy consent"}
            aria-labelledby={consentIntro ? `${consentId}-label` : undefined}
            aria-describedby={
              errors.privacy?.message ? `${consentId}-error` : undefined
            }
            aria-invalid={errors.privacy ? true : undefined}
            aria-required="true"
            value={value}
            name="privacy"
            onChange={handleChange}
          >
            <FormControlLabel
              value="opt-in"
              className={classes.label}
              control={
                <Radio
                  color="primary"
                  {...register("privacy", { required: true })}
                />
              }
              label={t("consent.opt-in", { partner: config.organisation })}
            />
            {splitConsent && (
              <FormControlLabel
                value="opt-in-both"
                className={classes.label}
                control={<Radio {...register("privacy")} color="primary" />}
                label={t("consent.opt-in-both", {
                  lead: config.lead.title,
                  partner: config.organisation,
                })}
              />
            )}
            <FormControlLabel
              value="opt-out"
              control={
                <Radio
                  {...register("privacy", {
                    required: t(["consent.required", "required field"]),
                  })}
                />
              }
              className={classes.label}
              label={t("consent.opt-out")}
            />
            {confirmOptOut && (
              <Collapse in={value === "opt-out"} mountOnEnter unmountOnExit>
                <Alert severity="warning">
                  <Trans i18nKey="consent.confirm">
                    <AlertTitle>Sure?</AlertTitle>
                    <span>explanation</span>
                    <b>unsubscribe at any time</b>
                  </Trans>
                  <Button variant="contained" onClick={optin}>
                    {t("consent.opt-in", { partner: config.organisation })}
                  </Button>
                </Alert>
              </Collapse>
            )}
          </RadioGroup>
          {errors.privacy?.message && (
            <FormHelperText id={`${consentId}-error`} role="alert">
              {errors.privacy.message}
            </FormHelperText>
          )}
        </FormControl>
        <ConfirmProcessing form={props.form} />
      </Grid>
      <ConsentProcessing i18nKey="consent.preprocessing" large left />
    </>
  );
};

export default RadioConsent;
