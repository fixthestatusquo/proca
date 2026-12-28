import { useEffect, useState } from "react";

import { makeStyles } from "@material-ui/core/styles";
import { LinearProgress, Box } from "@material-ui/core";
import useCount from "@hooks/useCount";
//3,014,823 have signed. Let’s get to 4,500,000!
import { useTranslation } from "react-i18next";
import { useCampaignConfig } from "@hooks/useConfig";
import { useIntersection } from "@shopify/react-intersection-observer";

const useStyles = makeStyles(theme => ({
  "@global": {},
  "@keyframes Count": {
    "0%": {
      color: theme.palette.primary.main,
    },
    "80%": {
      color: theme.palette.text.secondary,
    },
  },
  "@keyframes Goal": {
    "0%": {
      color: theme.palette.text.secondary,
    },
    "50%": {
      color: theme.palette.primary.main,
    },
    "100%": {
      color: theme.palette.text.secondary,
    },
  },
  animated: {
    "& .count": {
      animation: `$Count 3s ${theme.transitions.easing.easeOut}`,
      //    animationFillMode: "forwards",
    },
    "& .goal": {
      animation: `$Goal 3s ${theme.transitions.easing.easeOut}`,
      //    animationFillMode: "forwards",
    },
  },
  root: {
    fontSize: theme.typography.pxToRem(18),
    fontWeight: "bold",
    color: theme.palette.text.secondary,
    width: "100%",
    display: "flex",
    lineHeight: "1.3",
    alignItems: "baseline",
    flexWrap: "wrap",
    columnGap: "0.25em",
    rowGap: 0,
  },
}));

const nextStep = (value, steps) => {
  if (!steps) {
    steps = [
      100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000,
      500000, 1000000, 1200000, 1500000, 2000000, 5000000,
    ];
  }
  let next = (Math.floor(value / 1000000) + 1) * 1000000;
  steps.some(step => {
    if (value < step) {
      next = step;
      return true;
    }
    return false;
  });

  return next;
};

const normalise = (value, max) => {
  return value ? (value * 100) / max : 50;
};

export const formatNumber = (value, separator) => {
  if (typeof Intl.NumberFormat === "function" && !separator)
    return Intl.NumberFormat().format(value);
  if (!separator)
    // fallback to space
    separator = "\u00A0";
  return value.toString().replace(/(\d)(?=(\d{3})+(?!\d))/g, `$1${separator}`);
};

export default function Progress(props) {
  const [intersection, ref] = useIntersection();

  const { t } = useTranslation();
  let count = props.count;
  count = useCount(props.actionPage) || props.count;
  const config = useCampaignConfig();
  const classes = useStyles();
  const goal = nextStep(count, config.component.counter?.steps);
  const separator = config.component.counter?.separator | " "; //non breaking space
  const min = config.component.counter?.min | 0;

  const [progress, setProgress] = useState(1);

  const intersecting = intersection.isIntersecting;

  useEffect(() => {
    if (!intersecting) {
      setProgress(0);
      ref.current?.classList.remove(classes.animated);
      return;
    }
    ref.current?.classList.add(classes.animated);

    const aim = normalise(count, goal);
    const timer = setInterval(() => {
      setProgress(prevProgress =>
        prevProgress >= aim - 10 ? aim : prevProgress + 10
      );
    }, 200);
    return () => {
      clearInterval(timer);
    };
  }, [count, goal, intersecting]);

  if (config.component.counter?.disabled === true) return null;
  if (!config.test) {
    if (!count || count <= min) {
      return <Box mt={1}>&nbsp;</Box>;
    }
  } else {
    count = count || 0;
  }

  // we are checking if the progress key matching button.action exists, if not, we use the default progress.sign
  let actionName =
    config.component.register.actionType ||
    config.component.register?.button?.split(".")[1] ||
    "sign";
  if (actionName === "signature") actionName = "sign";

  const countResult = t(
    [`progress.${actionName}`, "progress.sign", "progress"],
    {
      count: formatNumber(count, separator),
      total: formatNumber(count, separator),
      goal: formatNumber(goal, separator),
      returnDetails: true,
    }
  );

  return (
    <Box className="proca-progress">
      {/* biome-ignore lint/correctness/useUniqueElementIds: Single global instance, unique ID guaranteed */}
      <div className={classes.root} ref={ref} id="action-progress-label">
        <span className="count">{countResult.res}</span>
        {Number.isFinite(goal) && countResult.usedKey !== "progress" && (
          <span className="goal">
            {t([`progressGoal.${actionName}`, "progressGoal.default"], {
              goal: formatNumber(goal, separator),
            })}
          </span>
        )}
      </div>
      <LinearProgress
        variant="determinate"
        value={progress}
        aria-labelledby="action-progress-label"
      />
    </Box>
  );
}
