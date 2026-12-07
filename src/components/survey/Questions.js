import {
  Box,
  Button,
  FormLabel,
  Typography,
  makeStyles,
} from "@material-ui/core";
import TextField from "@components/field/TextField";
import MultiSelectCheckbox from "@components/field/MultiSelect";
import SingleSelect from "@components/field/SingleSelect";
import Ranking from "@components/field/Ranking";
import AITextField, { surveyLength } from "@components/field/AITextField";
import SnowflakeTextField from "@components/field/SnowflakeTextField";
import { useTranslation } from "react-i18next";
import { hasEmoji } from "@lib/text";
import Select from "@components/field/Select";
import { validateAndFocus } from "./EUSurvey";
import { Alert, AlertTitle } from "@material-ui/lab";

const useStyles = makeStyles(theme => ({
  elementMarginTop: props => ({
    marginTop: props.margin || theme.spacing(3),
    "& textarea": {
      minHeight: "auto!important",
    },
  }),
  section: props => ({
    marginTop: props.margin || theme.spacing(3),
    marginBottom: theme.spacing(-2),
  }),
}));

const Questions = ({ json, form, findQuestionById }) => {
  const classes = useStyles({ margin: +json.margin });

  switch (json.type) {
    case "FreeTextQuestion":
      return <TextQuestion form={form} json={json} />;
    case "SnowflakeAssistedQuestion":
      return (
        <SnowflakeTextField
          form={form}
          label={json.title}
          name={json.attributeName}
          inputProps={{
            maxLength: json.maxCharacters,
          }}
          helperText={`${(form.watch(json.attributeName) || "").length}/${json.maxCharacters || 100} characters`}
          required={json.required || false}
        />
      );
    case "AIAssistedQuestion":
      return <AITextQuestion form={form} json={json} />;

    case "SingleChoiceQuestion":
      return (
        <Box className={classes.elementMarginTop} id={json.id}>
          <SingleChoiceInput
            key={json.id}
            json={json}
            form={form}
            findQuestionById={findQuestionById}
          />
        </Box>
      );

    case "MultipleChoiceQuestion":
      return (
        <Box className={classes.elementMarginTop} id={json.id}>
          <MultipleChoiceInput
            key={json.id}
            json={json}
            form={form}
            findQuestionById={findQuestionById}
          />
        </Box>
      );

    case "Section":
      return (
        <Typography
          key={json.id}
          id={json.id}
          variant="h6"
          className={classes.section}
        >
          {json.title}
        </Typography>
      );
    case "Text":
      return (
        <Typography
          key={json.id}
          id={json.id}
          variant="body1"
          className={classes.elementMarginTop}
        >
          {json.title}
        </Typography>
      );

    case "Selection":
      return (
        <SelectionQuestion
          json={json}
          form={form}
          findQuestionById={findQuestionById}
        />
      );

    case "Matrix":
      return (
        <MatrixQuestion
          json={json}
          form={form}
          findQuestionById={findQuestionById}
        />
      );

    case "RankingQuestion":
      return (
        <Box className={classes.elementMarginTop} id={json.id}>
          <Ranking
            form={form}
            name={json.attributeName}
            label={json.title}
            items={json.items || []}
            required={json.required || false}
          />
        </Box>
      );

    case "Upload":
      console.log("Upload question type is not implemented");
      // Returning null because there are dependent uploads
      return null;
    default:
      return <li>Unknown question type {json.type}</li>;
  }
};

const DependentQuestions = ({ ids, findQuestionById, form }) => {
  if (!Array.isArray(ids) || ids.length === 0) return null;

  return (
    <Box mt={-2} ml={1}>
      {ids.map(depId => {
        const dep = findQuestionById(depId);
        return dep ? (
          <Questions
            key={dep.id}
            json={dep}
            form={form}
            findQuestionById={findQuestionById}
          />
        ) : null;
      })}
    </Box>
  );
};
const normalize = val => (Array.isArray(val) ? val : [val]);

const getDependentIds = (options, selected) => {
  const sel = normalize(selected).map(String);
  return options
    .filter(opt => sel.includes(String(opt.id)))
    .flatMap(opt =>
      (opt.dependentElementsString?.split(";") || []).filter(Boolean)
    )
    .map(Number);
};

const AITextQuestion = ({ json, form }) => {
  const classes = useStyles({ margin: +json.margin });
  const {
    id,
    title,
    help,
    maxCharacters,
    required,
    attributeName,
    checkEmoji = true, // EUSurvey seems to reject emojis
  } = json;

  return (
    <Box className={classes.elementMarginTop}>
      <AITextField
        form={form}
        label={title}
        name={attributeName || String(id)}
        maxLength={maxCharacters}
        required={required || false}
        help={help}
        checkEmoji={checkEmoji}
      />
    </Box>
  );
};

