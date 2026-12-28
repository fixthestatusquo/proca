import TextField from "@components/field/TextField";
import { useCampaignConfig } from "@hooks/useConfig";
import { Button, FormLabel, Grid } from "@material-ui/core";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

const Comment = ({
  form,
  classField,
  enforceRequired,
  name,
  label,
  required,
}) => {
  //  const setConfig = useCallback((d) => _setConfig(d), [_setConfig]);
  const config = useCampaignConfig();
  const loaders = config.component.loader;
  const lang = config.locale;
  const [state, setState] = useState("untouched"); // untouched->loading->loaded
  const isLoading = state === "loading";
  const { t } = useTranslation();

  if (!name) name = "comment";
  if (!label) label = t(name);

  useEffect(() => {
    return () => {
      console.log("unload");
      // Cancel any ongoing fetch if component unmounts
      // You might need an AbortController for this
    };
  }, []);

  const fetchData = async () => {
    /*  isValid = form.getValues("firstname");
  if (!isValid) {
    const isValid  = await form.trigger("firstname", { shouldFocus: true}); //display the error
//    console.log("Field is invalid");
    return;
  }
*/
    setState("loading");
    const formData = form.getValues();
    const data = {
      firstname: formData.firstname,
      country: formData.country,
      locality: formData.locality,
      question: label,
      id: name,
    };

    try {
      let url = loaders.url || `https://${config.campaign.name}.proca.app/`;
      if (loaders.url === false) return null;
      if (loaders.appendLocale === true) url += lang;

      let d = null;
      let json = null;
      d = await fetch(url).catch(e => {
        console.log(e);
      });
      json = await d.json();
      form.setValue(name, json.message);

      setState("loaded");
    } catch (error) {
      console.error("Fetch error:", error);
      form.setValue(name, "Failed to load the message");
      setState("error");
    }
  };

  const labelInside = label.length <= 30;
  const labelId = labelInside
    ? undefined
    : `proca-${config.actionpage ?? "field"}-${name}-label`;

  return (
    <>
      <Grid item xs={12} className={classField}>
        {!labelInside && (
          <FormLabel component="legend" id={labelId}>
            {label}
          </FormLabel>
        )}

        <TextField
          form={form}
          name={name}
          multiline
          inputProps={{ "aria-labelledby": labelId }}
          label={labelInside && label}
          maxRows="10"
          required={
            // enforceRequired &&
            required ||
            `config..component.register.field.${name}.required` ||
            false
          }
          helperText={
            state === "loaded" &&
            t(
              "customize_text",
              "We encourage you to read and customise it to maximise its impact"
            )
          }
        />
      </Grid>
      <Grid item xs={12} className={classField}>
        {state !== "loaded" && (
          <Button
            variant="contained"
            color="secondary"
            onClick={fetchData}
            disabled={isLoading}
          >
            {t("ai.button", "Help me write it")}
          </Button>
        )}
        {state === "loaded" && (
          <Button variant="outlined" onClick={fetchData}>
            {t("ai.another", "Give me another")}
          </Button>
        )}
      </Grid>
    </>
  );
};

export default Comment;
