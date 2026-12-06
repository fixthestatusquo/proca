import { useEffect, useState } from "react";
import useData from "@hooks/useData";
import Register from "@components/Register";
import { useCampaignConfig, useSetActionType } from "@hooks/useConfig";
import { useForm } from "react-hook-form";
import { Stepper, Step, StepButton } from "@material-ui/core";

import SurveyStep from "@components/survey/Questions";
import Country from "@components/field/Country";
import { surveyLength } from "@components/field/AITextField";
import useConsultJson from "@components/survey/useQuestions";
import { useTranslation } from "react-i18next";

export const smoothScroll = fieldName => {
  const input = document.querySelector(`[name="${fieldName}"]`);
  if (!input) return;

  const rect = input.getBoundingClientRect();
  const absoluteY = window.scrollY + rect.top - window.innerHeight / 3;

  window.scrollTo({
    top: absoluteY,
    behavior: "smooth",
  });

  setTimeout(() => input.focus?.(), 300);
};

// helper to to check for errors and scroll smoothly an element with errors
export const validateAndFocus = async form => {
  const valid = await form.trigger();
  if (!valid) {
    const first = Object.keys(form.formState.errors)[0];

    // focus the field
    const el = document.querySelector(`[name="${first}"]`);
    if (el) el.focus();
    // scroll to the field
    smoothScroll(first);
    return false;
  }
  return true;
};

const Consultation = props => {
  const { t } = useTranslation();
  const steps = [t("survey", "Survey"), t("submit", "Submit")];
  const [activeStep, setActiveStep] = useState(0);
  const [revalidate, setRevalidate] = useState(false);
  const [data] = useData();
  useSetActionType("consultation");
  const config = useCampaignConfig();
  const qids = config.component.consultation.steps || {};

  const { questions, error } = useConsultJson(
    config.component.consultation.name || config.campaign.name,
    config.lang
  );

  const handleStepClick = step => setActiveStep(step);
  const handleNext = () => setActiveStep(prev => prev + 1);

  const normalizeDefaults = def =>
    Object.fromEntries(
      Object.entries(def).map(([key, value]) => {
        if (value?.multilingual)
          return [key, t(`campaign:survey.${key}`, value.multilingual)];
        return [key, value];
      })
    );

  const d = config.component.consultation?.default || {};
  const def = normalizeDefaults(d);

  const form = useForm({
    defaultValues: Object.assign({}, data, {
      language: config.locale,
      ...def,
      // format of default values (arrays for multiselect, single value for single select, text for textfield):
      // "153167796": "153167801",
      // "153168305": [153168308, 153168309],
      // "153168311": [153168314, 153168315, 153168316],
    }),
  });

  // last check before sending: a text can change after the survey step was validated
  // (eg. an AI answer still streaming), and EUSurvey rejects anything over maxCharacters
  const prepareData = data => {
    // clean the text answers: no spaces before a line break, trim text
    (questions || []).forEach(q => {
      if (q.type !== "FreeTextQuestion" && q.type !== "AIAssistedQuestion")
        return;
      const key = q.attributeName || String(q.id);
      if (typeof data[key] !== "string") return;
      data[key] = data[key].replace(/[ \t]+(?=\r?\n)/g, "").trim();
    });

    const tooLong = (questions || []).find(q => {
      const value = data[q.attributeName || String(q.id)];
      return (
        q.type === "AIAssistedQuestion" && // the only field whose validation counts like EUSurvey
        q.maxCharacters &&
        typeof value === "string" &&
        surveyLength(value) > q.maxCharacters
      );
    });
    //  if required question without an answer (eg. the "submit" step was clicked before the
    // questions were loaded
    const missing = (qids.citizen?.questions || []).find(id => {
      const q = (questions || []).find(q => String(q.id) === String(id));
      const value = data[q?.attributeName || String(id)];
      return (
        q?.required &&
        (value === undefined ||
          value === null ||
          (typeof value === "string" && value.trim() === "") ||
          (Array.isArray(value) && value.length === 0))
      );
    });
    if (missing || !questions) {
      console.error("missing answer", missing);
      setActiveStep(0);
      setRevalidate(true);
      return false;
    }

    if (tooLong) {
      console.error("too long answer", tooLong.id);
      setActiveStep(0);
      setRevalidate(true); // show the error once the survey step is displayed again
      return false;
    }
    return data;
  };

  useEffect(() => {
    if (!revalidate || activeStep !== 0) return;
    setRevalidate(false);
    validateAndFocus(form);
  }, [revalidate, activeStep, form]);

  // @ivana, not used const isValid = Object.keys(form.formState.errors).length === 0;

  if (error) return <p>Error loading consult: {error.message}</p>;

  return (
    <>
      <Stepper
        activeStep={activeStep}
        alternativeLabel
        style={{ width: "100%", backgroundColor: "transparent" }}
        nonLinear
      >
        {steps.map((label, index) => (
          <Step key={label}>
            <StepButton
              onClick={async () => {
                if (index === 1 && activeStep === 0) {
                  if (!questions) return; // not loaded yet, nothing would be validated
                  const valid = await validateAndFocus(form);
                  if (!valid) return;
                }

                handleStepClick(index);
              }}
            >
              {label}
            </StepButton>
          </Step>
        ))}
      </Stepper>

      {/* Only the citizen survey step */}
      {activeStep === 0 && (
        <>
          {config.component.consultation.country !== false && (
            <Country form={form} />
          )}
          <SurveyStep
            form={form}
            handleNext={handleNext}
            questions={questions}
            ids={qids.citizen?.questions}
          />
        </>
      )}

      {/* Register step */}
      {activeStep === 1 && (
        <Register
          form={form}
          buttonText={t("action.consultation", "Send")}
          done={props.done}
          beforeSubmit={prepareData}
        />
      )}
    </>
  );
};

export default Consultation;