const TextQuestion = ({ json, form }) => {
  const classes = useStyles({ margin: +json.margin });
  const { t } = useTranslation();
  const multiline = json.title.length > 30 && json.maxCharacters > 100;
  const labelInside = json.title.length <= 30;
  const checkEmoji = json.checkEmoji ?? true; // EUSurvey seems to reject emojis
  const errorMessage = form.formState.errors[json.attributeName]?.message;
  const length = surveyLength(form.watch(json.attributeName));
  const tooLong = json.maxCharacters && length > json.maxCharacters;
  const suggestion = t("campaign:survey." + json.id, "");
  return (
    <Box className={classes.elementMarginTop}>
      {!labelInside && <FormLabel component="legend">{json.title}</FormLabel>}
      <TextField
        form={form}
        required={json.required || false}
        label={labelInside ? json.title : ""}
        name={json.attributeName}
        multiline={multiline}
        minRows={multiline ? 3 : 1}
        inputProps={{
          maxLength: json.maxCharacters || 100,
        }}
        error={!!(errorMessage || tooLong)} // red as soon as it's too long
        // update the error (and its count) while the user is fixing the text
        onChange={() => errorMessage && form.trigger(json.attributeName)}
        validate={value => {
          if (checkEmoji && hasEmoji(value))
            return t(
              "ai.emoji",
              "Emojis can't be submitted. Remove them to continue."
            );
          // validate the length in bytes (a line break counts as 2), show the count to the user
          if (!json.maxCharacters || surveyLength(value) <= json.maxCharacters)
            return true;
          return t("ai.too_long", {
            count: surveyLength(value),
            max: json.maxCharacters,
            defaultValue:
              "Your text is too long ({{count}}/{{max}}), please shorten it",
          });
        }}
        helperText={
          errorMessage ||
          (!labelInside && `${length}/${json.maxCharacters || 100} characters`)
        }
      />
      {suggestion && (
        <Alert severity="info" title="suggestion">
          <AlertTitle>
            {t("ai.talkingPoint", "Some talking points for you")}
          </AlertTitle>
          {suggestion}
        </Alert>
      )}
    </Box>
  );
};

const SingleChoiceInput = ({ json, form, findQuestionById }) => {
  const selected = form.watch(json.attributeName) || "";
  const dependentIds = getDependentIds(json.possibleAnswers, [selected]);

  const options = json.possibleAnswers.map(opt => ({
    id: opt.id,
    text: opt.text,
  }));

  const row = Object.keys(options).length <= 2 ? true : undefined; // two options, like yes/no
  return (
    <SingleSelect
      id={json.id}
      form={form}
      name={json.attributeName}
      options={options}
      label={json.title}
      row={row}
      required={json.required || false}
    >
      {dependentIds.length > 0 && (
        <DependentQuestions
          ids={dependentIds}
          findQuestionById={findQuestionById}
          form={form}
        />
      )}
    </SingleSelect>
  );
};

const MultipleChoiceInput = ({ json, form, findQuestionById }) => {
  const maxChoices = json.maxChoices ?? null;
  const selected = form.watch(json.attributeName) || [];

  const dependentIds = getDependentIds(json.possibleAnswers, selected);

  // Build options map { id: label }
  const options = json.possibleAnswers.reduce((acc, opt) => {
    acc[String(opt.id)] = opt.text;
    return acc;
  }, {});

  return (
    <MultiSelectCheckbox
      id={json.id}
      form={form}
      name={json.attributeName}
      label={json.title}
      options={options}
      maxChoices={maxChoices}
      required={json.required || false}
    >
      {/* Render dependent questions if any are selected */}
      {dependentIds.length > 0 && (
        <DependentQuestions
          ids={dependentIds}
          findQuestionById={findQuestionById}
          form={form}
        />
      )}
    </MultiSelectCheckbox>
  );
};

const SelectionQuestion = ({ json, answers, form, findQuestionById }) => {
  // for this type, the dependent depends on all responses to a question
  // example 160002720 from animalconsult
  const dependentIds = json?.dependentElements || [];

  return (
    <>
      <FormLabel component="legend">{json.title}</FormLabel>
      <Select
        form={form}
        name={String(json.id)}
        label={false}
        options={answers}
        required={json.required}
        select={"key"}
      />

      {dependentIds.length > 0 && (
        <DependentQuestions
          ids={dependentIds}
          findQuestionById={findQuestionById}
          form={form}
        />
      )}
    </>
  );
};

const MatrixQuestion = ({ json, form, findQuestionById }) => {
  const classes = useStyles({ margin: +json.margin });

  const answers = {};
  json.answers
    .map(id => findQuestionById(id))
    .filter(Boolean)
    .forEach(a => {
      answers[a.id.toString()] = a.title.toLowerCase();
    });

  return (
    <Box
      className={classes.elementMarginTop}
      p={2} // padding inside
      mb={3} // margin bottom
      border={1} // 1px solid border
      borderColor="grey.400"
      borderRadius={4} // rounded corners
      bgcolor="grey.100" // light background
    >
      <Typography variant="h6" style={{ marginBottom: 16 }}>
        {json.title}
      </Typography>

      {json.questions.map(rowId => {
        const row = findQuestionById(rowId);
        if (!row) return null;

        return (
          <Box key={row.id} mt={2}>
            <SelectionQuestion
              json={row}
              form={form}
              findQuestionById={findQuestionById}
              answers={answers}
            />
          </Box>
        );
      })}
    </Box>
  );
};

const Survey = ({
  form,
  handleNext = undefined,
  ids: questionIds,
  questions,
}) => {
  const { t } = useTranslation();

  const findQuestionById = id =>
    questions?.find(q => String(q.id) === String(id));

  const handleContinue = async () => {
    const valid = await validateAndFocus(form);
    if (!valid) return;
    handleNext?.();
  };

  if (!questions) return null;

  const NextButton = (
    <Box display="flex" justifyContent="flex-end" mb={2} className="next-top">
      <Button variant="contained" color="primary" onClick={handleContinue}>
        {t("Next", "Next")}
      </Button>
    </Box>
  );

  return (
    <>
      {handleNext && NextButton}

      {questionIds.map(q => {
        const json = questions.find(item => item.id === q);
        return (
          <Questions
            json={json}
            form={form}
            key={json.id || json.attributeName}
            findQuestionById={findQuestionById}
          />
        );
      })}

      {handleNext && NextButton}
    </>
  );
};

export default Survey;
