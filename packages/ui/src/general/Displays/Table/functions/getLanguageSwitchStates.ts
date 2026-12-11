import { languages, languages_short } from "@repo/provider";
import { LanguageValue } from "@repo/types";
import { SwitchButton } from "../../../Buttons/SwitchButtons/types";

export const getLanguageLabel = (lang: LanguageValue): string =>
	languages_short.find((l) => l.value === lang)?.label ||
	languages.find((l) => l.value === lang)?.label ||
	lang.toUpperCase();

export const getLanguageSwitchStates = (
	languageValues: LanguageValue[]
): SwitchButton[] =>
	languageValues.map((lang) => ({
		value: lang,
		label: getLanguageLabel(lang),
		disabled: false
	}));