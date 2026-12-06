import { useEffect, useRef, useState } from "react";

import { useTranslation } from "react-i18next";
import { useCampaignConfig } from "@hooks/useConfig";
import { FormLabel, Grid, Button, CircularProgress } from "@material-ui/core";
import TextField from "@components/field/TextField";
import AIIcon from "../../images/AI";
import SvgIcon from "@material-ui/core/SvgIcon";
import { useTheme } from "@material-ui/core/styles";
import Alert from "@material-ui/lab/Alert";
import dispatch from "@lib/event";
import { makeStyles } from "@material-ui/core/styles";

// length as EUSurvey might count it, the strictest version: UTF-8 bytes (ä, é, č... are 2 bytes)
// with every line break as \r\n (2 bytes), the way the browser submits a textarea
const encoder = new TextEncoder();
export const surveyLength = value =>
  encoder.encode((value || "").replace(/\r?\n/g, "\r\n")).length;

// only what is displayed as a picture. Not \p{Emoji}: it also matches digits, # and *
// - Passes: 42, 8, #, *, space + line break, ©, ™
// - Blocked: 💧 ⚡ ❤️ 🇩🇪 👍🏽
const emojiRegex = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u;
export const hasEmoji = value => emojiRegex.test(value || "");

const useStyles = makeStyles({
  alertStack: {
    "& .proca-MuiAlert-action": {
      alignItems: "flex-start",
      paddingTop: 4,
    },
    "& .proca-MuiAlert-action .proca-MuiButton-root": {
      whiteSpace: "nowrap",
    },
  },
});

