import { useLayout } from "@hooks/useLayout";
import { TextField } from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { useRef } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";

const useStyles = makeStyles(theme => ({
  container: {
    display: "flex",
    flexWrap: "wrap",
  },
  warning: {
    "& .Mui-error": {
      color: theme.palette.info.main,
    },
  },
  textField: {
    marginLeft: theme.spacing(0),
    marginRight: theme.spacing(0),
    height: "auto!important",
    width: "100%",
  },
}));

const TextFieldProca = props => {
  const {
    formState: { errors },
    control,
    clearErrors,
    setError,
  } = props.form;

  const { t } = useTranslation();
  const layout = useLayout();
  const classes = useStyles();
  const refA = useRef();

  if (refA.current) {
    refA.current.oninvalid = e => {
      if (e.target.validity.valueMissing && props.customValidity)
        e.target.setCustomValidity(props.customValidity);
      setError(e.target.attributes.name.nodeValue, {
        type: e.type,
        message: e.target.validationMessage,
      });
    };
  }

  const handleValidate = (_value, name, dom) => {
    if (
      props.customValidity &&
      dom.hasAttribute("required") &&
      dom.value.length > 0
    ) {
      //remove the custom error message
      dom.setCustomValidity("");
    }
    dom.checkValidity();
    // html5 required accepts an answer made only of spaces, we do not
    if (dom.required && dom.value && !dom.value.trim())
      return t("required field");
    if (dom.validity.valid) {
      clearErrors(name); // synchronise the status to material-ui
      return true;
    }
    return dom.validationMessage;
  };

  //  const value = watch(props.name) || "";
  const validation = {
    html5: v => handleValidate(v, props.name, refA.current),
  };
  const drillProps = { ...props };
  if (props.validate) {
    validation.props = props.validate;
    delete drillProps.validate;
  }
  delete drillProps.customValidity;
  delete drillProps.onChange;
  delete drillProps.onBlur;
  delete drillProps.form;
  if (drillProps.disabled) {
    delete drillProps.disabled;
    if (drillProps.InputProps) {
      drillProps.InputProps.readOnly = true;
    } else {
      drillProps.InputProps = { readOnly: true };
    }
  }
  if (drillProps.helperText && errors && errors[props.name]) {
    // we display the error message instead
    drillProps.helperText = errors[props.name].message;
  }

  return (
    <Controller
      defaultValue=""
      render={({ field: { onChange, onBlur, value } }) => {
        let handleChange = onChange;
        let handleBlur = onBlur;
        if (props.onBlur) {
          handleBlur = e => {
            onBlur(e);
            props.onBlur(e);
          };
        }

        if (props.onChange) {
          handleChange = async e => {
            onChange(e);
            props.onChange(e);
          };
        }
        let classesname = `${classes.textField} proca-${props.name.toLowerCase()}`;
        if (errors?.[props.name] && errors[props.name].type === "warning")
          classesname += ` ${classes.warning}`;
        if (props.disabled) {
          classesname += " Mui-readonly";
        }

        return (
          <TextField
            id={props.name}
            InputLabelProps={{ shrink: !!(value && value.length > 0) }}
            onChange={handleChange}
            value={value || ""}
            onBlur={handleBlur}
            className={classesname}
            error={!!errors?.[props.name]}
            variant={layout.variant}
            margin={layout.margin}
            inputRef={refA}
            helperText={errors?.[props.name] && errors[props.name].message}
            {...drillProps}
            required={props.required || false}
          />
        );
      }}
      id={`proca_${props.name}`}
      control={control}
      rules={{
        validate: validation,
        //       required: props.required // uncomment to bypass html5 native required
      }}
      inputRef={refA}
      name={props.name}
      label={/* i18next-extract-disable-line */ props.label || t(props.name)}
    />
  );
};

export default TextFieldProca;
