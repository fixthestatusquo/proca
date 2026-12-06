import { useEffect, useState } from "react";
import { useConfig } from "@hooks/useConfig";
import i18next from "i18next";

const localizeConfigQuestions = config => {
  const { t } = i18next;
  const questions = config?.component?.consultation.fields;
  if (!questions) return [];

  return questions.map(q => {
    const result = {
      id: q.id,
      type: q.type,
      attributeName: q.attributeName || String(q.id),
      // undefined if neither config nor translation has a title, so the remote one is kept
      title:
        q.title || i18next.exists(`campaign:fields.${q.id}.title`)
          ? t(`campaign:fields.${q.id}.title`, q.title)
          : undefined,
    };

    if (q.possibleAnswers) {
      result.possibleAnswers = q.possibleAnswers.map(opt => ({
        id: opt.id,
        text: t(`campaign:fields.${q.id}.possibleAnswers.${opt.id}`, opt.text),
      }));
    }
    // overwriting the margin. By default is larger (for fetched fields)
    if (q.margin) result.margin = q.margin;

    if (q.required) result.required = q.required;
    if (q.checkEmoji === false) result.checkEmoji = false;
    if (q.maxCharacters) result.maxCharacters = q.maxCharacters;
    if (q.help) result.help = t(`campaign:fields.${q.id}.help`, q.help);
    return result;
  });
};

const useConsultJson = (name, lang = "en") => {
  const config = useConfig();
  const [questions, setQuestions] = useState(undefined);
  const [loading, setLoading] = useState(!!name);
  const [error, setError] = useState(null);
  const url = `https://static.proca.app/survey/${name}/${lang}.json`;

  useEffect(() => {
    const fetchData = async () => {
      let remoteQuestions = [];

      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        data.forEach(item => (item.attributeName = String(item.id)));
        // a RankingQuestion's items are separate RankingItem elements pointing to it with `parent`
        data
          .filter(item => item.type === "RankingQuestion")
          .forEach(ranking => {
            ranking.items = data.filter(
              item => item.type === "RankingItem" && item.parent === ranking.id
            );
          });
        remoteQuestions = data;
      } catch (err) {
        setError(err);
      }

      // a config question with the same id as a remote one overrides it,
      // inheriting the remote properties it doesn't set (eg. maxCharacters, help, required)
      const configQuestions = localizeConfigQuestions(config).map(q => {
        const remote = remoteQuestions.find(r => String(r.id) === String(q.id));
        if (!remote) return q;
        const defined = Object.fromEntries(
          Object.entries(q).filter(([, v]) => v !== undefined)
        );
        return { ...remote, ...defined };
      });
      const merged = [...configQuestions, ...remoteQuestions];

      setQuestions(merged);
      setLoading(false);
    };

    if (!name) return;

    setLoading(true);

    const isRemoteDisabled = config?.component?.consultation?.remote === false;
    if (isRemoteDisabled) {
      const configQuestions = localizeConfigQuestions(config);
      setQuestions(configQuestions);
      setLoading(false);
      return;
    }

    fetchData();
  }, [name, lang, config]);

  return {
    questions,
    loading,
    error,
  };
};

export default useConsultJson;