const AINotice = ({ state, regenerate }) => {
  const classes = useStyles();
  const { t } = useTranslation();

  return (
    state === "loaded" && (
      <Alert
        severity="warning"
        classes={{ root: classes.alertStack }}
        action={
          <Button
            variant="contained"
            color="secondary"
            size="small"
            onClick={regenerate}
            startIcon={
              <SvgIcon size={20}>
                <AIIcon />
              </SvgIcon>
            }
          >
            {t("ai.another", "Generate another")}
          </Button>
        }
      >
        {t("ai.check")}
      </Alert>
    )
  );
};
const Comment = ({
  form,
  classField,
  required,
  name,
  label,
  maxLength,
  fields,
  recipient,
  help,
  checkEmoji = false, // true: block texts with emojis
}) => {
  //  const setConfig = useCallback((d) => _setConfig(d), [_setConfig]);
  const config = useCampaignConfig();
  const theme = useTheme();
  const classes = useStyles();
  const fetchPrompted = config.component.message?.prompted || false;
  const [state, setState] = useState("untouched"); //untouched->loading->loaded
  const isLoading = state === "loading";
  // refs, because validate and the stream loop need the current value, not the one of their render
  const loadingRef = useRef(false);
  const abortRef = useRef(null);
  const { t } = useTranslation();

  // stop the stream if the field leaves the screen, so it can't keep writing
  useEffect(() => () => abortRef.current?.abort(), []);

  if (!name) name = "comment";
  if (!label) label = t(name);
  const regenerate = async () => {
    form.setValue("comment", "");
    return await fetchData();
  };
  // stop the AI when the supporter starts typing
  const stopAI = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    loadingRef.current = false;
  };

  const fetchData = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    // a generation that was replaced by a newer one (regenerate) or stopped must not touch the state
    const isCurrent = () => abortRef.current === controller;
    loadingRef.current = true;
    setState("loading");
    const formData = form.getValues();
    const previous = formData[name] || ""; // restored if the AI fails
    const data = {
      firstname: formData.firstname,
      lang: config.lang,
      country: formData.country,
      locality: formData.locality,
      question: fetchPrompted ? label : name,
      recipient: recipient,
      id: name,
      stream: true,
    };
    // ask the AI for 15% less than the field allows, it often overshoots the length it is given
    if (maxLength) data.maxLength = Math.floor(maxLength * 0.85);
    if (fields) {
      fields.forEach(d => {
        data[d] = formData[d];
      });
    }
    if (previous.length < 200) {
      data[name] = previous;
    } else {
      data[name] = "";
    }
    dispatch("snowflaike", { prompt: data[name].length });
    try {
      const response = await fetch(
        //"https://snowflaike.proca.app/" + config.campaign.name,
        //"http://localhost:8787"
        "https://snowflaike.proca.app" +
          (fetchPrompted ? "/" : "/~/") +
          config.campaign.name,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(data),
          signal: controller.signal,
        }
      );
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      if (!response.body) {
        throw new Error("No response body");
      }

      if (response.headers.get("Content-Type") === "application/json") {
        // not a stream
        const data = await response.json();
        const d = data.response;
        form.setValue(name, d);
        if (surveyLength(d) > maxLength) {
          form.setError(name, {
            type: "length",
            message: `${surveyLength(d)}/${maxLength}`,
          });
        }
        loadingRef.current = false;
        setState("loaded");
        return;
      }

      const reader = response.body.getReader();

      const decoder = new TextDecoder();
      let buffer = "";
      let aggregatedResponse = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!isCurrent()) return; // stopped (eg. the supporter started typing)
        buffer += decoder.decode(value, { stream: true });

        // Process each complete line
        const lines = buffer.split("\n");
        buffer = lines.pop(); // Keep incomplete line in buffer

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;

          try {
            const jsonStr = line.substring(6); // Remove 'data: ' prefix
            if (jsonStr.trim() === "[DONE]") continue;

            const data = JSON.parse(jsonStr);
            const content = data.choices?.[0]?.delta?.content || "";
            if (content) {
              aggregatedResponse += content || "";
            } else {
              aggregatedResponse += data.response || "";
            }
            form.setValue(name, aggregatedResponse);
            const length = surveyLength(aggregatedResponse);
            if (length > maxLength) {
              console.log(`${length}/${maxLength}`);
              form.setError(name, {
                type: "length",
                message: `${length}/${maxLength}`,
              });
            }
          } catch (e) {
            console.error("Error parsing JSON:", e);
          }
        }
      }

      if (!isCurrent()) return;
      loadingRef.current = false;
      setState("loaded");
    } catch (error) {
      // stopped on purpose (unmounted, regenerated, the supporter typing): nothing to update
      if (controller.signal.aborted || !isCurrent()) return;
      console.error("AI error:", error);
      loadingRef.current = false;
      abortRef.current = null;
      // the AI failed (not stopped by the supporter): put back what was there before,
      // rather than an error message or the part of the AI text received before the failure
      form.setValue(name, previous);
      setState("error");
    }
  };

  const text = form.watch(name) || "";
  const labelInside = label.length <= 30;

  const fieldError = form.formState.errors[name];

  // we need this to keep track of character number while editing the message
  // and once the AI has finished, so a "please wait" error is replaced by the real check
  useEffect(() => {
    if (form.formState.errors[name]) form.trigger(name);
  }, [text, state]);

  return (
    <>
      <Grid item xs={12} className={classField}>
        {!labelInside && (
          <FormLabel
            component="legend"
            required={required}
            style={{ color: fieldError ? theme.palette.error.main : undefined }}
          >
            {label}
          </FormLabel>
        )}

        <TextField
          form={form}
          name={name}
          multiline
          required={required}
          label={labelInside ? label : ""}
          maxRows="10"
          onKeyDown={e => {
            // typing while the AI writes: the supporter takes over, the AI stops
            const editing =
              e.key.length === 1 ||
              ["Backspace", "Delete", "Enter"].includes(e.key);
            if (loadingRef.current && editing) stopAI();
            setState("modified");
          }}
          maxLength={maxLength}
          // blocks next/submit: html maxlength doesn't apply to text set by code (defaults, AI)
          validate={value => {
            // the AI is writing, no validation yet
            if (loadingRef.current)
              return t(
                "ai.wait",
                "Please wait until the AI has finished writing"
              );
            if (checkEmoji && hasEmoji(value))
              return t(
                "ai.emoji",
                "Emojis can't be submitted. Remove them to continue."
              );
            if (!maxLength || surveyLength(value) <= maxLength) return true;
            return t("ai.too_long", {
              count: surveyLength(value),
              max: maxLength,
              defaultValue:
                "Your text is too long ({{count}}/{{max}}), please shorten it",
            });
          }}
          error={!!fieldError || surveyLength(text) > maxLength}
          helperText={
            fieldError?.message ||
            (surveyLength(text) > maxLength
              ? `${surveyLength(text)}/${maxLength}`
              : help)
          }
        />
      </Grid>
      <Grid item xs={12} className={classField}>
        {/* before generation: the tip with the button, replaced by AINotice once loaded */}
        {state !== "loaded" && (
          <Alert
            severity={state === "error" ? "error" : "info"}
            classes={{ root: classes.alertStack }}
            action={
              <Button
                variant="contained"
                color="secondary"
                onClick={fetchData}
                disabled={isLoading}
                startIcon={
                  isLoading ? (
                    <CircularProgress size={20} />
                  ) : (
                    <SvgIcon size={20}>
                      <AIIcon />
                    </SvgIcon>
                  )
                }
              >
                {isLoading
                  ? t("ai.loading", "AI at work")
                  : t("ai.button", "Help me write it")}
              </Button>
            }
          >
            {state === "error"
              ? t(
                  "ai.error",
                  "The AI couldn't write the message, please try again or write it yourself"
                )
              : t("ai.tip", {
                  button: t("ai.button", "Help me write it"),
                })}
          </Alert>
        )}
        <AINotice state={state} regenerate={regenerate} />
      </Grid>
    </>
  );
};

export default Comment;
